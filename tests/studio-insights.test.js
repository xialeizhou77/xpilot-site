'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { fromBoards, fromConnection, inPeriod, ratio, summarize, groupHours, exportCsv } = require('../studio-insights');

test('Ranked posts are counted once by exact status ID, with the largest reported view count', () => {
  const sample = { url:'https://x.com/one/status/2136592825383027082', views:125, likes:12, title:'One' };
  const next = { ...sample, url:'https://x.com/one/status/2136592825383027083', views:226 };
  const report = fromBoards({ at:123, lists:{
    speed:[sample, next, {url:'https://x.com/two/status/77', title:'Missing views'}],
    articles:[{...sample, views:130, url:'https://x.com/two/status/2136592825383027082?ref=share'}],
    creators:[{...sample, url:'https://x.com/friend/status/333'}],
  } });
  assert.equal(report.at, 123);
  assert.deepEqual(report.rows.map(r => r.views), [130,226]);
  assert.equal(report.rows[0].url, 'https://x.com/two/status/2136592825383027082');
  const filtered = fromBoards({ at:123, source:'snapshot', filtered:true, lists:{ speed:[next] } });
  assert.equal(filtered.filtered, true);
  assert.equal(filtered.source, 'snapshot');
  assert.deepEqual(filtered.rows.map(r => r.views), [226]);
});

const at = Date.UTC(2026, 11, 26, 14);
const day = 86400000;
const first = {id:'2136592825383027082', title:'Example', time:at-day, handle:'alice', views:500,
  likes:42, bookmarks:8, replies:6, reposts:2, url:'https://x.com/alice/status/2136592825383027082?ref=private'};
const next = {...first, id:'2136592825383027083', title:'Second', time:at-7*day, url:undefined, views:null};

test('Connected reports preserve exact IDs, strip query parameters, and never display an unrelated account', () => {
  const other = {...next, handle:'bob'};
  const answer = {handle:'ALICE', at, cached:true, rows:[first,first,other,next]};
  const report = fromConnection(answer, {kind:'self'});
  assert.equal(report.handle, '@ALICE');
  assert.equal(report.partial, true);
  assert.equal(report.cached, true);
  assert.deepEqual(report.rows.map(r => r.id), [first.id,next.id]);
  assert.equal(report.rows[0].url, 'https://x.com/alice/status/' + first.id);
  assert.equal(report.rows[1].views, null);
  assert.equal(fromConnection({...answer, rows:[other]}, {kind:'self'}), null);
  assert.equal(fromConnection(answer, {kind:'author',handle:'other'}), null);
  assert.equal(fromConnection({rows:[]}, {kind:'self'}), null);
});

test('Post analysis requires the requested post ID and does not turn hidden metrics into zeros', () => {
  const target = {kind:'post',id:next.id};
  const report = fromConnection({handle:'alice', at, rows:[first,next]}, target);
  assert.equal(report.rows.length,1);
  assert.equal(report.kind,'post');
  assert.equal(report.rows[0].id,next.id);
  assert.equal(report.rows[0].replies,6);
  assert.equal(report.rows[0].reposts,2);
  assert.equal(fromConnection({handle:'alice', at, rows:[first]},target),null);
  assert.equal(fromConnection({handle:'alice', at, rows:[{...next,url:first.url}]},target),null);
  assert.equal(ratio(42,null), null);
  assert.equal(ratio(42,0), null);
  assert.equal(ratio(0,100), 0);
  assert.equal(ratio(null,100), null);
  assert.equal(ratio(5,100), 0.05);
});

test('Time ranges use the actual fetch time and omit future and undated posts', () => {
  const rows = [first, next, {time:at-7*day-1}, {time:at-90*day}, {time:at+1}, {time:null}];
  assert.deepEqual(inPeriod(rows,7,at), [first,next]);
  assert.equal(inPeriod(rows,30,at).length, 3);
  assert.equal(inPeriod(rows,90,at).length, 4);
  assert.deepEqual(inPeriod(rows,NaN,at),rows);
});

test('Unknown views stay out of every denominator and median while true zeros are included', () => {
  assert.deepEqual(summarize([next]), {count:1,measured:0,total:null,mean:null,median:null,rate:null,paired:0});
  const rows = [first,next,{views:0,likes:2}];
  assert.deepEqual(summarize(rows), {count:3,measured:2,total:500,mean:250,median:250,rate:42/500,paired:1});
  const {cells} = groupHours(rows,true);
  assert.equal(cells.find(cell => cell.items.includes(next)).mean,null);
});

test('Rates use matched views, not an average of percentages, and untimed posts stay out of the heatmap', () => {
  const rows = [
    {time:Date.UTC(2025, 8, 8, 2, 59), views:50, likes:25}, // Monday
    {time:Date.UTC(2025, 8, 8, 3), views:200, likes:0},
    {time:Date.UTC(2025, 8, 14, 23, 59), views:1000, likes:null}, // Sunday
    {views:0, likes:3},
  ];
  assert.deepEqual(summarize(rows, 'likes'), { count:4, measured:4, total:1250, mean:312.5, median:125, rate:0.1, paired:2 });
  const { cells, slots, timed } = groupHours(rows, true, 'likes');
  assert.equal(timed, 3);
  assert.equal(cells[0].rate, 0.5);
  assert.equal(slots[1].rate, 0);
  assert.equal(slots[7].rate, null);
  assert.equal(cells[55].items[0], rows[2]);
  assert.equal(summarize([], 'likes').rate, null);
});

test('Local export preserves commas, Unicode, quotes and timestamps while neutralizing formula starts', () => {
  const data = [{...first,title:'你好, "X"\nLine 2'}, {...next,title:'=SUM(A1)'}, {...next,title:'+23'}, {...next,title:'@bad'}];
  const csv = exportCsv(data);
  assert.match(csv,/^\uFEFFTime,Post text,Post Link,Impressions,Likes,Bookmarks,Replies,Reposts/);
  assert.ok(csv.includes('"你好, ""X""\nLine 2"'));
  assert.ok(csv.includes(new Date(first.time).toISOString()));
  assert.ok(csv.includes('"500","42","8","6","2"'));
  assert.ok(csv.includes('"","42","8","6","2"'));
  for (const prefix of ["'=SUM(A1)", "'+23", "'@bad"]) assert.ok(csv.includes(prefix));
});
