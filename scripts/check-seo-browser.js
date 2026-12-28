'use strict';

// Run after npm run build. Serve the actual published files in isolated Chrome
// contexts. There is no live network, extension install, X search, or clipboard use.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const snapshot = require('../data/boards.json');
const root = path.resolve(__dirname, '..');
const site = 'https://xpilot.one';
const storeId = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
const keys = ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators'];
const marker = 'privateTest827';
const asLink = row => 'https://x.com' + new URL(row.url).pathname;
const rowId = (key, row) => key === 'creators'
  ? 'creator-' + new URL(row.url).pathname.split('/')[1].toLowerCase()
  : 'post-' + row.url.match(/\/status\/(\d+)/)[1];

async function checkLayout(page) {
  const overflow = await page.evaluate(() => [
    document.documentElement,
    ...document.querySelectorAll('.bar,main,.br-nav,.br-summary,.br-heading,.br-list,.br-row,.br-body,.br-details,.br-related,.br-metric,.br-notes,.xp-drawer,.install-id,.install-steps,.install-sample,.pc-grid,#pc-summary,.sb-workspace,.tool-output-box,#xp-payout-calc,.kpi-grid,.kpi-card'),
  ].filter(el => el.scrollWidth > el.clientWidth + 2).map(el =>
    [el.id || el.className || el.tagName, el.scrollWidth, el.clientWidth]));
  assert.deepEqual(overflow, [], page.url() + ' at ' + page.viewportSize().width + 'px');
}

async function open(page, url, zh) {
  const response = await page.goto(url);
  assert.equal(response.status(), 200, url);
  assert.equal(page.url(), url, 'Browser locale redirected ' + url);
  assert.equal(await page.locator('html').getAttribute('lang'), zh ? 'zh-CN' : 'en');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), url);
  assert.ok(await page.locator('main h1').isVisible(), url);
  await checkLayout(page);
}

async function staticBoards(page, home, zh) {
  let total = 0;
  for (const key of keys) {
    const url = home + 'boards/' + key + '/';
    await open(page, url, zh);
    assert.equal(await page.locator('#br-search').isVisible(), false, url);
    assert.equal(await page.locator('.br-page time').first().getAttribute('datetime'), new Date(snapshot.at).toISOString());
    const nav = await page.locator('.br-nav a').evaluateAll(links => links.map(a => a.href));
    assert.deepEqual(nav.sort(), keys.map(k => home + 'boards/' + k + '/').sort(), url);
    assert.equal(await page.locator('.br-nav [aria-current="page"]').getAttribute('href'), new URL(url).pathname);

    const rows = await page.locator('.br-list .br-row').evaluateAll(nodes => nodes.map(row => {
      const title = row.querySelector('h3 a');
      const rank = row.querySelector('.br-rank');
      const metric = row.querySelector('.br-metric strong');
      const readable = [row, title, rank, metric].every(el => el.checkVisibility({
        checkOpacity:true, checkVisibilityCSS:true,
      }) && el.getBoundingClientRect().width > 0 && el.innerText.trim());
      return { id:row.id, readable, url:title.href, rank:Number(rank.innerText), anchor:rank.hash,
        related:[...row.querySelectorAll('.br-related a')].map(a => a.href) };
    }));
    const source = snapshot.lists[key];
    assert.ok(source.length > 0);
    assert.equal(rows.length, source.length, url);
    for (const [i, row] of rows.entries()) {
      const id = rowId(key, source[i]);
      const label = url + '#' + id;
      assert.ok(row.readable, label);
      assert.equal(row.id, id, label);
      assert.equal(row.anchor, '#' + id, label);
      assert.equal(row.rank, i + 1, label);
      assert.equal(row.url, asLink(source[i]), label);
      const shared = keys.filter(k => k !== key && snapshot.lists[k].some(r => rowId(k, r) === id));
      assert.deepEqual(row.related.sort(), shared.map(k => home + 'boards/' + k + '/#' + id).sort(), label);
    }
    total += rows.length;
  }
  return total;
}

