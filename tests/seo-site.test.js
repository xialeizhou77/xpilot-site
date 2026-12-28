'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const { ROUTES, RETIRED_REDIRECTS } = require('../scripts/build-seo.js');
const Tools = require('../tools.js');

function readRel(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function resolveRouteToFile(urlPath) {
  const clean = urlPath.split(/[?#]/)[0];
  if (clean.endsWith('/')) return path.join(ROOT, clean.slice(1), 'index.html');
  return path.join(ROOT, clean.slice(1));
}

test('1. Crawler infrastructure: robots.txt, sitemap.xml, llms.txt, favicon.ico, OG cards & utility noindex', () => {
  const robots = readRel('robots.txt');
  for (const bot of ['Googlebot', 'Bingbot', 'Baiduspider', 'OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot']) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
  }
  for (const dis of ['Disallow: /admin/', 'Disallow: /account/', 'Disallow: /success.html', 'Disallow: /cdn-cgi/']) {
    assert.ok(robots.includes(dis), `robots.txt missing ${dis}`);
  }
  assert.ok(robots.includes('Sitemap: https://xpilot.one/sitemap.xml'));

  const sitemap = readRel('sitemap.xml');
  const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
  assert.equal(locs.length, ROUTES.length * 2, 'sitemap.xml must contain all bilingual public URLs');
  for (const loc of locs) {
    assert.ok(loc.startsWith('https://xpilot.one/'), `non-HTTPS or wrong host in sitemap: ${loc}`);
    assert.ok(!/\/(admin|account|success\.html|404\.html)/.test(loc), `noindex route leaked into sitemap: ${loc}`);
  }
  const xDefaults = Array.from(sitemap.matchAll(/hreflang="x-default" href="([^"]+)"/g), (m) => m[1]);
  assert.equal(xDefaults.length, ROUTES.length * 2);
  for (const xd of xDefaults) {
    assert.ok(xd.startsWith('https://xpilot.one/en/'), `x-default must point to /en/ route, got ${xd}`);
  }

  const llms = readRel('llms.txt');
  assert.ok(llms.includes('dejfhjbmonpjnpiifeepkhhbjjaklmgn'));
  assert.ok(llms.includes('tryxpilot.com'));
  assert.ok(llms.includes('https://api.xpilot.one/boards'));
  assert.ok(llms.includes('https://xpilot.one/tools/'));
  assert.ok(llms.includes('https://xpilot.one/en/tools/'));

  const ico = fs.readFileSync(path.join(ROOT, 'favicon.ico'));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt8(6), 48);
  assert.equal(ico.readUInt8(7), 48);

  for (const asset of ['assets/site-zh.png', 'assets/site-en.png', 'assets/apple-touch-icon.png', 'assets/favicon.png']) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), `missing required asset ${asset}`);
  }

  for (const utilRel of ['account/index.html', 'admin/index.html', 'success.html', '404.html']) {
    const html = readRel(utilRel);
    assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  }
});

