'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ASSET_VER, logo } = require('../scripts/seo-shared');
const { RETIRED_REDIRECTS } = require('../scripts/build-seo');
const { publicFiles } = require('../scripts/package-site');
const { sections, destination, origin } = require('../scripts/tour-routes');
const { renderPreview } = require('../scripts/preview-home');
const read = file => fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');

test('The visual tour covers every active production HTML page and no retired ones', () => {
  const retired = new Set(RETIRED_REDIRECTS.flatMap(r=>[r.zhOut,r.enOut]));
  const active = publicFiles().filter(file=>file.endsWith('.html') && !retired.has(file));
  const visited = new Set(), ids = new Set();
  const index = require('../scripts/render-guide').linkIndex();
  for(const [,links] of sections) for(const [id,,route] of links) {
    assert.ok(!ids.has(id), id);
    ids.add(id);
    for(const lang of ['zh','en']) {
      const url = new URL(destination(route,lang));
      assert.equal(url.origin,origin);
      assert.ok(index.includes(url.href), url.href);
      visited.add(url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : ''));
    }
  }
  assert.deepEqual([...visited].sort(),active);
  for(const file of active) {
    const page = read(file);
    assert.ok(page.includes('class="site-top"') && page.includes(logo),file);
    assert.ok(page.includes('/site.bundle.css?v='+ASSET_VER+'"'),file);
    assert.ok(!page.includes(origin),file);
  }
  for(const file of retired) {
    const stub = read(file);
    assert.ok(stub.includes(logo) && stub.includes('location.replace('),file);
  }
});

test('Paired pages preserve the same spot artwork, including nested SVG details on mobile', () => {
  const marks = new Set();
  for (const file of publicFiles().filter(f=>f.startsWith('en/')&&f.endsWith('.html'))) {
    const en = read(file), zh = read(file.slice(3));
    const extract = html=>[...html.matchAll(/data-spot="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(extract(en), extract(zh),file);
    for(const mark of extract(en)) marks.add(mark);
    if(file==='en/pricing/index.html') {
      for(const html of [zh,en])assert.equal(html.split('class="pass-mark"').length-1,3);
    }
  }
  for(const group of ['rising','speed','articles','views','overseas','small','creators','tools','search',
    'checker','hooks','payout','creator','changelog','compare','migrate','privacy','terms','refund']){
    assert.ok(marks.has(group),group);
  }
  const css=read('site.bundle.css');
  assert.match(css,/\.seo-hero \.spot-art\s*>\s*g\s*\{\s*transform:/);
  assert.doesNotMatch(css,/\.spot-art\s+g\s*\{\s*transform:/);
});

test('Only the requested standalone review links into the local demo', () => {
  const local=renderPreview(false,{tour:true});
  for(const target of ['/tour/','/account/?role=admin','/admin/?role=admin'])assert.ok(local.includes('href="'+target),target);
  assert.ok(local.includes('<base href="'+origin+'/">'));
  assert.ok(renderPreview(false).includes('<base href="https://xpilot.one/">'));
});
