'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {publicFiles} = require('../scripts/package-site');
const {ROUTES} = require('../scripts/build-seo');

test('static release includes both locales and all runtime entry points without development files', () => {
  const files = publicFiles();
  assert.equal(files.filter(name => name.endsWith('.html')).length, ROUTES.length * 2 + 4);
  for (const item of ['index.html', 'studio/index.html', 'en/studio/index.html', 'extension/index.html',
    'en/boards/views/index.html', 'studio-connect.js', 'studio-insights.js', 'library.js', 'board-source.js',
    'data/boards.json', 'visibility.js', 'site.bundle.css', 'assets/favicon.svg', 'account/editorial.css',
    'admin/index.html', 'success.html', 'sitemap.xml', 'CNAME', '.nojekyll']) {
    assert.ok(files.includes(item), 'missing ' + item);
  }
  for (const file of files) {
    assert.doesNotMatch(file, /^(?:studio-local\.json|package|scripts\/|services\/|tests\/|node_modules\/|dist\/|\.(?!nojekyll$))/);
  }
});
