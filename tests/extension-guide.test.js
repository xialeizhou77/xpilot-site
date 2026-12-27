'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { renderExtensionPage } = require('../scripts/pages-extension');

const listing = 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn';

for (const lang of ['zh', 'en']) {
  const home = lang === 'zh' ? '/' : '/en/';
  const html = renderExtensionPage(lang);
  const main = html.match(/<main\b[^>]*>([\s\S]+?)<\/main>/)[1];
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];

  test(`Extension guide (${lang}) verifies the same listing it links to`, () => {
    const url = new URL(main.match(/href="(https:\/\/chromewebstore\.google\.com\/[^"]+)"/)[1].replaceAll('&amp;', '&'));
    assert.equal(url.origin + url.pathname, listing);
    assert.equal(url.searchParams.get('utm_campaign'), 'extension_install_' + lang);
    assert.ok(main.includes(`<code>${listing.split('/').at(-1)}</code>`));
    assert.ok(main.includes('chromewebstore.google.com'));
    assert.ok(main.includes('xpilot.one'));
    assert.match(main, /X Pilot/);
    assert.match(main, /<h1>[^<]*XPilot[^<]*<\/h1>/);
    const app = graph.find(node => node['@type'] === 'SoftwareApplication');
    assert.equal(app.installUrl, listing);
    const crumbs = graph.find(node => node['@type'] === 'BreadcrumbList');
    assert.deepEqual(crumbs.itemListElement.map(row => row.item),
      ['https://xpilot.one' + home, 'https://xpilot.one' + home + 'extension/']);
  });

  test(`Extension guide (${lang}) includes a reproducible offline draft check and localized troubleshooting`, () => {
    const sample = lang === 'zh' ? ['周五见', 30, '7天榜', '嵌入右侧栏'] : ['See you Friday', 38, '7d top', 'In sidebar'];
    const [draft, weight, ranking, position] = sample;
    assert.ok(main.includes(`<samp>${draft} https://example.com</samp>`));
    assert.ok(main.includes(`${weight}/280`));
    for (const term of ['Option+P', 'Alt+P', ranking, position, 'chrome://extensions/', 'https://x.com/home']) {
      assert.ok(main.includes(term), term);
    }
    assert.ok(main.includes(lang === 'zh' ? '连接 XPilot 插件' : 'Connect XPilot'));
    for (const dest of ['studio/#insights', '#boards', 'features/x-trend-finder/', 'tools/x-post-checker/', 'privacy.html', 'pricing/']) {
      assert.ok(main.includes(`href="${home}${dest}"`));
    }
    assert.doesNotMatch(main, /<form\b|<script\b|chrome-extension:\/\//);
    const faq = graph.find(node => node['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, main.match(/<details\b/g).length);
    for (const question of faq.mainEntity) {
      assert.ok(main.includes(question.name));
      assert.ok(main.includes(question.acceptedAnswer.text));
    }
  });
}