async function interactiveBoard(page, home, zh) {
  // Choose an actual cross-board post, independent of the order at the next refresh.
  const key = keys.find(k => k !== 'creators' && snapshot.lists[k].some(row =>
    keys.some(other => other !== k && snapshot.lists[other].some(item => rowId(other, item) === rowId(k, row)))));
  assert.ok(key, 'Snapshot has no shared post to exercise cross-board navigation');
  const url = home + 'boards/' + key + '/';
  await open(page, url, zh);
  const row = page.locator('.br-row:has(.br-related a)').first();
  const id = await row.getAttribute('id');
  const author = await row.locator('.br-save').getAttribute('data-author');
  const rank = await row.locator('.br-rank').innerText();
  const link = row.locator('.br-related a').first();
  const dest = new URL(await link.getAttribute('href'), url);
  assert.equal(dest.hash, '#' + id);
  await page.fill('#br-search', marker);
  assert.ok(await page.isVisible('#br-empty'));
  assert.equal(await page.locator('.br-row:visible').count(), 0);
  await page.fill('#br-search', author);
  const visible = page.locator('.br-row:visible');
  assert.ok(await page.locator('#' + id).isVisible());
  assert.equal(await page.locator('#' + id + ' .br-rank').innerText(), rank);
  assert.equal(Number(await page.innerText('#br-count')), await visible.count());
  assert.ok(await visible.count() < snapshot.lists[key].length);
  assert.equal(page.url(), url);
  await page.locator('#' + id + ' .xp-save').click();
  assert.equal(await page.locator('#' + id + ' .xp-save').getAttribute('aria-pressed'), 'true');
  await page.locator('#' + id + ' .br-related a').first().click();
  await page.waitForURL(dest.href);
  const target = page.locator('.br-row:target');
  assert.equal(await target.getAttribute('id'), id);
  assert.equal(await target.locator('.xp-save').getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(() => {
    const row = document.querySelector('.br-row:target')?.getBoundingClientRect();
    return row && row.top >= 0 && row.top < innerHeight;
  });
  await page.click('[data-library-open]');
  assert.equal(await page.locator('.xp-entry').count(), 1);
  await checkLayout(page);
  await page.keyboard.press('Escape');
  await target.locator('.xp-save').click();
  assert.equal(await target.locator('.xp-save').getAttribute('aria-pressed'), 'false');
  const original = await target.locator('h3 a').getAttribute('href');
  await target.locator('.br-draft').click();
  await page.waitForSelector('#xw-reference a');
  assert.equal(page.url(), home + 'studio/#write');
  assert.equal(await page.getAttribute('#xw-reference a','href'), original);
}

async function tools(page, home, zh) {
  await page.goto(home + 'tools/ai-watermark-cleaner/');
  await page.waitForURL(home + 'tools/');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), home + 'tools/');
  await open(page, home + 'extension/', zh);
  const listing = new URL(await page.locator('.install-guide .seo-hero a.tool-btn').getAttribute('href'));
  assert.equal(listing.origin, 'https://chromewebstore.google.com');
  assert.equal(listing.pathname.split('/').at(-1), storeId);
  assert.equal(await page.innerText('.install-id code'), storeId);
  const sample = await page.innerText('.install-sample samp');
  await page.click('#first-use a[href$="/tools/x-post-checker/"]');
  assert.equal(page.url(), home + 'tools/x-post-checker/');
  await page.fill('#pc-input', sample);
  assert.equal(await page.innerText('#pc-weight'), zh ? '30 / 280' : '38 / 280');
  await page.fill('#pc-input', '周五见 https://example.com');
  assert.equal(await page.innerText('#pc-weight'), '30 / 280');
  assert.equal(await page.innerText('#pc-links'), '1');
  await page.click('#pc-strip-urls');
  assert.equal(await page.innerText('#pc-links'), '0');
  await page.click('#pc-undo-strip');
  assert.equal(await page.inputValue('#pc-input'), '周五见 https://example.com');
  await checkLayout(page);

  await page.click('.pc-more a[href$="/tools/x-search-builder/"]');
  assert.equal(page.url(), home + 'tools/x-search-builder/');
  await page.fill('#sb-from', 'invalid name');
  assert.ok(await page.isDisabled('#sb-open-top'));
  assert.equal(await page.getAttribute('#sb-from','aria-invalid'), 'true');
  await page.fill('#sb-from', '@' + marker);
  await page.fill('#sb-faves', '50');
  await page.check('#sb-no-replies');
  assert.equal(await page.innerText('#sb-query-out'), 'from:' + marker + ' min_faves:50 -filter:replies');
  assert.ok(await page.isEnabled('#sb-open-top'));
  assert.ok(!page.url().includes(marker));
  assert.ok(!await page.evaluate(value => JSON.stringify(window.dataLayer || []).includes(value), marker));
  await checkLayout(page);

  await open(page, home + 'tools/x-payout-calculator/', zh);
  assert.equal(await page.innerText('#py-kpi-progress'), '90%');
  assert.match(await page.innerText('#py-kpi-eta'), zh ? /第 50 天/ : /day 50/);
  await page.click('[data-py-preset="plateau"]');
  assert.match(await page.innerText('#py-kpi-eta'), zh ? /无法/ : /Out of reach/);
  await page.fill('#py-qualified', '30000');
  await page.fill('#py-rpm', '1');
  assert.equal(await page.innerText('#py-kpi-biweekly'), '$30.00');
  await checkLayout(page);

  await open(page, home + 'features/top-tweets-by-user/', zh);
  await page.locator('[data-cl-sample]').first().click();
  assert.ok(await page.isEnabled('#cl-open-top'));
  assert.match(await page.innerText('#cl-query-out'), /^from:[A-Za-z0-9_]+ since:\d{4}-\d{2}-\d{2} -filter:replies -filter:retweets$/);
  await checkLayout(page);

  await open(page, home + 'tools/x-viral-hooks/', zh);
  assert.equal(await page.innerText('#vh-count'), '24');
  await page.click('[data-vh-cat="indie"]');
  assert.equal(await page.innerText('#vh-count'), '4');
  await page.locator('[data-vh-use]').first().click();
  assert.ok(await page.isEnabled('#vh-copy'));
  assert.ok((await page.inputValue('#vh-persona-out')).includes('1. '));
  await checkLayout(page);

  await open(page, home + 'changelog/', zh);
  await page.click('[data-clg-filter="studio"]');
  assert.ok(await page.locator('.clg-entry:visible').count() >= 2);
  await checkLayout(page);

  await open(page, home, zh);
  await page.locator('.xb-peek').first().click();
  await page.waitForSelector('#xp-inspector[open]');
  assert.equal(await page.innerText('#xp-insp-pos'), '1 / 10');
  await page.click('#xp-insp-next');
  assert.equal(await page.innerText('#xp-insp-pos'), '2 / 10');
  await page.click('#xp-insp-close');
  await page.keyboard.press('ControlOrMeta+k');
  await page.waitForSelector('#xp-cmdk[open]');
  await page.fill('#xp-cmdk-input', 'payout');
  assert.ok(await page.locator('.xp-cmdk-item').count() >= 1);
  await page.keyboard.press('Escape');
  await checkLayout(page);
}

