'use strict';

const fs = require('node:fs');
const path = require('node:path');
const localeScript = fs.readFileSync(path.join(__dirname, '../locale.js'), 'utf8');
const SITE_ORIGIN = 'https://xpilot.one';
const CWS_BASE = 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn';
const GA4_ID = 'G-EDMQGGLN3V';
const ASSET_VER = '179';
const shareImage = lang => `${SITE_ORIGIN}/assets/og-${lang === 'zh' ? 'zh' : 'en'}.png?v=alpine1`;
const logo = '<svg class="n-mark" viewBox="0 0 100 92" fill="currentColor" aria-hidden="true"><path d="M2 8H31L92 88H64Z M3 88L34 52L44 65L24 88ZM51 32L66 15L56 11L98 1L88 42L81 29L62 46Z"/></svg>';
const LAST_MOD = '2026-12-26';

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
    alternateName: 'xpilot.one',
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
    alternateName: ['xpilot.one', 'XPilot One'],
    inLanguage: isZh ? ['zh-CN', 'en'] : ['en', 'zh-CN'],
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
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
    screenshot: shareImage(lang),
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    description: isZh
      ? 'XPilot 是一款 X（Twitter）全自动运营 Chrome 插件，官网 xpilot.one 同时提供 7 大实时爆款榜、30 篇热门长文与 6 款免费工具；装上插件即可在 X 侧栏看每小时流速、大V小铃铛抢评与 AI 分身排期。'
      : 'XPilot is an all-in-one Chrome extension for X (Twitter) paired with live viral boards, top X Articles and free tools on xpilot.one. See views/hour, catch VIP Bell alerts and schedule AI drafts inside X.',
    featureList: isZh
      ? [
        '官网免登录直刷 7 大实时爆款榜（24h 飙升、24h 曝光、低粉爆款、6h 上升、海外在火、热门长文、涨粉博主）',
        '信息流实时标注推文每小时浏览量，一键隐藏推广帖与广告',
        '在任意博主主页查看近 7 天原创爆款，在分身写稿时提取近 30 天前 10 代表作',
        '大V小铃铛动态实时捕获与多语种关键词巡检，AI 按原帖语种拟稿审阅后批量回复',
        '勾选自己帖子下的评论批量点赞，支持随时停止',
        '按 Option+P 或 Alt+P 在本地 0ms 检查 280 加权字数、折叠线、外链与 AI 套话',
        '克隆任意博主写作风格批量写稿，确认后一键提交 X 原生排期',
        '90 天蓝 V 认证曝光进度、涨粉归因与创作者收益估算看板',
      ]
      : [
        'Browse 7 live X boards (24h trending, views, breakouts, 6h rising, global radar, top articles, growing creators)',
        'Display live views-per-hour velocity badges in your X feed and hide promoted ads',
        'Inspect any creator’s 7-day original top posts and up to 10 top posts from 30 days when drafting with a voice',
        'Real-time VIP Bell creator alerts and multi-language keyword patrol with reviewable batch replies',
        'Batch-like selected comments on your own posts with instant stop control',
        'Check 280 weighted characters, fold-line cutoff, links and AI clichés locally with Option+P or Alt+P',
        'Clone creator writing styles, batch-draft posts with built-in X Grok and schedule natively on X',
        'Track 90-day verified impression progress, follower attribution and creator payout estimates',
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
    if (!/^#[a-z][a-z0-9_-]{0,48}$/i.test(url.hash)) url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state, '', url.href);
    const sources = {
      v2ex: ['v2ex.com'], reddit: ['reddit.com', 'redd.it'], linuxdo: ['linux.do'], github: ['github.com'],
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
    ? 'XPilot 在 X 侧栏展示近 7 天的曝光趋势与净涨粉'
    : 'XPilot sidebar for X showing seven days of views and net follower growth';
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

  const robotsHtml = noindex ? '  <meta name="robots" content="noindex,nofollow">\n' : '';

  const ldScript = jsonLdGraph.length
    ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph })}</script>\n`
    : '';

  const scriptTags = scripts
    .map((src) => `  <script defer src="${src}?v=${version}"></script>`)
    .join('\n');

  const publicPath = noindex ? '/404.html' : new URL(canonical).pathname;
  const ga4Tags = `  <script async src="https://www.googletagmanager.com/gtag/js?id=${GA4_ID}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}if(window.xpAnalyticsPage&&location.protocol==='https:'&&/(?:^|\\.)xpilot\\.one$/i.test(location.hostname)){gtag('js',new Date());gtag('config','${GA4_ID}',window.xpAnalyticsPage);}</script>`;

  return `<!DOCTYPE html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="strict-origin">
  <script>(${cleanPublicLocation.toString()})(${JSON.stringify(publicPath)});</script>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="theme-color" content="#fbfaf5">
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
  <link rel="icon" href="/favicon.ico?v=alpine1" sizes="48x48">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon.png?v=alpine1">
  <link rel="icon" type="image/png" sizes="128x128" href="/assets/brand.png?v=alpine1">
  <link rel="icon" type="image/svg+xml" sizes="any" href="/assets/favicon.svg?v=alpine1">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png?v=alpine1">
  <link rel="stylesheet" href="/site.bundle.css?v=${ASSET_VER}">
${styles.map(href => `  <link rel="stylesheet" href="${href}?v=${version}">\n`).join('')}${extraHead ? extraHead + '\n' : ''}${ldScript}${ga4Tags}
${scriptTags}
</head>`;
}

