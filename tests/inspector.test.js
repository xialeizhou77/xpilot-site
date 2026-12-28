'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeBoardEntry, breakoutOrBookmarks } = require('../inspector.js');

test('Following a rank on this report closes the inspector without interfering with new tabs', () => {
  const pathname = '/en/boards/speed/';
  let onRank, closes = 0;
  const dialog = {
    setAttribute() {}, addEventListener() {}, close() { closes++; },
    querySelector(selector) {
      return { addEventListener(event, fn) {
        if (selector === '#xp-insp-cross' && event === 'click') onRank = fn;
      } };
    },
  };
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../inspector'), 'utf8'), {
    document:{ documentElement:{lang:'en'}, createElement:() => dialog },
    location:{ pathname }, HTMLDialogElement:{prototype:{closedBy:'any'}},
  });
  const target = { closest:() => ({pathname}) };
  onRank({target, metaKey:true});
  onRank({target, ctrlKey:true});
  onRank({target:{ closest:() => ({pathname:'/en/boards/views/'}) }});
  assert.equal(closes, 0);
  onRank({target});
  assert.equal(closes, 1);
});

test('Inspector always pairs the fallback bookmark count with its own label', () => {
  const metric = (row, zh = true, board = 'speed') =>
    breakoutOrBookmarks(analyzeBoardEntry(row, board, null, zh), zh);
  const post = { views: 5000, bookmarks: 35 };
  assert.deepEqual(metric(post), ['收藏总数', '35']);
  assert.deepEqual(metric({ ...post, followers: '0' }, false), ['Bookmarks', '35']);
  assert.deepEqual(metric({ ...post, bookmarks: 0 }), ['收藏总数', '0']);
  assert.deepEqual(metric({ followers: '42', views: null }), ['收藏总数', '—']);
  assert.deepEqual(metric({ ...post, followers: '500' }, false), ['Breakout ratio', '10.0×']);
  assert.deepEqual(metric({ ...post, followers: '500' }, true, 'articles'), ['收藏总数', '35']);
});

test('analyzeBoardEntry detects cross-board ranks, calculates board median multiple and breakout ratio', () => {
  const sample = {
    title: 'Viral AI workflow breakdown',
    excerpt: 'Full excerpt text for testing.',
    url: 'https://x.com/alice_dev/status/2136592825383027082',
    author: 'Alice',
    handle: '@alice_dev',
    followers: '500',
    views: 50000,
    viewsPerHour: 12000,
    bookmarks: 250,
    bookmarkRate: '0.50%',
    mediaType: 'video',
    duration: '1:30',
    thumb: 'https://pbs.twimg.com/media/demo.jpg',
    avatar: 'https://pbs.twimg.com/profile_images/demo.jpg',
    createdAt: 1798270010712,
  };
  const allData = {
    lists: {
      speed: [
        sample,
        { url: 'https://x.com/bob/status/111', viewsPerHour: 4000 },
        { url: 'https://x.com/carol/status/222', viewsPerHour: 2000 },
      ],
      views: [
        { url: 'https://x.com/bob/status/111', views: 90000 },
        sample,
      ],
      small: [],
      rising: [],
      overseas: [],
      articles: [],
      creators: [],
    },
  };

  const zhRes = analyzeBoardEntry(sample, 'speed', allData, true);
  assert.equal(zhRes.id, 'post-2136592825383027082');
  assert.equal(zhRes.statusId, '2136592825383027082');
  assert.equal(zhRes.handle, '@alice_dev');
  assert.equal(zhRes.breakoutRatio, 100);
  assert.equal(zhRes.saveRate, 0.5);
  assert.equal(zhRes.boardMedian, 4000);
  assert.equal(zhRes.vsMedianMultiple, 3);
  assert.deepEqual(zhRes.crossBoards, [
    { key: 'speed', label: '24h 飙升榜', rank: 1 },
    { key: 'views', label: '24h 曝光榜', rank: 2 },
  ]);

  const enRes = analyzeBoardEntry(sample, 'speed', allData, false);
  assert.equal(enRes.boardLabel, 'Trending 24h');
  assert.equal(enRes.crossBoards[0].label, 'Trending 24h');
  assert.equal(enRes.crossBoards[1].label, 'Most viewed 24h');
});

test('analyzeBoardEntry sanitizes untrusted URLs and image origins', () => {
  const unsafe = {
    title: 'Untrusted test',
    url: 'javascript:alert(1)',
    thumb: 'https://evil.example.com/pic.jpg',
    avatar: 'http://pbs.twimg.com/avatar.jpg',
    duration: 'bad-dur',
  };
  const res = analyzeBoardEntry(unsafe, 'speed', null, true);
  assert.equal(res.url, 'https://x.com/');
  assert.equal(res.thumb, '');
  assert.equal(res.avatar, '');
  assert.equal(res.duration, '');
});
