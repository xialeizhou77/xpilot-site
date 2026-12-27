#!/usr/bin/env node
'use strict';

/*
 * XPilot Bilingual Static SEO Site Builder:
 * 1. Bundles local CSS (editorial.css + seo-tools.css) into /site.bundle.css (0 external Google Fonts);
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
  const parts = ['editorial.css', 'seo-tools.css'].map((file) => {
    const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
    return `/* === ${file} === */\n${raw.trim()}\n`;
  });
  writeRel('site.bundle.css', parts.join('\n'));
}

// Editorial dates change only with the main content. Reading the snapshot
// date here keeps repeated builds deterministic, even on a new checkout.
const reportDate = [new Date(snapshot.at).toISOString().slice(0, 10), '2026-12-27'].sort().at(-1);
function route(basePath, render, lastmod) {
  const zhOut = basePath.slice(1) + (basePath.endsWith('/') ? 'index.html' : '');
  return { basePath, zhOut, enOut: 'en/' + zhOut, render, lastmod };
}

const ROUTES = [
  route('/', HomeLegal.renderHomePage, reportDate),
  route('/extension/', require('./pages-extension').renderExtensionPage, '2026-12-27'),
  route('/features/x-trend-finder/', ToolsVs.renderTrendFinderPage, '2026-12-27'),
  route('/studio/', require('./studio').render, '2026-12-27'),
  route('/tools/', ToolsExtra.renderToolsDirectoryPage, '2026-12-27'),
  route('/tools/x-search-builder/', require('./pages-search-builder').renderSearchBuilderPage, '2026-12-27'),
  route('/tools/x-post-checker/', require('./pages-post-checker').renderPostCheckerPage, '2026-12-27'),
  ...Reports.keys.map(key => route(Reports.boardPath(key), lang => Reports.renderBoardPage(lang, key, snapshot), reportDate)),
  route('/vs/twemex/', ToolsVs.renderVsTwemexPage, '2026-12-26'),
  route('/vs/typefully-tweethunter/', ToolsVs.renderVsTypefullyTweetHunterPage, '2026-12-26'),
  route('/pricing/', HomeLegal.renderPricingPage, '2026-12-27'),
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
  buildSitemap();
  console.log(`[SEO BUILD] Generated site.bundle.css, ${pageCount} static HTML pages (${ROUTES.length} zh-CN + ${ROUTES.length} en + 404.html), and sitemap.xml (${ROUTES.length * 2} URLs).`);
}

if (require.main === module) {
  main();
}

module.exports = { ROUTES, main };
