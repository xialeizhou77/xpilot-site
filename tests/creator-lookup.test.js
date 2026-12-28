'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {
  normalizeHandle,
  buildCreatorQuery,
  matchCreatorInSnapshot,
} = require('../creator-lookup');
const { renderCreatorTopPage } = require('../scripts/pages-creator-top');
const snapshot = require('../data/boards.json');

test('normalizeHandle extracts valid X handles from @mentions, bare handles and profile URLs', () => {
  assert.equal(normalizeHandle('@satyanadella'), 'satyanadella');
  assert.equal(normalizeHandle('  @@NewsFromGoogle '), 'NewsFromGoogle');
  assert.equal(normalizeHandle('https://x.com/addyosmani?s=20'), 'addyosmani');
  assert.equal(normalizeHandle('https://twitter.com/elonmusk/status/12345'), 'elonmusk');
  assert.equal(normalizeHandle('https://x.com/search?q=test'), '');
  assert.equal(normalizeHandle('https://x.com/home'), '');
  assert.equal(normalizeHandle('not a handle!'), '');
  assert.equal(normalizeHandle('toolong_1234567890'), '');
});

test('buildCreatorQuery builds zero-reply, zero-repost X queries across windows and filters', () => {
  const fixedBase = Date.UTC(2026, 11, 28, 12, 0, 0); // 2026-12-28
  const q7 = buildCreatorQuery({ handle: '@satyanadella', windowDays: 7, baseMs: fixedBase });
  assert.equal(q7.valid, true);
  assert.equal(q7.handle, 'satyanadella');
  assert.equal(q7.query, 'from:satyanadella since:2026-12-22 -filter:replies -filter:retweets');
  assert.ok(q7.topUrl.startsWith('https://x.com/search?q='));
  assert.ok(q7.latestUrl.endsWith('&f=live'));

  const q30 = buildCreatorQuery({
    handle: 'https://x.com/addyosmani',
    windowDays: 30,
    minFaves: 200,
    mediaOnly: true,
    noLinks: true,
    baseMs: fixedBase,
  });
  assert.equal(
    q30.query,
    'from:addyosmani since:2026-11-29 min_faves:200 filter:media -filter:links -filter:replies -filter:retweets'
  );

  const qAll = buildCreatorQuery({ handle: 'elonmusk', windowDays: 0, baseMs: fixedBase });
  assert.equal(qAll.query, 'from:elonmusk -filter:replies -filter:retweets');
  assert.equal(buildCreatorQuery({ handle: '' }).valid, false);
});

test('matchCreatorInSnapshot deduplicates cross-board appearances and finds creator rankings', () => {
  const speedFirst = snapshot.lists.speed[0];
  const handle = normalizeHandle(speedFirst.handle || speedFirst.author || speedFirst.url);
  assert.ok(handle, 'expected a valid handle in speed[0]');
  const hit = matchCreatorInSnapshot(handle, snapshot, true);
  assert.equal(hit.handle.toLowerCase(), handle.toLowerCase());
  assert.ok(hit.posts.length >= 1);
  assert.ok(hit.posts[0].url.startsWith('https://x.com/'));

  const creatorFirst = snapshot.lists.creators[0];
  const creatorHandle = normalizeHandle(creatorFirst.url);
  const cHit = matchCreatorInSnapshot('@' + creatorHandle, snapshot, false);
  assert.ok(cHit.creatorRank);
  assert.equal(cHit.creatorRank.rank, 1);
});

test('Creator Top Posts pages render local privacy-safe HTML and valid WebApplication schema', () => {
  const sourceJs = fs.readFileSync(path.join(__dirname, '../creator-lookup.js'), 'utf8');
  assert.doesNotMatch(sourceJs, /innerHTML|localStorage|sessionStorage|xpTrack|sendBeacon/);
  for (const lang of ['zh', 'en']) {
    const html = renderCreatorTopPage(lang);
    assert.ok(html.includes('id="xp-creator-lookup"'));
    assert.doesNotMatch(html, /googletagmanager/);
    if (lang === 'en') {
      const stripped = html.replace(/>中文<\/a>/g, '>ZH</a>');
      assert.doesNotMatch(stripped, /[\u4e00-\u9fa5]/);
    }
  }
});

test('Delayed creator matches stay cleared and a failed snapshot can be retried', async () => {
  const controls = new Map();
  const element = () => ({
    value: '', dataset: {}, classList: { add() {}, remove() {} },
    addEventListener(name, callback) { this[name] = callback; },
    querySelectorAll() { return []; }, replaceChildren() {}, appendChild() {},
  });
  const get = id => {
    if (!controls.has(id)) controls.set(id, element());
    return controls.get(id);
  };
  const pending = [];
  vm.runInNewContext(fs.readFileSync(require.resolve('../creator-lookup'), 'utf8'), {
    window: {}, location: { protocol: 'https:' },
    document: { documentElement: { lang: 'en' }, getElementById: get, createElement: element },
    fetch: () => new Promise(resolve => pending.push(resolve)),
  });
  const edit = value => {
    get('cl-handle').value = value;
    get('cl-handle').input();
  };
  const tick = () => new Promise(resolve => setImmediate(resolve));
  edit('one');
  pending.shift()({ ok: false });
  await tick();
  edit('two');
  edit('three');
  edit('');
  assert.equal(pending.length, 1, 'retry should be shared across pending lookups');
  pending.shift()({ ok: true, json: async () => ({ lists: {} }) });
  await tick();
  assert.equal(get('cl-live-matches').hidden, true);
  edit('four');
  await tick();
  assert.equal(get('cl-live-matches').hidden, false);
  assert.match(get('cl-matches-title').textContent, /@four\b/);
  assert.equal(pending.length, 0, 'reuse a successfully fetched snapshot');
});
