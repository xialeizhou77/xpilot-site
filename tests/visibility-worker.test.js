'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const worker = import('../services/visibility/worker.mjs');

const endpoint = 'https://visibility.xpilot.one/check';
const origin = 'https://xpilot.one';
const host = 'x-twitter-scraper-api2.p.rapidapi.com';
const key = 'test-fixture-only';
const t0 = Date.UTC(2026, 11, 27);
const success = data => Response.json({ success: true, data });
const publicProfile = handle => ({ handle, profile: 'public', suggestions: null, posts: null, search: null, replies: null });

async function fixture(t, options = {}) {
  const { createWorker } = await worker;
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(require.resolve('../services/visibility/schema.sql'), 'utf8'));
  const env = {
    SOURCE: 'rapidapi', RAPIDAPI_KEY: key, DAILY_REQUEST_LIMIT: '100', IP_CHECK_LIMIT: '5',
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        let args = [];
        return {
          bind(...values) { args = values; return this; },
          run() {
            if (/^SELECT/i.test(sql.trim())) return { results: stmt.all(...args) };
            return { meta: { changes: stmt.run(...args).changes } };
          },
        };
      },
      async batch(statements) {
        db.exec('BEGIN');
        try {
          const rows = statements.map(s => s.run());
          db.exec('COMMIT');
          return rows;
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      },
    },
  };
  let time = t0;
  const calls = [];
  const make = () => createWorker({
    now: () => time,
    ...options,
    upstream: async (href, init) => {
      assert.equal(typeof href, 'string');
      const url = new URL(href);
      calls.push({ url, init });
      if (options.upstream) return options.upstream(url, init);
      return success({ id: '123', username: url.searchParams.get('username'), protected: true });
    },
  });
  const service = make();
  function run(handle = 'Example', changes = {}, instance = service) {
    const method = changes.method || 'POST';
    const headers = { origin, 'cf-connecting-ip': '192.0.2.1', 'content-type': 'application/json', ...changes.headers };
    const body = method === 'POST' ? (changes.body ?? JSON.stringify({ handle })) : undefined;
    return instance.fetch(new Request(changes.url || endpoint, { headers, method, body }), env);
  }
  return { env, db, service, run, make, calls, advance(ms) { time += ms; } };
}

async function expectError(result, status, error) {
  const response = await result;
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { ok: false, error });
}

test('Only the two website origins may POST one small handle, and the upstream is disabled by default', async t => {
  const { run, calls, env } = await fixture(t);
  for (const value of [origin, 'http://127.0.0.1:8141']) {
    const res = await run('a', { method: 'OPTIONS', headers: { origin: value } });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), value);
    assert.equal(res.headers.get('access-control-allow-methods'), 'POST');
    assert.equal(res.headers.get('access-control-allow-credentials'), null);
  }
  for (const bad of ['', 'null', 'https://xpilot.one.example.com', 'https://www.xpilot.one', 'http://localhost:8141']) {
    const res = await run('a', { headers: { origin: bad } });
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    await expectError(res, 403, 'invalid');
  }
  for (const bad of ['@abc', '../abc', '', 'a'.repeat(16), 'a b', '中文', 42, null]) {
    await expectError(run(bad), 400, 'invalid');
  }
  for (const body of ['null', '{', '{"handle":"x","path":"/x/user/info"}', ' '.repeat(256) + '{"handle":"x"}']) {
    await expectError(run('x', { body }), 400, 'invalid');
  }
  await expectError(run('x', { headers: { 'content-type': 'text/plain' } }), 400, 'invalid');
  await expectError(run('x', { method: 'GET' }), 405, 'invalid');
  await expectError(run('x', { url: endpoint + '?handle=x' }), 404, 'invalid');
  for (const value of [undefined, '0', '-1', '1.5', 'unlimited']) {
    env.DAILY_REQUEST_LIMIT = value;
    await expectError(run(), 503, 'unconfigured');
  }
  env.DAILY_REQUEST_LIMIT = '20';
  delete env.RAPIDAPI_KEY;
  await expectError(run(), 503, 'unconfigured');
  assert.equal(calls.length, 0);
});

