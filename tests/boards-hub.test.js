'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Homepage boards hub renders all 7 independent boards and prominent XPilot extension CTAs in both languages', () => {
  const data = JSON.parse(read('data/boards.json'));
  const expectedBoards = ['speed', 'views', 'rising', 'small', 'overseas', 'articles', 'creators'];
  for (const key of expectedBoards) {
    assert.ok(Array.isArray(data.lists[key]) && data.lists[key].length > 0, `data/boards.json missing ${key}`);
  }

  for (const lang of ['zh', 'en']) {
    const html = read(lang === 'zh' ? 'index.html' : 'en/index.html');
    assert.ok(html.includes('id="boards"'));
    assert.ok(html.includes('id="breakouts"'));
    assert.ok(html.includes('href="/boards.css?v='));
    assert.ok(html.includes('src="/boards.js?v='));
    assert.ok(html.includes('class="xb-banner"'), 'above-the-fold widescreen banner missing');
    assert.ok(html.includes('/assets/hero-flight.jpg'), 'widescreen banner image missing');
    assert.ok(html.includes('class="xb-plugin-card"'), 'sticky right-rail XPilot plugin card missing');
    assert.ok(html.includes('utm_campaign=home_spotlight_' + lang));
    assert.ok(html.includes('utm_campaign=home_rail_plugin_' + lang));
    assert.ok(html.includes('utm_campaign=home_board_footer_' + lang));

    for (const key of expectedBoards) {
      assert.ok(html.includes(`data-board="${key}"`), `${lang} homepage missing board tab ${key}`);
    }

    // Boards hub must come BEFORE the secondary sidebar showcase
    assert.ok(html.indexOf('id="boards"') < html.indexOf('id="hero-deck"'));

    if (lang === 'zh') {
      assert.ok(html.includes('id="xb-seed-data"'));
      assert.ok(html.includes(data.lists.speed[0].url));
      assert.ok(html.includes(data.lists.creators[0].url));
      assert.ok(html.includes('×'), 'small-account breakout ratio should be rendered');
    } else {
      assert.ok(!html.includes('id="xb-seed-data"'), 'English static HTML must not inline Chinese seed JSON');
      const stripped = html.replace(/>中文<\/a>/g, '>ZH</a>');
      assert.ok(!/[\u4e00-\u9fa5]/.test(stripped), 'English homepage leaked Chinese characters');
    }
  }
});

test('boards.js syntax and API/snapshot fallback wiring are valid', () => {
  const src = read('boards.js');
  assert.ok(src.includes('https://api.xpilot.one/boards'));
  assert.ok(src.includes('/data/boards.json'));
  assert.ok(src.includes('ArrowRight') && src.includes('ArrowLeft') && src.includes('Home') && src.includes('End'));
  assert.ok(src.includes("u.origin === 'https://x.com'"));
  assert.ok(src.includes("u.origin === 'https://pbs.twimg.com'"));
});

test('Featured articles, filters, the tools directory and localized visibility checks are available', () => {
  for (const lang of ['zh', 'en']) {
    const pfx = lang === 'zh' ? '' : 'en/';
    const home = read(pfx + 'index.html');
    assert.ok(home.includes('id="articles-gallery"'));
    assert.ok(home.includes('data-media-filter="video"'));
    assert.ok(home.includes('data-sort-by="ratio"'));
    assert.ok(home.includes('xb-art-grid'));

    const dir = read(pfx + 'tools/index.html');
    assert.ok(dir.includes('id="tools-dir-root"'));
    assert.ok(dir.includes('is-featured'));
    assert.ok((dir.match(/data-tool-card/g) || []).length >= 38);

    const visibilityUrl = `/${pfx}tools/#visibility`;
    assert.ok(!home.includes('id="visibility"'), `${lang} homepage must not mount the visibility check`);
    assert.ok(home.includes(`href="${visibilityUrl}"`), `${lang} homepage missing link to ${visibilityUrl}`);
    assert.ok(dir.includes('id="visibility"'), `${lang} directory missing the visibility check`);
    assert.ok(dir.includes(`href="${visibilityUrl}"`), `${lang} directory missing ${visibilityUrl}`);
  }
});

test('Board pagination preserves the full source order and handles a shorter refresh', () => {
  const { boardRows, initialFilters, pageRange, pageSize } = require('../boards');
  const data = JSON.parse(read('data/boards.json'));
  assert.equal(pageSize, 10);
  for (const [active, source] of Object.entries(data.lists)) {
    const rows = boardRows({ ...initialFilters, active, data });
    const seen = [];
    for (let n = 1; n <= Math.ceil(source.length / pageSize); n++) {
      const { page, start, end } = pageRange(rows.length, n);
      assert.equal(page, n);
      assert.equal(start, seen.length);
      seen.push(...rows.slice(start, end));
    }
    assert.deepEqual(seen, source);
  }
  assert.deepEqual(pageRange(13, 3), { page: 2, last: 2, start: 10, end: 13 });
  assert.deepEqual(pageRange(0, 2), { page: 1, last: 1, start: 0, end: 0 });
});

test('Search, media filtering and sorting work across pages without mutating the original ranking', () => {
  const { boardRows, initialFilters } = require('../boards');
  const rows = Array.from({length: 28}, (_, i) => ({
    title: 'Post ' + i, author: 'Writer', handle: i % 2 ? '@Mika' : '@Alex',
    mediaType: i % 3 ? 'video' : 'photo', views: i + 1, followers: '10', bookmarkRate: (30 - i) + '%',
  }));
  const data = { lists: { speed:rows, articles:[{ title:'Essay', mediaType:'article' }] } };
  const state = { ...initialFilters, active:'speed', data, mediaFilter:'video', query:' @mIkA ', sortBy:'views' };
  const filtered = rows.filter((_, i) => i % 2 && i % 3);
  assert.deepEqual(boardRows(state), filtered.slice().reverse());
  assert.deepEqual(boardRows({ ...state, sortBy:'bookmark' }), filtered);
  assert.deepEqual(boardRows({ ...state, sortBy:'ratio' }), filtered.slice().reverse());
  assert.deepEqual(boardRows({ ...state, query:'Nonexistent' }), []);
  assert.deepEqual(boardRows({ ...state, ...initialFilters, active:'articles' }), data.lists.articles);
  assert.equal(rows[0].title, 'Post 0');
});

test('Bilingual board tabs have labelled panels and the Chinese seed fills the first page', () => {
  const { pageSize } = require('../boards');
  const html = read('index.html');
  const seed = JSON.parse(html.match(/id="xb-seed-data" type="application\/json">([^<]+)<\/script>/)[1]);
  assert.equal(seed.lists.speed.length, pageSize);
  assert.equal(html.split('id="xb-tbody">')[1].split('</tbody>')[0].match(/<tr>/g).length, pageSize);
  for (const page of [html, read('en/index.html')]) {
    assert.equal(page.match(/aria-controls="xb-panel"/g).length, 7);
    assert.equal(page.match(/aria-controls="xb-art-grid"/g).length, 4);
    assert.match(page, /id="xb-panel" role="tabpanel" aria-labelledby="xb-tab-speed"/);
    assert.match(page, /id="xb-filter-menu"/);
    assert.match(page, /id="xb-pages"/);
    assert.ok(page.indexOf('id="xb-creators-rail"') < page.indexOf('class="xb-plugin-card"'));
  }
});
