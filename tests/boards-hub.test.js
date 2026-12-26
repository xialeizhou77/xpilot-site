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
    assert.ok(html.includes('/assets/hero-banner.jpg'), 'widescreen banner image missing');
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

test('Featured articles gallery, thumbnail rows, filter bar, /tools/ directory, and 3 new free tools work cleanly', () => {
  const Extra = require('../tools-extra.js');
  const res = Extra.cleanAiWatermark('Hi\u200B\u200C\u00AD\u202F“test” — ok', { normalizeQuotes: true, normalizeDash: true });
  assert.equal(res.cleaned, 'Hi "test" - ok');
  assert.equal(res.counts.zeroWidth, 2);
  assert.equal(res.counts.softHyphen, 1);
  assert.equal(res.counts.narrowSpace, 1);
  assert.equal(res.counts.quotesFixed, 2);
  assert.equal(res.counts.dashFixed, 1);
  assert.ok(Extra.TOPIC_DECK.zh.length >= 10 && Extra.TOPIC_DECK.en.length >= 10);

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

    assert.ok(read(pfx + 'tools/ai-watermark-cleaner/index.html').includes('id="wm-cleaner-root"'));
    assert.ok(read(pfx + 'tools/x-bio-studio/index.html').includes('id="bio-studio-root"'));
    assert.ok(read(pfx + 'tools/x-topic-cards/index.html').includes('id="topic-cards-root"'));
  }
});
