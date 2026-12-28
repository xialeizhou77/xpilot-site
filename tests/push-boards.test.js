'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pushBoards } = require('../scripts/push-boards');

test('pushBoards skips cleanly without a token', async () => {
  let called = 0;
  const res = await pushBoards({
    token: '',
    fetcher: async () => { called += 1; throw new Error('should not fetch'); },
  });
  assert.deepEqual(res, { skipped: true, reason: 'missing_token' });
  assert.equal(called, 0);
});

test('pushBoards sends validated boards payload with Bearer auth and handles 200 / 409 / errors', async () => {
  let lastReq = null;
  const okRes = await pushBoards({
    token: 'test-token-value',
    apiUrl: 'https://api.xpilot.one/boards/ingest',
    fetcher: async (url, opts) => {
      lastReq = { url, opts };
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: { updatedAt: '2026-12-28T13:39:39.749Z', counts: { speed: 30 } } }),
      };
    },
  });
  assert.equal(okRes.skipped, false);
  assert.equal(okRes.status, 200);
  assert.equal(lastReq.url, 'https://api.xpilot.one/boards/ingest');
  assert.equal(lastReq.opts.method, 'POST');
  assert.equal(lastReq.opts.headers.authorization, 'Bearer test-token-value');
  assert.equal(JSON.parse(lastReq.opts.body).source, 'xbangdan');

  const staleRes = await pushBoards({
    token: 'test-token-value',
    fetcher: async () => ({
      ok: false,
      status: 409,
      json: async () => ({ ok: false, code: 'stale_boards' }),
    }),
  });
  assert.deepEqual(staleRes, { skipped: true, reason: 'stale_boards', status: 409 });

  await assert.rejects(
    () => pushBoards({
      token: 'test-token-value',
      fetcher: async () => ({
        ok: false,
        status: 401,
        json: async () => ({ ok: false, code: 'unauthorized' }),
      }),
    }),
    /Ingest failed HTTP 401: unauthorized/
  );
});
