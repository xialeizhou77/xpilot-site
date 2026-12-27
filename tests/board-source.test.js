'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanPayload, load } = require('../board-source');
const data = require('../data/boards.json');

const urls = { apiUrl: 'api', snapshotUrl: 'snapshot' };
const reply = json => ({ ok: true, json: async () => json });
const live = payload => reply({ ok: true, data: payload });
const dated = delta => ({ ...data, at: data.at + delta });

test('a validated preview survives both requests failing without changing its collection time', async () => {
  const current = cleanPayload({
    at: data.at,
    lists: Object.fromEntries(Object.entries(data.lists).map(([key, rows]) => [key, rows.slice(0, 2)])),
  });
  const result = await load({ ...urls, current, fetcher: async () => { throw new Error('offline'); } });
  assert.equal(result.source, 'cached');
  assert.equal(result.data, current);
  assert.equal(result.data.at, data.at);
  assert.equal(result.data.lists.speed.length, 2);
});

test('the shared validator normalizes URLs and strips untrusted image links before serialization', () => {
  const row = { title: 'Post', metric: '0', url: 'https://x.com/name/status/123?q=中文',
    thumb: 'https://user@pbs.twimg.com/image', avatar: 'https://pbs.twimg.com/avatar.png' };
  const speed = [null, { ...row, url: 'https://x.com:444/test' }, { ...row, url: 'http://x.com/' }, row];
  const result = cleanPayload({ ...data, lists: { ...data.lists, speed } });
  assert.deepEqual(result.lists.speed, [{
    title: row.title, metric: row.metric, url: new URL(row.url).href, avatar: row.avatar,
  }]);
});

test('both requests start together and a same-time full snapshot replaces the partial seed while waiting', async () => {
  const seed = { at: data.at, lists: { speed: data.lists.speed.slice(0, 10) } };
  const calls = [];
  let finish;
  const api = new Promise(resolve => { finish = resolve; });
  const painted = [];
  const result = load({
    ...urls, current: seed,
    fetcher: url => {
      calls.push(url);
      return url === 'api' ? api : reply(data);
    },
    onSnapshot: payload => painted.push(payload),
  });
  assert.deepEqual(calls, ['api', 'snapshot']);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(painted, [data]);
  finish(live(dated(1)));
  assert.deepEqual(await result, { data: dated(1), source: 'live' });
});

test('the newest data wins regardless of response order and the API wins ties', async () => {
  for (const [liveTime, snapshotTime, source] of [[0, 0, 'live'], [2, 1, 'live'], [1, 2, 'snapshot']]) {
    const result = await load({
      ...urls,
      fetcher: async url => {
        if (url === 'api') return live(dated(liveTime));
        await new Promise(resolve => setImmediate(resolve));
        return reply(dated(snapshotTime));
      },
      onSnapshot: () => assert.fail('should not flash a snapshot when API is already loaded'),
    });
    assert.equal(result.source, source);
    assert.equal(result.data.at, data.at + Math.max(liveTime, snapshotTime));
  }
  const result = await load({
    ...urls, current: data,
    fetcher: url => url === 'api' ? live(dated(-2)) : reply(dated(-1)),
    onSnapshot: () => assert.fail('never downgrade to older snapshots'),
  });
  assert.equal(result.data, data);
  assert.equal(result.source, 'cached');
});

test('manual refresh keeps the last loaded rankings when the API is down', async () => {
  const calls = [];
  const result = await load({
    ...urls, current: data, refresh: true,
    fetcher: url => { calls.push(url); throw new Error('offline'); },
  });
  assert.deepEqual(calls, ['api']);
  assert.equal(result.data, data);
  assert.equal(result.source, 'cached');
});

test('bad API envelopes, missing boards and invalid metrics never replace the snapshot', async () => {
  const row = data.lists.speed[0];
  const invalid = [null, { ...row, url: 'https://x.com.attacker.invalid/' },
    { ...row, url: 'https://user@x.com/test' }, { ...row, title: {} }, { ...row, metric: -1 }];
  for (const response of [
    { ok: false }, reply({ ok: false, data }), live({ ...data, at: Infinity }),
    live({ at: data.at, lists: {} }), live({ ...data, lists: { ...data.lists, speed: invalid } }),
  ]) {
    const result = await load({ ...urls, fetcher: url => url === 'api' ? response : reply(data) });
    assert.equal(result.source, 'snapshot');
    assert.deepEqual(result.data, data);
  }
});

test('optional broken enrichment or media cannot break an otherwise usable board', async () => {
  const row = { title: 'Example', metric: '1.1万', url: 'https://x.com/test/status/123' };
  const speed = [null, { ...row, avatar: 'https://bad.example/', thumb: 'javascript:void(0)',
    views: -1, author: {}, bookmarks: Infinity, bookmarkRate: 'NaN%' }];
  const payload = { ...data, lists: { ...data.lists, speed } };
  const result = await load({ ...urls, fetcher: url => url === 'api' ? live(payload) : reply(null) });
  assert.equal(result.source, 'live');
  assert.deepEqual(result.data.lists.speed, [row]);
});

test('a stalled API and broken snapshot yield a retryable failure without a seed', async () => {
  const result = await load({
    ...urls, timeoutMs: 10, refresh: true,
    fetcher: (url, { signal }) => {
      if (url === 'snapshot') return { ok: true, json: () => JSON.parse('{') };
      return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    },
  });
  assert.deepEqual(result, { source: 'error', data: null });
});