test('Real source adapter uses a fixed host and server-only key, charges once per attempted upstream and honors 404', async t => {
  const { run, calls, db } = await fixture(t, {
    upstream: url => {
      switch (url.searchParams.get('username')) {
        case 'example': return success({ id: '43', username: 'Example', protected: true });
        case 'gone': return new Response(key, { status: 404 });
        case 'busy': return new Response(key, { status: 429 });
        case 'denied': return new Response(key, { status: 403 });
        default: return Response.json({ success: false, data: { username: 'no', protected: true, id: '41' }, error: key });
      }
    },
  });
  const res = await run('Example', { headers: { authorization: 'private', cookie: 'private' } });
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('access-control-allow-origin'), origin);
  assert.deepEqual(await res.json(), { ok: true, at: t0, evidence: { ...publicProfile('example'), profile: 'protected' } });
  assert.equal(calls[0].url.href, 'https://' + host + '/x/user/info?username=example');
  assert.deepEqual(calls[0].init.headers, { 'x-rapidapi-key': key, 'x-rapidapi-host': host });
  assert.equal(calls[0].init.redirect, 'manual');
  assert.equal((await (await run('gone')).json()).evidence.profile, 'missing');
  await expectError(run('busy'), 429, 'rate');
  await expectError(run('denied'), 502, 'unavailable');
  await expectError(run('no'), 502, 'unavailable');
  assert.equal(calls.length, 5);
  assert.equal(db.prepare("SELECT hits FROM visibility_limits WHERE bucket LIKE 'day:%'").get().hits, 5);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM visibility_cache').get().n, 2);
});

test('Only relevant IDs and observations survive both output and cache. Hits expire in ten minutes without extending freshness', async t => {
  const reply = { ids: ['123', '456'], complete: true, foldedIds: ['789'], foldedComplete: true, extra: key };
  const { run, db, calls, advance, service, env } = await fixture(t, {
    async collect(handle, get) {
      await get('/x/user/info', { username: handle });
      return {
        ...publicProfile(handle), secret: key, suggestions: [handle, 'unrelated'],
        posts: [{ id: '123', createdAt: t0, text: key }], search: { ids: ['123', '888'], complete: false },
        replies: [{ id: '456', parentId: '222', unrestricted: null, text: key, relevance: reply,
          recency: { ...reply, ids: [], foldedIds: ['456', '789'] } }],
      };
    },
  });
  const clean = {
    handle: 'example', profile: 'public', suggestions: ['example'], posts: [{ id: '123', createdAt: t0 }],
    search: { ids: ['123'], complete: false },
    replies: [{ id: '456', parentId: '222', unrestricted: null,
      relevance: { ids: ['456'], foldedIds: [], complete: true, foldedComplete: true },
      recency: { ids: [], foldedIds: ['456'], complete: true, foldedComplete: true } }],
  };
  assert.deepEqual(await (await run()).json(), { ok: true, evidence: clean, at: t0 });
  assert.deepEqual(JSON.parse(db.prepare('SELECT evidence FROM visibility_cache').get().evidence), clean);
  advance(599_999);
  assert.deepEqual(await (await run('EXAMPLE')).json(), { ok: true, evidence: clean, at: t0 });
  assert.equal(calls.length, 1);
  advance(1);
  assert.equal((await (await run()).json()).at, t0 + 600_000);
  assert.equal(calls.length, 2);
  advance(86_400_000);
  await service.scheduled({}, env);
  for (const table of ['visibility_limits', 'visibility_cache', 'visibility_locks']) {
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n, 0);
  }
});

test('Daily cap is atomic across Worker instances and resets at UTC midnight. Per-IP quota includes cache hits', async t => {
  const { run, make, env, calls, advance } = await fixture(t);
  env.DAILY_REQUEST_LIMIT = '2';
  const results = await Promise.all(['a', 'b', 'c'].map(name => run(name, {}, make())));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 200, 429]);
  assert.equal(calls.length, 2);
  const cached = (await results.find(r => r.status === 200).json()).evidence.handle;
  assert.equal((await run(cached)).status, 200);
  assert.equal((await run(cached)).status, 200);
  await expectError(run(cached), 429, 'rate');
  assert.equal((await run(cached, { headers: { 'cf-connecting-ip': '192.0.2.2' } })).status, 200);
  advance(600_000);
  await expectError(run(cached), 429, 'rate');
  advance(86_400_000 - 600_000);
  assert.equal((await run(cached)).status, 200);
  assert.equal(calls.length, 3);
});

