'use strict';

// Run after npm run build. Serve the bilingual static site in a fresh Chrome
// context, with no extensions, live network, or system clipboard access.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const site = 'https://xpilot.one';
const marker = 'local-test-4917';
const note = marker + '-note';
const tag = marker + '-tag';
const draft = marker + '-draft';
const extensionId = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
const account = 'owner_4917';
const author = 'writer_4917';
const postId = '2136588776655443321';
const privateText = marker + '-report';
const privacyMarkers = [marker, account, author, postId];

async function checkLayout(page) {
  const overflow = await page.evaluate(() => [
    document.documentElement,
    ...document.querySelectorAll('.bar,.xp-drawer,.xp-entry,.studio,.sd-row,.sd-stats,.sd-tools,.sd-actions,.st-top,.st-switch,.xw-card,#xw-reference,#xw-preview,.si-card,.si-row,.si-heat,.si-query,.si-actions,[data-si-post],[data-si-guide]'),
  ].filter(el => el.scrollWidth > el.clientWidth + 2).map(el => el.id || el.className || el.tagName));
  assert.deepEqual(overflow, [], page.url() + ' at ' + page.viewportSize().width);
  assert.ok(!privacyMarkers.some(value => page.url().includes(value)));
  assert.ok(!await page.evaluate(values => {
    const data = JSON.stringify(window.dataLayer || []);
    return values.some(value => data.includes(value));
  }, privacyMarkers));
}

async function download(page, selector, suffix) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
  assert.ok(file.suggestedFilename().endsWith(suffix));
  return fs.readFileSync(await file.path(), 'utf8');
}

async function savedToDraft(page, home) {
  await page.goto(home);
  await page.waitForSelector('#xb-refresh:enabled');
  const buttons = page.locator('#xb-tbody .xp-save');
  const original = await page.locator('#xb-tbody .xb-post-link').first().getAttribute('href');
  const id = original.match(/\/status\/(\d+)/)[1];
  await buttons.nth(1).click();
  await buttons.first().click();
  await page.click('[data-library-open]');
  const entries = page.locator('.xp-entry');
  assert.equal(await entries.count(), 2);
  await entries.first().locator('textarea').fill(note);
  await entries.first().locator('.xp-tag-toggle').click();
  await page.fill('.xp-tag-edit input', tag + '，示例,示例');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.xp-tag').count(), 2);
  await entries.last().locator('.xp-tag-toggle').click();
  await page.locator('.xp-suggest').filter({hasText:tag}).click();
  await page.locator('.xp-group').filter({hasText:'示例'}).click();
  assert.equal(await entries.count(), 1);
  await page.click('.xp-meta button');
  await page.click('.xp-undo button');
  await page.fill('.xp-find input', '#' + tag + ' ' + note);
  assert.equal(await page.inputValue('.xp-entry textarea'), note);
  assert.equal(await page.locator('.xp-tag').count(), 2);
  const markdown = await download(page, '.xp-export', '.md');
  assert.ok(markdown.includes('#' + tag) && markdown.includes(note));
  await checkLayout(page);

  assert.equal(await page.getAttribute('.xp-write','href'), new URL(home).pathname + 'studio/#write?saved=status%3A' + id);
  await page.click('.xp-write');
  await page.waitForSelector('#xw-reference');
  assert.equal(page.url(), home + 'studio/#write');
  assert.ok((await page.innerText('#xw-reference')).includes(note));
  assert.equal(await page.getAttribute('#xw-reference a','href'), original.split('?')[0]);
  assert.equal(await page.inputValue('#xw-editor'), '');
}

