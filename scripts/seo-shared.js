'use strict';

const fs = require('node:fs');
const path = require('node:path');
const localeScript = fs.readFileSync(path.join(__dirname, '../locale.js'), 'utf8');
const SITE_ORIGIN = 'https://xpilot.one';
const CWS_BASE = 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn';
const ASSET_VER = '174';
const LAST_MOD = '2026-12-23';

const WAFFO_PRODUCTS = {
  month: 'PROD_3JnJV7jCsgu0lqmbT9KGLU',
  quarter: 'PROD_115iBCSaBBFYwtcCREZuI0',
  year: 'PROD_1VxiWZ2TgQpRJmV4cbcGrb',
};

function waffoUrl(plan, currency) {
  return `https://pancake.waffo.ai/store/xpilot-ke9cr8c1/product/${WAFFO_PRODUCTS[plan]}?type=onetime&currency=${currency}`;
}

function cwsUrl(campaign) {
  const slug = String(campaign || 'site').replace(/[^a-z0-9_-]/gi, '_');
  return `${CWS_BASE}?utm_source=xpilot.one&utm_medium=seo&utm_campaign=${encodeURIComponent(slug)}`;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Exact sips-verified pixel dimensions per language to eliminate CLS
const MEDIA_DIMS = {
  boards:    { zh: { w: 776, h: 1182 }, en: { w: 776, h: 1182 } },
  batch:     { zh: { w: 840, h: 1023, vw: 738, vh: 900 }, en: { w: 750, h: 888, vw: 750, vh: 888 } },
  creator:   { zh: { w: 840, h: 1023, vw: 738, vh: 900 }, en: { w: 840, h: 1023, vw: 738, vh: 900 } },
  dashboard: { zh: { w: 776, h: 1470 }, en: { w: 776, h: 1470 } },
  inbox:     { zh: { w: 1200, h: 730, vw: 1104, vh: 672 }, en: { w: 2180, h: 1034, vw: 1090, vh: 536 } },
  keyword:   { zh: { w: 1200, h: 730, vw: 1104, vh: 672 }, en: { w: 2180, h: 984, vw: 1090, vh: 500 } },
  likes:     { zh: { w: 840, h: 1023, vw: 738, vh: 900 }, en: { w: 750, h: 969, vw: 750, vh: 968 } },
  outreach:  { zh: { w: 1000, h: 560, vw: 1000, vh: 560 }, en: { w: 1000, h: 560, vw: 1000, vh: 560 } },
  thread:    { zh: { w: 840, h: 1023, vw: 738, vh: 900 }, en: { w: 750, h: 969, vw: 750, vh: 968 } },
  viral:     { zh: { w: 1000, h: 560, vw: 1000, vh: 560 }, en: { w: 1000, h: 560, vw: 1000, vh: 560 } },
};

function shotImgHtml(name, lang, alt, opts = {}) {
  const k = lang === 'zh' ? 'zh' : 'en';
  const d = MEDIA_DIMS[name][k];
  const hasVideo = Boolean(d.vw && d.vh);
  const videoAttrs = hasVideo
    ? ` data-video="/assets/demos/${name}-${k}.mp4" data-vw="${d.vw}" data-vh="${d.vh}"`
    : '';
  // Follow Modern Web Guidance optimize-image-priority:
  // - LCP hero active image gets fetchpriority="high" (never loading="lazy")
  // - Hidden above-the-fold tab images get fetchpriority="low" + loading="lazy"
  // - Standard below-the-fold images get loading="lazy" alone
  let prioAttr = ' loading="lazy"';
  if (opts.lcp) prioAttr = ' fetchpriority="high"';
  else if (opts.hiddenAboveFold) prioAttr = ' fetchpriority="low" loading="lazy"';

  return `<img src="/assets/${name}-${k}.webp" width="${d.w}" height="${d.h}" data-shot="${name}"${videoAttrs} alt="${esc(alt)}"${prioAttr}>`;
}

function routePair(basePath) {
  // basePath examples: '/', '/pricing/', '/privacy.html', '/tools/x-search-builder/'
  const zhPath = basePath;
  const enPath = basePath === '/' ? '/en/' : '/en' + basePath;
  return {
    zhPath,
    enPath,
    zhUrl: SITE_ORIGIN + zhPath,
    enUrl: SITE_ORIGIN + enPath,
  };
}

function organizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: 'XPilot',
    url: `${SITE_ORIGIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_ORIGIN}/assets/icon.png`,
      width: 512,
      height: 512,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'xiatiantian0809@gmail.com',
      contactType: 'customer support',
    },
    sameAs: [
      CWS_BASE,
      'https://github.com/xialeizhou77/xpilot-site',
    ],
  };
}

