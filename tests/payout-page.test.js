'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// Exercise the actual event handlers against the IDs and initial values in built HTML.
for (const lang of ['zh', 'en']) {
  test(lang + ' calculator: preset, history, validation, earnings and rule links', () => {
    const html = read((lang === 'en' ? 'en/' : '') + 'tools/x-payout-calculator/index.html');
    assert.doesNotMatch(html, /500 万|5,000,000|5M (Views|Impressions)|55,556|py-vshare|py-reply/i);
    assert.match(html, /https:\/\/help\.x\.com\/en\/using-x\/original-content-rewards/);
    assert.match(html, /https:\/\/legal\.x\.com\/en\/original-content-rewards-terms\.html/);
    assert.match(html, /<script defer src="\/payout-calculator\.js\?v=/);
    assert.match(html, /<link rel="stylesheet" href="\/payout-calculator\.css\?v=/);

    const fields = {};
    for (const [, id, rest] of html.matchAll(/id="py-([\w-]+)"([^>]*)>/g)) {
      assert.ok(!fields[id], 'duplicate id py-' + id);
      fields[id] = {
        style: {},
        value: rest.match(/value="([^"]*)"/)?.[1] ?? '',
        get valueAsNumber() { return Number(this.value); },
      };
    }
    const buttons = Array.from(html.matchAll(/data-py-preset="(\w+)"/g), (m) => ({
      dataset: { pyPreset: m[1] },
      addEventListener(type, fn) { this[type] = fn; },
    }));
    const root = {
      querySelector: (key) => (key === 'input:invalid' ? null : fields[key.slice(4)]),
      querySelectorAll: (key) => (key === '[data-py-preset]' ? buttons : []),
      addEventListener(type, fn) { this[type] = fn; },
    };
    const events = [];
    const document = {
      documentElement: { lang: lang === 'zh' ? 'zh-CN' : 'en' },
      getElementById: (id) => (id === 'xp-payout-calc' ? root : null),
    };
    vm.runInNewContext(read('payout-calculator.js'), {
      document,
      xpTrack: (type, payload) => events.push({ type, ...payload }),
    });

    const text = (id) => fields['kpi-' + id].textContent;
    const input = (id, value) => { fields[id].value = String(value); root.input(); };
    const preset = (key) => buttons.find((b) => b.dataset.pyPreset === key).click();

    assert.equal(text('progress'), '90%');
    assert.match(text('eta'), lang === 'zh' ? /第 50 天/ : /day 50/);
    assert.match(text('status'), /80/);
    assert.equal(text('biweekly'), '—');
    assert.match(fields.chart.innerHTML, /<svg viewBox="0 0 640 176"/);
    assert.match(fields.chart.innerHTML, /500k/);
    assert.equal(events.length, 0);

    preset('plateau');
    assert.match(text('eta'), lang === 'zh' ? /无法/ : /Out of reach/);
    preset('met');
    assert.match(text('eta'), lang === 'zh' ? /第 1 天/ : /day 1/);

    input('history', '0,1,');
    assert.ok(fields.error.textContent);
    assert.ok(fields.results.hidden);

    input('daily', 1000);
    input('history', '0，'.repeat(89) + '450000');
    assert.ok(fields.cur90.disabled);
    assert.equal(fields.results.hidden, false);
    assert.match(text('eta'), lang === 'zh' ? /第 50 天.*第 90 天/ : /day 50.*day 90/);

    input('history', '450000\n' + '0\n'.repeat(89));
    assert.match(text('eta'), lang === 'zh' ? /无法/ : /Out of reach/);

    preset('climbing');
    assert.equal(fields.history.value, '');
    assert.equal(fields.cur90.disabled, false);

    input('qualified', 29999);
    input('rpm', 1);
    assert.equal(text('biweekly'), '< $30.00');
    input('qualified', 30000);
    assert.equal(text('biweekly'), '$30.00');
    input('rpm', 0);
    assert.equal(text('biweekly'), '$0.00');
    input('rpm', '');
    assert.equal(text('biweekly'), '—');

    input('cur90', -1);
    assert.ok(fields.results.hidden);

    assert.ok(events.every((e) => e.tool_name === 'x_payout_calculator'));
  });
}
