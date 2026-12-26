'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseHandle, evaluate, guidedEvidence } = require('../visibility-core');
const now = Date.UTC(2026,11,26,15);
const minute = 60000;
const snowflake = time => String((BigInt(time) - 1288834974657n) << 22n);
const post = age => ({ id:snowflake(now-age*minute), createdAt:now-age*minute });
const first = post(26), second = post(55), fresh = post(4);
const id = post(100).id;
const parentId = post(150).id;
const user = 'example_1';
const base = { handle:user, profile:'public' };
const run = obs => evaluate(user, { ...base, ...obs }, now);
const shown = { ids:[id], complete:false, foldedIds:[], foldedComplete:false };
const absent = { ids:[], complete:true, foldedIds:[], foldedComplete:true };
const folded = { ...absent, foldedIds:[id] };
const sample = (relevance, recency, unrestricted=true) => ({ id, parentId, unrestricted, relevance, recency });
const statuses = report => report.checks.map(c => c.state);

test('The website accepts one public X username or profile URL and discards tracking parameters', () => {
  for (const input of ['  @Example_1 ', '＠EXAMPLE_1', 'example_1', 'x.com/Example_1?lang=en',
    'https://www.x.com/Example_1/','https://mobile.twitter.com/example_1/#bio']) assert.equal(parseHandle(input), user);
  assert.equal(parseHandle('x'), 'x');
  assert.equal(parseHandle('a'.repeat(15)), 'a'.repeat(15));
  for (const input of ['', '@', '@@abc', 'two accounts', 'a'.repeat(16), 'name@gmail.com','<img>', 'https://x.com@bad.test/a',
    'x.com/home','twitter.com/search?q=abc','https://x.com/account/status/123','https://x.com/../a',
    'https://other.example/r/example_1','https://x.com.evil.test/a','https://x.com/%2fadmin']) assert.equal(parseHandle(input), '', input);
});

test('No existing report, score or verdict can substitute for actual observations', () => {
  const blank = run({ score:100, verdict:'clean', completed:4, checks:['clear','clear','clear','clear'] });
  assert.equal(blank.score,null);
  assert.equal(blank.completed,0);
  assert.throws(() => run({handle:'somebody_else'}), /invalid/);
  for (const options of [{profile:'protected'},{profile:'missing'},{profile:'unknown'},{self:true}]) {
    const result = run({ suggestions:[user], posts:[first], search:{ids:[first.id]}, replies:[sample(shown,shown)], ...options });
    assert.ok(result.blocked);
    assert.equal(result.score,null);
  }
});

test('Suggestion membership uses a case-insensitive exact handle, and no response gives no score', () => {
  assert.equal(run({suggestions:['EXAMPLE_1']}).score,100);
  assert.equal(run({suggestions:['example_11']}).score,0);
  assert.equal(run({suggestions:[]}).score,0); // verified nonempty dropdown, filtered for the requested user
  for (const suggestions of [null,undefined,[null],['not a handle']]) assert.equal(run({suggestions}).score,null);
});

test('Only recent distinct original IDs count, and two mature controls plus full coverage are required for a miss', () => {
  const search = {ids:['9999999999999999999'],complete:true};
  for (const posts of [[],[first],[first,first],[first,fresh],[first,post(11000)],[first,post(-1)]]) {
    assert.equal(run({posts,search}).score,null);
  }
  const posts = [first,second];
  assert.equal(run({posts,search:{...search,complete:false}}).score,null);
  assert.equal(run({posts,search}).score,0);
  assert.equal(run({posts,search:{ids:[second.id],complete:false}}).score,100);
  assert.equal(run({posts,search:{ids:[Number(second.id)],complete:true}}).score,null);
});

test('Seeing a reply in the default view confirms visibility even when pagination is incomplete', () => {
  const result = run({replies:[sample(shown,null,null)]});
  assert.deepEqual(statuses(result),['unknown','unknown','clear','clear']);
  assert.equal(result.score,100);
  assert.equal(result.completed,2);
});