async function writer(page, home) {
  const picker = '#xw-drafts';
  const editor = '#xw-editor';
  const first = await page.inputValue(picker);
  await page.fill(editor, '文'.repeat(141));
  assert.deepEqual(await page.locator('.xw-length').allTextContents(), ['280 / 280', '2 / 280']);
  await page.selectOption('#xw-limit', '140');
  assert.deepEqual(await page.locator('.xw-length').allTextContents(), ['140 / 140','140 / 140','2 / 140']);
  await page.fill(editor, draft);
  await page.click('#xw-split');
  await page.keyboard.insertText('🧑‍💻 https://example.test/' + marker);
  await page.check('#xw-number');
  const text = await page.inputValue(editor);
  const parts = await page.locator('.xw-text').allTextContents();
  assert.deepEqual(parts, ['1/2 ' + draft, '2/2 🧑‍💻 https://example.test/' + marker]);
  assert.equal(await page.locator('.xw-length').last().innerText(), '30 / 140');
  await page.click('[data-copy="1"]');
  assert.equal(await page.evaluate(() => window.lastCopy), parts[1]);
  await page.click('#xw-copy');
  assert.equal(await page.evaluate(() => window.lastCopy), parts.join('\n\n---\n\n'));

  await page.click('.xw-calendar summary');
  const year = new Date().getUTCFullYear() + 2;
  const time = year + '-03-11T16:30';
  await page.fill('#xw-time', time);
  const reminder = await download(page, '#xw-ics', '.ics');
  assert.ok(reminder.includes('DTSTART:' + year + '0311T083000Z'));
  assert.ok(reminder.includes('BEGIN:VALARM') && reminder.includes(draft));
  assert.ok(!reminder.includes(note) && !reminder.includes('x.com/'));
  await checkLayout(page);

  await page.goto(home + 'studio/#write');
  await page.reload();
  assert.equal(await page.inputValue(editor), text);
  assert.equal(await page.inputValue('#xw-limit'), '140');
  assert.equal(await page.inputValue('#xw-time'), time);
  assert.ok(await page.isChecked('#xw-number'));
  await page.click('#xw-new');
  await page.click('[data-outline="1"]');
  assert.equal(await page.locator('.xw-post').count(), 4);
  assert.ok(await page.isHidden('#xw-reference'));
  await page.selectOption(picker, first);
  assert.equal(await page.inputValue(editor), text);
  // Follow a saved reference from within the same document.
  await page.click('#xw-saved');
  await page.fill('.xp-find input', note);
  await page.click('.xp-write');
  await page.waitForFunction(() => document.querySelectorAll('#xw-drafts option').length === 3);
  assert.equal(await page.inputValue(editor), '');
  await page.click('#xw-detach');
  assert.ok(await page.isHidden('#xw-reference'));
  await page.selectOption(picker, first);
  assert.ok((await page.innerText('#xw-reference')).includes(note));
}

// Mock only the Chrome transport. The production connector still validates
// the commands and responses, and the mock's consent survives a page reload.
async function installMock(page) {
  const at = Date.now();
  const day = 86400000;
  const midnight = at - at % day;
  const recent = midnight - 2 * day + 3.25 * 3600000;
  const cell = (new Date(recent).getUTCDay() + 6) % 7 * 8 + 1;
  const state = { calls:[], error:null, readError:null, authorized:false, cell };
  await page.exposeFunction('studioMessage', (id, message) => {
    state.calls.push({ id, message });
    if (state.error) return { ok:false, error:state.error };
    const { action, target } = message;
    if (action === 'disconnect') {
      state.authorized = false;
      return { ok:true };
    }
    if (action === 'connect') state.authorized = true;
    if (!state.authorized) return { ok:false, error:'connect' };
    // The worker stores the session grant before asking X for posts.
    if (state.readError) return { ok:false, error:state.readError };
    const handle = target.kind === 'self' ? account : author;
    const row = (id,title,time,views,likes) => ({
      id, handle, title, time, views, likes, replies:6, reposts:2, bookmarks:5,
    });
    let rows;
    if (target.kind === 'post') {
      rows = [row(postId, 'Exact post', recent, 4321, 142)];
    } else if (target.kind === 'author') {
      rows = [row('2136588776655443322', 'Unknown date', null, null, 3)];
    } else {
      rows = [
        row('2136588776655443311', '=' + privateText, recent, 1000, 20),
        row('2136588776655443312', 'Idea, "two"', recent + 5400000, 200, 40),
        row('2136588776655443313', 'Other day', recent - day, 800, 40),
        row('2136588776655443314', 'Older post', recent - 10 * day + 43200000, 200, 10),
      ];
    }
    return { ok:true, handle, at, rows, cached:action === 'read' && !message.refresh, partial:target.kind === 'author' };
  });
  await page.addInitScript(() => {
    chrome.runtime = {
      sendMessage(id, message, callback) {
        window.studioMessage(id, message).then(result => {
          if (window.holdStudioResponse) window.releaseStudioResponse = () => callback(result);
          else callback(result);
        });
      },
    };
  });
  return state;
}