test('Cold instances share per-handle locks, and only three distinct lookups may run together', async t => {
  const first = Promise.withResolvers(), ready = Promise.withResolvers(), unlock = Promise.withResolvers();
  let started = 0;
  const { run, make, calls, db } = await fixture(t, {
    async upstream(url) {
      first.resolve();
      if (++started === 3) ready.resolve();
      await unlock.promise;
      return success({ id: '52', username: url.searchParams.get('username'), protected: true });
    },
  });
  const pending = [run('a', {}, make())];
  await first.promise;
  try {
    await expectError(run('A', {}, make()), 429, 'rate');
    pending.push(run('b', {}, make()), run('c', {}, make()));
    await ready.promise;
    await expectError(run('d', {}, make()), 429, 'rate');
    assert.equal(calls.length, 3);
  } finally {
    unlock.resolve();
    for (const res of await Promise.all(pending)) assert.equal(res.status, 200);
  }
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM visibility_locks').get().n, 0);
});

test('Per-check cap, fixed paths and deadline bound work even if a collector misbehaves', async t => {
  const excessive = await fixture(t, {
    async collect(handle, get) {
      await Promise.allSettled(Array.from({ length: 20 }, () => get('/x/user/info', { username: handle })));
      return publicProfile(handle);
    },
  });
  await expectError(excessive.run(), 429, 'rate');
  assert.equal(excessive.calls.length, 12);
  const invalid = await fixture(t, { collect: (_, get) => get('https://example.invalid/x/user/info') });
  await expectError(invalid.run(), 502, 'unavailable');
  assert.equal(invalid.calls.length, 0);
  // Start the deadline check after the simulated network request has a listener.
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const started = Promise.withResolvers();
  const slow = await fixture(t, {
    timeoutMs: 50,
    upstream: (_, { signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(Error(key)));
      started.resolve();
    }),
  });
  const pending = slow.run();
  await started.promise;
  t.mock.timers.tick(49);
  assert.equal(slow.calls[0].init.signal.aborted, false);
  t.mock.timers.tick(1);
  await expectError(pending, 504, 'unavailable');
  assert.equal(slow.calls[0].init.signal.aborted, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(slow.db.prepare('SELECT COUNT(*) AS n FROM visibility_cache').get().n, 0);
});

test('Public handle checks send no key, cookies or visitor data and cache only verified IDs', async t => {
  const author = {id:'4455', screen_name:'Example', protected:false, email:'nope'};
  const id='2136621727430123817';
  const post = {id, author, replying_to:null, text:'test private',created_timestamp:Math.floor(t0/1000)-3600};
  const { run, env, calls } = await fixture(t, { upstream: async url => {
    if (url.pathname === '/2/profile/example') return Response.json({code:200, user:author});
    if (url.pathname === '/2/profile/id:4455/statuses') return Response.json({code:200, results:[post]});
    if (url.pathname === '/2/status/'+id) return Response.json({code:200, status:post});
    return new Response(null,{status:404});
  }});
  env.SOURCE='fxembed';
  delete env.RAPIDAPI_KEY;
  const res = await (await run('ExAmPlE',{headers:{cookie:'user',authorization:'secret'}})).json();
  assert.equal(res.ok,true);
  assert.deepEqual(res.evidence.postConfirmed,[id]);
  assert.equal(res.evidence.profileConfirmed,true);
  assert.equal(res.evidence.source,'fxembed');
  assert.doesNotMatch(JSON.stringify(res),/4455|nope|private|secret/);
  assert.deepEqual(await (await run('example')).json(),res);
  assert.equal(calls.length,3);
  for (const {url,init} of calls) {
    assert.equal(url.origin,'https://api.fxtwitter.com');
    assert.deepEqual(init.headers,{Accept:'application/json','User-Agent':'XPilot/1.0 (+https://xpilot.one/)'});
  }
  await expectError(run('no_data'),502,'unavailable');
});

test('Changing source names cannot enable a paid provider implicitly', async t => {
  const {run,env,calls}=await fixture(t);
  for(const source of [undefined,'','fx','rapid']) {
    env.SOURCE=source;
    await expectError(run(),503,'unconfigured');
  }
  assert.equal(calls.length,0);
});

test('Workers uses the supported manual mode and never follows an upstream redirect', async t => {
  const {run,env,calls}=await fixture(t,{upstream:async (_, init)=>{
    if(init.redirect !== 'manual') throw TypeError('unsupported redirect mode');
    return Response.redirect('https://example.invalid/elsewhere',302);
  }});
  env.SOURCE='fxembed';
  await expectError(run('example'),502,'unavailable');
  assert.ok(calls.length>0);
  for (const {url,init} of calls) {
    assert.equal(url.origin,'https://api.fxtwitter.com');
    assert.equal(init.redirect,'manual');
  }
});