function softwareApplicationNode(lang) {
  const isZh = lang === 'zh';
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE_ORIGIN}/#software`,
    name: 'XPilot',
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Chrome, Chromium, Microsoft Edge, Brave, Arc',
    inLanguage: isZh ? 'zh-CN' : 'en',
    url: isZh ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/en/`,
    installUrl: CWS_BASE,
    downloadUrl: CWS_BASE,
    screenshot: isZh ? `${SITE_ORIGIN}/assets/og-zh.png` : `${SITE_ORIGIN}/assets/og-en.png`,
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    description: isZh
      ? '原生嵌入 X (Twitter) 右侧栏的热点挖掘雷达、任意博主 7 天爆款透视与 AI 内容自动运营 Chrome 插件，普通免费 X 账号与蓝 V 创作者皆可用。'
      : 'Chrome extension embedded in the X (Twitter) sidebar for real-time viral trend velocity, any creator’s 7-day top posts, 20-keyword monitoring, Option+P pre-flight checks, AI voice cloning, and native scheduling.',
    featureList: isZh
      ? [
        '免蓝 V 6+1 实时热点榜与信息流每小时流速雷达（自动隐藏推广广告）',
        '透视任意 X 博主近 7/30 天高曝光原创代表作与账号注册属地/改名核验',
        '24 小时最多 20 个赛道关键词与话题精准监控',
        'Option+P 本地 0ms 加权 280 字数、折叠线与外链降权体检',
        '一键克隆写作分身、跨榜批量写稿并写入 X 官方原生排期',
        '90 天涨粉效率归因、500 万认证曝光达标进度与创作者收益预估',
      ]
      : [
        'Live in-feed views-per-hour velocity radar & automatic promoted-ad hiding (no X Premium required)',
        'Inspect any X creator’s 7-day & 30-day top original posts plus public account region & rename history (Twemex alternative)',
        '24-hour keyword & topic monitor for up to 20 keywords with retweets filtered out',
        'Option+P offline 280 weighted character, fold-line, link penalty, and AI cliché pre-flight checker',
        'Creator writing voice cloning & batch native X post scheduling using built-in X Grok or BYOK',
        '90-day follower conversion attribution & 5M impressions creator payout analytics',
      ],
    offers: isZh
      ? [
        { '@type': 'Offer', name: '7 天全功能免费试用（免绑卡）', price: '0', priceCurrency: 'CNY', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro 月度通行证（单次买断）', price: '29.90', priceCurrency: 'CNY', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro 季度通行证（单次买断）', price: '84.50', priceCurrency: 'CNY', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro 年度通行证（单次买断）', price: '299.00', priceCurrency: 'CNY', availability: 'https://schema.org/InStock' },
      ]
      : [
        { '@type': 'Offer', name: '7-Day Full-Feature Free Trial (No Card)', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro Monthly Pass (One-Time)', price: '4.49', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro Quarterly Pass (One-Time)', price: '12.49', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        { '@type': 'Offer', name: 'XPilot Pro Yearly Pass (One-Time)', price: '44.90', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
      ],
  };
}

function faqNode(faqs) {
  if (!Array.isArray(faqs) || !faqs.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: a,
      },
    })),
  };
}

function breadcrumbNode(crumbs) {
  if (!Array.isArray(crumbs) || !crumbs.length) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, url], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name,
      item: url.startsWith('http') ? url : SITE_ORIGIN + url,
    })),
  };
}

function renderHead({
  lang,
  basePath,
  title,
  description,
  noindex = false,
  jsonLdGraph = [],
  styles = [],
  version = ASSET_VER,
  scripts = ['/app.js'],
}) {
  const isZh = lang === 'zh';
  const htmlLang = isZh ? 'zh-CN' : 'en';
  const pair = routePair(basePath);
  const canonical = isZh ? pair.zhUrl : pair.enUrl;
  const ogImage = isZh ? `${SITE_ORIGIN}/assets/og-zh.png` : `${SITE_ORIGIN}/assets/og-en.png`;
  const ogImageAlt = isZh
    ? 'XPilot · X (推特) 热点挖掘雷达、任意博主 7 天爆款透视与 AI 自动运营 Chrome 插件'
    : 'XPilot — X (Twitter) Viral Trend Radar, Creator 7-Day Top Posts & AI Growth Copilot';
  const ogLocale = isZh ? 'zh_CN' : 'en_US';
  const ogAltLocale = isZh ? 'en_US' : 'zh_CN';

  const hreflangHtml = noindex
    ? ''
    : `  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" hreflang="zh-CN" href="${esc(pair.zhUrl)}">
  <link rel="alternate" hreflang="en" href="${esc(pair.enUrl)}">
  <link rel="alternate" hreflang="x-default" href="${esc(pair.enUrl)}">
  <script>${localeScript}</script>\n`;

  const robotsHtml = noindex ? '  <meta name="robots" content="noindex,nofollow">\n' : '';

  const ldScript = jsonLdGraph.length
    ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>\n`
    : '';

  const scriptTags = scripts
    .map((src) => `  <script defer src="${src}?v=${version}"></script>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
${robotsHtml}  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
${hreflangHtml}  <meta property="og:type" content="website">
  <meta property="og:site_name" content="XPilot">
  <meta property="og:locale" content="${ogLocale}">
  <meta property="og:locale:alternate" content="${ogAltLocale}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ogImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ogImage}">
  <meta name="twitter:image:alt" content="${esc(ogImageAlt)}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon.png">
  <link rel="icon" type="image/png" sizes="128x128" href="/assets/brand.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
  <link rel="stylesheet" href="/site.bundle.css?v=${ASSET_VER}">
${styles.map(href => `  <link rel="stylesheet" href="${href}?v=${version}">\n`).join('')}${ldScript}${scriptTags}
</head>`;
}