async function analytics(page, home) {
  const ready = state => page.waitForSelector('.si-root[data-state="' + state + '"]');
  const stats = () => page.locator('.si-stats strong').allTextContents();
  const submit = async (value, state = 'ready') => {
    await page.fill('[data-si-input]', value);
    await page.click('[data-si-submit]');
    await ready(state);
  };
  const guide = page.locator('details[data-si-guide]');
  const guideOpen = () => guide.evaluate(el => el.open);
  const connect = page.locator('[data-si-connect]');
  const connected = page.locator('[data-si-connected]');
  const disconnect = page.locator('[data-si-disconnect]');
  const fieldError = page.locator('[data-si-input-error]');
  const invalidUrl = 'https://example.test/' + author + '/status/' + postId;
  await page.goto(home + 'studio/?utm_source=embedded&utm_campaign=guide#insights');
  await ready('missing');
  assert.ok(await connect.isVisible());
  assert.ok(await connected.isHidden());
  assert.ok(await disconnect.isHidden());
  assert.ok(await page.isVisible('[data-si-install]'));
  assert.equal(await page.locator('#insights input[type=file]').count(), 0);
  assert.ok(await guideOpen());
  assert.match(await guide.innerText(), /Chrome/);
  assert.match(await guide.innerText(), /@OpenAI/);
  const explanation = await page.innerText('[data-si-error]');
  assert.match(explanation, /\S/);
  await submit(invalidUrl, 'missing');
  assert.ok(await fieldError.isVisible());
  assert.match(await fieldError.innerText(), /\S/);
  assert.equal(await page.innerText('[data-si-error]'), explanation);
  await submit('', 'missing');
  assert.notEqual(await page.getAttribute('[data-si-input]', 'aria-invalid'), 'true');
  assert.ok(await fieldError.isHidden() || !(await fieldError.innerText()).trim());
  // A handoff to desktop Chrome must not include campaign parameters or a lookup.
  assert.ok(await page.isVisible('[data-si-copy-link]'));
  await page.fill('[data-si-input]', '@' + author);
  await connect.click();
  await ready('missing');
  const handoff = page.locator('[data-si-handoff] input[readonly]');
  await handoff.waitFor({state:'visible'});
  assert.equal(await handoff.inputValue(), home + 'studio/#insights');
  assert.ok(await connect.isVisible());
  assert.ok(await page.isVisible('[data-si-copy-link]'));
  await page.click('[data-si-copy-link]');
  assert.equal(await page.evaluate(() => window.lastCopy), home + 'studio/#insights');
  await checkLayout(page);

  const mock = await installMock(page);
  const self = {kind:'self'};
  const checkCall = (action, target, refresh = false) => {
    const last = mock.calls.at(-1);
    assert.equal(last.id, extensionId);
    const message = { type:'XPILOT_STUDIO', action };
    if (target) message.target = target;
    if (refresh || 'refresh' in last.message) message.refresh = refresh;
    assert.deepEqual(last.message, message);
  };
  await page.reload();
  await ready('connect');
  assert.ok(await guideOpen());
  assert.equal(mock.calls.length, 1);
  checkCall('read', self);
  assert.ok(await page.isHidden('[data-si-report]'));
  assert.ok(await connect.isVisible());
  assert.ok(await disconnect.isHidden());

  // An approved connection may fail its first lookup. A reload loses all
  // page state, but the extension still holds consent until the user revokes it.
  mock.readError = 'unavailable';
  await connect.click();
  await ready('unavailable');
  checkCall('connect', self);
  assert.ok(mock.authorized);
  assert.ok(await connected.isHidden());
  assert.ok(await disconnect.isVisible());
  assert.ok(await page.isHidden('[data-si-report]'));
  await checkLayout(page);
  for (const error of ['login','timeout']) {
    mock.readError = error;
    await page.reload();
    await ready(error);
    checkCall('read', self);
    assert.ok(mock.authorized);
    assert.ok(await connected.isHidden());
    assert.ok(await disconnect.isVisible());
    assert.ok(await page.isVisible('[data-si-retry]'));
    await checkLayout(page);
  }
  mock.error = 'unavailable';
  await disconnect.click();
  await ready('unavailable');
  checkCall('disconnect');
  assert.ok(mock.authorized);
  assert.ok(await connected.isHidden());
  assert.ok(await connect.isHidden());
  mock.error = null;
  await page.click('[data-si-retry]');
  await ready('connect');
  checkCall('disconnect');
  assert.ok(!mock.authorized);
  assert.ok(await disconnect.isHidden());
  assert.ok(await connect.isVisible());
  mock.readError = null;
  await page.click('[data-si-connect]');
  await ready('ready');
  assert.ok(await connected.isVisible());
  assert.ok(await connect.isHidden());
  assert.ok(await handoff.isHidden());
  assert.ok(!await guideOpen());
  await guide.locator('summary').click();
  assert.ok(await guideOpen());
  await guide.locator('summary').click();
  assert.ok(!await guideOpen());
  checkCall('connect', self);
  assert.deepEqual(await stats(), ['4','2,200','500','5.00%']);
  assert.ok((await page.innerText('[data-si-source]')).includes('@' + account));
  await checkLayout(page);

  // A new visit reads the current account without another approval.
  await page.reload();
  await ready('ready');
  checkCall('read', self);
  assert.match(await page.innerText('[data-si-status]'), /缓存|Cached/);
  await page.click('[data-si-refresh]');
  await ready('ready');
  checkCall('read', self, true);
  assert.doesNotMatch(await page.innerText('[data-si-status]'), /缓存|Cached/);
  const prior = mock.calls.length;
  await submit(invalidUrl);
  assert.equal(await page.getAttribute('[data-si-input]','aria-invalid'), 'true');
  assert.ok(await fieldError.isVisible());
  assert.equal(mock.calls.length, prior);
  await page.selectOption('[data-si-range]', '7');
  assert.deepEqual(await stats(), ['3','2,000','800','5.00%']);
  await page.selectOption('[data-si-zone]', 'utc');
  await page.selectOption('[data-si-heat]', 'rate');
  const cell = '[data-si-cell="' + mock.cell + '"]';
  assert.equal(await page.innerText(cell), '2');
  await page.click(cell);
  await page.selectOption('[data-si-sort]', 'rate');
  assert.deepEqual(await page.locator('.si-entry a').allTextContents(), ['Idea, "two"', '=' + privateText]);
  const exported = await download(page, '[data-si-export]', '.csv');
  assert.ok(exported.includes('"Idea, ""two"""') && exported.includes("'=" + privateText));
  assert.ok(!exported.includes('Other day') && !exported.includes('Older post'));
  await page.click('[data-si-clear]');
  await page.click('[data-si-slot="1"]');
  assert.equal(await page.locator('.si-entry').count(), 3);
  assert.equal(mock.calls.length, prior, 'Local report controls must not call the extension again');
  await checkLayout(page);

  const byAuthor = {kind:'author', handle:author};
  await submit('@' + author);
  checkCall('read', byAuthor);
  assert.ok((await page.innerText('[data-si-source]')).includes('@' + author));
  assert.match(await page.innerText('[data-si-status]'), /部分|Partial/);
  assert.deepEqual(await stats(), ['1','—','—','—']);
  assert.ok(await page.isVisible('.si-missing'));
  assert.ok(await page.isHidden('.si-heat'));
  assert.equal(await page.innerText('.si-entry a'), 'Unknown date');
  await page.click('[data-si-refresh]');
  await ready('ready');
  checkCall('read', byAuthor, true);
  await submit('');
  checkCall('read', self);
  assert.notEqual(await page.getAttribute('[data-si-input]', 'aria-invalid'), 'true');
  assert.ok((await page.innerText('[data-si-source]')).includes('@' + account));

  // A valid-looking result for a different post must never pass the bridge.
  await submit('https://x.com/' + author + '/status/2136588776655443320', 'unavailable');
  assert.ok(await page.isHidden('[data-si-post]'));
  await submit('https://x.com/' + author + '/status/' + postId + '?s=20&note=' + marker);
  checkCall('read', {kind:'post', id:postId});
  assert.ok(await page.isHidden('[data-si-report]'));
  assert.ok(await page.isVisible('[data-si-post]'));
  for (const [metric, expected] of Object.entries({ views:'4,321', likes:'142', bookmarks:'5', replies:'6', reposts:'2' })) {
    assert.equal(await page.innerText('[data-si-metric="' + metric + '"] strong'), expected);
  }
  const single = await download(page, '[data-si-post] [data-si-export]', '.csv');
  assert.ok(single.includes(postId) && !single.includes(privateText));
  assert.equal(single.trim().split('\n').length, 2);
  assert.ok(!await page.evaluate(values => {
    const serialized = JSON.stringify([localStorage, sessionStorage]);
    return values.some(value => serialized.includes(value));
  }, [privateText, account, author, postId]));
  await checkLayout(page);
  await page.click('[data-si-post] [data-si-write="0"]');
  assert.equal(await page.getAttribute('#xw-reference a','href'), 'https://x.com/' + author + '/status/' + postId);
  assert.equal(await page.inputValue('#xw-editor'), '');
  await page.click('[data-st-view="insights"]');
  await page.click('[data-si-author]');
  await ready('ready');
  checkCall('read', byAuthor);
  await page.click('[data-si-self]');
  await ready('ready');
  checkCall('read', self);
  assert.ok(await page.isHidden('[data-si-post]'));
  assert.ok(await page.isVisible('[data-si-report]'));

  // A query typed during the automatic read waits for the worker instead
  // of losing the query or producing a busy error. Only the last one runs.
  await page.evaluate(() => { window.holdStudioResponse = true; });
  await page.click('[data-si-self]');
  await page.waitForFunction(() => typeof window.releaseStudioResponse === 'function');
  const pendingCalls = mock.calls.length;
  await submit('@' + author, 'pending');
  await submit('https://x.com/i/status/' + postId, 'pending');
  assert.equal(mock.calls.length,pendingCalls);
  await page.evaluate(() => {
    window.holdStudioResponse = false;
    window.releaseStudioResponse();
    delete window.releaseStudioResponse;
  });
  await ready('ready');
  checkCall('read', {kind:'post',id:postId});
  assert.equal(mock.calls.length,pendingCalls + 1);

  // Do not let a slow creator lookup replace a subsequently selected public sample.
  await page.evaluate(() => { window.holdStudioResponse = true; });
  await submit('https://x.com/' + author, 'pending');
  await page.waitForFunction(() => typeof window.releaseStudioResponse === 'function');
  checkCall('read', byAuthor);
  await page.click('[data-si-reset]');
  await ready('ready');
  await page.evaluate(async () => {
    window.holdStudioResponse = false;
    window.releaseStudioResponse();
    await new Promise(requestAnimationFrame);
  });
  assert.match(await page.innerText('[data-si-source]'), /热榜样本|Trending sample/);
  assert.ok(!(await page.textContent('#insights')).includes('Unknown date'));

  mock.error = 'protected';
  await submit('@' + author, 'protected');
  assert.ok(await page.isVisible('[data-si-error]'));
  assert.ok(await page.isHidden('[data-si-report]'));
  mock.error = 'login';
  await page.click('[data-si-self]');
  await ready('login');
  assert.ok(await guideOpen());
  assert.ok(await page.isVisible('[data-si-login]'));
  mock.error = null;
  await page.click('[data-si-retry]');
  await ready('ready');
  mock.error = 'switched';
  await page.click('[data-si-refresh]');
  await ready('switched');
  assert.ok(!(await page.textContent('#insights')).includes(privateText));
  mock.error = null;
  await page.click('[data-si-connect]');
  await ready('ready');
  await page.click('[data-si-disconnect]');
  await ready('connect');
  assert.deepEqual(mock.calls.at(-1), {id:extensionId, message:{type:'XPILOT_STUDIO', action:'disconnect'}});
  assert.ok(!mock.authorized);
  assert.ok(!(await page.innerText('#insights')).includes(privateText));
  assert.ok(await connect.isVisible());
  assert.ok(await connected.isHidden());
  await connect.click();
  await ready('ready');
  checkCall('connect', self);
  assert.ok(await connected.isVisible());
  assert.ok(await connect.isHidden());
  assert.ok(!JSON.stringify(mock.calls).includes(marker), 'No raw URL, note, draft or title in extension commands');
  await checkLayout(page);
}

