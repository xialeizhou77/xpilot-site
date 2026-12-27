'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderBoardsHub } = require('../scripts/boards-hub');
const { cleanPayload } = require('../board-source');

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

    assert.ok(html.includes('id="xb-seed-data"'));
    assert.ok(html.includes(data.lists.speed[0].url));
    assert.ok(html.includes(data.lists.creators[0].url));
    assert.ok(html.includes('×'), 'small-account breakout ratio should be rendered');
    if (lang === 'en') {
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

test('Bilingual board tabs have labelled panels and the seed fills the first page in each language', () => {
  const { pageSize } = require('../boards');
  for (const page of [read('index.html'), read('en/index.html')]) {
    const seed = JSON.parse(page.match(/id="xb-seed-data" type="application\/json">([^<]+)<\/script>/)[1]);
    assert.equal(seed.lists.speed.length, pageSize);
    assert.equal(page.split('id="xb-tbody">')[1].split('</tbody>')[0].match(/<tr>/g).length, pageSize);
    assert.equal(page.match(/aria-controls="xb-panel"/g).length, 7);
    assert.equal(page.match(/aria-controls="xb-art-grid"/g).length, 4);
    assert.match(page, /id="xb-panel" role="tabpanel" aria-labelledby="xb-tab-speed"/);
    assert.match(page, /id="xb-filter-menu"/);
    assert.match(page, /id="xb-pages"/);
    assert.ok(page.indexOf('id="xb-creators-rail"') < page.indexOf('class="xb-plugin-card"'));
  }
});

test('Static board previews preserve collection time, source order, language and links without JavaScript', () => {
  const { pageSize } = require('../boards');
  const data = cleanPayload(JSON.parse(read('data/boards.json')));
  for (const lang of ['zh', 'en']) {
    const page = renderBoardsHub(lang, data);
    const prefix = lang === 'zh' ? '' : '/en';
    const table = page.split('id="xb-tbody">')[1].split('</tbody>')[0];
    const urls = [...table.matchAll(/<a class="xb-post-link" href="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
    assert.deepEqual(urls, data.lists.speed.slice(0, pageSize).map(row => row.url));
    assert.ok(page.includes(`<time datetime="${new Date(data.at).toISOString()}">`));
    assert.ok(page.includes(`href="${prefix}/features/x-trend-finder/"`));
    assert.ok(page.includes(`id="xb-full-board" href="${prefix}/boards/speed/"`));
    for (const key of Object.keys(data.lists)) assert.ok(page.includes(`href="${prefix}/boards/${key}/"`));
    assert.doesNotMatch(page, /Loading (?:live|top|featured)|Syncing…/);
    assert.match(page, /<div id="xb-panel"[^>]* data-nosnippet>/);
    assert.match(page, /<div id="xb-art-grid"[^>]* data-nosnippet>/);
    assert.equal(page.match(/<div data-nosnippet><ol id="xb-(?:mini-|creators-rail)/g).length, 4);
    assert.doesNotMatch(page, /<(?:section|h[1-3])[^>]* data-nosnippet>/);
    const seed = JSON.parse(page.match(/id="xb-seed-data" type="application\/json">([^<]+)<\/script>/)[1]);
    assert.deepEqual(cleanPayload(seed), seed);
    assert.equal(seed.at, data.at);
    assert.deepEqual(seed.lists.speed.map(row => row.url), urls);
    if (lang === 'en') assert.doesNotMatch(page, /\p{Script=Han}/u);
  }
});

test('Static rendering shares URL validation with refreshes and escapes both markup and embedded data', () => {
  const data = JSON.parse(read('data/boards.json'));
  const first = { ...data.lists.speed[0], title:'中文标题', metric:'2万', viewsPerHour:20000, views:0,
    author:'示例', handle:'@xp_demo', mediaType:'video', duration:'0:27', thumb:'https://unsafe.invalid/video' };
  const second = { ...data.lists.speed[1], title:'Original </script><script>title</script>', handle:'@author' };
  data.lists.speed = [{ ...first, url:'javascript:alert(1)' }, first, second];
  for (const lang of ['zh', 'en']) {
    const page = renderBoardsHub(lang, data);
    assert.doesNotMatch(page, /unsafe\.invalid|javascript:alert|<\/script><script>title/);
    assert.ok(page.includes('Original &lt;/script&gt;&lt;script&gt;title&lt;/script&gt;'));
    const seed = JSON.parse(page.match(/id="xb-seed-data" type="application\/json">([^<]+)<\/script>/)[1]);
    assert.equal(seed.lists.speed.length, 2);
    assert.equal(seed.lists.speed[1].title, second.title);
    if (lang === 'en') {
      assert.ok(page.includes('Video by @xp_demo · 0:27'));
      assert.ok(page.includes('data-label="Views / hr">20K</td>'));
      assert.ok(page.includes('data-label="Total views">0</td>'));
      assert.doesNotMatch(page, /\p{Script=Han}/u);
    }
  }
  data.lists.speed = [];
  assert.throws(() => renderBoardsHub('en', data), /Invalid or incomplete rankings/);
});

test('Post mix uses every matching result, with separate post and view totals and an unknown format', () => {
  const { distribution, boardRows, initialFilters } = require('../boards');
  const speed = [
    ...Array.from({length:11}, () => ({ title:'topic', mediaType:'photo', views:2 })),
    { title:'topic', mediaType:'video', views:70 }, { title:'topic', views:8 },
    { title:'other', mediaType:'text', views:90 },
  ];
  const rows = boardRows({ ...initialFilters, active:'speed', data:{ lists:{ speed } }, query:'Topic' });
  assert.equal(distribution(rows, 'count').total, 13);
  assert.deepEqual(distribution(rows, 'views'), {
    total:100, parts:[
      { type:'photo', value:22, share:.22 },
      { type:'video', value:70, share:.7 },
      { type:'unknown', value:8, share:.08 },
    ],
  });
  assert.deepEqual(distribution([{ mediaType:'text', views:0 }], 'views').parts, [{type:'text',value:0,share:0}]);
  assert.deepEqual(distribution([], 'count'), {total:0,parts:[]});
});

test('Metric sorting preserves zeroes, puts missing data last in either direction and never treats speed as total views', () => {
  const { boardRows, initialFilters, metricValue } = require('../boards');
  const speed = [
    {title:'incomplete', metric:'9万'}, {title:'posted', views:300, followers:'10', bookmarks:7, viewsPerHour:100},
    {title:'new', views:0, followers:'2', viewsPerHour:0, bookmarkRate:'0%'},
  ];
  const state = { ...initialFilters, active:'speed', data:{lists:{speed}} };
  for (const sortBy of ['views','speed','bookmark','ratio','followers']) {
    assert.deepEqual(boardRows({...state, sortBy}), [speed[1], speed[2], speed[0]]);
    assert.deepEqual(boardRows({...state, sortBy, ascending:true}), [speed[2], speed[1], speed[0]]);
  }
  assert.equal(metricValue({ bookmarks:32, metric:'25' }, 'saves'),32);
  assert.equal(metricValue({ metric:'+1,785' }, 'growth'),1785);
  assert.equal(speed[0].title,'incomplete');
});

test('Home and pricing pages share pass totals and compare equal months without multiplying rounded values', () => {
  const { passes } = require('../scripts/seo-shared');
  for (const [lang, savings] of [['zh', ['¥0.00','¥5.20','¥59.80']], ['en', ['$0.00','$0.98','$8.98']]]) {
    const base = lang === 'en' ? 'en/' : '';
    const home = read(base + 'index.html');
    const pricing = read(base + 'pricing/index.html');
    assert.deepEqual(passes(lang).map(p => p.savings), savings);
    for (const pass of passes(lang)) {
      for (const page of [home, pricing]) {
        assert.ok(page.includes(`<b>${pass.price}</b>`));
        if (pass.months > 1) assert.ok(page.includes(pass.monthly));
      }
      if (pass.months > 1) assert.ok(pricing.includes(pass.savings));
    }
  }
});

test('Search matches multiple terms across the post and handle, including full-width input', () => {
  const { initialFilters, boardRows } = require('../boards');
  const item = { title:'AI tools', handle:'@Example' };
  const data = { lists:{ speed:[item, { title:'AI' }, { handle:'@Example' }] } };
  assert.deepEqual(boardRows({ ...initialFilters, active:'speed', data, query:'＠EXAMPLE　ＡＩ ' }), [item]);
});
