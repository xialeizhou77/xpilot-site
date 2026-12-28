'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { deck, rounds } = require('../quiz');
const { renderHomePage } = require('../scripts/pages-home-legal');
const snapshot = require('../data/boards.json');

test('Guess the hit draws five same-board pairs, without repeats or mutating the source', () => {
  const before = JSON.stringify(snapshot);
  const questions = rounds(deck(snapshot, () => .42));
  assert.equal(questions.length,5);
  const ids = new Set();
  for (const {key,pair,winner} of questions) {
    assert.equal(pair.length,2);
    assert.ok(pair[winner].views > pair[1-winner].views);
    for (const row of pair) {
      assert.ok(snapshot.lists[key].includes(row));
      ids.add(row.url.split('/status/')[1]);
    }
  }
  assert.equal(ids.size,10);
  assert.equal(JSON.stringify(snapshot),before);
});

test('The game rejects ambiguous rows and duplicate X status IDs and skips ties', () => {
  const post = (id,views) => ({title:'Title '+id, url:'https://x.com/u/status/'+id, views});
  const speed = [post(1,900), {...post(1,920),url:'https://x.com/i/web/status/1'},post(2,900),
    {...post(3,445),title:'  '}, post(4,NaN), post(5,0), post(6,undefined), {...post(7,567),url:'https://other.invalid/status/7'}];
  const groups = deck({lists:{speed}});
  assert.equal(groups[0].rows.length,2);
  assert.deepEqual(rounds(groups),[]);
  assert.deepEqual(rounds(deck(null)),[]);
  speed.push(post(8,200));
  assert.equal(rounds(deck({lists:{speed}})).length,1);
});

test('English questions and inspector use real post text when a fresh post has no translation', () => {
  const fresh = {
    url:'https://x.com/demo/status/21', handle:'@demo', views:940,
    title:'Photo by @demo', titleIsFallback:true, originalTitle:'雨后的街道', originalExcerpt:'这是雨后的街道。',
  };
  const translated = {
    url:'https://x.com/demo/status/22', handle:'@demo', views:710,
    title:'First snow', originalTitle:'初雪',
  };
  const preview = {url:'https://x.com/demo/status/23', views:300, title:'Video by @demo · 00:12'};
  const [group] = deck({lists:{speed:[fresh, translated, preview]}}, () => .9);
  assert.deepEqual(group.rows.map(row => row.title), ['雨后的街道','First snow']);
  assert.equal(group.rows[0].excerpt, fresh.originalExcerpt);
  assert.equal(group.rows[1], translated);
  assert.equal(fresh.title, 'Photo by @demo');
  assert.equal(fresh.excerpt, undefined);
});

test('Both localized homepages deliver the hero and load quiz after boards and inspector', () => {
  for (const lang of ['zh','en']) {
    const html = renderHomePage(lang);
    assert.match(html, /<img src="\/assets\/pilot-cat.webp" width="1659" height="948" alt="[^"]+" fetchpriority="high">/);
    for (const id of ['flight-play','flight-shuffle']) assert.match(html,new RegExp('id="'+id+'" aria-haspopup="dialog" hidden'));
    for (const name of ['boards','inspector']) assert.ok(html.indexOf('/'+name+'.js?') < html.indexOf('/quiz.js?'));
    assert.ok(html.includes(lang === 'zh' ? '爆款猜猜看' : 'Guess the hit'));
  }
});
