'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const now = Date.parse('2026-12-27T00:00:00Z');
const user = {id:'111222333444555666', screen_name:'Test_Handle', protected:false};
const other = {id:'123456789', screen_name:'other_person', protected:false};
const id = n => String(2100000000000000000n + BigInt(n));
const post = (n, author = user, patch = {}) => ({
  id:id(n), author, text:'fixture text', created_timestamp:now / 1000 - 900,
  replying_to:null, reposted_by:null, ...patch,
});
const response = (n, target, patch = {}) => post(n,user,{
  replying_to:{status:target.id, screen_name:target.author.screen_name}, ...patch,
});
const path = '/profile/test_handle';
const timeline = '/profile/id:' + user.id + '/statuses';
const status = n => '/status/' + id(n);
const thread = n => '/conversation/' + id(n);

async function run(rows, routes = {}, handle = 'TEST_HANDLE') {
  const {collectPublic} = await import('../services/visibility/public-source.mjs');
  const calls = [];
  const api = {
    [path]:{user}, [timeline]:{results:rows}, ...routes,
  };
  let active = 0, peak = 0;
  const out = await collectPublic(handle, async (url,params) => {
    calls.push({url,params});
    peak = Math.max(peak, ++active);
    await Promise.resolve();
    --active;
    const value = api[url];
    if (typeof value === 'function') return value(params);
    if (value instanceof Error || value == null) throw Error('upstream unavailable');
    return {code:200, ...value};
  }, now);
  assert.ok(calls.length <= 12 && peak <= 6);
  assert.doesNotMatch(JSON.stringify(out), /fixture text|other_person|upstream unavailable|111222333444555666/i);
  assert.equal(out.suggestions,null);
  assert.equal(out.search,null);
  return {out,calls};
}

test('Public sampler validates the exact handle, profile ID and protection before fetching posts', async () => {
  assert.equal((await run([],{},'bad/handle')).calls.length,0);
  for (const patch of [{id:123}, {id:'../../'}, {screen_name:'other'}, {protected:null}, {protected:true}]) {
    const {calls,out} = await run([], {[path]:{user:{...user,...patch}}});
    assert.equal(calls.length,1);
    assert.equal(out.profile,patch.protected === true ? 'protected' : 'unknown');
    assert.equal(out.profileConfirmed,false);
    assert.equal(out.posts,null);
  }
  const {out} = await run([], {[path]:{code:404,user}});
  assert.equal(out.profile,'unknown');
});

test('Numeric profile timeline rejects either a mismatched author ID or a mismatched handle', async () => {
  const {calls,out} = await run([post(1,{...user,id:other.id}), post(2,{...user,screen_name:other.screen_name})]);
  assert.deepEqual(calls,[{url:path,params:{about_account:'true'}},{url:timeline,params:{with_replies:'true',count:20}}]);
  assert.equal(out.profileConfirmed,true);
  assert.equal(out.posts,null);
  assert.equal(out.replies,null);
});

test('A public original is only confirmed by a matching permalink, never a quote, another author or a repost', async () => {
  const {out} = await run([post(1), post(1), post(2), post(3), post(4,other), post(5,user,{reposted_by:other}),
    post(6,user,{created_timestamp:now/1000+120}),post(7,user,{created_timestamp:now/1000-700000}),
    response(8,post(1)), post(9,user,{text:'RT @example: no'})], {
    [status(1)]: {status:post(1)}, [status(2)]:{status:post(2,other)}, [status(3)]:{status:post(30)},
  });
  assert.deepEqual(out.posts.map(p=>p.id),[id(1),id(2),id(3)]);
  assert.equal(out.sampledAt,now-900000);
  assert.deepEqual(out.postConfirmed,[id(1)]);
  assert.deepEqual(out.replies,[]);
});

test('Direct reply and two conversation orders are independent, no order proves absence or default relevance', async () => {
  const parent = post(1,other), reply = response(2,parent);
  const {out} = await run([parent,reply], {
    [status(2)]:{status:reply},
    [thread(1)]:({ranking_mode}) => ({code:200,status:parent,cursor:{bottom:null},
      replies:ranking_mode === 'recency' ? [reply] : []}),
  });
  const [sample] = out.replies;
  assert.equal(sample.direct,true);
  assert.equal(sample.unrestricted,null);
  assert.equal(sample.relevance,null);
  assert.deepEqual(sample.recency,{ids:[reply.id],complete:false,foldedIds:[],foldedComplete:false});
  assert.deepEqual(sample.likes,{ids:[],complete:false,foldedIds:[],foldedComplete:false});
});

