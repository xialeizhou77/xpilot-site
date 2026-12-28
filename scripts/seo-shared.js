'use strict';

const fs = require('node:fs');
const path = require('node:path');
const localeScript = fs.readFileSync(path.join(__dirname, '../locale.js'), 'utf8');
const SITE_ORIGIN = 'https://xpilot.one';
const CWS_BASE = 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn';
const GA4_ID = 'G-EDMQGGLN3V';
const ASSET_VER = '194';
const shareImage = lang => `${SITE_ORIGIN}/assets/site-${lang === 'zh' ? 'zh' : 'en'}.png?v=flight2`;
const logo = '<svg class="n-mark" viewBox="0 0 100 92" fill="currentColor" aria-hidden="true"><path d="M2 8H31L92 88H64Z M3 88L34 52L44 65L24 88ZM51 32L66 15L56 11L98 1L88 42L81 29L62 46Z"/></svg>';

const WAFFO_PRODUCTS = {
  month: 'PROD_3JnJV7jCsgu0lqmbT9KGLU',
  quarter: 'PROD_115iBCSaBBFYwtcCREZuI0',
  year: 'PROD_1VxiWZ2TgQpRJmV4cbcGrb',
};

function waffoUrl(plan, currency) {
  return `https://pancake.waffo.ai/store/xpilot-ke9cr8c1/product/${WAFFO_PRODUCTS[plan]}?type=onetime&currency=${currency}`;
}

