'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,request} = require('../studio-connect');
const id = '2099887766554433221';
const target = {kind:'post',id};

test('accepts X handles, profiles, and exact IDs including mobile links and share parameters',() => {
  for (const name of [' @Example_2 ','＠Ｅxample_2','Example_2','https://twitter.com/Example_2/?lang=en','x.com/Example_2']) {
    assert.deepEqual(parse(name),{kind:'author',handle:'Example_2'});
  }
  for (const path of ['x.com/user/status/','https://x.com/i/web/status/','https://mobile.twitter.com/user/statuses/',
    'https://www.x.com/i/status/','http://twitter.com/Author/status/']) {
    assert.deepEqual(parse(path + id + '/photo/1?s=20#detail'),target);
  }
  for (const bad of ['','@','@home','a username','@1234567890123456','x.com/notifications',
    'https://x.com.bad.com/a/status/1','x.com/a/status/0','x.com/a/status/012','x.com/a/status/1/anomaly',
    'https://user@x.com/a/status/1','x.com:123/author','data:x.com/example','x.com/a/status/111111111111111111111',
    'x.com/../a/status/1','x.com/user/status/1//','https://x.com/home/status/5']) assert.equal(parse(bad),null,bad);
});

test('only typed fields cross the bridge, responses only expose displayed fields and canonical links',async t => {
  const row = {id,title:'ok',handle:'Jane',url:'javascript:bad',time:123,views:0,replies:4,likes:null,bookmarks:-1,secret:'ignored'};
  const response = {ok:true,handle:'Jane',at:456,rows:[row],owner:'Viewer',secret:'ignored'};
  const calls = [];
  t.after(()=>{delete global.chrome;});
  assert.equal((await request({action:'read',target})).error,'missing');
  global.chrome = {runtime:{sendMessage(ext,message,done) { calls.push({ext,message}); done(response); }}};
  const data = await request({action:'read',target:{...target,raw:'ignored'},session:'ignored'});
  assert.deepEqual(calls,[{ext:'dejfhjbmonpjnpiifeepkhhbjjaklmgn',message:{type:'XPILOT_STUDIO',action:'read',target,refresh:false}}]);
  assert.deepEqual(data,{ok:true,at:456,handle:'Jane',cached:false,partial:false,rows:[{id,title:'ok',
    handle:'Jane',url:'https://x.com/Jane/status/'+id,time:123,views:0,replies:4,likes:null,reposts:null,bookmarks:null}]});
  for (const msg of [{action:'read',target:{kind:'post',id:Number(id)}},{action:'post',target}]) {
    assert.equal((await request(msg)).error,'unavailable');
  }
  assert.equal(calls.length,1);
  for (const other of [{kind:'author',handle:'Bob'},{kind:'post',id:'1234'}]) {
    assert.equal((await request({action:'read',target:other})).error,'unavailable');
  }
  row.handle = 'Jane/other';
  assert.equal((await request({action:'read',target})).error,'unavailable');
});
