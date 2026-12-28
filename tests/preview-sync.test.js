'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROUTES } = require('../scripts/build-seo');
const { renderPreview } = require('../scripts/preview-home');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Scheduled sync stages every snapshot-dependent route in both languages', () => {
  const workflow = read('.github/workflows/sync-boards.yml');
  const staged = [...workflow.matchAll(/^\s*git add (.+)$/gm)].flatMap(m => m[1].split(/\s+/));
  const home = ROUTES.find(r => r.basePath === '/');
  const lookup = ROUTES.find(r => r.basePath === '/features/top-tweets-by-user/');
  const reports = ROUTES.filter(r => r.basePath.startsWith('/boards/'));
  const files = ['data/boards.json', 'sitemap.xml'];
  for (const route of [home, lookup, ...reports]) {
    assert.equal(route.lastmod, home.lastmod, route.basePath);
    files.push(route.zhOut, route.enOut);
  }
  for (const file of files) {
    assert.ok(staged.some(p => file === p || (p.endsWith('/') && file.startsWith(p))), file);
  }
});

test('Standalone previews embed the generated home styles, scripts and full snapshots without checkout', () => {
  const data = JSON.parse(read('data/boards.json'));
  for (const english of [false, true]) {
    const source = read(english ? 'en/index.html' : 'index.html');
    const preview = renderPreview(english);
    const expected = [...source.matchAll(/\b(?:href|src)="\/([a-z0-9.-]+\.(?:css|js))\?/gi)]
      .map(m => m[1]).filter(name => name !== 'auth.js');
    const embedded = [...preview.matchAll(/data-preview-file="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(embedded, expected);
    for (const file of ['command-palette.js', 'command-palette.css', 'inspector.js', 'inspector.css']) {
      assert.ok(embedded.includes(file), file);
    }
    assert.ok(preview.includes(source.match(/<body\b[^>]*>/i)[0]));
    assert.doesNotMatch(preview, /<script\b[^>]*\ssrc=|<link rel="stylesheet"|href="https:\/\/pancake\.waffo\.ai|(?:src=|url\()["']?\/assets\//);
    assert.match(preview, /data:audio\/mp4;base64,/);
    for (const [, source] of preview.matchAll(/<script data-preview-file="[^"]+">([\s\S]*?)<\/script>/g)) {
      new vm.Script(source);
    }
    const snapshots = [...preview.matchAll(/<script id="xb-seed-data" type="application\/json">([^<]*)<\/script>/g)];
    assert.equal(snapshots.length, 2);
    for (const [, json] of snapshots) {
      const snapshot = JSON.parse(json);
      for (const [key, list] of Object.entries(data.lists)) assert.equal(snapshot.lists[key].length, list.length);
    }
  }
});

test('The scheduled sync only pushes verified output from main', () => {
  const workflow = read('.github/workflows/sync-boards.yml');
  assert.match(workflow, /if: github.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /git pull --rebase[^\n]*\s+npm run verify\s+git diff --exit-code\s+git push/);
});