function renderHeader({ lang, basePath, campaign, isHome = false }) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const homeHref = isZh ? '/' : '/en/';
  const pair = routePair(basePath);

  const navItems = isHome
    ? (isZh
      ? [
        ['#hero-deck', '免蓝V挖热点'],
        ['#engine', 'AI 分身排期'],
        ['#autopilot', '关键词巡检'],
        ['#tools-hub', '免费工具'],
        ['#pricing', '价格方案'],
        ['/account/', '会员中心'],
        ['#faq', '常见问题'],
      ]
      : [
        ['#hero-deck', 'Trend Radar'],
        ['#engine', 'Voice & Schedule'],
        ['#autopilot', 'Keyword Patrol'],
        ['#tools-hub', 'Free Tools'],
        ['#pricing', 'Pricing'],
        ['/account/', 'Account'],
        ['#faq', 'FAQ'],
      ])
    : (isZh
      ? [
        [`${pfx}/features/x-trend-finder/`, '热点挖掘专题'],
        [`${pfx}/tools/x-search-builder/`, '爆款搜索器'],
        [`${pfx}/tools/x-post-checker/`, '280字数体检'],
        [`${pfx}/tools/x-payout-calculator/`, '收益计算器'],
        [`${pfx}/pricing/`, '价格方案'],
        ['/account/', '会员中心'],
      ]
      : [
        [`${pfx}/features/x-trend-finder/`, 'Trend Finder'],
        [`${pfx}/tools/x-search-builder/`, 'Search Builder'],
        [`${pfx}/tools/x-post-checker/`, 'Post Checker'],
        [`${pfx}/tools/x-payout-calculator/`, 'Payout Calc'],
        [`${pfx}/pricing/`, 'Pricing'],
        ['/account/', 'Account'],
      ]);

  return `  <header id="site-header">
    <div class="wrap bar">
      <a class="brand" href="${homeHref}"><img src="/assets/brand.png" width="32" height="32" alt="XPilot">XPilot</a>
      <nav id="nav" aria-label="${isZh ? '主导航' : 'Main navigation'}">
        ${navItems.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('\n        ')}
      </nav>
      <div class="lang" aria-label="${isZh ? '切换语言' : 'Language switcher'}">
        <a class="lang-link${isZh ? ' is-active' : ''}" href="${pair.zhPath}" hreflang="zh-CN"${isZh ? ' aria-current="page"' : ''}>中文</a>
        <a class="lang-link${!isZh ? ' is-active' : ''}" href="${pair.enPath}" hreflang="en"${!isZh ? ' aria-current="page"' : ''}>EN</a>
      </div>
      <a class="btn nav-cta" href="${esc(cwsUrl(campaign))}">${isZh ? '免费试用 ↗' : 'Free Trial ↗'}</a>
      <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu">☰</button>
    </div>
  </header>`;
}

