'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, readItems, matches, markdown, tagsFor, tagCounts } = require('../library');

const saved = {
  kind: 'post', title: 'Find  the next idea', author: '@Writer',
  url: 'https://x.com/Writer/status/2136592825383027082?s=20',
  note: '留待下周\nFriday',
};

test('one X status stays saved across boards, author renames and article links without rounding IDs', () => {
  const items = readItems(JSON.stringify([
    saved, { ...saved, kind:'article', url:'https://x.com/new_name/status/2136592825383027082', note:'' },
    { ...saved, url:'https://x.com/i/web/status/2136592825383027083' },
  ]));
  assert.deepEqual([...items.keys()], ['status:2136592825383027082', 'status:2136592825383027083']);
  assert.equal(items.get('status:2136592825383027082').note, saved.note);
  assert.equal(normalize(saved).url, saved.url.split('?')[0]);
});

test('tools and creators have consistent identities across languages and username case', () => {
  const creator = { ...saved, kind:'creator', url:'https://x.com/Writer' };
  assert.equal(normalize(creator).id, normalize({ ...creator, url:'https://x.com/writer/' }).id);
  const tool = { kind:'tool', title:'限流检测', url:'/tools/#visibility' };
  assert.equal(normalize(tool).id, normalize({ ...tool, title:'Visibility', url:'/en/tools/#visibility' }).id);
  const comparison = '/vs/typefully-tweethunter/';
  assert.notEqual(normalize({ ...tool, url:comparison + '#th-migration-heading' }).id,
    normalize({ ...tool, url:comparison + '#saas-cmp-caption' }).id);
});

test('saved data is revalidated on load, rejecting unsafe or unrelated links and forged IDs', () => {
  const invalid = [
    null, {}, { ...saved, kind:'unrecognized' },
    { ...saved, url:'https://x.com.other.example/u/status/1' },
    { ...saved, url:'https://x.com/' }, { ...saved, title:' ' },
    ...['javascript:alert(1)', 'http://insecure.test', 'https://user@host.test',
      '//outside.test', '/\\outside.test', 'data:text/html,hello'].map(url => ({ ...saved, kind:'tool', url })),
  ];
  const items = readItems(JSON.stringify([...invalid, { ...saved, id:'forged' }]));
  assert.deepEqual([...items.values()], [normalize(saved)]);
  assert.equal(readItems(null).size, 0);
});

test('local search includes authors, title, link and multi-line notes', () => {
  const item = normalize(saved);
  for (const term of ['@writer', '  THE next  ', '留待', 'friday @writer', '2136592825383027082']) {
    assert.ok(matches(item, term), term);
  }
  assert.equal(matches(item, 'unrelated'), false);
});

test('Markdown export includes usable links, multiline notes and escaped post text', () => {
  const item = normalize({ ...saved, title:'[hello] ![image](unsafe) <script>' });
  const output = markdown([item, normalize({kind:'tool', title:'Check', url:'/tools/#visibility'})], 'XPilot');
  assert.ok(output.includes('](<https://x.com/Writer/status/2136592825383027082>) · @Writer'));
  assert.ok(output.includes('> 留待下周\n> Friday'));
  assert.ok(output.includes('[Check](<https://xpilot.one/tools/#visibility>)'));
  assert.doesNotMatch(output, /!\[image\]|<script>/);
});

test('older saved items retain notes, derive handles and start in the untagged group', () => {
  const item = [...readItems(JSON.stringify([{ ...saved, author:'A writer' }])).values()][0];
  assert.equal(item.handle, '@Writer');
  assert.equal(item.note, saved.note);
  assert.deepEqual(item.tags, []);
  assert.ok(matches(item, 'Friday', ''));
  assert.equal(normalize({ ...saved, kind:'article', author:'Original', url:'https://x.com/i/web/status/12' }).handle, '');
  assert.equal(normalize({ ...saved, kind:'tool', url:'https://example.test/' }).handle, '');
});

test('tags preserve readable labels, fold case and width, and filter alongside author and notes', () => {
  const tags = tagsFor([' AI ', '＃ａｉ', '#ai', '#产品  设计', '', '#', false, 'x'.repeat(37)]);
  assert.deepEqual(tags, ['AI', '产品 设计']);
  const item = normalize({ ...saved, tags });
  const second = normalize({ ...saved, kind:'tool', url:'/tools/', tags:['产品 设计'] });
  assert.deepEqual(tagCounts([item, second]), [
    { id:'产品 设计', name:'产品 设计', count:2 },
    { id:'ai', name:'AI', count:1 },
  ]);
  assert.equal(matches(item, '', ''), false);
  assert.equal(matches(item, 'friday', 'news'), false);
  assert.ok(matches(item, '#ａｉ friday', '产品 设计'));
  assert.deepEqual([...readItems(JSON.stringify([item])).values()], [item]);
});

test('Markdown preserves multiple tags without inserting executable markup', () => {
  const item = normalize({ ...saved, tags:['增长','AI','<img>','[tag]'] });
  const output = markdown([item], 'XPilot');
  assert.ok(output.includes('#增长  #AI  #\\<img\\>  #\\[tag\\]'));
  assert.ok(output.includes('> 留待下周'));
});