test('2. Bilingual static architecture: canonical, hreflang, OG/Twitter cards, JSON-LD, language purity & titles', () => {
  const homeZh = readRel('index.html');
  const homeEn = readRel('en/index.html');

  assert.ok(homeZh.includes('<title>XPilot（X Pilot）官网 | 推特热榜、X 高级搜索与 Chrome 插件</title>'));
  assert.ok(homeEn.includes('<title>XPilot (X Pilot) | X (Twitter) Trends &amp; Chrome Extension</title>'));
  // Lean HTML payload & Core Web Vitals preconnect/preload
  assert.ok(Buffer.byteLength(homeZh) < 130 * 1024, `index.html bloated to ${Buffer.byteLength(homeZh)} bytes`);
  assert.ok(homeZh.includes('<link rel="preconnect" href="https://api.xpilot.one" crossorigin>'));
  assert.ok(homeZh.includes('<link rel="preconnect" href="https://pbs.twimg.com" crossorigin>'));
  assert.ok(homeZh.includes('<link rel="preload" as="image" href="/assets/hero-flight.jpg" fetchpriority="high">'));
  assert.ok(homeZh.includes('<link rel="alternate" type="text/plain" href="https://xpilot.one/llms.txt"'));
  assert.ok(homeZh.includes('"@type":"ItemList"'));
  assert.ok(homeEn.includes('"@type":"ItemList"'));

  // The bilingual directory retains its structured data.
  for (const pfx of ['', 'en/']) {
    const dir = readRel(pfx + 'tools/index.html');
    assert.ok(dir.includes('"@type":"CollectionPage"'), `${pfx}tools/ missing CollectionPage JSON-LD`);
    assert.ok(dir.includes('"@type":"ItemList"'), `${pfx}tools/ missing ItemList JSON-LD`);
    assert.ok(dir.includes('"@type":"FAQPage"'), `${pfx}tools/ missing FAQPage JSON-LD`);
  }
  for (const r of ROUTES) {
    const enHtml = readRel(r.enOut);
    const t = (enHtml.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/&amp;/g, '&').trim();
    assert.ok(t.length <= 68, `${r.enOut} title too long (${t.length} chars): ${t}`);
  }

  // The bilingual homepage now renders one self-contained SVG film instead of fetching recordings.
  for (const html of [homeZh, homeEn]) {
    assert.match(html, /id="xm-player"/);
    assert.match(html, /src="\/film\.js\?v=/);
    assert.match(html, /src="\/player\.js\?v=/);
    assert.doesNotMatch(html, /<video\b|data-shot|\/assets\/demos\//);
  }
  assert.ok(homeZh.includes('看 48 秒演示'));
  assert.ok(homeEn.includes('Watch demo · 48s'));
  assert.ok(!homeEn.includes('boards-en.webp'), 'English homepage must not mis-promote Chinese-only xbangdan boards');

  for (const r of ROUTES) {
    const zhHtml = readRel(r.zhOut);
    const enHtml = readRel(r.enOut);
    const zhCanonical = `https://xpilot.one${r.basePath}`;
    const enCanonical = `https://xpilot.one${r.basePath === '/' ? '/en/' : '/en' + r.basePath}`;

    assert.match(zhHtml, /^<!DOCTYPE html>\s*<html lang="zh-CN">/);
    assert.match(enHtml, /^<!DOCTYPE html>\s*<html lang="en">/);

    assert.ok(zhHtml.includes(`<link rel="canonical" href="${zhCanonical}">`), `${r.zhOut} wrong canonical`);
    assert.ok(enHtml.includes(`<link rel="canonical" href="${enCanonical}">`), `${r.enOut} wrong canonical`);

    for (const html of [zhHtml, enHtml]) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="zh-CN" href="${zhCanonical}">`));
      assert.ok(html.includes(`<link rel="alternate" hreflang="en" href="${enCanonical}">`));
      assert.ok(html.includes(`<link rel="alternate" hreflang="x-default" href="${enCanonical}">`));
      assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
      assert.ok(html.includes('<meta property="og:image:width" content="1200">'));
      assert.ok(html.includes('<meta property="og:image:height" content="630">'));
      assert.ok(!html.includes('fonts.googleapis.com'), 'render-blocking Google Fonts must be removed');
      assert.ok(!html.includes('.gif'), 'heavy GIF demos must be replaced by MP4 videos');

      // Validate JSON-LD parses cleanly and never references private xpilot repo
      const ldMatches = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
      assert.ok(ldMatches.length >= 1, `missing JSON-LD in ${r.basePath}`);
      for (const [, rawJson] of ldMatches) {
        const parsed = JSON.parse(rawJson);
        assert.equal(parsed['@context'], 'https://schema.org');
        assert.ok(Array.isArray(parsed['@graph']) && parsed['@graph'].length >= 2);
        assert.ok(!rawJson.includes('github.com/xialeizhou77/xpilot"'), 'must not include private repo 404 URL in sameAs');
        const websiteNode = parsed['@graph'].find((n) => n['@type'] === 'WebSite');
        if (r.basePath === '/') {
          assert.ok(websiteNode, 'home page must declare WebSite schema for Google Site Name');
          assert.equal(websiteNode.url, 'https://xpilot.one/');
          assert.equal(websiteNode.name, 'XPilot');
          assert.ok(Array.isArray(websiteNode.alternateName) && websiteNode.alternateName.includes('xpilot.one'));
        } else {
          assert.equal(websiteNode, undefined, `non-home route ${r.basePath} must not duplicate WebSite schema`);
        }
      }
    }

    assert.ok(zhHtml.includes('https://xpilot.one/assets/site-zh.png'));
    assert.ok(enHtml.includes('https://xpilot.one/assets/site-en.png'));

    // English pages must contain zero Chinese characters outside the "中文" language link and "¥" currency table on Terms
    const enStripped = enHtml.replace(/>中文<\/a>/g, '>ZH</a>');
    assert.ok(!/[\u4e00-\u9fa5]/.test(enStripped), `${r.enOut} leaked Chinese characters into English static HTML`);
  }
});

test('3. Asset integrity, zero CLS dimensions, zero dead anchors, UTM attribution & built-in Grok fee clarity', () => {
  const allHtmlFiles = [
    ...ROUTES.flatMap((r) => [r.zhOut, r.enOut]),
    '404.html',
    'account/index.html',
    'admin/index.html',
    'success.html',
  ];

  for (const rel of allHtmlFiles) {
    const html = readRel(rel);
    const isPublic = !['account/index.html', 'admin/index.html', 'success.html'].includes(rel);

    // 1. Check all <img> have alt, width, height, and point to real files
    const imgs = html.match(/<img\b[^>]*>/g) || [];
    for (const tag of imgs) {
      const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1];
      assert.ok(src && src.startsWith('/'), `${rel} has invalid img src: ${tag}`);
      assert.ok(fs.existsSync(resolveRouteToFile(src)), `${rel} references missing image ${src}`);
      assert.match(tag, /\salt="[^"]+"/, `${rel} has empty or missing alt on ${tag}`);
      assert.match(tag, /\swidth="\d+"/, `${rel} missing integer width on ${tag}`);
      assert.match(tag, /\sheight="\d+"/, `${rel} missing integer height on ${tag}`);
      if (tag.includes('fetchpriority="high"')) {
        assert.doesNotMatch(tag, /loading="lazy"/, `${rel} must not combine fetchpriority="high" with loading="lazy"`);
      }
      const vid = (tag.match(/\sdata-video="([^"]+)"/) || [])[1];
      if (vid) {
        assert.ok(fs.existsSync(resolveRouteToFile(vid)), `${rel} references missing MP4 video ${vid}`);
        assert.match(tag, /\sdata-vw="\d+"\s+data-vh="\d+"/, `${rel} missing video dimensions on ${tag}`);
      }
    }

    // 2. Check all local links & anchors resolve cleanly (no dead /#features!)
    assert.ok(!html.includes('/#features'), `${rel} still contains dead /#features anchor`);
    const anchors = Array.from(html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g), (m) => m[1]);
    for (const href of anchors) {
      if (href.startsWith('mailto:')) continue;
      if (href.startsWith('https://chromewebstore.google.com/') && href.includes('dejfhjbmonpjnpiifeepkhhbjjaklmgn')) {
        assert.match(href, /dejfhjbmonpjnpiifeepkhhbjjaklmgn\?utm_source=xpilot\.one&(?:amp;)?utm_medium=seo&(?:amp;)?utm_campaign=[A-Za-z0-9_-]+/, `${rel} CWS link missing UTM: ${href}`);
        continue;
      }
      if (href.startsWith('http://') || href.startsWith('https://')) continue;
      if (href.startsWith('#')) {
        const id = href.slice(1);
        assert.ok(html.includes(`id="${id}"`), `${rel} has broken in-page anchor ${href}`);
        continue;
      }
      if (href.startsWith('/')) {
        const [pathPart, hashPart] = href.split('#');
        const targetFile = resolveRouteToFile(pathPart);
        assert.ok(fs.existsSync(targetFile), `${rel} links to non-existent route ${href} -> ${targetFile}`);
        if (hashPart) {
          const targetHtml = fs.readFileSync(targetFile, 'utf8');
          assert.ok(targetHtml.includes(`id="${hashPart}"`), `${rel} links to missing hash #${hashPart} in ${pathPart}`);
        }
      }
    }

    // 3. Legal, tool, feature, and comparison pages must not load /auth.js
    if (isPublic && !rel.endsWith('index.html') || /^(?:en\/)?(?:tools|features|vs)\//.test(rel) || rel === '404.html') {
      assert.ok(!html.includes('/auth.js'), `${rel} should not load /auth.js`);
    }
  }

  // 4. Built-in X Grok $0 extra model fee clarity on Pricing & Terms
  assert.ok(readRel('pricing/index.html').includes('内置 X Grok'));
  assert.ok(readRel('en/pricing/index.html').includes('$0 extra model'));
  assert.ok(readRel('terms.html').includes('无任何额外模型 API 费用'));
  assert.ok(readRel('en/terms.html').includes('$0 extra model API fees'));

  // 5. app.js must never overwrite documentElement.lang or [data-en][data-zh] on public SEO pages
  const appJs = readRel('app.js');
  assert.ok(appJs.includes('if (isNoindexUtility && radios.length)'));

  // 6. All 7 bilingual board pages must include an in-page Chrome Web Store CTA banner
  for (const key of ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators']) {
    for (const pfx of ['', 'en/']) {
      const lang = pfx ? 'en' : 'zh';
      const boardHtml = readRel(`${pfx}boards/${key}/index.html`);
      assert.ok(boardHtml.includes(`utm_campaign=board_${key}_cta_${lang}`), `${pfx}boards/${key}/ missing contextual CWS CTA banner`);
    }
  }
});

test('4. Retired standalone tools emit clean permanent redirect stubs to /tools/ without public links or discovery entries', () => {
  const retired = [
    'ai-watermark-cleaner', 'x-bio-studio', 'x-topic-cards',
  ];
  assert.equal(RETIRED_REDIRECTS.length, retired.length);
  const publicPages = [...ROUTES.flatMap((r) => [r.zhOut, r.enOut]), '404.html'];
  assert.equal(publicPages.length, 49, 'expected 24 bilingual routes and the 404 page');
  for (const slug of ['x-search-builder', 'x-post-checker', 'x-payout-calculator', 'x-viral-hooks']) {
    for (const prefix of ['/', '/en/']) {
      const url = prefix + 'tools/' + slug + '/';
      assert.ok(fs.existsSync(resolveRouteToFile(url)), url);
      assert.ok(readRel('sitemap.xml').includes('<loc>https://xpilot.one' + url + '</loc>'));
    }
  }
  for (const slug of retired) {
    for (const prefix of ['/', '/en/']) {
      const route = `${prefix}tools/${slug}/`;
      const targetPath = `${prefix}tools/`;
      const targetUrl = `https://xpilot.one${targetPath}`;
      const file = resolveRouteToFile(route);
      assert.ok(fs.existsSync(file), `missing redirect stub for retired route ${route}`);
      const html = fs.readFileSync(file, 'utf8');
      assert.match(html, new RegExp(`^<!DOCTYPE html>\\s*<html lang="${prefix === '/' ? 'zh-CN' : 'en'}">`));
      assert.ok(html.includes(`<link rel="canonical" href="${targetUrl}">`), `${route} wrong canonical`);
      assert.ok(html.includes(`<meta http-equiv="refresh" content="0; url=${targetUrl}">`), `${route} missing 0s meta refresh`);
      assert.ok(html.includes(`var u=${JSON.stringify(targetPath)};`), `${route} missing JS redirect target`);
      assert.ok(html.includes('location.replace(u);'), `${route} missing JS location.replace`);
      assert.doesNotMatch(html, /noindex|\/auth\.js|googletagmanager\.com/, `${route} redirect stub must not mix noindex or analytics`);
      if (prefix === '/en/') {
        assert.doesNotMatch(html, /[\u4e00-\u9fa5]/, `${route} English redirect stub leaked Chinese characters`);
      }
    }
  }
  const retiredPath = new RegExp(`/tools/(?:${retired.join('|')})\\b`);
  for (const rel of [...publicPages, 'account/index.html', 'admin/index.html', 'success.html', 'sitemap.xml', 'llms.txt']) {
    assert.doesNotMatch(readRel(rel), retiredPath, `${rel} still references a retired tool`);
  }
});

test('5. GA4 Measurement ID, PII query isolation on utility pages & conversion tracking coverage', () => {
  const { GA4_ID } = require('../scripts/seo-shared.js');
  assert.equal(GA4_ID, 'G-EDMQGGLN3V');

  const trackedPages = [
    ...ROUTES.flatMap((r) => [r.zhOut, r.enOut]),
    '404.html',
  ];
  const localTools = ['studio/', 'tools/x-search-builder/', 'tools/x-post-checker/', 'tools/x-viral-hooks/', 'features/top-tweets-by-user/']
    .flatMap(route => [route + 'index.html', 'en/' + route + 'index.html']);
  for (const rel of trackedPages.filter(file => !localTools.includes(file))) {
    const html = readRel(rel);
    assert.ok(html.includes(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`), `${rel} missing GA4 gtag script`);
    assert.ok(html.includes(`gtag('config','${GA4_ID}',window.xpAnalyticsPage)`), `${rel} missing GA4 config call`);
  }

  // Sensitive utility pages must NEVER load GA4 or leak email parameters
  for (const sensitiveRel of [...localTools, 'admin/index.html', 'account/index.html', 'success.html']) {
    const html = readRel(sensitiveRel);
    assert.ok(!html.includes(GA4_ID), `${sensitiveRel} must exclude GA4 tracking ID`);
    assert.ok(!html.includes('googletagmanager.com/gtag/js'), `${sensitiveRel} must exclude gtag.js`);
  }
  assert.ok(readRel('success.html').includes("searchParams.delete(k)"), 'success.html must scrub PII query params upfront');
  assert.ok(readRel('account/index.html').includes("searchParams.delete(k)"), 'account/index.html must scrub PII query params upfront');

  const authJs = readRel('auth.js');
  assert.ok(!authJs.includes("params.get('email')"), 'auth.js must never read email from URL query parameters');
  assert.ok(authJs.includes('scrubUrlPii()'), 'auth.js must actively scrub PII query parameters');
  assert.ok(authJs.includes("'checkout_intent'") && authJs.includes("'begin_checkout'"), 'auth.js must emit checkout_intent and begin_checkout');

  const appJs = readRel('app.js');
  for (const evt of ['cws_install_click', 'checkout_click', 'language_switch']) {
    assert.ok(appJs.includes(`'${evt}'`), `app.js missing GA4 event ${evt}`);
  }
  assert.ok(appJs.includes('isXPilotListing'), 'app.js must match CWS URLs with or without natural slugs');
  assert.ok(!appJs.includes('link_url:'), 'app.js must not attach raw link_url to GA4 events');

  const toolsJs = readRel('tools.js');
  assert.ok(toolsJs.includes("'tool_interact'"));
  assert.ok(toolsJs.includes("'x_vph_compare'"), 'tools.js missing GA4 tracking for the post comparison');
});

test('6. Tweet Hunter Jan 31, 2027 shutdown migration & Twemex distinction accuracy', () => {
  const vsZh = readRel('vs/typefully-tweethunter/index.html');
  const vsEn = readRel('en/vs/typefully-tweethunter/index.html');

  assert.ok(vsZh.includes('2027 年 1 月 31 日') && vsZh.includes('CSV'), 'Chinese migration page must state Jan 31, 2027 deadline and CSV export');
  assert.ok(vsEn.includes('January 31, 2027') && vsEn.includes('CSV'), 'English migration page must state Jan 31, 2027 deadline and CSV export');
  for (const html of [vsZh, vsEn]) {
    assert.ok(html.includes('https://intercom.help/tweethunter/en/articles/19020141-tweethunter-is-closing-what-you-need-to-know'));
    assert.ok(!/\$49|\$99|49\s*美元|99\s*美元/.test(html), 'Outdated Tweet Hunter $49/$99 pricing must be removed');
  }

  const twZh = readRel('vs/twemex/index.html');
  const twEn = readRel('en/vs/twemex/index.html');
  assert.ok(twZh.includes('2027 年 1 月 31 日') && twZh.includes('Tweet Hunter X'));
  assert.ok(twEn.includes('January 31, 2027') && twEn.includes('Tweet Hunter X'));
});

test('7. Views-per-hour two-post comparator & Twitterbot exclusions', () => {
  // Two-post comparator math aligned with extension src/core/radar.js (6-minute = 0.1h floor)
  const cmp = Tools.comparePostVelocity({ views: 20000, ageHours: 10 }, { views: 5000, ageHours: 0.5 });
  assert.equal(cmp.valid, true);
  assert.equal(cmp.a.vph, 2000);
  assert.equal(cmp.b.vph, 10000);
  assert.equal(cmp.faster, 'b');
  assert.equal(cmp.higherTotal, 'a');
  assert.equal(cmp.ratio, 5);
  assert.equal(cmp.rankReversal, true);

  // Under 6 minutes (1m, 3m, 6m) all clamp to 0.1h -> 5,000/h for 500 views
  for (const h of [0, 1 / 60, 0.05, 0.1]) {
    const fresh = Tools.comparePostVelocity({ views: 500, ageHours: h }, { views: 1800, ageHours: 1 });
    assert.equal(fresh.valid, true);
    assert.equal(fresh.a.vph, 5000);
    assert.equal(fresh.a.clamped, h < 0.1);
  }

  // Zero views and invalid inputs
  const zeroCmp = Tools.comparePostVelocity({ views: 0, ageHours: 2 }, { views: 100, ageHours: 1 });
  assert.equal(zeroCmp.valid, true);
  assert.equal(zeroCmp.a.vph, 0);
  assert.equal(zeroCmp.ratio, null);
  assert.equal(Tools.comparePostVelocity({ views: -1, ageHours: 1 }, { views: 100, ageHours: 1 }).valid, false);
  assert.equal(Tools.comparePostVelocity({ views: 100, ageHours: -0.5 }, { views: 100, ageHours: 1 }).valid, false);
  assert.equal(Tools.comparePostVelocity({ views: NaN, ageHours: 1 }, { views: 100, ageHours: 1 }).valid, false);

  // Trend finder pages embed #xp-vph-compare with 2,000 /h vs 10,000 /h defaults
  for (const rel of ['features/x-trend-finder/index.html', 'en/features/x-trend-finder/index.html']) {
    const html = readRel(rel);
    assert.match(html, /<script\b[^>]*\ssrc="\/tools\.js(?:\?[^"]*)?"/, `${rel} missing the comparator script`);
    assert.ok(html.includes('id="xp-vph-compare"'), `${rel} missing #xp-vph-compare`);
    assert.ok(html.includes('2,000 /h') && html.includes('10,000 /h'), `${rel} missing default 2,000 /h & 10,000 /h comparison`);
  }

  // Twitterbot group in robots.txt explicitly disallows utility routes
  const robots = readRel('robots.txt');
  const twBlock = robots.split('User-agent: Twitterbot')[1] || '';
  for (const dis of ['Disallow: /admin/', 'Disallow: /account/', 'Disallow: /success.html']) {
    assert.ok(twBlock.includes(dis), `Twitterbot block missing ${dis}`);
  }
});