// Simulate a new ranking between visits, including two entries for one status.
async function discover(page, home, zh) {
  const {width} = page.viewportSize();
  const board = require('../data/boards.json');
  const post = i => ({...board.lists.speed[0],url:'https://x.com/studio_test/status/214567890123456789'+i,
    title:'research-example '+i,mediaType:'video',likes:300+i,bookmarks:1000,views:70000,handle:'@studio_test',followers:'820'});
  let changed = false;
  const snapshotUrl = site + '/data/boards.json';
  await page.route(snapshotUrl, route => route.fulfill({json:{ ...board,lists:{
    ...board.lists,speed:[post(1),post(2),...(changed ? [post(3)] : []),...board.lists.speed],
    rising:[post(1),...board.lists.rising],
  }}}));
  await page.goto(home);
  await page.waitForSelector('#xb-refresh:enabled');
  const original = await page.locator('#xb-tbody .xb-post-link').first().getAttribute('href');
  await page.locator('#xb-tbody .xb-draft').first().click();
  await page.waitForSelector('#xw-reference a');
  assert.equal(await page.getAttribute('#xw-reference a','href'),original);
  assert.equal(new URL(page.url()).hash,'#write');
  await page.goto(home + 'studio/#discover');
  await page.waitForSelector('.sd-row');
  assert.equal(await page.evaluate(() => window.scrollY),0);
  assert.ok(await page.isVisible('.st-switch'));
  await checkLayout(page);
  const rows = page.locator('.sd-row');
  assert.equal(await rows.count(),12);
  await page.click('#sd-more');
  assert.equal(await rows.count(),24);
  await page.click('[data-preset="2"]');
  assert.equal(await page.inputValue('[data-filter="maxFans"]'),'10000');
  assert.equal(await page.inputValue('[data-filter="multiple"]'),'10');
  await page.click('[data-preset="0"]');
  await page.fill('#sd-query','RESEARCH-example');
  assert.equal(await rows.count(),2);
  await page.click('#sd-save');
  await page.fill('#sd-label',marker);
  await page.click('#sd-name [type="submit"]');
  assert.equal(await page.innerText('[data-find="0"]'),marker);
  changed = true;
  await page.reload();
  await page.waitForSelector('.sd-row');
  if (width <= 800) {
    await page.waitForSelector('#sd-fresh');
    await page.click('.sd-mobile');
  }
  assert.equal(await page.innerText('#sd-pins b'),'+1');
  await page.click('[data-find="0"]');
  assert.equal(await rows.count(),3);
  assert.equal(await page.locator('.sd-by b').count(),1);
  assert.equal(await rows.first().getAttribute('data-status'),'2145678901234567893');
  if (width <= 800) await page.click('.sd-mobile');
  await page.fill('[data-filter="author"]','@studio_test');
  await page.fill('[data-filter="likes"]','３０１');
  await page.click('.sd-fields .sd-x-link');
  const link = new URL(await page.getAttribute('#sd-x','href'));
  assert.equal(link.origin,'https://x.com');
  assert.equal(link.searchParams.get('q'),'"research-example" from:studio_test min_faves:301');
  await page.click('#sd-copy');
  assert.equal(await page.evaluate(()=>window.lastCopy),link.searchParams.get('q'));
  await page.keyboard.press('Escape');
  await page.fill('[data-filter="likes"]','302');
  if (width <= 800) await page.click('.sd-mobile');
  assert.equal(await rows.count(),2);
  const file = await download(page,'#sd-export','.csv');
  assert.ok(file.includes(post(2).url) && file.includes(post(3).url) && !file.includes(post(1).url));
  await page.click('#sd-analyze');
  assert.equal(await page.innerText('[data-si-source]'),zh?'选题库筛选结果':'Filtered posts from Discover');
  assert.equal(await page.locator('.si-stats strong').first().innerText(),'2');
  await page.click('[data-si-reset]');
  await page.waitForSelector('[data-si-report]');
  assert.ok(Number(await page.locator('.si-stats strong').first().innerText())>2);
  await page.click('[data-st-view="discover"]');
  await page.locator('[data-compare]').first().click();
  await page.locator('[data-compare]').last().click();
  await page.click('#sd-compare');
  assert.equal(await page.locator('#sd-matrix tbody tr').count(),7);
  assert.equal(await page.innerText('#sd-matrix .sd-high'),'303');
  await checkLayout(page);
  await page.click('[data-ref="1"]');
  assert.equal(await page.getAttribute('#xw-reference a','href'),post(3).url);
  await page.goBack();
  await page.waitForSelector('.sd-row');
  await page.click('#sd-clear');
  assert.equal(await page.isVisible('#sd-tray'),false);
  await page.fill('#sd-query','invalid_search_330');
  assert.equal(await rows.count(),0);
  await page.click('[data-clear]');
  assert.equal(await rows.count(),12);
  await page.unroute(snapshotUrl);
}

