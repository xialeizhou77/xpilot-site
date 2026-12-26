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
  assert.ok(llms.includes('https://api.xpilot.one/boards'));
  assert.ok(llms.includes('https://xpilot.one/tools/'));
  assert.ok(llms.includes('https://xpilot.one/en/tools/ai-watermark-cleaner/'));
  assert.ok(llms.includes('https://xpilot.one/en/tools/x-bio-studio/'));
  assert.ok(llms.includes('https://xpilot.one/en/tools/x-topic-cards/'));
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

  assert.ok(homeZh.includes('<title>XPilot 官网 (xpilot.one) · X 实时爆款榜、热门长文与全自动运营插件</title>'));
  assert.ok(homeEn.includes('<title>XPilot (xpilot.one) — Live X Viral Boards, Top Articles &amp; Tools</title>'));
  // Lean HTML payload & Core Web Vitals preconnect/preload
  assert.ok(Buffer.byteLength(homeZh) < 130 * 1024, `index.html bloated to ${Buffer.byteLength(homeZh)} bytes`);
  assert.ok(homeZh.includes('<link rel="preconnect" href="https://api.xpilot.one" crossorigin>'));
  assert.ok(homeZh.includes('<link rel="preconnect" href="https://pbs.twimg.com" crossorigin>'));
  assert.ok(homeZh.includes('<link rel="preload" as="image" href="/assets/hero-banner.jpg?v=alpine2" fetchpriority="high">'));
  assert.ok(homeZh.includes('<link rel="alternate" type="text/plain" href="https://xpilot.one/llms.txt"'));
  assert.ok(homeZh.includes('"@type":"ItemList"'));
  assert.ok(homeEn.includes('"@type":"ItemList"'));

  // All new tool pages carry rich FAQPage & CollectionPage structured data and concise EN titles
  for (const pfx of ['', 'en/']) {
    const dir = readRel(pfx + 'tools/index.html');
    assert.ok(dir.includes('"@type":"CollectionPage"'), `${pfx}tools/ missing CollectionPage JSON-LD`);
    assert.ok(dir.includes('"@type":"ItemList"'), `${pfx}tools/ missing ItemList JSON-LD`);
    assert.ok(dir.includes('"@type":"FAQPage"'), `${pfx}tools/ missing FAQPage JSON-LD`);
    for (const slug of ['ai-watermark-cleaner', 'x-bio-studio', 'x-topic-cards']) {
      const html = readRel(`${pfx}tools/${slug}/index.html`);
      assert.ok(html.includes('"@type":"FAQPage"'), `${pfx}tools/${slug}/ missing FAQPage JSON-LD`);
    }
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
  assert.equal(emptyAudit.score, null);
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

  // Audit §8.2 C boundary regressions: ZWJ family emoji, NFC normalization, CJK punctuation URL strip, trailing spaces
  const emoji280 = Tools.auditXPost('a'.repeat(278) + '👨‍👩‍👧‍👦', { lang: 'en' });
  assert.equal(emoji280.weightedLen, 280);
  assert.equal(emoji280.fold.overFold, false);
  assert.equal(emoji280.fold.visiblePart, 'a'.repeat(278) + '👨‍👩‍👧‍👦');

  const emoji281 = Tools.auditXPost('a'.repeat(279) + '👨‍👩‍👧‍👦', { lang: 'en' });
  assert.equal(emoji281.weightedLen, 281);
  assert.equal(emoji281.fold.overFold, true);
  assert.equal(emoji281.fold.visiblePart, 'a'.repeat(279));
  assert.equal(emoji281.fold.foldedPart, '👨‍👩‍👧‍👦', 'ZWJ emoji cluster must never be split across fold');

  assert.equal(Tools.xWeightedLength('e\u0301'), 1, 'NFC normalization must count decomposed é as 1');

  const cjkLinkDraft = '看 https://example.com；正文';
  const cjkAudit = Tools.auditXPost(cjkLinkDraft, { lang: 'zh' });
  assert.deepEqual(cjkAudit.externalUrls, ['https://example.com']);
  assert.equal(Tools.stripExternalUrls(cjkLinkDraft), '看；正文', 'stripping URL before CJK semicolon must keep body text');
  assert.equal(
    Tools.stripExternalUrls('Quote https://x.com/karpathy/status/123 and https://example.com/blog now'),
    'Quote https://x.com/karpathy/status/123 and now'
  );

  const trailingSpaces = Tools.auditXPost('a'.repeat(280) + '   ', { lang: 'en' });
  assert.equal(trailingSpaces.weightedLen, 283);
  assert.equal(trailingSpaces.chars, 283);
  assert.equal(trailingSpaces.fold.overFold, true);
  assert.equal(trailingSpaces.fold.visiblePart, 'a'.repeat(280));
  assert.equal(trailingSpaces.fold.foldedPart, '   ');

  // Tool 3: separate entry metrics and the post-approval scenario.
  const entry = Tools.calculateXPayout({
    verifiedHome90d: 450000, dailyVerifiedHome: 6000, verifiedFollowers: 499,
  });
  assert.equal(entry.etaDays, 50);
  assert.equal(entry.meetsNumericThresholds, false);
  assert.equal(entry.scenario, null);

  const met = Tools.calculateXPayout({
    verifiedHome90d: 500000, dailyVerifiedHome: 6000, verifiedFollowers: 500,
    qualified14d: 280000, rpmUsd: 0.03,
  });
  assert.equal(met.meetsNumericThresholds, true);
  assert.equal(met.etaDays, 0);
  assert.equal(met.scenario.usd14d, 8.4);
  assert.equal(met.scenario.belowMinimum, true);
});