test('Conversation samples reject wrong parents and wrong authors even if the target ID appears', async () => {
  const parent = post(1,other), reply = response(2,parent);
  const {out} = await run([parent,reply], {
    [status(2)]:{status:response(2,post(7,other))},
    [thread(1)]:({ranking_mode}) => ({code:200,status:ranking_mode === 'likes' ? parent : post(7,other),
      replies:[{...reply,author:other},response(2,post(8,other))]}),
  });
  assert.equal(out.replies[0].direct,false);
  assert.equal(out.replies[0].recency,null);
  assert.deepEqual(out.replies[0].likes.ids,[]);
});

test('Public provider failures leave unknowns and never fabricate a missing account', async () => {
  const {out} = await run([], {[timeline]:new Error()});
  assert.equal(out.profileConfirmed,true);
  assert.equal(out.posts,null);
  assert.equal(out.replies,null);
  const failed = await run([], {[path]:new Error()});
  assert.equal(failed.out.profile,'unknown');
  assert.equal(failed.out.profileConfirmed,false);
});

test('A large mixed timeline stays within the request budget and samples distinct parents', async () => {
  const rows = [];
  for (let i=1;i<=15;i++) {
    const parent = post(i,other,{replies:i});
    rows.push(parent, response(i+100,parent), response(i+200,parent),post(i+300));
  }
  const {out,calls} = await run(rows);
  assert.equal(calls.length,12);
  assert.deepEqual(out.replies.map(r=>r.parentId),[id(1),id(2),id(3)]);
  assert.ok(out.replies.every(r => !r.direct && !r.likes && !r.recency));
  assert.deepEqual(out.postConfirmed,[]);
  const fallback = await run(rows, {[path]:params=>params.about_account ? {code:404} : {code:200,user}});
  assert.equal(fallback.out.profileConfirmed,true);
  assert.ok(fallback.out.replies.length >= 1);
});

test('A matching reply on the second page counts in its own order only, even with repeated cursors', async () => {
  const parent = post(1,other), reply = response(2,parent);
  const {out,calls} = await run([parent,reply], {
    [status(2)]:{status:reply},
    [thread(1)]:({ranking_mode,cursor}) => ({
      code:200,status:parent,cursor:{bottom:'next ' + ranking_mode},
      replies:cursor === 'next recency' ? [reply] : [],
    }),
  });
  const [sample] = out.replies;
  assert.deepEqual(sample.recency.ids,[reply.id]);
  assert.deepEqual(sample.likes.ids,[]);
  assert.equal(sample.likes.complete,false);
  assert.equal(calls.filter(c=>c.params.cursor).length,2);
});

test('When every thread has more pages, reserve an original and prefer recency within 12 GETs', async () => {
  const rows = [post(100)], routes = {[status(100)]:{status:post(100)}};
  for (let n = 1; n <= 3; ++n) {
    const parent = post(n,other,{replies:n}), reply = response(n+10,parent);
    rows.push(parent,reply);
    routes[status(n+10)] = {status:reply};
    routes[thread(n)] = ({cursor}) => ({
      code:200,status:cursor ? post(80,other) : parent,
      cursor:{bottom:'next'}, replies:cursor ? [reply] : [],
    });
  }
  const {out,calls} = await run(rows,routes);
  assert.equal(calls.length,12);
  assert.equal(calls.filter(c=>c.params.cursor && c.params.ranking_mode==='recency').length,2);
  assert.deepEqual(out.postConfirmed,[id(100)]);
  assert.equal(out.replies.length,2);
  assert.ok(out.replies.every(r=>r.direct && !r.recency.ids.length && !r.likes.ids.length));
});

test('The numeric timeline is retried once on a transient error but never after rate limiting', async () => {
  let tries = 0;
  const {out,calls} = await run([], {
    [timeline]:()=> ++tries === 1 ? {code:500} : {code:200,results:[post(1)]},
    [status(1)]:{status:post(1)},
  });
  assert.equal(calls.filter(c => c.url === timeline).length,2);
  assert.deepEqual(out.postConfirmed,[id(1)]);
  assert.equal((await run([], {[timeline]:{code:429}})).calls.length,2);
  assert.equal((await run([], {[path]:{code:429}})).calls.length,1);
});
