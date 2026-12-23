'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require('../scripts/build-seo.js');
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
  for (const dis of ['Disallow: /admin/', 'Disallow: /account/', 'Disallow: /success.html']) {
    assert.ok(robots.includes(dis), `robots.txt missing ${dis}`);
  }
  assert.ok(robots.includes('Sitemap: https://xpilot.one/sitemap.xml'));

  const sitemap = readRel('sitemap.xml');
  const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
  assert.equal(locs.length, ROUTES.length * 2, 'sitemap.xml must contain all 22 bilingual public URLs');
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
  assert.ok(llms.includes('https://xpilot.one/en/tools/x-search-builder/'));
  assert.ok(llms.includes('https://xpilot.one/tools/x-post-checker/'));

  const ico = fs.readFileSync(path.join(ROOT, 'favicon.ico'));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt8(6), 48);
  assert.equal(ico.readUInt8(7), 48);

  for (const asset of ['assets/og-zh.png', 'assets/og-en.png', 'assets/apple-touch-icon.png', 'assets/favicon.png']) {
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

  assert.ok(homeZh.includes('<title>XPilot · X (推特/Twitter) 热点挖掘雷达、爆款透视与 AI 自动运营 Chrome 插件</title>'));
  assert.ok(homeEn.includes('<title>XPilot — X (Twitter) Viral Trend Finder, Creator Top Posts &amp; AI Growth Chrome Extension</title>'));

  // The bilingual homepage now renders one self-contained SVG film instead of fetching recordings.
  for (const html of [homeZh, homeEn]) {
    assert.match(html, /id="xm-player"/);
    assert.match(html, /src="\/film\.js\?v=/);
    assert.match(html, /src="\/player\.js\?v=/);
    assert.doesNotMatch(html, /<video\b|data-shot|\/assets\/demos\//);
  }
  assert.ok(homeZh.includes('观看宣传片'));
  assert.ok(homeEn.includes('Watch film'));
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
      }
    }

    assert.ok(zhHtml.includes('https://xpilot.one/assets/og-zh.png'));
    assert.ok(enHtml.includes('https://xpilot.one/assets/og-en.png'));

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
      if (href.startsWith('https://chromewebstore.google.com/')) {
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
});

test('4. Stage 2 Pure-Frontend Online Tools (tools.js): unit & edge-case tests', () => {
  // Tool 1: Search Builder edge cases
  const qEmpty = Tools.buildXSearchQuery({});
  assert.equal(qEmpty.query, '');
  assert.ok(qEmpty.topUrl.startsWith('https://x.com/search?q='));

  const qFull = Tools.buildXSearchQuery({
    keywords: '  AI   Agent  ',
    exact: 'build "in" public',
    anyWords: 'SaaS, Cursor，Claude',
    exclude: '-spam, giveaway',
    hashtag: '#IndieHacker!',
    from: '@@karpathy/evil',
    mention: '@sama',
    minFaves: 250.9,
    minRetweets: -10,
    lang: 'EN',
    since: '2026-12-01',
    until: 'invalid-date',
    noReplies: true,
    noRetweets: true,
    noLinks: true,
    onlyMedia: true,
  });
  assert.equal(
    qFull.query,
    'AI Agent "build in public" (SaaS OR Cursor OR Claude) -spam -giveaway #IndieHacker from:karpathyevil @sama min_faves:250 lang:en since:2026-12-01 -filter:replies -filter:retweets -filter:links filter:media'
  );

  // Tool 2: Post Checker & Fold-Line Splitter edge cases
  const emptyAudit = Tools.auditXPost('   ');
  assert.equal(emptyAudit.empty, true);
  assert.equal(emptyAudit.weightedLen, 0);

  // 140 Chinese characters = exact 280 weighted length (no fold); 141 triggers over_fold at index 140
  const exact140Zh = '测'.repeat(140);
  const a140 = Tools.auditXPost(exact140Zh, { lang: 'zh' });
  assert.equal(a140.weightedLen, 280);
  assert.equal(a140.fold.overFold, false);

  const over142Zh = '测'.repeat(142);
  const a142 = Tools.auditXPost(over142Zh, { lang: 'zh' });
  assert.equal(a142.weightedLen, 284);
  assert.equal(a142.fold.overFold, true);
  assert.equal([...a142.fold.visiblePart].length, 140);
  assert.equal([...a142.fold.foldedPart].length, 2);
  assert.ok(a142.warnings.some((w) => w.code === 'over_fold'));

  // Long external URL counts as 23 weighted chars AND triggers external_link; x.com link counts as 23 WITHOUT external_link penalty
  const longExt = 'Hi https://example.com/' + 'a'.repeat(180);
  const aExt = Tools.auditXPost(longExt, { lang: 'en' });
  assert.equal(aExt.weightedLen, 3 + 23);
  assert.equal(aExt.externalUrls.length, 1);
  assert.ok(aExt.warnings.some((w) => w.code === 'external_link'));

  const xInternal = 'Quote https://x.com/karpathy/status/1234567890123456789';
  const aInt = Tools.auditXPost(xInternal, { lang: 'en' });
  assert.equal(aInt.weightedLen, 6 + 23);
  assert.equal(aInt.externalUrls.length, 0);
  assert.ok(!aInt.warnings.some((w) => w.code === 'external_link'));

  // AI clichés + hashtag overload clamp score >= 15
  const spamDraft = "In today's fast-paced game changer tapestry, delve into https://a.co #a #b #c #d #e";
  const aSpam = Tools.auditXPost(spamDraft, { lang: 'en' });
  assert.ok(aSpam.score >= 15 && aSpam.score < 60);
  assert.ok(aSpam.warnings.some((w) => w.code === 'ai_smell'));
  assert.ok(aSpam.warnings.some((w) => w.code === 'hashtag_spam'));

  // Tool 3: Payout Calculator edge cases
  const pZero = Tools.calculateXPayout({ current90dImpressions: -500, dailyImpressions: 0, verifiedFollowers: -2 });
  assert.equal(pZero.impPct, 0);
  assert.equal(pZero.folPct, 0);
  assert.equal(pZero.etaDays, null);
  assert.equal(pZero.eligibleNow, false);
  assert.equal(pZero.biweeklyUsd.mid, 0);

  const pMet = Tools.calculateXPayout({
    current90dImpressions: 6000000,
    dailyImpressions: 100000,
    verifiedFollowers: 800,
    verifiedSharePct: 25,
    rpmPer1kVerified: 0.03,
    replySharePct: 20,
  });
  assert.equal(pMet.eligibleNow, true);
  assert.equal(pMet.etaDays, 0);
  // 100,000 * 14 * 0.80 * 0.25 = 280,000 verified views -> 280 * $0.03 = $8.40 biweekly mid
  assert.equal(pMet.biweeklyVerifiedViews, 280000);
  assert.equal(pMet.biweeklyUsd.mid, 8.4);
  assert.ok(pMet.biweeklyUsd.lo < pMet.biweeklyUsd.mid && pMet.biweeklyUsd.mid < pMet.biweeklyUsd.hi);
});

test('5. GA4 Measurement ID & conversion tracking coverage', () => {
  const { GA4_ID } = require('../scripts/seo-shared.js');
  assert.equal(GA4_ID, 'G-EDMQGGLN3V');

  const trackedPages = [
    ...ROUTES.flatMap((r) => [r.zhOut, r.enOut]),
    '404.html',
    'account/index.html',
    'success.html',
  ];
  for (const rel of trackedPages) {
    const html = readRel(rel);
    assert.ok(html.includes(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`), `${rel} missing GA4 gtag script`);
    assert.ok(html.includes(`gtag('config','${GA4_ID}')`), `${rel} missing GA4 config call`);
  }

  assert.ok(!readRel('admin/index.html').includes(GA4_ID), 'admin/index.html must exclude GA4 tracking');

  const appJs = readRel('app.js');
  for (const evt of ['cws_install_click', 'checkout_click', 'language_switch']) {
    assert.ok(appJs.includes(`'${evt}'`), `app.js missing GA4 event ${evt}`);
  }

  const toolsJs = readRel('tools.js');
  assert.ok(toolsJs.includes("'tool_interact'"));
  for (const tool of ['x_search_builder', 'x_post_checker', 'x_payout_calculator']) {
    assert.ok(toolsJs.includes(`'${tool}'`), `tools.js missing GA4 tool tracking for ${tool}`);
  }
});
