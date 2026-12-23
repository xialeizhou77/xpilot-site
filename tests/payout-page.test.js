'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

// Exercise the actual event handlers against the IDs and initial values in built HTML.
for (const lang of ['zh', 'en']) {
  test(lang + ' calculator: preset, history, validation, earnings and rule links', () => {
    const html = read((lang === 'en' ? 'en/' : '') + 'tools/x-payout-calculator/index.html');
    assert.doesNotMatch(html, /500 万|5,000,000|5M (Views|Impressions)|55,556|py-vshare|py-reply/i);
    assert.match(html, /https:\/\/help.x.com\/en\/using-x\/original-content-rewards/);
    assert.match(html, /https:\/\/legal.x.com\/en\/original-content-rewards-terms.html/);
    const fields = {};
    for (const [, id, rest] of html.matchAll(/id="py-([\w-]+)"([^>]*)>/g)) {
      assert.ok(!fields[id]);
      fields[id] = {
        style: {}, value: rest.match(/value="([^"]*)"/)?.[1] ?? '',
        get valueAsNumber() { return Number(this.value); },
      };
    }
    const buttons = Array.from(html.matchAll(/data-py-preset="(\w+)"/g), m => ({
      dataset: { pyPreset: m[1] }, addEventListener(type, fn) { this[type] = fn; },
    }));
    const root = {
      querySelector: key => key === 'input:invalid' ? null : fields[key.slice(4)],
      querySelectorAll: key => key === '[data-py-preset]' ? buttons : [],
      addEventListener(type, fn) { this[type] = fn; },
    };
    const document = { documentElement: { lang }, getElementById: id => id === 'xp-payout-calc' ? root : null };
    vm.runInNewContext(read('tools.js'), { document });
    const text = id => fields['kpi-' + id].textContent;
    const input = (id, value) => { fields[id].value = String(value); root.input(); };
    const preset = key => buttons.find(b => b.dataset.pyPreset === key).click();
    assert.match(text('eta'), lang === 'zh' ? /第 50 天/ : /day 50/);
    assert.match(text('status'), /80/);
    assert.equal(text('biweekly'), '—');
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
  });
}