function renderHeader({ lang, basePath, campaign }) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const homeHref = isZh ? '/' : '/en/';
  const pair = routePair(basePath);

  const navItems = isZh
    ? [
      [`${pfx}/tools/`, '免费工具箱'],
      [`${pfx}/features/x-trend-finder/`, '热点指南'],
      [`${pfx}/tools/x-search-builder/`, '高级搜索'],
      [`${pfx}/tools/x-post-checker/`, '发帖检查'],
      [`${pfx}/tools/x-payout-calculator/`, '收益计算器'],
      [`${pfx}/pricing/`, '价格'],
      ['/account/', '会员中心'],
    ]
    : [
      [`${pfx}/tools/`, 'All Tools'],
      [`${pfx}/features/x-trend-finder/`, 'Trend Finder'],
      [`${pfx}/tools/x-search-builder/`, 'Search Builder'],
      [`${pfx}/tools/x-post-checker/`, 'Post Checker'],
      [`${pfx}/tools/x-payout-calculator/`, 'Payout Calc'],
      [`${pfx}/pricing/`, 'Pricing'],
      ['/account/', 'Account'],
    ];

  return `  <header id="site-header">
    <div class="wrap bar">
      <a class="brand" href="${homeHref}">${logo}XPilot</a>
      <nav id="nav" aria-label="${isZh ? '主导航' : 'Main navigation'}">
        ${navItems.map(([href, label]) => `<a href="${href}"${href === pfx + basePath ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('\n        ')}
      </nav>
      <div class="lang" aria-label="${isZh ? '切换语言' : 'Language switcher'}">
        <a class="lang-link${isZh ? ' is-active' : ''}" href="${pair.zhPath}" hreflang="zh-CN"${isZh ? ' aria-current="page"' : ''}>中文</a>
        <a class="lang-link${!isZh ? ' is-active' : ''}" href="${pair.enPath}" hreflang="en"${!isZh ? ' aria-current="page"' : ''}>EN</a>
      </div>
      <a class="btn nav-cta" href="${esc(cwsUrl(campaign))}">${isZh ? '免费试用 ↗' : 'Free Trial ↗'}</a>
      <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 8H21M3 16H21"/></svg></button>
    </div>
  </header>`;
}

function renderFooter(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const homeHref = isZh ? '/' : '/en/';
  return `  <footer>
    <div class="wrap">
      <a class="brand" href="${homeHref}">${logo}XPilot</a>
      <a href="${pfx}/tools/">${isZh ? '免费工具与插件导航' : 'Tools & Directory'}</a>
      <a href="${pfx}/features/x-trend-finder/">${isZh ? '热点指南' : 'X Trend Finder'}</a>
      <a href="${pfx}/tools/x-search-builder/">${isZh ? '高级搜索' : 'Search Builder'}</a>
      <a href="${pfx}/tools/x-post-checker/">${isZh ? '发帖检查' : 'Post Checker'}</a>
      <a href="${pfx}/tools/x-payout-calculator/">${isZh ? '收益计算器' : 'Payout Calculator'}</a>
      <a href="${pfx}/tools/ai-watermark-cleaner/">${isZh ? '去除 AI 水印' : 'AI Watermark Cleaner'}</a>
      <a href="${pfx}/tools/x-bio-studio/">${isZh ? '个人简介画布' : 'X Bio Studio'}</a>
      <a href="${pfx}/tools/x-topic-cards/">${isZh ? '选题灵感卡' : 'Topic Cards'}</a>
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
    [t('工具目录', 'Directory'), '', pfx + '/tools/', t('X 免费工具箱与 38 款插件导航', 'Free X Tools & 38 Extensions'), t('一站直达 6 款浏览器本地免费工具，外加 38 款精选 X 浏览器插件与效率工具。', 'Open all 6 free browser-local X tools plus a curated directory of 38 extensions.'), t('浏览全部 38 款 →', 'Browse all 38 →')],
    [tool, '', pfx + '/tools/x-payout-calculator/', t('X 500K 收益计算器', 'X 500K Payout Calculator'), t('查看近 90 天认证曝光进度，估算蓝 V 创作者收益。', 'Check your 90-day verified impression progress and estimate payouts.'), t('打开计算器 →', 'Open calculator →')],
    [tool, '', pfx + '/tools/x-post-checker/', t('X 发帖前检查', 'X Post Checker'), t('检测 280 加权字数、折叠位置、外链与常见 AI 套话。', 'Audit 280 weighted chars, fold-line cutoff, links and AI clichés.'), t('检查草稿 →', 'Check a draft →')],
    [tool, '', pfx + '/tools/ai-watermark-cleaner/', t('去除 AI 文本水印', 'AI Watermark Cleaner'), t('一键清除 ChatGPT / Claude 复制文案中的零宽字符与隐藏空格。', 'Strip hidden zero-width characters and narrow spaces locally.'), t('一键净化 →', 'Clean text →')],
    [tool, '', pfx + '/tools/x-bio-studio/', t('X 个人简介画布', 'X Profile Bio Studio'), t('实时预览头像、头图与 160 字 Bio 排版，内置 4 套高转化模板。', 'Live X profile card preview with 160-char counter and creator templates.'), t('编辑简介 →', 'Design bio →')],
    [tool, '', pfx + '/tools/x-topic-cards/', t('X 选题灵感卡', 'X Topic Cards'), t('按赛道与反常识/复盘角度随机抽卡，直接拿到开篇钩子与提纲。', 'Draw proven post hooks and 3-step outlines by niche and angle.'), t('抽一张选题卡 →', 'Draw cards →')],
    [tool, '', pfx + '/tools/x-search-builder/', t('X 高级搜索生成器', 'X Search Builder'), t('按作者、日期、语言和最低点赞数一键拼出 X 精准搜索指令。', 'Filter posts by author, date, language and minimum likes.'), t('设置条件 →', 'Build a search →')],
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
  LAST_MOD,
  waffoUrl,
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
