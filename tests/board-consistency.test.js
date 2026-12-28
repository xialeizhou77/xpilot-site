'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { boardRows, initialFilters, sortFilters, metricValue } = require('../boards');
const { analyzeBoardEntry } = require('../inspector');
const { matchCreatorInSnapshot } = require('../creator-lookup');
const { enrichRankings, parseHomeCreators, selectRising } = require('../scripts/sync-boards');

const post = (id, views) => ({
  title: 'Post ' + id, handle: '@author', url: 'https://x.com/author/status/' + id,
  mediaType: 'photo', views, metric: String(views),
});
const emptyBoards = () => ({ speed: [], views: [], rising: [], small: [], articles: [], overseas: [] });

test('Creator sync extracts daily gains from link contents and counts each handle once', () => {
  const html = '<a href="/account/demo_1/"><b>Sample</b><span class="mr-v">+365</span></a>' +
    '<a href="/account/DEMO_1"><b>Sample</b><span class="mr-v">+365</span></a>';
  assert.deepEqual(parseHomeCreators(html), [{
    title: 'Sample', author: '@demo_1', metric: '+365', gain: 365, url: 'https://x.com/demo_1',
  }]);
});

test('Sorting a multi-board result keeps media and cross-board filters in both directions', () => {
  const first = post('2137399503586275500', 450);
  const second = post('2137399503586275501', 300);
  const other = post('2137399503586275502', 400);
  const video = { ...post('2137399503586275503', 350), mediaType: 'video' };
  const data = { lists: {
    speed: [first, other, second, video, other],
    views: [first, { ...second, url: 'https://x.com/i/web/status/2137399503586275501' }, video],
  } };
  const state = { ...initialFilters, data, active: 'speed', multiOnly: true, mediaFilter: 'photo' };
  assert.deepEqual(boardRows({ ...state, ...sortFilters(state, 'views') }), [first, second]);
  assert.deepEqual(boardRows({ ...state, ...sortFilters(state, 'views', true) }), [second, first]);
  assert.deepEqual(boardRows({ ...state, ...sortFilters(state, 'default') }), [first, second]);
});

test('Board, inspector and creator lookup consistently prefer matched counters to a stale save rate', () => {
  const item = { ...post(1, 509600), bookmarks: 494, bookmarkRate: '0.17%' };
  for (const [row, expected] of [
    [item, '0.10%'],
    [{ ...item, bookmarks: 0 }, '0.00%'],
    [{ ...item, bookmarks: undefined }, '0.17%'],
  ]) {
    const data = { lists: { speed: [row] } };
    assert.equal(metricValue(row, 'bookmark').toFixed(2) + '%', expected);
    assert.equal(analyzeBoardEntry(row, 'speed', data).saveRate.toFixed(2) + '%', expected);
    assert.equal(matchCreatorInSnapshot('author', data).posts[0].bookmarkRate, expected);
  }
});

test('One refresh per status replaces cached counters and reorders the board by final views', async () => {
  const lists = emptyBoards();
  lists.speed = [{ ...post(1, 100), viewsPerHour: 30 }];
  lists.views = [post(2, 130), post(1, 120)];
  lists.rising = [post(1, 90)];
  lists.overseas = [{ ...post(1, 95), title: 'Translated headline' }];
  const cache = new Map([['1', {
    avatar: 'https://pbs.twimg.com/a', thumb: 'https://pbs.twimg.com/t',
    views: 50, likes: 15, bookmarks: 3, bookmarkRate: '6.00%',
  }]]);
  const calls = [];
  await enrichRankings(lists, cache, async url => {
    const id = url.split('/').pop();
    calls.push(id);
    const tweet = id === '1' ? { views: 200, bookmarks: 2, likes: 0 } : { views: 180, bookmarks: 0 };
    return { ok: true, json: async () => ({ tweet }) };
  });
  assert.deepEqual(calls.sort(), ['1', '2']);
  assert.deepEqual(lists.views.map(row => row.metric), ['200', '180']);
  assert.equal(lists.views[1].bookmarkRate, '0.00%');
  for (const row of [lists.speed[0], lists.views[0], lists.rising[0], lists.overseas[0]]) {
    assert.equal(row.views, 200);
    assert.equal(row.bookmarks, 2);
    assert.equal(row.likes, 0);
    assert.equal(row.bookmarkRate, '1.00%');
    assert.equal(row.avatar, cache.get('1').avatar);
  }
  assert.equal(lists.speed[0].metric, '30');
  assert.equal(lists.overseas[0].title, 'Translated headline');
});

test('Failed enrichment retains observed totals without pairing them with stale saved counts', async () => {
  const lists = emptyBoards();
  lists.speed = [{ ...post(1, 900), viewsPerHour: 500 }];
  lists.views = [post(1, 800)];
  const cache = new Map([['1', { views: 10, bookmarks: 1, bookmarkRate: '10.00%' }]]);
  await enrichRankings(lists, cache, async () => { throw Error('offline'); });
  for (const row of [lists.speed[0], lists.views[0]]) {
    assert.equal(row.views, 800);
    assert.equal(row.bookmarks, undefined);
    assert.equal(row.bookmarkRate, undefined);
    assert.equal(row.viewsPerHour, 500);
  }
});

test('Sparse rising boards use only the newest eligible reserves within the same day', () => {
  const make = (id, ageHrs, viewsPerHour) => ({ ...post(id, 150), ageHrs, viewsPerHour });
  const fresh = Array.from({length:18}, (_,i) => make(i, i < 2 ? 5 : 9, 20+i));
  const reserve = Array.from({length:20}, (_,i) => make(i+18, 10.1 + i/10, 1000+i));
  const exclude = [make(80,24.1,5000),make(81,NaN,7000),make(82,-1,90),make(83,1,0)];
  const selected = selectRising([...exclude,...reserve.reverse(),...fresh]);
  assert.equal(selected.length, 30);
  assert.ok(fresh.every(row => selected.some(r=>r.url===row.url)));
  assert.ok(selected.every(row => row.ageHrs <= 11.2));
  assert.ok(selected.every(row => row.metric === String(row.viewsPerHour)));
  assert.equal(selectRising([...fresh,...exclude]).length,18);
  assert.equal(selectRising([...fresh,...reserve.map(row=>({...row,ageHrs:6}))])
    .filter(row=>row.ageHrs>10).length,0);
});
