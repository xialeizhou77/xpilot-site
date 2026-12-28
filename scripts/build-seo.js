#!/usr/bin/env node
'use strict';

/*
 * XPilot Bilingual Static SEO Site Builder:
 * 1. Bundles local CSS (editorial.css + seo-tools.css + subpages.css) into /site.bundle.css (0 external Google Fonts);
 * 2. Generates a static Chinese page and its English counterpart for each route;
 * 3. Generates branded /404.html;
 * 4. Generates multi-language /sitemap.xml with bidirectional xhtml:link hreflang (zh-CN, en, x-default -> /en/...).
 */

const fs = require('node:fs');
const path = require('node:path');

const S = require('./seo-shared');
const HomeLegal = require('./pages-home-legal');
const ToolsVs = require('./pages-tools-vs');
const ToolsExtra = require('./pages-tools-extra');
const Reports = require('./pages-boards');
const snapshot = Reports.prepare(require('../data/boards.json'));

const ROOT = path.resolve(__dirname, '..');

function writeRel(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function buildCssBundle() {
  const parts = ['editorial.css', 'seo-tools.css', 'subpages.css'].map((file) => {
    const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
    return `/* === ${file} === */\n${raw.trim()}\n`;
  });
  writeRel('site.bundle.css', parts.join('\n'));
}

// Editorial dates change only with the main content. Reading the snapshot
// date here keeps repeated builds deterministic, even on a new checkout.
const reportDate = [new Date(snapshot.at).toISOString().slice(0, 10), '2026-12-28'].sort().at(-1);
function route(basePath, render, lastmod) {
  const zhOut = basePath.slice(1) + (basePath.endsWith('/') ? 'index.html' : '');
  return { basePath, zhOut, enOut: 'en/' + zhOut, render, lastmod };
}

function redirectRoute(basePath, targetBasePath) {
  const zhOut = basePath.slice(1) + (basePath.endsWith('/') ? 'index.html' : '');
  const pair = S.routePair(targetBasePath);
  return {
    basePath,
    targetBasePath,
    zhOut,
    enOut: 'en/' + zhOut,
    zhPath: pair.zhPath,
    enPath: pair.enPath,
    zhUrl: pair.zhUrl,
    enUrl: pair.enUrl,
  };
}

function renderRedirectPage(lang, r) {
  const isZh = lang === 'zh';
  const targetPath = isZh ? r.zhPath : r.enPath;
  const targetUrl = isZh ? r.zhUrl : r.enUrl;
  const title = isZh ? '正在跳转至 XPilot 工具目录…' : 'Redirecting to XPilot Tools Directory…';
  const body = isZh
    ? `该独立工具页已整合，正在跳转至 <a href="${S.esc(targetPath)}">XPilot X 工具与插件导航</a>…`
    : `This standalone tool has moved. Redirecting to <a href="${S.esc(targetPath)}">XPilot X Tools &amp; Extensions Directory</a>…`;
  return `<!DOCTYPE html>
<html lang="${isZh ? 'zh-CN' : 'en'}">
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="strict-origin">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${S.esc(title)}</title>
  <link rel="canonical" href="${S.esc(targetUrl)}">
  <meta http-equiv="refresh" content="0; url=${S.esc(targetUrl)}">
  <link rel="icon" href="/favicon.ico?v=flight2" sizes="48x48">
  <link rel="icon" type="image/svg+xml" sizes="any" href="/assets/favicon.svg?v=flight2">
  <script>(function(){var u=${JSON.stringify(targetPath)};try{var s=new URLSearchParams(location.search),k=new URLSearchParams();s.forEach(function(v,p){if(/^utm_(source|medium|campaign|content|id)$/.test(p)&&/^[a-z][a-z0-9 _.-]{0,39}$/i.test(v)&&!/\\d{8}/.test(v))k.set(p,v)});if(k.toString())u+='?'+k.toString()}catch(e){}location.replace(u);})();</script>
  <style>
    body{background:#f8f8f4;color:#151614;display:grid;place-items:center;min-height:100vh;margin:0;font:16px/1.7 system-ui,sans-serif}
    main{width:min(86%,32rem);text-align:center}
    .n-mark{width:36px;vertical-align:middle;margin-right:8px}
    strong{font-size:30px;font-weight:900;letter-spacing:-1px}
    a{font-weight:700;color:inherit;background:linear-gradient(transparent 55%,#c3f83b 55%)}
  </style>
</head>
<body>
  <main><strong>${S.logo}XPilot</strong><p>${body}</p></main>
</body>
</html>
`;
}

const RETIRED_REDIRECTS = [
  redirectRoute('/tools/ai-watermark-cleaner/', '/tools/'),
  redirectRoute('/tools/x-bio-studio/', '/tools/'),
  redirectRoute('/tools/x-topic-cards/', '/tools/'),
];

const ROUTES = [
  route('/', HomeLegal.renderHomePage, reportDate),
  route('/extension/', require('./pages-extension').renderExtensionPage, '2026-12-28'),
  route('/changelog/', require('./pages-changelog').renderChangelogPage, '2026-12-28'),
  route('/features/x-trend-finder/', ToolsVs.renderTrendFinderPage, '2026-12-28'),
  route('/features/top-tweets-by-user/', require('./pages-creator-top').renderCreatorTopPage, reportDate),
  route('/studio/', require('./studio').render, '2026-12-28'),
  route('/tools/', ToolsExtra.renderToolsDirectoryPage, '2026-12-28'),
  route('/tools/x-search-builder/', require('./pages-search-builder').renderSearchBuilderPage, '2026-12-28'),
  route('/tools/x-post-checker/', require('./pages-post-checker').renderPostCheckerPage, '2026-12-28'),
  route('/tools/x-payout-calculator/', require('./pages-payout-calculator').renderPayoutCalculatorPage, '2026-12-28'),
  route('/tools/x-viral-hooks/', require('./pages-viral-hooks').renderViralHooksPage, '2026-12-28'),
  ...Reports.keys.map(key => route(Reports.boardPath(key), lang => Reports.renderBoardPage(lang, key, snapshot), reportDate)),
  route('/vs/twemex/', ToolsVs.renderVsTwemexPage, '2026-12-26'),
  route('/vs/typefully-tweethunter/', ToolsVs.renderVsTypefullyTweetHunterPage, '2026-12-26'),
  route('/pricing/', HomeLegal.renderPricingPage, '2026-12-28'),
  route('/privacy.html', HomeLegal.renderPrivacyPage, '2026-12-27'),
  route('/terms.html', HomeLegal.renderTermsPage, '2026-12-23'),
  route('/refund.html', HomeLegal.renderRefundPage, '2026-12-23'),
];

function buildSitemap() {
  const urlBlocks = [];
  for (const r of ROUTES) {
    const pair = S.routePair(r.basePath);
    for (const loc of [pair.zhUrl, pair.enUrl]) {
      urlBlocks.push(`  <url>
    <loc>${S.esc(loc)}</loc>
    <lastmod>${r.lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="zh-CN" href="${S.esc(pair.zhUrl)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${S.esc(pair.enUrl)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${S.esc(pair.enUrl)}"/>
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join('\n')}
</urlset>
`;
  writeRel('sitemap.xml', xml);
}

function main() {
  buildCssBundle();
  let pageCount = 0;
  for (const r of ROUTES) {
    writeRel(r.zhOut, r.render('zh'));
    writeRel(r.enOut, r.render('en'));
    pageCount += 2;
  }
  writeRel('404.html', HomeLegal.render404Page());
  pageCount += 1;
  for (const r of RETIRED_REDIRECTS) {
    writeRel(r.zhOut, renderRedirectPage('zh', r));
    writeRel(r.enOut, renderRedirectPage('en', r));
  }
  buildSitemap();
  console.log(`[SEO BUILD] Generated site.bundle.css, ${pageCount} static HTML pages (${ROUTES.length} zh-CN + ${ROUTES.length} en + 404.html), ${RETIRED_REDIRECTS.length * 2} legacy redirect stubs, and sitemap.xml (${ROUTES.length * 2} URLs).`);
}

if (require.main === module) {
  main();
}

module.exports = { ROUTES, RETIRED_REDIRECTS, main };
