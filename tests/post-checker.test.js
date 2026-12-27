'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { auditXPost, measure, planExternalUrlRemoval } = require('../post-checker');
const { renderPostCheckerPage } = require('../scripts/pages-post-checker');
const { renderExtensionPage } = require('../scripts/pages-extension');
const source = fs.readFileSync(require.resolve('../post-checker'), 'utf8');

test('X weighted length counts NFC text, spaces, emoji clusters and CJK characters', () => {
  assert.equal(auditXPost('').score, null);
  for (const [text, count] of [
    ['e\u0301', 1], ['🏃🏽‍♀️', 2], ['👨‍👩‍👧‍👦', 2], ['🇬🇧', 2], ['#️⃣', 2],
    ['Hi 中文!', 8], [' \n ', 3], ['字'.repeat(140), 280], ['a'.repeat(280) + '   ', 283],
  ]) assert.equal(measure(text).weightedLen, count, text);
  assert.equal(measure('字'.repeat(140)).fold.overFold, false);
  assert.equal(measure('字'.repeat(141)).fold.foldedPart, '字');
  assert.equal(measure('a'.repeat(279) + '👨‍👩‍👧‍👦!').fold.foldedPart, '👨‍👩‍👧‍👦!');
});

test('URL matching keeps complete URLs and adjacent emoji at the 280-character boundary', () => {
  const url = 'https://example.cn/作品?q=标题';
  const prefix = 'a'.repeat(256) + ' ';
  assert.deepEqual(measure(prefix + url + '🙋🏽‍♂️').fold, {
    visiblePart: prefix + url, foldedPart: '🙋🏽‍♂️', overFold: true,
  });
  assert.equal(measure('a' + prefix + url).fold.foldedPart, url);
  assert.equal(measure('Hi https://example.com/' + 'a'.repeat(300)).weightedLen, 26);
  assert.equal(measure('https://example.com/wiki/(aa).').weightedLen, 24);
  assert.equal(measure('https://example.com/#abc https://x.com/abc').weightedLen, 47);
  const result = auditXPost('https://twitter.com/test/status/1 https://x.com/home a@example.com #AI #开源 #news');
  assert.deepEqual(result.externalUrls, []);
  assert.deepEqual(result.hashtags, ['#AI', '#开源', '#news']);
  assert.ok(result.warnings.some(w => w.code === 'hashtag_spam'));
});

test('Link removal preserves X posts, punctuation, raw Unicode offsets, filenames and ambiguous text', () => {
  const safe = '附件是 logo.ai 文件。下载 https://example.com/a.zip解压后双击。';
  const draft = safe + '\ne\u0301 https://example.com/test 下载 https://x.com/page/status/123';
  assert.deepEqual(planExternalUrlRemoval(draft), {
    text: safe + '\ne\u0301 下载 https://x.com/page/status/123', kept: 2, removed: 1,
  });
  assert.equal(planExternalUrlRemoval('看 https://example.com；正文').text, '看；正文');
  assert.equal(planExternalUrlRemoval('one https://a.co two https://b.co three').text, 'one two three');
});

function mount(html, lang) {
  const controls = new Map();
  const samples = [];
  const clipboard = [];
  const control = () => ({
    value: '', classList: { toggle() {} }, select() { this.selected = true; }, focus() {},
    addEventListener(event, listener) { this[event] = listener; },
    replaceChildren(...children) { this.children = children; },
  });
  for (const [, id] of html.matchAll(/ id="(pc-[^"]+)"/g)) controls.set('#' + id, control());
  for (const [, sample] of html.matchAll(/ data-pc-sample="([^"]+)"/g)) {
    samples.push({ ...control(), dataset: { pcSample: sample.replaceAll('&#10;', '\n') } });
  }
  const root = {
    querySelector: selector => controls.get(selector),
    querySelectorAll: selector => selector === '[data-pc-sample]' ? samples : [],
  };
  vm.runInNewContext(source, {
    document: {
      documentElement: { lang },
      getElementById: id => id === 'xp-post-checker' ? root : null,
      createElement: control,
    },
    navigator: { clipboard: { writeText: text => clipboard.push(text) } },
  });
  return { get: name => controls.get('#pc-' + name), samples, clipboard };
}

for (const lang of ['zh', 'en']) {
  const html = renderPostCheckerPage(lang);
  const zh = lang === 'zh';
  const home = zh ? '/' : '/en/';
  test(`Post checker (${lang}) is discoverable, local, and agrees with the extension setup example`, () => {
    const canonical = 'https://xpilot.one' + home + 'tools/x-post-checker/';
    assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
    assert.ok(html.includes(`href="${home}extension/"`));
    assert.ok(html.includes(`href="${home}tools/x-search-builder/"`));
    assert.match(html, /https:\/\/docs\.x\.com\/fundamentals\/counting-characters/);
    assert.doesNotMatch(html, /googletagmanager|<form\b/);
    assert.doesNotMatch(source, /innerHTML|\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|xpTrack|sendBeacon/);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const app = graph.find(node => node['@type'] === 'WebApplication');
    assert.equal(app.url, canonical);
    assert.equal(app.isAccessibleForFree, true);
    assert.equal(graph.find(n => n['@type'] === 'WebPage').mainEntity['@id'], app['@id']);
    const guide = renderExtensionPage(lang);
    const sample = guide.match(/<samp>(.*?)<\/samp>/)[1];
    assert.ok(html.includes(`<samp>${sample}</samp>`));
    assert.ok(guide.includes(measure(sample).weightedLen + '/280'));
  });
  test(`Post checker (${lang}) protects edits, highlights overflow and copies only on request`, async () => {
    const { get, samples, clipboard } = mount(html, lang);
    const input = get('input');
    const edit = value => { input.value = value; input.input(); };
    const undo = get('undo-strip');
    samples[0].click();
    const sample = input.value;
    assert.equal(get('weight').textContent, zh ? '30 / 280' : '38 / 280');
    samples[1].click();
    assert.equal(input.value, sample, 'samples must not overwrite a draft');
    get('strip-urls').click();
    assert.equal(input.value, zh ? '周五见' : 'See you Friday');
    undo.click();
    assert.equal(input.value, sample);
    get('clear').click();
    samples[1].click();
    assert.equal(get('fold').hidden, false);
    assert.ok(get('over').textContent);
    assert.equal(get('fits').textContent + get('over').textContent, input.value);
    edit('e\u0301 https://example.com');
    get('strip-urls').click();
    edit('e\u0301 + new edits');
    undo.click();
    assert.equal(input.value, 'e\u0301 + new edits');
    assert.equal(get('original').value, 'e\u0301 https://example.com');
    assert.equal(get('original').selected, true);
    assert.deepEqual(clipboard, []);
    await get('copy').click();
    assert.deepEqual(clipboard, ['e\u0301 + new edits']);
    edit('a'.repeat(280) + '<script>');
    assert.equal(get('over').textContent, '<script>');
    get('clear').click();
    assert.equal(get('fold').hidden, true);
    assert.equal(get('over').textContent, '');
    assert.equal(get('copy').disabled, true);
    undo.click();
    assert.ok(input.value.endsWith('<script>'));
  });
}
