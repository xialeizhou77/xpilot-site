'use strict';

// Run after npm run build, with ../xpilot and Playwright Chromium installed
// (npx playwright install chromium, or set XPILOT_CHROMIUM).
// Check a signed-out read with the full extension, then a successful read
// with a synthetic X timeline replacing only the page-world responses.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const site = 'http://127.0.0.1:8141';
const postId = '1968341775567012389';
const owner = 'Alice';
const author = 'Writer';

function browserPath() {
  if (process.env.XPILOT_CHROMIUM) return process.env.XPILOT_CHROMIUM;
  const preferred = chromium.executablePath();
  if (fs.existsSync(preferred)) return preferred;
  // A development machine may have Chromium cached for an earlier Playwright.
  const parent = preferred.split(/chromium-\d+[\/\\]/)[0];
  if (parent && fs.existsSync(parent)) {
    for (const build of fs.readdirSync(parent).filter(s => /^chromium-\d+$/.test(s)).sort().reverse()) {
      const candidate = preferred.replace(/chromium-\d+/, build);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  throw Error('Install Playwright Chromium or set XPILOT_CHROMIUM to its executable.');
}

function copyExtension(dir, signedOut) {
  const source = path.resolve(root, '../xpilot');
  const manifest = JSON.parse(fs.readFileSync(path.join(source, 'manifest.json'), 'utf8'));
  fs.mkdirSync(dir);
  if (signedOut) {
    fs.copyFileSync(path.join(source, 'manifest.json'), path.join(dir, 'manifest.json'));
  } else {
    manifest.content_scripts = manifest.content_scripts.filter(entry => entry.world !== 'MAIN');
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
  }
  for (const folder of ['src', 'icons', '_locales']) {
    fs.cpSync(path.join(source, folder), path.join(dir, folder), {recursive:true});
  }
  return manifest.version;
}

function xFixture(signedOut) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Offline timeline</title>
  <body><nav><a data-testid="AppTabBar_Profile_Link" href="/${owner}">@${owner}</a></nav>
  <script>
  const reads = [];
  if (!${signedOut}) {
  function tweet(handle, id, views) {
    const legacy = { id_str:id, full_text:'Post from ' + handle, created_at:new Date(Date.now() - 7200000).toUTCString(),
      favorite_count:11, bookmark_count:5, reply_count:4, retweet_count:2 };
    return {rest_id:id, legacy, views:{count:String(views)},
      core:{ user_results:{ result:{ legacy:{screen_name:handle}, extra:'not-for-studio' } } }};
  }
  window.addEventListener('message', event => {
    const msg = event.data;
    if (event.source !== window || !['xpilot:bm-fetch-req','xpilot:tweet-ctx-req'].includes(msg?.source)) return;
    reads.push(msg.handle || msg.tweetId);
    const source = msg.source.replace(/-req$/, '-done');
    const posts = [tweet('Unrelated', '1968341775567012387', 99999)];
    if (msg.handle === '${owner}') posts.push(tweet('${owner}', '1968341775567012388', 1234));
    if (msg.handle === '${author}') posts.push(tweet('${author}', '${postId}', 3456));
    if (msg.tweetId === '${postId}') posts.push(tweet('${author}', '${postId}', 4567));
    const entries = posts.map(result => ({ entryId:'tweet-' + result.rest_id, content:{ itemContent:{ tweet_results:{result} } } }));
    const body = JSON.stringify({data:{timeline:{instructions:[{entries}]}}});
    window.postMessage({source, id:msg.id, handle:msg.handle, ok:true, status:200, body, tweetsBody:body}, location.origin);
  });
  }
  </script></body></html>`;
}

async function test(context, signedOut) {
  context.setDefaultTimeout(15000);
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  const id = new URL(worker.url()).hostname;
  assert.match(id, /^[a-p]{32}$/);
  const failures = [];
  context.on('page', page => page.on('pageerror', error => failures.push(error.message)));
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'chrome-extension:') return route.continue();
    if (url.href === 'https://x.com/home') return route.fulfill({contentType:'text/html', body:xFixture(signedOut)});
    if (url.href === 'https://x.com/i/flow/login') return route.fulfill({
      contentType:'text/html', body:'<!doctype html><button data-testid="loginButton">Log in</button>',
    });
    if (url.origin !== site || route.request().method() !== 'GET') return route.abort();
    if (url.pathname === '/studio-local.json') return route.fulfill({json:{ids:[id]}});
    const filename = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename)) return route.abort();
    return route.fulfill({path:filename});
  });
  const x = await context.newPage();
  await x.goto('https://x.com/home');
  // A more recently focused login tab must not prevent detecting the owner.
  const login = await context.newPage();
  await login.goto('https://x.com/i/flow/login');
  await login.bringToFront();
  const page = await context.newPage();
  const state = async expected => {
    await page.waitForSelector('.si-root[data-state]:not([data-state="pending"])');
    assert.equal(await page.getAttribute('.si-root','data-state'), expected, await page.innerText('.si-source'));
  };
  const confirm = async action => {
    await page.bringToFront();
    const [tab] = await Promise.all([context.waitForEvent('page'), page.click('[data-si-connect]')]);
    await tab.waitForURL('chrome-extension://' + id + '/src/studio-confirm.html');
    await tab.bringToFront();
    await tab.waitForSelector('#allow:visible');
    assert.equal(await tab.innerText('#owner'), '@' + owner);
    assert.equal(await tab.innerText('#origin'), site);
    await Promise.all([tab.waitForEvent('close'), tab.click(action)]);
    await page.bringToFront();
  };
  const analyze = async input => {
    await page.fill('[data-si-input]', input);
    await page.click('[data-si-submit]');
    await state('ready');
  };

  await page.goto(site + '/studio/#insights');
  await state('connect');
  await confirm('#cancel');
  await state('cancelled');
  assert.deepEqual(await x.evaluate(() => reads), []);
  await confirm('#allow');
  if (signedOut) {
    // A profile link can outlive the X session. The real page-world code
    // has no X session in this profile and the first read returns login.
    await state('login');
    assert.equal(await page.isVisible('[data-si-connected]'), false);
    assert.equal(await page.innerText('[data-si-disconnect]'), '撤销授权');
    await page.click('[data-si-disconnect]');
    await state('connect');
    await page.reload();
    await state('connect');
    assert.deepEqual(failures, []);
    return;
  }
  await state('ready');
  assert.deepEqual(await page.locator('.si-entry a').allTextContents(), ['Post from ' + owner]);
  assert.equal(await page.locator('.si-stats strong').nth(1).innerText(), '1,234');
  await page.reload();
  await state('ready');
  assert.ok((await page.innerText('[data-si-source]')).includes('@' + owner));
  await analyze('@' + author);
  assert.deepEqual(await page.locator('.si-entry a').allTextContents(), ['Post from ' + author]);
  assert.equal(await page.locator('.si-stats strong').nth(1).innerText(), '3,456');
  await analyze('https://x.com/' + author + '/status/' + postId + '?s=20');
  assert.equal(await page.innerText('[data-si-metric="views"] strong'), '4,567');
  assert.equal(await page.getAttribute('[data-si-post] a.si-link','href'), 'https://x.com/' + author + '/status/' + postId);
  const readsBeforeDisconnect = await x.evaluate(() => reads);
  assert.equal(readsBeforeDisconnect[0], owner);
  assert.deepEqual(readsBeforeDisconnect.slice(-2), [author,postId]);
  await page.click('[data-si-disconnect]');
  await state('connect');
  await page.reload();
  await state('connect');
  assert.deepEqual(await x.evaluate(() => reads), readsBeforeDisconnect);
  assert.deepEqual(failures, []);
}

async function check(signedOut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xpilot-studio-check-'));
  const extension = path.join(dir,'extension');
  let context;
  try {
    const version = copyExtension(extension, signedOut);
    context = await chromium.launchPersistentContext(path.join(dir,'profile'), {
      executablePath:browserPath(), channel:'chromium', headless:true, offline:true, locale:'zh-CN',
      args:['--disable-extensions-except=' + extension, '--load-extension=' + extension,
        '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND'],
    });
    await test(context, signedOut);
    console.log('PASS XPilot ' + version + (signedOut ? ' full extension: multiple X tabs, expired session, revoke access'
      : ' extension: cancel, consent, account, author, exact post, disconnect'));
  } finally {
    try { await context?.close(); }
    finally { fs.rmSync(dir, {recursive:true, force:true, maxRetries:3}); }
  }
}

check(true).then(() => check(false)).catch(error => { console.error(error); process.exitCode = 1; });
