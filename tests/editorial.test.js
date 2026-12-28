'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROUTES, RETIRED_REDIRECTS } = require('../scripts/build-seo');
const { logo } = require('../scripts/seo-shared');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('Every published document has the same icon and header mark', () => {
  const pages = new Set(ROUTES.flatMap(r => [r.zhOut, r.enOut]));
  for (const file of ['account/index.html', 'admin/index.html', 'success.html', '404.html']) pages.add(file);
  const redirects = new Set(RETIRED_REDIRECTS.flatMap(r => [r.zhOut, r.enOut]));
  // Catch new standalone entry points even when they are outside the SEO manifest.
  const all = fs.readdirSync(root, { recursive: true })
    .map(file => file.split(path.sep).join('/'))
    .filter(file => file.endsWith('.html') && !/^(?:node_modules|tests|scripts|\.git)\//.test(file));
  assert.deepEqual(new Set([...pages, ...redirects]), new Set(all));
  assert.ok(read('site.bundle.css').includes(read('editorial.css').trim()));
  for (const rel of pages) {
    const html = read(rel);
    assert.match(html, /<meta name="color-scheme" content="light">/, rel);
    assert.match(html, /<link rel="icon" [^>]*href="\/assets\/favicon\.svg\?v=[^"]+"/, rel);
    assert.match(html, /<link rel="icon" [^>]*href="\/favicon\.ico\?v=[^"]+"/, rel);
    assert.ok(html.split('</header>')[0].includes(logo), rel);
    assert.match(html, /href="\/(?:site\.bundle|editorial)\.css\?v=/, rel);
    assert.doesNotMatch(html, /href="\/(?:styles|daylight|home)\.css|<img [^>]*src="\/assets\/brand\.png|data-shot=|\/assets\/demos\//, rel);
    for (const [, asset] of html.matchAll(/<link rel="(?:stylesheet|icon|apple-touch-icon)" [^>]*href="\/([^"?]+).*?">/g)) {
      assert.ok(fs.existsSync(path.join(root, asset)), rel + ' missing ' + asset);
    }
  }
});

test('The favicon and bilingual share images match the header artwork and declared sizes', () => {
  assert.ok(read('assets/favicon.svg').includes(logo.match(/<path (d="[^"]+")/)[1]));
  for (const [image, w, h] of [
    ['favicon', 48, 48], ['brand', 128, 128], ['apple-touch-icon', 180, 180],
    ['icon', 512, 512], ['site-zh', 1200, 630], ['site-en', 1200, 630],
  ]) {
    const png = fs.readFileSync(path.join(root, 'assets', image + '.png'));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], image);
  }
});

test('Both trend guides use rendered product examples without legacy sidebar captures', () => {
  for (const edition of ['', 'en/']) {
    const html = read(edition + 'features/x-trend-finder/index.html');
    assert.equal((html.match(/<figure class="trend-example /g) || []).length, 3);
    assert.doesNotMatch(html, /\.(?:webp|mp4|gif)\b/);
  }
});

test('Admin sign-in and access denied stay localized without requesting stats', async () => {
  for (const user of [null, { email: 'mika@example.com', isAdmin: false }]) {
    const surface = { dataset: {} };
    let onChange, requests = 0;
    const document = {
      documentElement: { lang: 'zh-CN' },
      getElementById: id => id === 'admin-root' ? surface : null,
      querySelectorAll: () => [{ addEventListener: (_, handle) => { onChange = handle; } }],
    };
    const XPilotAuth = { ready: Promise.resolve({ user }), api() { requests++; } };
    vm.runInNewContext(read('admin.js'), { document, window: { XPilotAuth } });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(surface.dataset.view, user ? 'forbidden' : 'login');
    assert.match(surface.innerHTML, user ? /仅限管理员访问/ : /管理员登录/);
    document.documentElement.lang = 'en';
    onChange();
    assert.match(surface.innerHTML, user ? /Admins only/ : /Admin sign-in/);
    assert.ok(surface.innerHTML.includes(user ? 'href="/account/"' : 'href="/account/?next=/admin/"'));
    assert.equal(requests, 0);
  }
});

test('Account and admin use the public header and theme without loading public analytics', () => {
  const home = read('index.html');
  const bundle = home.match(/href="(\/site\.bundle\.css[^"]*)"/)[1];
  for (const section of ['account', 'admin']) {
    const html = read(section + '/index.html');
    assert.ok(html.includes('href="' + bundle + '"'));
    assert.match(html, /<header id="site-header" class="site-top">/);
    assert.match(html, /href="\/console\.css\?v=/);
    assert.match(html, /<meta name="theme-color" content="#ffffff">/);
    assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
    assert.match(html, /<meta name="referrer" content="no-referrer">/);
    assert.doesNotMatch(html, /googletagmanager|gtag\(|href="\/editorial\.css/);
    assert.deepEqual([...html.matchAll(/<script defer src="\/(.+?)\.js\?/g)].map(m => m[1]), ['locale','app','auth',section]);
  }
});