// Calculate comparisons in cents. The checkout always charges the full pass.
function passes(lang) {
  const zh = lang === 'zh';
  const money = cents => (zh ? '¥' : '$') + (cents / 100).toFixed(2);
  const prices = [
    ['month', '月卡', '1 month', 1, 2990, 449],
    ['quarter', '季卡', '3 months', 3, 8450, 1249],
    ['year', '年卡', '12 months', 12, 29900, 4490],
  ];
  const monthly = prices[0][zh ? 4 : 5];
  return prices.map(([plan, name, duration, months, cny, usd]) => {
    const price = zh ? cny : usd;
    const avg = money(Math.round(price / months));
    return {
      plan, label:zh ? name : duration, months,
      price:money(price).replace(/\.00$/, ''),
      monthly:zh ? `约 ${avg}/月` : `About ${avg}/mo`,
      savings:money(monthly * months - price),
    };
  });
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

function routePair(basePath) {
  // basePath examples: '/', '/pricing/', '/privacy.html', '/tools/'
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
    alternateName: ['X Pilot', 'xpilot.one'],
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

function webSiteNode(lang) {
  const isZh = lang === 'zh';
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: 'XPilot',
    alternateName: ['X Pilot', 'xpilot.one'],
    inLanguage: isZh ? ['zh-CN', 'en'] : ['en', 'zh-CN'],
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
  };
}

function softwareApplicationNode(lang) {
  const zh = lang === 'zh';
  const home = SITE_ORIGIN + (zh ? '/' : '/en/');
  const priceCurrency = zh ? 'CNY' : 'USD';
  const offer = (name, price) => ({
    '@type': 'Offer', name, priceCurrency, price, url: home + 'pricing/',
  });
  return {
    '@type': 'SoftwareApplication',
    '@id': SITE_ORIGIN + '/#software',
    name: 'XPilot',
    alternateName: 'X Pilot',
    identifier: CWS_BASE.split('/').at(-1),
    applicationCategory: 'BrowserApplication',
    softwareRequirements: 'Google Chrome',
    inLanguage: ['zh-CN', 'en', 'ja', 'ko'],
    url: home + 'extension/',
    installUrl: CWS_BASE,
    sameAs: CWS_BASE,
    image: SITE_ORIGIN + '/assets/icon.png',
    publisher: { '@id': SITE_ORIGIN + '/#organization' },
    description: zh
      ? 'XPilot 是一款独立的 X（推特）Chrome 插件，可查看每小时浏览量和博主近 7 天热门推文，用 AI 起草帖子，确认后提交到 X 原生排期。'
      : 'XPilot is an independent Chrome extension for X (Twitter). Compare views per hour, find a creator’s top posts this week and review AI drafts before scheduling on X.',
    offers: [
      offer(zh ? '免费试用 7 天' : '7-day free trial', '0'),
      ...passes(lang).map(pass => offer('XPilot Pro · ' + pass.label, pass.price.slice(1))),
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

function itemListNode({ name, items }) {
  if (!Array.isArray(items) || !items.length) return null;
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map(([itemName, url], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: itemName,
      url: url.startsWith('http') ? url : SITE_ORIGIN + url,
    })),
  };
}

// Runs before locale redirection or any third-party resource. Keep navigation
// options separate from the URL sent to analytics. Never report a raw 404 path.
function cleanPublicLocation(route) {
  try {
    const url = new URL(location.href);
    if (!/^https?:$/.test(url.protocol)) return;
    const page = new URL(route, url.origin);
    const query = new URLSearchParams();
    for (const [key, value] of url.searchParams) {
      if (query.has(key)) continue;
      if (key === 'lang' && /^(zh|en)([-_][a-z]{2})?$/i.test(value)) query.set(key, value);
      if (key === 'demo' && /^(boards|viral|creator|voice|batch|plan|keyword|outreach|inbox|thread|likes|dashboard)$/.test(value)) query.set(key, value);
      if (/^utm_(source|medium|campaign|content|id)$/.test(key)
          && /^[a-z][a-z0-9 _.-]{0,39}$/i.test(value) && !/\d{8}/.test(value)) {
        query.set(key, value);
        page.searchParams.set(key, value);
      }
    }
    url.search = query.toString();
    // The studio only accepts an X status ID in a local draft handoff.
    const reference = /^\/(en\/)?studio\/$/.test(route) &&
      /^#write\?(?:saved=status(?:%3A|:)|post=)\d{1,22}$/i.test(url.hash);
    if (!reference && !/^#[a-z][a-z0-9_-]{0,48}$/i.test(url.hash)) url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state, '', url.href);
    const sources = {
      v2ex: ['v2ex.com'], reddit: ['reddit.com', 'redd.it'], linuxdo: ['linux.do'], github: ['github.com'],
      juejin: ['juejin.cn', 'link.juejin.cn'], zhihu: ['zhihu.com', 'zhuanlan.zhihu.com', 'link.zhihu.com'],
      sspai: ['sspai.com'], sideprojectors: ['sideprojectors.com'], peerpush: ['peerpush.net'],
      uneed: ['uneed.best'], launchingnext: ['launchingnext.com'], alternative_me: ['alternative.me'],
      alternativeto: ['alternativeto.net'], saashub: ['saashub.com'], ezindie: ['ezindie.com'],
      neewp: ['neewp.com'], extpose: ['extpose.com'], crxsoso: ['crxsoso.com'], ruanyf: ['ruanyifeng.com'],
      openlaunch: ['open-launch.com'], awesomeindie: ['awesomeindie.com'], soloxin: ['solo.xin'],
      startupbase: ['startupbase.io'],
      x: ['x.com', 'twitter.com', 't.co'], google: ['google.com', 'google.cn', 'google.co.uk', 'google.co.jp'],
      bing: ['bing.com'], chatgpt: ['chatgpt.com', 'chat.openai.com'], perplexity: ['perplexity.ai'],
      claude: ['claude.ai'], gemini: ['gemini.google.com'], copilot: ['copilot.microsoft.com'],
      producthunt: ['producthunt.com'], hackernews: ['news.ycombinator.com'], indiehackers: ['indiehackers.com'],
      extension: [], direct: [], other: [],
    };
    const classify = (host) => {
      if (!host) return '';
      if (Object.hasOwn(sources, host)) return host;
      // Prefer a specific service (gemini.google.com) over its parent domain.
      const exact = Object.keys(sources).find(key => sources[key].includes(host));
      return exact || Object.keys(sources).find(key => sources[key].some(domain => host.endsWith('.' + domain))) || '';
    };
    let referrer = '';
    try {
      const ref = new URL(document.referrer);
      if (/^https?:$/.test(ref.protocol)) referrer = ref.origin + '/';
    } catch {}
    // This runs before locale.js. Its automatic navigation can replace the
    // external referrer with xpilot.one. Carry only a known source label.
    const tag = (query.get('utm_source') || '').toLowerCase();
    const host = referrer && referrer !== url.origin + '/' ? new URL(referrer).hostname : '';
    const source = classify(tag) || classify(host);
    window.xpRefSource = source || (tag || host ? 'other' : 'direct');
    if (route !== '/404.html') {
      try {
        const key = 'xp_redirect_source';
        const prior = sessionStorage.getItem(key);
        if (prior && Object.hasOwn(sources, prior) && !host && !tag) window.xpRefSource = prior;
        if (source) sessionStorage.setItem(key, source);
      } catch {}
    }
    window.xpAnalyticsPage = { page_location: page.href, page_referrer: referrer, page_path: route };
  } catch {
    // No configuration or collection when URL scrubbing is unavailable.
  }
}

function renderHead({
  lang,
  basePath,
  title,
  description,
  noindex = false,
  jsonLdGraph = [],
  styles = [],
  extraHead = '',
  version = ASSET_VER,
  scripts = ['/app.js'],
}) {
  const isZh = lang === 'zh';
  const htmlLang = isZh ? 'zh-CN' : 'en';
  const pair = routePair(basePath);
  const canonical = isZh ? pair.zhUrl : pair.enUrl;
  const ogImage = shareImage(lang);
  const ogImageAlt = isZh
    ? 'XPilot 的飞行猫和 X 热榜、写稿、排期工具介绍'
    : 'XPilot’s flying cat and tools for finding X trends, writing and scheduling posts';
  const ogLocale = isZh ? 'zh_CN' : 'en_US';
  const ogAltLocale = isZh ? 'en_US' : 'zh_CN';

  const hreflangHtml = noindex
    ? ''
    : `  <link rel="canonical" href="${esc(canonical)}">
  <link rel="alternate" hreflang="zh-CN" href="${esc(pair.zhUrl)}">
  <link rel="alternate" hreflang="en" href="${esc(pair.enUrl)}">
  <link rel="alternate" hreflang="x-default" href="${esc(pair.enUrl)}">
  <link rel="alternate" type="text/plain" href="${SITE_ORIGIN}/llms.txt" title="XPilot LLMs Guide">
  <script>${localeScript}</script>\n`;

  const robotsHtml = noindex
    ? '  <meta name="robots" content="noindex,nofollow">\n'
    : '  <meta name="robots" content="max-image-preview:large">\n';

  // Connect each canonical document to the entities it actually describes.
  // Snapshot titles are external text. Escape '<' even inside JSON script blocks.
  const graph = jsonLdGraph.filter(Boolean).map(node => ({ ...node }));
  if (!noindex) {
    const byType = type => graph.find(node => node['@type'] === type);
    const page = byType('CollectionPage') || byType('WebPage') || { '@type': 'WebPage' };
    if (!graph.includes(page)) graph.push(page);
    Object.assign(page, {
      '@id': canonical + '#webpage', url: canonical, name: title, description, inLanguage: htmlLang,
      isPartOf: { '@id': SITE_ORIGIN + '/#website' },
      publisher: { '@id': SITE_ORIGIN + '/#organization' },
    });
    const linkNode = (node, property, fragment) => {
      if (!node) return;
      node['@id'] ||= canonical + fragment;
      page[property] = { '@id': node['@id'] };
    };
    linkNode(byType('BreadcrumbList'), 'breadcrumb', '#breadcrumbs');
    linkNode(byType('ItemList') || byType('WebApplication'), 'mainEntity', '#content');
    linkNode(byType('SoftwareApplication'), 'about', '#software');
    if (page.about && !page.mainEntity) page.mainEntity = page.about;
  }
  const ldScript = graph.length
    ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>\n`
    : '';

  if (!noindex) {
    styles = ['/library.css', '/command-palette.css', ...styles];
    scripts = ['/library.js', '/command-palette.js', ...scripts];
  }
  const scriptTags = scripts
    .map((src) => `  <script defer src="${src}?v=${version}"></script>`)
    .join('\n');

  const publicPath = noindex ? '/404.html' : new URL(canonical).pathname;
  // Search terms, drafts and post analytics stay out of third-party analytics.
  const localTool = ['/studio/', '/tools/x-search-builder/', '/tools/x-post-checker/', '/tools/x-viral-hooks/', '/features/top-tweets-by-user/'].includes(basePath);
  const ga4Tags = localTool ? '' : `  <script>
  if (window.xpAnalyticsPage && location.protocol === 'https:' && ['xpilot.one','www.xpilot.one'].includes(location.hostname) &&
      !navigator.globalPrivacyControl && navigator.doNotTrack !== '1' && !window['ga-disable-${GA4_ID}']) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(){window.dataLayer.push(arguments)};
    gtag('js',new Date());
    gtag('config','${GA4_ID}',window.xpAnalyticsPage);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=${GA4_ID}';
    document.head.append(tag);
  }
  </script>`;

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="strict-origin">
  <script>(${cleanPublicLocation.toString()})(${JSON.stringify(publicPath)});</script>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#ffffff">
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
  <link rel="icon" href="/favicon.ico?v=flight2" sizes="48x48">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon.png?v=flight2">
  <link rel="icon" type="image/png" sizes="128x128" href="/assets/brand.png?v=flight2">
  <link rel="icon" type="image/svg+xml" sizes="any" href="/assets/favicon.svg?v=flight2">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=flight2">
  <link rel="stylesheet" href="/site.bundle.css?v=${ASSET_VER}">
${styles.map(href => `  <link rel="stylesheet" href="${href}?v=${version}">\n`).join('')}${extraHead ? extraHead + '\n' : ''}${ldScript}${ga4Tags}
${scriptTags}
</head>`;
}

function renderHeader({ lang, basePath, campaign }) {
  const zh = lang === 'zh';
  const t = (a, b) => zh ? a : b;
  const home = zh ? '/' : '/en/';
  const onHome = basePath === '/';
  const anchor = onHome ? '#' : home + '#';
  const pair = routePair(basePath);
  const items = [
    [anchor + 'boards', t('实时热榜', 'Live boards')],
    [anchor + 'articles-gallery', t('热门文章', 'Articles')],
    [home + 'studio/', t('创作台', 'Studio')],
    [home + 'tools/', t('工具导航', 'Tools')],
    [anchor + 'plugin', t('插件功能', 'Extension')],
    [onHome ? '#pricing' : home + 'pricing/', t('价格', 'Pricing')],
    [basePath === '/pricing/' ? '#faq' : anchor + 'faq', t('常见问题', 'FAQ')],
  ];
  const section = basePath.startsWith('/boards/') ? (basePath === '/boards/articles/' ? 'articles-gallery' : 'boards')
    : basePath.startsWith('/tools/') || basePath === '/features/top-tweets-by-user/' ? 'tools'
    : basePath === '/extension/' || basePath === '/features/x-trend-finder/' ? 'plugin' : '';
  const current = section ? (section === 'tools' ? home + 'tools/' : anchor + section) : onHome ? '#boards' : (zh ? pair.zhPath : pair.enPath);
  const icon = path => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`;
  return `  <header id="site-header" class="site-top">
    <div class="wrap bar">
      <a class="brand" href="${home}">${logo}XPilot</a>
      <nav id="nav" aria-label="${t('主导航','Main navigation')}">
        ${items.map(([href, label]) => `<a href="${href}"${href === current ? ' aria-current="' + (onHome || (section && basePath !== '/tools/') ? 'location' : 'page') + '"' : ''}>${esc(label)}</a>`).join('\n        ')}
      </nav>
      <button type="button" class="site-cmdk" data-cmdk-open aria-haspopup="dialog" aria-label="${t('快速搜索与跳转 (⌘K)', 'Quick search & jump (⌘K)')}">
        ${icon('M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0ZM16 16l5 5')}
        <span>${t('搜索', 'Search')}</span><kbd aria-hidden="true">⌘K</kbd>
      </button>
      <button type="button" class="site-saved" data-library-open aria-haspopup="dialog" aria-label="${t('我的收藏', 'Saved items')}">
        ${icon('M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4Z')}
        <span>${t('我的收藏', 'Saved')}</span><b data-library-count hidden></b>
      </button>
      <a class="lang-link n-language" href="${zh ? pair.enPath : pair.zhPath}" hreflang="${t('en','zh-CN')}">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2')}${t('EN','中文')}</a>
      ${onHome || basePath === '/pricing/' ? '' : `<a class="site-account" href="/account/">${t('会员中心','Account')}</a>`}
      <a class="btn nav-cta" href="${esc(cwsUrl(onHome ? 'home_nav_' + lang : campaign))}">${t('免费试用 ↗','Free trial ↗')}</a>
      <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t('菜单','Menu')}">${icon('M3 6h18M3 12h18M3 18h18')}</button>
    </div>
  </header>`.replace(/[ \t]+$/gm, '');
}

function renderFooter(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const homeHref = isZh ? '/' : '/en/';
  return `  <footer>
    <div class="wrap">
      <a class="brand" href="${homeHref}">${logo}XPilot</a>
      <a href="${pfx}/extension/">${isZh ? 'XPilot 插件安装指南' : 'Install XPilot'}</a>
      <a href="${pfx}/boards/speed/">${isZh ? '推特热榜数据' : 'X trend rankings'}</a>
      <a href="${pfx}/studio/">${isZh ? '创作台' : 'Creator studio'}</a>
      <a href="${pfx}/tools/">${isZh ? '工具与插件导航' : 'Tools & Directory'}</a>
      <a href="${pfx}/features/top-tweets-by-user/">${isZh ? '查博主热门推文' : 'Top posts by user'}</a>
      <a href="${pfx}/tools/x-viral-hooks/">${isZh ? '爆款钩子与分身库' : 'Viral hooks & voice lab'}</a>
      <a href="${pfx}/tools/x-post-checker/">${isZh ? '推文字数检查' : 'Character counter'}</a>
      <a href="${pfx}/tools/x-payout-calculator/">${isZh ? 'X 收益计算器' : 'X payout calculator'}</a>
      <a href="${pfx}/features/x-trend-finder/">${isZh ? '热点指南' : 'X Trend Finder'}</a>
      <a href="${pfx}/tools/#visibility">${isZh ? '账号限流检测' : 'Shadowban check'}</a>
      <a href="${pfx}/changelog/">${isZh ? '更新日志与安全' : 'Changelog & security'}</a>
      <a href="${pfx}/vs/twemex/">${isZh ? '对比 Twemex' : 'vs. Twemex'}</a>
      <a href="${pfx}/vs/typefully-tweethunter/">${isZh ? '对比 Tweet Hunter' : 'vs. Tweet Hunter'}</a>
      <a href="${pfx}/pricing/">${isZh ? '价格' : 'Pricing'}</a>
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
  const t = (zh, en) => isZh ? zh : en;
  const tool = t('免费工具', 'Free tool');
  const comparison = t('工具对比', 'Comparison');
  const cards = [
    [tool, '', pfx + '/tools/#visibility', t('X 账号限流检测', 'X shadowban check'), t('输入用户名，核对公开帖子和回复。', 'Check public posts and replies with a username.'), t('检测账号 →', 'Check an account →')],
    [t('工具目录', 'Directory'), '', pfx + '/tools/', t('X 工具与插件导航', 'X tools & extensions'), t('按类别查找推特插件与创作工具。', 'Browse extensions and utilities for X.'), t('浏览全部 →', 'Browse all →')],
    [t('指南', 'Guide'), 'guide', pfx + '/features/x-trend-finder/', t('怎么在 X 上找热点', 'Finding Trends on X'), t('用每小时浏览量、低粉破圈倍数与博主 7 天榜挖早期爆款。', 'Spot early viral posts with views/hour velocity and 7-day creator top lists.'), t('阅读指南 →', 'Read guide →')],
    [comparison, 'vs', pfx + '/vs/twemex/', 'XPilot vs. Twemex', t('对比两款 X 侧边栏插件如何查找博主代表作与实时热帖。', 'Compare how each X sidebar extension finds top posts and live trends.'), t('查看对比 →', 'Compare tools →')],
    [comparison, 'vs', pfx + '/vs/typefully-tweethunter/', t('Tweet Hunter 迁移与 Typefully 对比', 'Tweet Hunter Migration & Typefully'), t('查看 2027-01-31 停服前备份清单与按需买断平替对比。', 'Pre-shutdown backup checklist and one-time pass comparison.'), t('查看指南 →', 'Read guide →')],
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
    ? '在 X 上试用 XPilot'
    : 'Try XPilot on X');
  const sub = customSub || (isZh
    ? '装好插件后打开 X，免费试用 7 天。无需绑卡，到期不扣费。'
    : 'Install the extension and open X to start your free 7-day trial. No card required.');
  const btn = isZh ? '添加到 Chrome ↗' : 'Add to Chrome ↗';
  return `      <section class="seo-cta-banner">
        <h2>${esc(title)}</h2>
        <p>${esc(sub)}</p>
        <a class="btn primary" href="${esc(cwsUrl(campaign))}">${esc(btn)}</a>
      </section>`;
}

module.exports = {
  SITE_ORIGIN,
  CWS_BASE,
  GA4_ID,
  ASSET_VER,
  logo,
  waffoUrl,
  passes,
  cwsUrl,
  esc,
  routePair,
  organizationNode,
  webSiteNode,
  softwareApplicationNode,
  faqNode,
  breadcrumbNode,
  itemListNode,
  renderHead,
  renderHeader,
  renderFooter,
  renderHubCards,
  renderFaqBox,
  renderCtaBanner,
};