test('5. GA4 Measurement ID, PII query isolation on utility pages & conversion tracking coverage', () => {
  const { GA4_ID } = require('../scripts/seo-shared.js');
  assert.equal(GA4_ID, 'G-EDMQGGLN3V');

  const trackedPages = [
    ...ROUTES.flatMap((r) => [r.zhOut, r.enOut]),
    '404.html',
  ];
  for (const rel of trackedPages) {
    const html = readRel(rel);
    assert.ok(html.includes(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`), `${rel} missing GA4 gtag script`);
    assert.ok(html.includes(`gtag('config','${GA4_ID}',window.xpAnalyticsPage)`), `${rel} missing GA4 config call`);
  }

  // Sensitive utility pages must NEVER load GA4 or leak email parameters
  for (const sensitiveRel of ['admin/index.html', 'account/index.html', 'success.html']) {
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
  for (const tool of ['x_search_builder', 'x_post_checker', 'x_payout_calculator', 'x_vph_compare']) {
    assert.ok(toolsJs.includes(`'${tool}'`), `tools.js missing GA4 tool tracking for ${tool}`);
  }
  assert.ok(!toolsJs.includes('openTop.href = res.topUrl'), 'Search Builder must keep static href on outbound links so GA4 auto-click cannot scrape ?q=');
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

test('7. Views-per-hour two-post comparator, 7-day creator preset & Twitterbot exclusions', () => {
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
    assert.ok(html.includes('id="xp-vph-compare"'), `${rel} missing #xp-vph-compare`);
    assert.ok(html.includes('2,000 /h') && html.includes('10,000 /h'), `${rel} missing default 2,000 /h & 10,000 /h comparison`);
  }

  // Search builder pages include creator_7d preset and static https://x.com/search outbound href
  for (const rel of ['tools/x-search-builder/index.html', 'en/tools/x-search-builder/index.html']) {
    const html = readRel(rel);
    assert.ok(html.includes('data-sb-preset="creator_7d"'), `${rel} missing creator_7d preset`);
    assert.ok(html.includes('id="sb-open-top" class="tool-btn" href="https://x.com/search"'), `${rel} must keep static X search href`);
  }

  // Twitterbot group in robots.txt explicitly disallows utility routes
  const robots = readRel('robots.txt');
  const twBlock = robots.split('User-agent: Twitterbot')[1] || '';
  for (const dis of ['Disallow: /admin/', 'Disallow: /account/', 'Disallow: /success.html']) {
    assert.ok(twBlock.includes(dis), `Twitterbot block missing ${dis}`);
  }
});
