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
    assert.ok(html.includes('class="xb-ext-spot"'), 'above-the-fold extension spotlight missing');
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
});
