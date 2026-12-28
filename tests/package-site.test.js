'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {publicFiles} = require('../scripts/package-site');
const {ROUTES, RETIRED_REDIRECTS} = require('../scripts/build-seo');

test('static release includes both locales and all runtime entry points without development files', () => {
  const files = publicFiles();
  assert.equal(files.filter(name => name.endsWith('.html')).length, (ROUTES.length + RETIRED_REDIRECTS.length) * 2 + 4);
  for (const item of ['index.html', 'studio/index.html', 'en/studio/index.html', 'extension/index.html',
    'tools/ai-watermark-cleaner/index.html', 'tools/x-payout-calculator/index.html', 'en/tools/x-payout-calculator/index.html',
    'payout-calculator.js', 'payout-calculator.css', 'inspector.js', 'inspector.css', 'command-palette.js', 'command-palette.css',
    'en/boards/views/index.html', 'studio-connect.js', 'studio-insights.js', 'library.js', 'board-source.js',
    'data/boards.json', 'visibility.js', 'site.bundle.css', 'assets/favicon.svg', 'console.css', 'account/editorial.css', 'admin/editorial.css',
    'admin/index.html', 'success.html', 'sitemap.xml', 'CNAME', '.nojekyll']) {
    assert.ok(files.includes(item), 'missing ' + item);
  }
  for (const file of files) {
    assert.doesNotMatch(file, /^(?:studio-local\.json|package|scripts\/|services\/|tests\/|node_modules\/|dist\/|\.(?!nojekyll$))/);
  }
});

test('site releases keep only the latest active brand, hero, share-card and demo-audio assets', () => {
  const files = publicFiles();
  const assetFiles = files.filter(file => file.startsWith('assets/')).sort();
  assert.deepEqual(assetFiles, [
    'assets/apple-touch-icon.png',
    'assets/brand.png',
    'assets/favicon.png',
    'assets/favicon.svg',
    'assets/hero-flight.jpg',
    'assets/icon.png',
    'assets/site-en.png',
    'assets/site-zh.png',
    'assets/xpilot-score.m4a',
  ]);
});
