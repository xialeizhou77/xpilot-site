'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const studio = require('../scripts/studio');
const tools = {
  tools: require('../scripts/pages-tools-extra').renderToolsDirectoryPage,
  checker: require('../scripts/pages-post-checker').renderPostCheckerPage,
  hooks: require('../scripts/pages-viral-hooks').renderViralHooksPage,
  payout: require('../scripts/pages-payout-calculator').renderPayoutCalculatorPage,
  search: require('../scripts/pages-search-builder').renderSearchBuilderPage,
};

for (const lang of ['zh', 'en']) {
  test(`Every ${lang} studio shortcut opens the matching tab and keeps a text label`, () => {
    const page = studio.render(lang);
    const directory = tools.tools(lang);
    const prefix = lang === 'zh' ? '' : '/en';
    for (const id of ['discover', 'write', 'insights']) {
      const tab = page.split(`data-st-view="${id}"`)[1]?.split('</a>')[0];
      const link = directory.split(`href="${prefix}/studio/#${id}"`).slice(1)
        .map(part => part.split('</a>')[0]).find(part => part.includes('st-stamp'));
      assert.ok(tab && link, id);
      assert.ok(page.includes(`<section id="${id}"`), id);
      const label = tab.replace(/^[^>]*>|<[^>]*>/g, '').trim();
      assert.ok(label && link.includes(`<strong>${label}</strong>`), id);
      for (const part of [tab, link]) {
        assert.match(part, /<svg[^>]+class="st-stamp"[^>]+aria-hidden="true"[^>]*><(?:path|circle|rect)\b/);
      }
    }
  });

  test(`Each ${lang} tool has one illustrated heading and working SVG markup`, () => {
    for (const [key, render] of Object.entries(tools)) {
      const page = render(lang);
      assert.equal(page.match(/<h1\b/g)?.length, 1, key);
      assert.equal(page.match(/class="spot-art"/g)?.length, 1, key);
      assert.ok(page.includes(`data-spot="${key}" aria-hidden="true"`), key);
      for (const [svg] of page.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)) {
        assert.doesNotMatch(svg, /\bundefined\b|\[object Object\]/, key);
      }
    }
  });
}