function renderFooter(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const homeHref = isZh ? '/' : '/en/';
  return `  <footer>
    <div class="wrap">
      <a class="brand" href="${homeHref}"><img src="/assets/brand.png" width="30" height="30" alt="XPilot">XPilot</a>
      <a href="${pfx}/features/x-trend-finder/">${isZh ? 'X 热点挖掘' : 'X Trend Finder'}</a>
      <a href="${pfx}/tools/x-search-builder/">${isZh ? '爆款搜索器' : 'Search Builder'}</a>
      <a href="${pfx}/tools/x-post-checker/">${isZh ? '字数降权体检' : 'Post Checker'}</a>
      <a href="${pfx}/tools/x-payout-calculator/">${isZh ? '蓝V收益计算' : 'Payout Calculator'}</a>
      <a href="${pfx}/vs/twemex/">${isZh ? 'Twemex 平替' : 'Twemex Alternative'}</a>
      <a href="${pfx}/vs/typefully-tweethunter/">${isZh ? 'Tweet Hunter 平替' : 'vs Tweet Hunter'}</a>
      <a href="${pfx}/pricing/">${isZh ? '价格方案' : 'Pricing'}</a>
      <a href="/account/">${isZh ? '会员中心' : 'Account'}</a>
      <a href="${pfx}/terms.html">${isZh ? '服务条款' : 'Terms'}</a>
      <a href="${pfx}/privacy.html">${isZh ? '隐私政策' : 'Privacy'}</a>
      <a href="${pfx}/refund.html">${isZh ? '退款政策' : 'Refunds'}</a>
      <a href="mailto:xiatiantian0809@gmail.com">${isZh ? '联系支持 ↗' : 'Support ↗'}</a>
    </div>
  </footer>`;
}

function renderHubCards(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const cards = isZh
    ? [
      ['免费工具', '', `${pfx}/tools/x-search-builder/`, 'X / 推特爆款高级搜索指令生成器', '可视化设置点赞门槛 min_faves、时间范围、语言与去回复/去外链过滤，一键直跳 X 搜出赛道真爆款。', '打开搜索生成器 →'],
      ['免费工具', '', `${pfx}/tools/x-post-checker/`, 'X 280 加权字数、折叠线 & 外链降权体检器', '100% 复用插件本地算法，0ms 检测中日韩双倍权值、t.co 链接 23 字折算、「显示更多」截断位置与 AI 套话。', '立即检测推文草稿 →'],
      ['免费工具', '', `${pfx}/tools/x-payout-calculator/`, 'X 蓝 V 创作者收益 & 500 万曝光达标计算器', '输入当前曝光与认证读者占比，测算距离 500 万门槛还需几天、以及每 14 天双周广告分成预估区间。', '测算曝光与收益 →'],
      ['热点专题', 'guide', `${pfx}/features/x-trend-finder/`, '免蓝 V 实时热点挖掘与任意博主 7 天代表作透视', '普通免费 X 账号装上即用：6+1 实时公开热榜、信息流每小时流速标、大 V 爆款透视与 20 关键词监控。', '查看热点挖掘指南 →'],
      ['插件平替', 'vs', `${pfx}/vs/twemex/`, 'Twemex 停更替代方案：原生适配 x.com 侧边栏', '承接 Twemex 停更后的侧栏爆款检索刚需，一键提取任意博主 7/30 天高曝光原创帖并核验账号属地改名记录。', '对比 Twemex 差异 →'],
      ['高性价比', 'vs', `${pfx}/vs/typefully-tweethunter/`, 'Typefully & Tweet Hunter 平替：告别 $49/月自动扣费', '无需第三方 OAuth 授权外部后台，原生嵌在 X 右侧栏直接写入官方排期，7 天免绑卡试用 + ¥29.9 起按需买断。', '查看三方深度对比 →'],
    ]
    : [
      ['Free Tool', '', `${pfx}/tools/x-search-builder/`, 'X (Twitter) Advanced Viral Search Builder', 'Visually combine min_faves, date windows, creator handles, language, and reply/link filters to surface viral posts on X.', 'Open Search Builder →'],
      ['Free Tool', '', `${pfx}/tools/x-post-checker/`, 'X 280 Weighted Character & Link Penalty Checker', 'Instant offline pre-flight check for X’s 280 weighted limit, "Show more" fold cutoff, external link reach penalty, and AI clichés.', 'Audit a Draft Free →'],
      ['Free Tool', '', `${pfx}/tools/x-payout-calculator/`, 'X Creator Payout & 5M Impressions Calculator', 'Estimate days remaining to hit 5M impressions / 500 verified followers and model biweekly X revenue sharing payouts.', 'Calculate Payouts →'],
      ['Feature Guide', 'guide', `${pfx}/features/x-trend-finder/`, 'X Viral Trend Finder & Creator 7-Day Top Posts', 'Works on free X accounts without X Premium: live feed velocity badges, ad-free browsing, creator top posts & 20-keyword radar.', 'Explore Trend Radar →'],
      ['Comparison', 'vs', `${pfx}/vs/twemex/`, 'Best Twemex Alternative for X.com (2026)', 'Replace broken Twemex with a native X.com sidebar showing any creator’s 7/30-day top original posts, live velocity & account history.', 'See Twemex Comparison →'],
      ['Comparison', 'vs', `${pfx}/vs/typefully-tweethunter/`, 'XPilot vs Typefully & Tweet Hunter ($4.49 vs $49/mo)', 'Skip $29–$49/mo auto-renewing dashboards. Draft with built-in X Grok and schedule natively inside X with a one-time pass.', 'Compare All Three →'],
    ];

  return cards
    .map(([tag, cls, href, h3, p, go]) => `          <a class="hub-card" href="${href}">
            <div>
              <span class="hub-tag${cls ? ' ' + cls : ''}">${esc(tag)}</span>
              <h3>${esc(h3)}</h3>
              <p>${esc(p)}</p>
            </div>
            <span class="hub-go">${esc(go)}</span>
          </a>`)
    .join('\n');
}