test('A hidden reply requires two exhausted views, folded groups and known unrestricted access', () => {
  for (const item of [sample(null,absent),sample(absent,null),sample({...absent,complete:false},absent),
    sample(absent,{...absent,foldedComplete:false}),sample(absent,absent,null),sample(absent,absent,false)]) {
    assert.equal(run({replies:[item]}).score,null);
  }
  const result = run({replies:[sample(absent,absent)]});
  assert.deepEqual(statuses(result),['unknown','unknown','limited','unknown']);
  assert.equal(result.score,0);
});

test('A chronological or folded match never indicates a missing reply, and incomplete ranking stays unknown', () => {
  for (const reply of [sample(absent,shown),sample(folded,shown)]) {
    assert.deepEqual(statuses(run({replies:[reply]})),['unknown','unknown','clear','limited']);
  }
  for (const item of [sample(null,shown),sample({...absent,complete:false},shown),sample(absent,shown,null)]) {
    assert.deepEqual(statuses(run({replies:[item]})),['unknown','unknown','clear','unknown']);
  }
});

test('Scoring excludes unknowns and counts multiple replies only once per check', () => {
  const result = run({suggestions:[user],replies:[sample(shown,shown),{...sample(folded,shown),id,parentId}]});
  assert.equal(result.completed,3);
  assert.equal(result.score,67);
  const secondShown = { ...shown, ids:[first.id] };
  const separate = run({replies:[sample(absent,absent),{...sample(secondShown,secondShown),id:first.id}]});
  assert.equal(separate.checks[2].sampled,2);
  assert.equal(separate.checks[2].flags,1);
  assert.equal(separate.score,50);
});

test('Manual observations use the same ID comparison and reject mismatched authors and future or stale links', () => {
  const link = (id, name=user) => 'https://x.com/' + name + '/status/' + id + '?s=20';
  const values = {independent:true,suggestion:'yes',posts:[link(first.id),link(second.id)].join('\n'),matches:link(first.id),
    reply:link(id),parent:link(parentId,'other'),normal:'folded',latest:'shown',unrestricted:true};
  const report = run(guidedEvidence(user,values,now));
  assert.equal(report.score,75);
  assert.equal(report.checks[1].found,1);
  assert.equal(report.checks[3].reason,'folded');
  for (const changes of [{independent:false},{reply:''},{parent:link(parentId)},{parent:link(first.id,'other')},
    {posts:link(first.id,'different')},{posts:link(post(-1).id)},{posts:link(post(11000).id)},{matches:'https://invalid.example'}]) {
    assert.throws(() => guidedEvidence(user,{...values,...changes},now));
  }
});

test('Public builds use our local engine with cloud acquisition off unless explicitly enabled', () => {
  const render = require('../scripts/visibility');
  const old = process.env.XPILOT_VISIBILITY_API;
  try {
    delete process.env.XPILOT_VISIBILITY_API;
    assert.doesNotMatch(render('zh'), /data-cloud/);
    process.env.XPILOT_VISIBILITY_API = 'https://elsewhere.invalid/check';
    assert.doesNotMatch(render('en'), /data-cloud/);
    process.env.XPILOT_VISIBILITY_API = 'https://visibility.xpilot.one/check';
    assert.match(render('zh'), /data-cloud="true"/);
  } finally {
    if (old == null) delete process.env.XPILOT_VISIBILITY_API;
    else process.env.XPILOT_VISIBILITY_API = old;
  }
  for (const file of ['index.html','en/index.html','privacy.html','en/privacy.html','visibility.js','visibility-core.js','llms.txt']) {
    const text = fs.readFileSync(path.join(__dirname,'..',file),'utf8');
    assert.doesNotMatch(text,/shadowban\s*radar|parseReport|RAPIDAPI_KEY/i);
    if (file.endsWith('index.html')) assert.ok(text.indexOf('/visibility-core.js?') > 0 && text.indexOf('/visibility-core.js?') < text.indexOf('/visibility.js?'));
  }
});
