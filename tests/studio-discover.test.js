'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { collect, clean, select, readSearches, unseen, csv, query } = require('../studio-discover');
const { fromBoards } = require('../studio-insights');
const sample = require('../data/boards.json');

const at = Date.UTC(2026,1,10,10);
const a = {url:'https://x.com/a/status/2136592825383027082',title:'A product, "launch"',handle:'@One',author:'Liu',mediaType:'video',views:50000,bookmarks:200,likes:52,createdAt:at-86400000,followers:'1.2万'};
const b = {url:'https://x.com/b/status/2136592825383027083',title:'Product review',handle:'@Two',mediaType:'photo',views:100000,bookmarks:800,likes:9,createdAt:at-86401000,followers:'2k'};
const c = {url:'https://x.com/b/status/2136592825383027084',title:'Product roadmap',handle:'@Two',views:0,followers:0};
const rows = collect({speed:[a,b,c]});
const ids = result => result.map(item=>item.id);

test('Discover deduplicates X status IDs as strings across handles, keeps richer metrics and ignores profiles', () => {
  const lists = {speed:[a,b],views:[{...a,url:a.url.replace('/a/','/i/web/'),views:61000}],
    articles:[{...b,excerpt:'Example'}], creators:[c],overseas:[{url:'https://x.com/profile'}, {url:a.url.replace('x.com','other.example')}]};
  const group = collect(lists);
  assert.deepEqual(ids(group),['2136592825383027082','2136592825383027083']);
  assert.equal(group[0].views,61000);
  assert.equal(group[1].excerpt,'Example');
  assert.equal(group[1].mediaType,'article');
  assert.equal(group[0].followers,12000);
  assert.equal(group[1].multiple,50);
  assert.equal(group[1].rate,0.8);
});

test('AND terms, exclusions, exact author, thresholds and snapshot-relative dates narrow the same result set', () => {
  for (const options of [
    {q:'＠ｏｎｅ PRODuct'}, {q:'liu',exclude:'roadmap review'}, {days:'1'}, {likes:'10'},
    {views:'50000',type:'video',author:'ＯＮＥ'}, {q:'Product',exclude:'review roadmap'},
  ]) assert.deepEqual(ids(select(rows,options,at)),[rows[0].id]);
  for (const options of [{q:'review',author:'@two'}, {maxFans:'10000',multiple:'10'}, {bookmarks:'800'}]) {
    assert.deepEqual(ids(select(rows,options,at)),[rows[1].id]);
  }
  assert.deepEqual(select(rows,{q:'nomatch'},at),[]);
  assert.ok(Number.isNaN(rows[2].rate) && Number.isNaN(rows[2].multiple));
  assert.deepEqual(ids(select(rows,{sort:'rate'},at)),[rows[1].id,rows[0].id,rows[2].id]);
  assert.equal(rows[0].url,a.url);
});

test('Saved search validation and fresh counts ignore nonmatching and already seen posts', () => {
  assert.deepEqual(readSearches('broken'),[]);
  assert.deepEqual(readSearches('{"evil":true}'),[]);
  const [item] = readSearches(JSON.stringify([{name:'search',filters:{author:'two',type:'xx',sort:'constructor',days:'-1'},seen:[12,rows[1].id]}]));
  assert.deepEqual(item.seen,[rows[1].id]);
  assert.deepEqual(item.filters,clean({author:'two'}));
  assert.deepEqual(ids(unseen(rows,item,at)),[rows[2].id]);
});

test('X search handoff uses explicit search operators and leaves site-only statistics out', () => {
  assert.equal(query({q:'Tech News',exclude:'ad spam',author:'＠One',likes:'10',type:'video',days:'1',views:'500',maxFans:'800'},at),
    '"tech" "news" from:one -"ad" -"spam" min_faves:10 filter:videos since:2026-02-09');
  assert.equal(query({type:'photo',author:'user'}),'from:user filter:images');
  assert.equal(query({likes:'100',author:'invalid username'}),'');
});

test('CSV rows survive quotes, emoji, line breaks and spreadsheet formula prefixes', () => {
  const malicious = ['=SUM(B2)',' \t+1','-1','＠test'].map(title=>({...c,title}));
  const text = csv([...rows,...malicious]);
  assert.match(text,/"A product, ""launch"""/);
  assert.match(text,/"'=SUM\(B2\)"/);
  assert.match(text,/"' \t\+1"/);
  assert.match(text,/"'-1"/);
  assert.match(text,/"'＠test"/);
  const result = csv([{...a,title:'One "thing"\n😄'},b]);
  assert.ok(result.includes('"One ""thing""\n😄","' + a.url + '"'));
  assert.ok(result.includes('"' + b.url + '"'));
  assert.ok(result.includes('"' + a.views + '"'));
});

test('The published snapshot has the same post totals in discovery and analytics', () => {
  const discovery = collect(sample.lists).filter(r=>Number.isSafeInteger(r.views));
  const report = fromBoards(sample).rows;
  assert.equal(discovery.length,report.length);
  assert.equal(discovery.reduce((sum,r)=>sum+r.views,0),report.reduce((sum,r)=>sum+r.views,0));
});
