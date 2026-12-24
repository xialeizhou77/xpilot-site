'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { splitAtFold, comparePostVelocity } = require('../tools.js');
const source = fs.readFileSync(require.resolve('../tools.js'), 'utf8');

class Control {
  constructor(dataset = {}, value = '') {
    this.listeners = {};
    this.dataset = dataset;
    this.value = value;
    this.textContent = '';
    this.style = {};
    this.parentElement = { after: node => { this.sibling = node; } };
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  setAttribute(key, value) { this[key] = value; }
  removeAttribute(key) { delete this[key]; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
  remove() { this.removed = true; }
  fire(type = 'click') {
    return this.listeners[type]({ preventDefault() {}, stopPropagation() {} });
  }
}

function mount(container, file, lang = 'zh-CN') {
  const html = fs.readFileSync(require.resolve('../' + file), 'utf8');
  const controls = new Map();
  const inputs = [];
  const presets = [];
  for (const [, tag, id, attrs] of html.matchAll(/<(input|textarea|select|code|button|a|p|span|small|div|ul|b)\b[^>]*?\bid="([^"]+)"([^>]*)>/g)) {
    const node = new Control({}, attrs.match(/value="([^"]*)"/)?.[1]);
    node.hidden = /\bhidden\b/.test(attrs);
    controls.set('#' + id, node);
    if (tag === 'input' || tag === 'select') inputs.push(node);
  }
  for (const [, kind, preset] of html.matchAll(/data-(sb|vph)-preset="([^"]+)"/g)) {
    const node = new Control({ [kind + 'Preset']: preset });
    presets.push(node);
    controls.set('#' + preset, node);
  }
  const root = {
    querySelector: (s) => controls.get(s),
    querySelectorAll: (s) => s.includes('preset') ? presets : inputs,
  };
  const events = [], copies = [], urls = [];
  const ctx = {
    Date: class extends Date { static now() { return Date.parse('2028-03-01T00:00:01Z'); } },
    document: { documentElement: { lang }, getElementById: (id) => id === container ? root : null,
      createElement: tag => Object.assign(new Control(), { tag }) },
    navigator: { clipboard: { async writeText(value) { copies.push(value); } } },
    xpTrack: (type, payload) => events.push({ type, ...payload }),
    open: (url) => urls.push(new URL(url)),
    setTimeout() {},
  };
  vm.runInNewContext(source, ctx);
  return { get: (id) => controls.get('#' + id), events, copies, urls, ctx };
}

test('creator search blocks missing/invalid authors and stale queries on both open and copy', async () => {
  const { get, urls, copies, events } = mount('xp-search-builder', 'tools/x-search-builder/index.html');
  for (const key of ['creator_7d', 'creator_top']) {
    get(key).fire();
    assert.equal(get('sb-from').value, '');
    assert.equal(get('sb-author-hint').hidden, false);
    assert.equal(get('sb-from').focused, true);
    assert.equal(get('sb-query-out').textContent, '');
    assert.equal(get('sb-copy').disabled, true);
    assert.equal(get('sb-open-live').href, undefined);
    get('sb-open-top').fire();
    get('sb-open-live').fire();
    await get('sb-copy').fire();
  }
  get('sb-from').value = 'bad/user';
  get('sb-from').fire('input');
  get('sb-open-top').fire();
  await get('sb-copy').fire();
  assert.deepEqual(urls, []);
  assert.deepEqual(copies, []);
  assert.ok(events.every((e) => e.tool_action.startsWith('preset_')));
});

test('UTC presets include today, clear residual filters, use exclusive until and never put terms in analytics', async () => {
  const { get, events, urls, copies, ctx } = mount('xp-search-builder', 'en/tools/x-search-builder/index.html', 'en');
  for (const [name, span] of [['pure_alpha', 14], ['indie_pain', 7], ['ai_viral', 7], ['creator_top', 30], ['creator_7d', 7]]) {
    get('sb-from').value = '@test_creator';
    get('sb-until').value = '2026-11-01';
    get('sb-exclude').value = 'omit';
    get('sb-hashtag').value = 'old';
    get(name).fire();
    assert.equal(get('sb-until').value, '2028-03-02');
    assert.equal(Date.parse(get('sb-until').value) - Date.parse(get('sb-since').value), span * 86400000);
    if (name === 'creator_top') assert.equal(get('sb-faves').value, '1000');
  }
  const query = 'from:test_creator since:2028-02-24 until:2028-03-02 -filter:replies -filter:retweets';
  assert.equal(get('sb-query-out').textContent, query);
  assert.equal(get('sb-copy').disabled, false);
  assert.equal(get('sb-author-hint').hidden, true);
  await get('sb-copy').fire();
  assert.deepEqual(copies, [query]);
  delete ctx.navigator.clipboard;
  await get('sb-copy').fire();
  assert.equal(events.at(-1).tool_action, 'copy_failed');
  for (const mode of ['top', 'live']) {
    const control = get('sb-open-' + mode);
    control.fire();
    assert.equal(control.href, 'https://x.com/search');
    assert.equal(urls.at(-1).searchParams.get('q'), query);
    assert.equal(urls.at(-1).searchParams.get('f'), mode);
  }
  for (const id of ['sb-until', 'sb-from']) {
    get('sb-until').value = id === 'sb-until' ? get('sb-since').value : '2028-03-02';
    if (id === 'sb-from') get(id).value = '';
    get(id).fire('input');
    get('sb-open-top').fire();
    await get('sb-copy').fire();
    assert.equal(get('sb-query-out').textContent, '');
    assert.equal(get('sb-author-hint').hidden, false);
    assert.equal(urls.length, 2);
  }
  assert.doesNotMatch(JSON.stringify(events), /test_creator|since:|\?q=/);
  get('sb-reset').fire();
  assert.equal(get('sb-until').value, '');
  assert.equal(get('sb-author-hint').hidden, true);
});

