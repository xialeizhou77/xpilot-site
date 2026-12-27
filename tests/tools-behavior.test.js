'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { comparePostVelocity } = require('../tools.js');
const { DIRECTORY_TOOLS, renderToolsDirectoryPage } = require('../scripts/pages-tools-extra');

class Control {
  constructor(dataset = {}, value = '') {
    this.listeners = {};
    this.dataset = dataset;
    this.value = value;
    this.textContent = '';
  }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  setAttribute(key, value) { this[key] = value; }
  fire(type = 'click') { this.listeners[type](); }
}

test('both directories mount the visibility check and filter tools by category and keyword', () => {
  const source = fs.readFileSync(require.resolve('../tools-extra.js'), 'utf8');
  for (const lang of ['zh', 'en']) {
    const html = renderToolsDirectoryPage(lang);
    assert.ok(html.includes('id="visibility"'));
    assert.ok(html.includes('src="/visibility-core.js?'));
    assert.ok(html.includes('src="/visibility.js?'));
    const categories = Array.from(html.matchAll(/data-dir-cat="([^"]+)"/g), ([, dirCat]) => new Control({ dirCat }));
    const cards = Array.from(html.matchAll(/data-tool-card data-cat="([^"]+)" data-hay="([^"]+)"/g),
      ([, cat, hay]) => new Control({ cat, hay }));
    const search = new Control(), count = new Control();
    const clear = new Control(), reset = new Control(), empty = new Control(), extensionCount = new Control();
    search.focus = () => { search.focused = true; };
    const controls = {
      'tools-dir-search': search,
      'tools-dir-count': count,
      'tools-dir-empty': empty,
      'tools-dir-clear': clear,
      'tools-dir-reset': reset,
      'td-count-extension': extensionCount,
      'tools-dir-root': { querySelectorAll: (s) => ({ '[data-dir-cat]': categories, '[data-tool-card]': cards }[s]) },
    };
    vm.runInNewContext(source, { document: { getElementById: id => controls[id] } });
    const choose = cat => categories.find(btn => btn.dataset.dirCat === cat).fire();
    const find = text => { search.value = text; search.fire('input'); };
    const verifyCount = expected => {
      assert.equal(count.textContent, String(expected));
      assert.equal(cards.filter(card => !card.hidden).length, expected);
      assert.equal(empty.hidden, expected > 0);
    };
    verifyCount(DIRECTORY_TOOLS.length);
    choose('extension');
    verifyCount(DIRECTORY_TOOLS.filter(tool => tool.cat === 'extension').length);
    find(' XPILOT ');
    verifyCount(1);
    assert.equal(cards[0].hidden, false);
    choose('writing');
    verifyCount(0);
    find('');
    verifyCount(DIRECTORY_TOOLS.filter(tool => tool.cat === 'writing').length);
    choose('all');
    verifyCount(DIRECTORY_TOOLS.length);
    // Match a reordered multi-word query, even with full-width IME input.
    choose('writing');
    find(' ＭＯＮＩＴＯＲ　 viral ');
    verifyCount(0);
    assert.equal(extensionCount.textContent, '1');
    choose('extension');
    verifyCount(1);
    assert.equal(clear.hidden, false);
    clear.fire();
    assert.equal(search.focused, true);
    assert.equal(clear.hidden, true);
    verifyCount(DIRECTORY_TOOLS.filter(tool => tool.cat === 'extension').length);
    find('no-match');
    verifyCount(0);
    reset.fire();
    assert.equal(search.value, '');
    verifyCount(DIRECTORY_TOOLS.length);
    assert.deepEqual(categories.filter(cat => cat['aria-pressed'] === 'true').map(cat => cat.dataset.dirCat), ['all']);
  }
});

function mountVelocity() {
  const html = fs.readFileSync(require.resolve('../features/x-trend-finder/index.html'), 'utf8');
  const controls = new Map();
  const inputs = [];
  const presets = [];
  for (const [, tag, id, attrs] of html.matchAll(/<(input|span|small|p)\b[^>]*?\bid="(vph-[^"]+)"([^>]*)>/g)) {
    const node = new Control({}, attrs.match(/value="([^"]*)"/)?.[1]);
    controls.set('#' + id, node);
    if (tag === 'input') inputs.push(node);
  }
  for (const [, preset] of html.matchAll(/data-vph-preset="([^"]+)"/g)) {
    const node = new Control({ vphPreset: preset });
    presets.push(node);
    controls.set('#' + preset, node);
  }
  const root = {
    querySelector: (s) => controls.get(s),
    querySelectorAll: (s) => s === '[data-vph-preset]' ? presets : inputs,
  };
  const events = [];
  vm.runInNewContext(fs.readFileSync(require.resolve('../tools.js'), 'utf8'), {
    document: { documentElement: { lang: 'zh-CN' }, getElementById: (id) => id === 'xp-vph-compare' ? root : null },
    xpTrack: (type, payload) => events.push({ type, ...payload }),
  });
  return { get: (id) => controls.get('#' + id), events };
}

test('velocity comparison rejects blank or fractional view counts, does not report stale values and tracks manual use once', () => {
  for (const views of [null, ' ', false, 1.25, Number.MAX_VALUE]) {
    assert.equal(comparePostVelocity({ views, ageHours: 1 }, { views: 3, ageHours: 1 }).valid, false);
  }
  const { get, events } = mountVelocity();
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

test('the trend guide presets preserve the six-minute floor and restore the example', () => {
  const { get, events } = mountVelocity();
  const original = get('vph-summary').textContent;
  get('fresh').fire();
  assert.match(get('vph-a-note').textContent, /6 分钟/);
  assert.equal(get('vph-a-out').textContent, '5,000 /h');
  get('reversal').fire();
  assert.equal(get('vph-summary').textContent, original);
  assert.deepEqual(events.map(event => event.tool_action), ['preset_fresh', 'preset_reversal']);
});