function renderFaqBox(lang, faqs, heading) {
  const isZh = lang === 'zh';
  const title = heading || (isZh ? '常见问题' : 'Frequently Asked Questions');
  return `      <section class="seo-faq-box" aria-labelledby="page-faq-title">
        <h2 id="page-faq-title">${esc(title)}</h2>
        <div class="faq-list">
          ${faqs.map(([q, a], idx) => `<details${idx === 0 ? ' open' : ''}>
            <summary><span>${esc(q)}</span></summary>
            <p>${esc(a)}</p>
          </details>`).join('\n          ')}
        </div>
      </section>`;
}

function renderCtaBanner(lang, campaign, customTitle, customSub) {
  const isZh = lang === 'zh';
  const title = customTitle || (isZh
    ? '装入 Chrome，在 X 侧边栏直接实时挖掘热点与爆款'
    : 'Install XPilot in Chrome — Spot Viral X Trends & Schedule Natively');
  const sub = customSub || (isZh
    ? '普通免费 X 账号与蓝 V 创作者皆可用 · 打开 X 自动享 7 天全功能免费试用（免注册免绑卡 · 到期绝不自动扣费）'
    : 'Works with free X accounts & X Premium creators · Instant 7-day full-feature free trial with zero sign-up, credit card, or auto-renewal.');
  const btn = isZh ? '免费试用 · 添加至 Chrome ↗' : 'Free Trial · Add to Chrome ↗';
  return `      <section class="seo-cta-banner">
        <h2>${esc(title)}</h2>
        <p>${esc(sub)}</p>
        <a class="btn primary" href="${esc(cwsUrl(campaign))}">${esc(btn)}</a>
      </section>`;
}

module.exports = {
  SITE_ORIGIN,
  CWS_BASE,
  ASSET_VER,
  LAST_MOD,
  MEDIA_DIMS,
  waffoUrl,
  cwsUrl,
  esc,
  shotImgHtml,
  routePair,
  organizationNode,
  softwareApplicationNode,
  faqNode,
  breadcrumbNode,
  renderHead,
  renderHeader,
  renderFooter,
  renderHubCards,
  renderFaqBox,
  renderCtaBanner,
};
