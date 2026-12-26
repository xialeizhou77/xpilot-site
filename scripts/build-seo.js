#!/usr/bin/env node
'use strict';

/*
 * XPilot Bilingual Static SEO Site Builder:
 * 1. Bundles local CSS (editorial.css + seo-tools.css) into /site.bundle.css (0 external Google Fonts);
 * 2. Generates 11 pure static Chinese pages at /... (<html lang="zh-CN">) and 11 pure static English pages at /en/... (<html lang="en">);
 * 3. Generates branded /404.html;
 * 4. Generates multi-language /sitemap.xml with bidirectional xhtml:link hreflang (zh-CN, en, x-default -> /en/...).
 */

const fs = require('node:fs');
const path = require('node:path');

const S = require('./seo-shared');
const HomeLegal = require('./pages-home-legal');
const ToolsVs = require('./pages-tools-vs');
const ToolsExtra = require('./pages-tools-extra');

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

const ROUTES = [
  { basePath: '/', zhOut: 'index.html', enOut: 'en/index.html', priority: '1.0', changefreq: 'weekly', render: HomeLegal.renderHomePage },
  { basePath: '/features/x-trend-finder/', zhOut: 'features/x-trend-finder/index.html', enOut: 'en/features/x-trend-finder/index.html', priority: '0.9', changefreq: 'weekly', render: ToolsVs.renderTrendFinderPage },
  { basePath: '/tools/', zhOut: 'tools/index.html', enOut: 'en/tools/index.html', priority: '0.92', changefreq: 'weekly', render: ToolsExtra.renderToolsDirectoryPage },
  { basePath: '/tools/x-search-builder/', zhOut: 'tools/x-search-builder/index.html', enOut: 'en/tools/x-search-builder/index.html', priority: '0.9', changefreq: 'monthly', render: ToolsVs.renderSearchBuilderPage },
  { basePath: '/tools/x-post-checker/', zhOut: 'tools/x-post-checker/index.html', enOut: 'en/tools/x-post-checker/index.html', priority: '0.9', changefreq: 'monthly', render: ToolsVs.renderPostCheckerPage },
  { basePath: '/tools/x-payout-calculator/', zhOut: 'tools/x-payout-calculator/index.html', enOut: 'en/tools/x-payout-calculator/index.html', priority: '0.9', changefreq: 'monthly', render: ToolsVs.renderPayoutCalculatorPage },
  { basePath: '/tools/ai-watermark-cleaner/', zhOut: 'tools/ai-watermark-cleaner/index.html', enOut: 'en/tools/ai-watermark-cleaner/index.html', priority: '0.88', changefreq: 'monthly', render: ToolsExtra.renderWatermarkCleanerPage },
  { basePath: '/tools/x-bio-studio/', zhOut: 'tools/x-bio-studio/index.html', enOut: 'en/tools/x-bio-studio/index.html', priority: '0.88', changefreq: 'monthly', render: ToolsExtra.renderBioStudioPage },
  { basePath: '/tools/x-topic-cards/', zhOut: 'tools/x-topic-cards/index.html', enOut: 'en/tools/x-topic-cards/index.html', priority: '0.88', changefreq: 'monthly', render: ToolsExtra.renderTopicCardsPage },
  { basePath: '/vs/twemex/', zhOut: 'vs/twemex/index.html', enOut: 'en/vs/twemex/index.html', priority: '0.85', changefreq: 'monthly', render: ToolsVs.renderVsTwemexPage },
  { basePath: '/vs/typefully-tweethunter/', zhOut: 'vs/typefully-tweethunter/index.html', enOut: 'en/vs/typefully-tweethunter/index.html', priority: '0.85', changefreq: 'monthly', render: ToolsVs.renderVsTypefullyTweetHunterPage },
  { basePath: '/pricing/', zhOut: 'pricing/index.html', enOut: 'en/pricing/index.html', priority: '0.85', changefreq: 'weekly', render: HomeLegal.renderPricingPage },
  { basePath: '/privacy.html', zhOut: 'privacy.html', enOut: 'en/privacy.html', priority: '0.4', changefreq: 'yearly', render: HomeLegal.renderPrivacyPage },
  { basePath: '/terms.html', zhOut: 'terms.html', enOut: 'en/terms.html', priority: '0.4', changefreq: 'yearly', render: HomeLegal.renderTermsPage },
  { basePath: '/refund.html', zhOut: 'refund.html', enOut: 'en/refund.html', priority: '0.4', changefreq: 'yearly', render: HomeLegal.renderRefundPage },
];

function buildSitemap() {
  const urlBlocks = [];
  for (const r of ROUTES) {
    const pair = S.routePair(r.basePath);
    for (const loc of [pair.zhUrl, pair.enUrl]) {
      urlBlocks.push(`  <url>
    <loc>${S.esc(loc)}</loc>
    <lastmod>${S.LAST_MOD}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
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