test('weighted cutoff never splits Unicode URL paths or the adjacent emoji', () => {
  const url = 'https://example.cn/作品?q=标题';
  const prefix = 'a'.repeat(256) + ' ';
  assert.deepEqual(splitAtFold(prefix + url + '🙋🏽‍♂️'), {
    visiblePart: prefix + url, foldedPart: '🙋🏽‍♂️', overFold: true,
  });
  assert.equal(splitAtFold('a' + prefix + url).foldedPart, url);
});

test('both post checkers keep uncertain spans, report only real removals and never overwrite later edits', () => {
  for (const language of ['zh-CN', 'en']) {
    const zh = language === 'zh-CN';
    const { get, events } = mount('xp-post-checker', (zh ? '' : 'en/') + 'tools/x-post-checker/index.html', language);
    const input = get('pc-input'), strip = get('pc-strip-urls'), undo = get('pc-undo-strip'), toast = get('pc-toast');
    const edit = value => { input.value = value; input.fire('input'); };
    const kept = '附件是 logo.ai 文件。下载 https://example.com/a.zip解压后双击。';
    edit(kept);
    strip.fire();
    assert.equal(input.value, kept);
    assert.equal(undo.hidden, true);
    assert.match(toast.textContent, zh ? /2 处.*已保留/ : /Kept 2/);
    assert.equal(events.filter(e => e.tool_action === 'strip_urls').length, 0);

    const original = kept + '\ne\u0301 https://example.com/file.zip 下载';
    const clean = kept + '\ne\u0301 下载';
    edit(original);
    strip.fire();
    assert.equal(input.value, clean);
    assert.equal(undo.hidden, false);
    assert.match(toast.textContent, zh ? /移除 1 个.*2 处/ : /Removed 1 .*Kept 2/);
    strip.fire();
    assert.equal(events.filter(e => e.tool_action === 'strip_urls').length, 1);
    undo.fire();
    assert.equal(input.value, original);
    assert.equal(undo.hidden, true);

    strip.fire();
    edit(clean + ' new edits');
    assert.equal(undo.hidden, false);
    assert.match(undo.textContent, zh ? /查看.*原稿/ : /View original/);
    undo.fire();
    assert.equal(input.value, clean + ' new edits');
    assert.equal(undo.sibling.tag, 'textarea');
    assert.equal(undo.sibling.readOnly, true);
    assert.equal(undo.sibling.value, original);
    assert.equal(undo.sibling.selected, true);
    undo.fire();
    assert.equal(undo.sibling.removed, true);
    assert.equal(input.value, clean + ' new edits');
    assert.doesNotMatch(JSON.stringify(events), /logo\.ai|example\.com|new edits|下载/);
  }
});

test('velocity comparison rejects blank or fractional view counts, does not report stale values and tracks manual use once', () => {
  for (const views of [null, ' ', false, 1.25, Number.MAX_VALUE]) {
    assert.equal(comparePostVelocity({ views, ageHours: 1 }, { views: 3, ageHours: 1 }).valid, false);
  }
  const { get, events } = mount('xp-vph-compare', 'features/x-trend-finder/index.html');
  assert.match(get('vph-summary').textContent, /帖子 B .*帖子 A 的 5 倍/);
  assert.equal(events.length, 0);
  get('vph-b-views').value = '0.5';
  get('vph-b-views').fire('input');
  assert.equal(get('vph-a-note').textContent, '');
  assert.equal(get('vph-summary').textContent, '');
  assert.equal(events.length, 0);
  get('vph-b-views').value = '1';
  get('vph-b-views').fire('input');
  get('vph-b-views').value = '0';
  get('vph-b-views').fire('input');
  assert.equal(events.length, 1);
  assert.equal(events[0].tool_action, 'compare_posts');
  assert.match(get('vph-summary').textContent, /帖子 A/);
  assert.doesNotMatch(get('vph-summary').textContent, /倍|Infinity/);
});