async function run(browser, lang, width, enabled) {
  const zh = lang === 'zh';
  const home = site + (zh ? '/' : '/en/');
  const ctx = await browser.newContext({
    viewport:{width,height:880}, locale:zh ? 'en-US' : 'zh-CN', javaScriptEnabled:enabled,
    reducedMotion:'reduce', isMobile:width < 600, hasTouch:width < 600, offline:true, serviceWorkers:'block',
  });
  const errors = [];
  try {
    await ctx.route('**/*', async route => {
      const req = route.request();
      if ([req.url(),req.postData(),JSON.stringify(req.headers())].join(' ').includes(marker)) errors.push('Filter value sent in request');
      const dest = new URL(req.url());
      if (dest.origin !== site || req.method() !== 'GET') return route.abort();
      const file = path.resolve(root, '.' + dest.pathname + (dest.pathname.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
        errors.push('Missing resource ' + dest.pathname);
        return route.abort();
      }
      return route.fulfill({path:file});
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    let summary;
    if (enabled) {
      await interactiveBoard(page, home, zh);
      await tools(page, home, zh);
      summary = 'filter, saves, cross-board anchors, draft reference, install guide, character count, search builder and payout calculator';
    } else {
      await page.goto(home + 'tools/x-bio-studio/');
      await page.waitForURL(home + 'tools/');
      summary = 'without JS, retired-tool redirect and ' + await staticBoards(page, home, zh) + ' ranked entries on seven boards';
    }
    assert.deepEqual(errors, []);
    console.log('PASS',lang,width,summary);
  } finally { await ctx.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-extensions']});
  try {
    for (const lang of ['zh','en']) {
      for (const width of [1440,320]) {
        await run(browser,lang,width,false);
        await run(browser,lang,width,true);
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