async function exercise(browser, lang, width) {
  const zh = lang === 'zh';
  const home = site + (zh ? '/' : '/en/');
  const ctx = await browser.newContext({
    viewport:{width,height:880}, locale:zh ? 'zh-CN' : 'en-US', timezoneId:'Asia/Shanghai',
    reducedMotion:'reduce', isMobile:width < 600, hasTouch:width < 600, offline:true, serviceWorkers:'block',
  });
  const errors = [];
  try {
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value:{ writeText:async text => { window.lastCopy = text; } },
    }));
    await ctx.route('**/*', async route => {
      const request = route.request();
      const payload = [request.url(), request.postData(), JSON.stringify(request.headers())].join(' ');
      if (privacyMarkers.some(value => payload.includes(value))) {
        errors.push('Private content in a request');
      }
      const dest = new URL(request.url());
      if (dest.origin !== site || request.method() !== 'GET') return route.abort();
      const filename = path.resolve(root, '.' + dest.pathname + (dest.pathname.endsWith('/') ? 'index.html' : ''));
      if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename)) return route.abort();
      return route.fulfill({path:filename});
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    await savedToDraft(page, home);
    await writer(page, home);
    await analytics(page, home);
    await discover(page, home, zh);
    assert.deepEqual(errors, []);
    console.log('PASS', lang, width, 'discovery, saved searches, comparison, tags, references, drafts, calendar, extension analytics and privacy');
  } finally { await ctx.close(); }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-extensions']});
  try {
    for (const [lang,width] of [['zh',1440],['en',1024],['zh',390],['en',320]]) {
      await exercise(browser,lang,width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
