'use strict';

const S = require('./seo-shared');

function webToolNode({ lang, url, name, description }) {
  return {
    '@type': 'WebApplication',
    name,
    url,
    inLanguage: lang === 'zh' ? 'zh-CN' : 'en',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Any (Web Browser)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: lang === 'zh' ? 'CNY' : 'USD' },
    publisher: { '@id': `${S.SITE_ORIGIN}/#organization` },
    description,
  };
}

function renderRelatedStrip(lang, excludePath) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const items = isZh
    ? [
      ['/tools/x-search-builder/', '免费工具', '', 'X 爆款高级搜索生成器', '可视化勾选 min_faves、时间段与去回复过滤，直跳 X 搜高赞爆款。'],
      ['/tools/x-post-checker/', '免费工具', '', 'X 280 字数 & 外链降权体检器', '实时检测 280 加权字符折叠线、t.co 链接 23 字折算与 AI 套话。'],
      ['/tools/x-payout-calculator/', '免费工具', '', 'X 蓝 V 收益 & 500 万曝光计算器', '测算 500 万曝光达标天数与每 14 天双周创作者分成预估。'],
      ['/features/x-trend-finder/', '功能专题', 'guide', '免蓝 V 实时热点挖掘与博主爆款透视', '普通免费 X 账号装上即刷热榜、看流速标、监控 20 关键词。'],
      ['/vs/twemex/', '替代对比', 'vs', 'Twemex 停更平替方案对比', '原生适配 x.com 右侧栏，一键查看任意博主近 7/30 天高曝光代表作。'],
      ['/vs/typefully-tweethunter/', '性价比对比', 'vs', 'Typefully & Tweet Hunter 平替', '告别 $29–$49/月自动扣费，原生嵌入 X 侧栏直接写入官方定时排期。'],
    ]
    : [
      ['/tools/x-search-builder/', 'Free Tool', '', 'X Viral Advanced Search Builder', 'Visually combine min_faves, date windows, handles, and reply filters on X.'],
      ['/tools/x-post-checker/', 'Free Tool', '', 'X 280 Weighted Char & Link Checker', 'Check X’s 280 weighted limit, "Show more" cutoff, link penalties & AI clichés.'],
      ['/tools/x-payout-calculator/', 'Free Tool', '', 'X Creator Payout & 5M Views Calculator', 'Model days to hit 5M impressions and biweekly X revenue sharing payouts.'],
      ['/features/x-trend-finder/', 'Feature Guide', 'guide', 'X Viral Trend Finder & Creator Top Posts', 'No X Premium needed: live velocity badges, creator 7d top posts & 20 keywords.'],
      ['/vs/twemex/', 'Alternative', 'vs', 'Best Twemex Alternative for X.com', 'Native X.com sidebar for any creator’s 7/30-day top posts and live velocity.'],
      ['/vs/typefully-tweethunter/', 'Comparison', 'vs', 'XPilot vs Typefully & Tweet Hunter', 'Skip $29–$49/mo recurring SaaS fees with native X scheduling & one-time passes.'],
    ];

  const filtered = items.filter(([path]) => path !== excludePath).slice(0, 3);
  return `      <section class="seo-content-sec" aria-labelledby="related-heading">
        <h2 id="related-heading">${isZh ? '更多免费 X 运营工具与指南' : 'More Free X (Twitter) Tools &amp; Guides'}</h2>
        <div class="seo-hub-grid">
          ${filtered.map(([path, tag, cls, h3, p]) => `<a class="hub-card" href="${pfx}${path}">
            <div>
              <span class="hub-tag${cls ? ' ' + cls : ''}">${S.esc(tag)}</span>
              <h3>${S.esc(h3)}</h3>
              <p>${S.esc(p)}</p>
            </div>
            <span class="hub-go">${isZh ? '立即查看 →' : 'Explore →'}</span>
          </a>`).join('\n          ')}
        </div>
      </section>`;
}

/* ==========================================================================
   1. /tools/x-search-builder/
   ========================================================================== */
function renderSearchBuilderPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/tools/x-search-builder/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'X (推特/Twitter) 爆款高级搜索指令生成器 · 免费在线按点赞与时间搜热帖 | XPilot'
    : 'X (Twitter) Advanced Search Builder — Find Viral Tweets by Likes & Date Free | XPilot';

  const description = isZh
    ? '免费在线 X（推特）高级搜索语法生成器：可视化设置最低点赞数 min_faves、时间段、指定博主 from:、语言及排除回复/转推/外链，一键直跳 X 搜出赛道高赞爆款。'
    : 'Free visual X (Twitter) advanced search query generator. Filter tweets by min_faves likes, date range, creator handle, language, and exclude replies or links in one click.';

  const faqs = isZh
    ? [
      ['怎么在推特（X）只搜索高赞爆款原创帖、不看碎回复？', '在搜索词后加上 min_faves:100 -filter:replies -filter:retweets 即可剔除所有评论回复与转推，只保留点赞超过 100 的高信号原创主帖。上方生成器已默认勾选这两项过滤。'],
      ['如何查看某位推特大 V 最近 7 天或历史最火的推文？', '在「指定博主账号」填入对方用户名（如 karpathy），设置最低点赞或起始日期 since:，即可用 from:karpathy min_faves:500 -filter:replies 搜出代表作。如果你装了 XPilot Chrome 插件，点开任意博主主页即可在侧栏一键自动列出其近 7/30 天最高曝光原创榜，无需手输指令。'],
      ['为什么有时候在 X 搜中文关键词出来很多引流垃圾帖？', '营销号常在正文堆砌站外链接和大量标签。勾选生成器的「排除含外链推文 (-filter:links)」并加上最低点赞门槛（如 min_faves:50），就能瞬间过滤 90% 的引流噪音。'],
    ]
    : [
      ['How do I search X (Twitter) for viral original posts without replies or retweets?', 'Combine min_faves:100 with -filter:replies and -filter:retweets. That tells X to hide low-signal thread replies and reposts so you only see original posts that crossed 100+ likes.'],
      ['How can I see a specific creator’s best tweets from the last 7 or 30 days?', 'Enter their handle in "From Creator" (from:handle), set a since: date or min_faves threshold, and open the results on X. Or install the XPilot Chrome extension to view any profile’s 7-day and 30-day top original posts automatically in your X sidebar (just like Twemex, built natively for x.com).'],
      ['Does this tool require signing in or connecting my X account?', 'No. This search builder runs 100% locally in your browser with zero login or API permissions, then opens the standard search URL directly on x.com.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({
        lang,
        url: isZh ? pair.zhUrl : pair.enUrl,
        name: isZh ? 'X (推特) 爆款高级搜索指令生成器' : 'X (Twitter) Advanced Viral Search Query Builder',
        description,
      }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'X 爆款高级搜索生成器' : 'X Advanced Search Builder', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js', '/tools.js'],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'tool_search_builder_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'X 爆款高级搜索指令生成器' : 'X Viral Search Builder'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '免费在线工具 · 零登录 · 直跳 X 搜索' : 'FREE ONLINE X TOOL · ZERO LOGIN'}</span>
        <h1>${isZh ? 'X (推特) 爆款高级搜索指令生成器' : 'X (Twitter) Advanced Viral Search Builder'}</h1>
        <p>${isZh
          ? '不用死记硬背 min_faves、-filter:replies、since: 等复杂搜索算子。点选下方预设或筛选条件，0 秒拼出精准指令并一键在 X 打开高赞原创爆款。'
          : 'Stop memorizing min_faves, -filter:replies, and since: syntax. Visually build high-signal X search queries in seconds and open viral original posts directly on x.com.'}</p>
      </div>

      <section class="tool-shell" id="xp-search-builder" aria-label="${isZh ? '高级搜索生成器表单' : 'Advanced search query builder'}">
        <div class="tool-presets">
          <span class="tool-presets-lbl">${isZh ? '一键爆款模板：' : '1-Click Viral Presets:'}</span>
          <button type="button" class="preset-chip" data-sb-preset="ai_viral">${isZh ? '🔥 AI 赛道 7 天高赞热帖' : '🔥 7-Day Viral AI Takes'}</button>
          <button type="button" class="preset-chip" data-sb-preset="creator_top">${isZh ? '👤 查大 V 30 天千赞代表作' : '👤 Creator 30d Top Posts (@karpathy)'}</button>
          <button type="button" class="preset-chip" data-sb-preset="indie_pain">${isZh ? '💡 挖掘用户求推荐/痛点帖' : '💡 SaaS Pain-Point & Alternative Leads'}</button>
          <button type="button" class="preset-chip" data-sb-preset="pure_alpha">${isZh ? '📚 无外链纯干货复盘帖' : '📚 No-Link High-Signal Playbooks'}</button>
        </div>

        <div class="tool-grid cols-3">
          <div class="tool-field">
            <label for="sb-keywords">${isZh ? '关键词 / 组合词（支持 OR）' : 'Keywords (supports OR)'}</label>
            <input id="sb-keywords" class="tool-input" type="text" placeholder="${isZh ? '例如：AI Agent OR 独立开发' : 'e.g. AI agent OR indie hacker'}" value="${isZh ? 'AI Agent OR 独立开发' : 'AI agent OR Cursor'}">
          </div>
          <div class="tool-field">
            <label for="sb-exact">${isZh ? '精确完整短语（自动加引号）' : 'Exact Phrase ("...")'}</label>
            <input id="sb-exact" class="tool-input" type="text" placeholder="${isZh ? '例如：冷启动复盘' : 'e.g. build in public'}">
          </div>
          <div class="tool-field">
            <label for="sb-from">${isZh ? '指定博主账号（from:）' : 'From Creator Handle (from:)'}</label>
            <input id="sb-from" class="tool-input" type="text" placeholder="${isZh ? '例如：karpathy（无需填 @）' : 'e.g. karpathy (without @)'}">
          </div>

          <div class="tool-field">
            <label for="sb-faves">${isZh ? '最低点赞数（min_faves）' : 'Minimum Likes (min_faves)'}</label>
            <input id="sb-faves" class="tool-input" type="number" min="0" step="10" value="100" placeholder="100">
          </div>
          <div class="tool-field">
            <label for="sb-rts">${isZh ? '最低转推数（min_retweets）' : 'Minimum Reposts (min_retweets)'}</label>
            <input id="sb-rts" class="tool-input" type="number" min="0" step="5" placeholder="${isZh ? '选填，如 20' : 'Optional, e.g. 20'}">
          </div>
          <div class="tool-field">
            <label for="sb-lang">${isZh ? '限定推文语言（lang:）' : 'Post Language (lang:)'}</label>
            <select id="sb-lang" class="tool-select">
              <option value="">${isZh ? '不限语言 (Any)' : 'Any language'}</option>
              <option value="zh"${isZh ? ' selected' : ''}>${isZh ? '中文 (lang:zh)' : 'Chinese (lang:zh)'}</option>
              <option value="en"${!isZh ? ' selected' : ''}>${isZh ? '英文 (lang:en)' : 'English (lang:en)'}</option>
              <option value="ja">${isZh ? '日文 (lang:ja)' : 'Japanese (lang:ja)'}</option>
              <option value="ko">${isZh ? '韩文 (lang:ko)' : 'Korean (lang:ko)'}</option>
            </select>
          </div>

          <div class="tool-field">
            <label for="sb-since">${isZh ? '起始日期（since:）' : 'Start Date (since:)'}</label>
            <input id="sb-since" class="tool-input" type="date">
          </div>
          <div class="tool-field">
            <label for="sb-until">${isZh ? '截止日期（until:）' : 'End Date (until:)'}</label>
            <input id="sb-until" class="tool-input" type="date">
          </div>
          <div class="tool-field">
            <label for="sb-exclude">${isZh ? '排除干扰词（空格分隔）' : 'Exclude Words (-word)'}</label>
            <input id="sb-exclude" class="tool-input" type="text" placeholder="${isZh ? '例如：抽奖 空投 giveaway' : 'e.g. giveaway airdrop'}">
          </div>

          <div class="tool-field">
            <label for="sb-hashtag">${isZh ? '包含话题标签（#）' : 'Hashtag (#)'}</label>
            <input id="sb-hashtag" class="tool-input" type="text" placeholder="${isZh ? '例如：BuildInPublic' : 'e.g. buildinpublic'}">
          </div>
          <div class="tool-field span-full">
            <label>${isZh ? '高信噪比过滤开关' : 'High-Signal Noise Filters'}</label>
            <div class="tool-checks">
              <label class="tool-check"><input id="sb-no-replies" type="checkbox" checked><span>${isZh ? '排除评论回复 (-filter:replies)' : 'Exclude replies (-filter:replies)'}</span></label>
              <label class="tool-check"><input id="sb-no-retweets" type="checkbox" checked><span>${isZh ? '排除纯转推 (-filter:retweets)' : 'Exclude retweets (-filter:retweets)'}</span></label>
              <label class="tool-check"><input id="sb-no-links" type="checkbox"><span>${isZh ? '排除带外链引流帖 (-filter:links)' : 'Exclude external link posts (-filter:links)'}</span></label>
              <label class="tool-check"><input id="sb-only-media" type="checkbox"><span>${isZh ? '仅看含图/视频推文 (filter:media)' : 'Media posts only (filter:media)'}</span></label>
            </div>
          </div>
        </div>

        <div class="tool-output-box">
          <div class="tool-output-lbl">${isZh ? '实时生成的 X 高级搜索语法' : 'Generated X Search Operator Query'}</div>
          <code class="tool-query-code" id="sb-query-out"></code>
          <div class="tool-btn-row">
            <a id="sb-open-top" class="tool-btn" href="https://x.com/search" target="_blank" rel="noopener noreferrer">${isZh ? '在 X 打开热门结果 (Top) ↗' : 'Open Top Results on X ↗'}</a>
            <a id="sb-open-live" class="tool-btn dark-ghost" href="https://x.com/search" target="_blank" rel="noopener noreferrer">${isZh ? '在 X 打开最新结果 (Latest) ↗' : 'Open Latest on X ↗'}</a>
            <button type="button" id="sb-copy" class="tool-btn dark-ghost">${isZh ? '复制搜索语法' : 'Copy Query'}</button>
            <button type="button" id="sb-reset" class="tool-btn dark-ghost">${isZh ? '重置' : 'Reset'}</button>
            <span id="sb-toast" class="tool-toast" aria-live="polite"></span>
          </div>
        </div>
      </section>

      <section class="seo-content-sec">
        <h2>${isZh ? '不想每次手拼搜索指令？让 XPilot 在 X 右侧栏自动替你盯热点' : 'Tired of Typing Search Syntax Every Day? Automate It in Your X Sidebar'}</h2>
        <div class="seo-cards-grid">
          <article class="seo-info-card">
            <h3>${isZh ? '1. 免蓝 V 自动聚合 24h 热榜与信息流流速标' : '1. Live Feed Velocity Badges (No X Premium Required)'}</h3>
            <p>${isZh
              ? '手动搜索只能看历史存量赞数；XPilot 直接在你的 X 首页信息流标注每条新帖的「每小时曝光流速」，并在右侧栏聚合上升最快与低粉爆款。'
              : 'Manual search only filters past likes. XPilot labels real-time views-per-hour velocity right on surging posts as you scroll X, while hiding promoted ads.'}</p>
          </article>
          <article class="seo-info-card">
            <h3>${isZh ? '2. 点开任意博主主页自动透视 7/30 天代表作' : '2. One-Click Creator 7/30-Day Top Posts & 20-Keyword Radar'}</h3>
            <p>${isZh
              ? '无需每次输 from:用户名，打开任意大 V 主页即可一键按曝光排序列出其近 7/30 天原创代表作，并可后台常驻监控最多 20 个赛道关键词。'
              : 'Skip typing from:handle — visit any X profile to surface their 7/30-day top original posts in one click, and monitor up to 20 niche keywords automatically.'}</p>
          </article>
        </div>
      </section>

${S.renderCtaBanner(
  lang,
  'tool_search_builder',
  isZh ? '在 X 右侧栏自动聚合 24h 热榜、博主 7 天爆款与 20 词监控' : 'Get Automated Viral Trend Radar & Creator Top Posts Inside X',
  isZh ? '免费安装 XPilot Chrome 插件，免注册免绑卡享 7 天全功能试用（普通免费 X 账号即装即用）' : 'Install the XPilot Chrome extension for a 7-day full-feature free trial — works on free X accounts with zero credit card.'
)}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

/* ==========================================================================
   2. /tools/x-post-checker/
   ========================================================================== */
function renderPostCheckerPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/tools/x-post-checker/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'X (推特/Twitter) 280 加权字数计算器、折叠线预览 & 外链降权检测工具 | XPilot'
    : 'X (Twitter) Weighted Character Counter, Fold-Line & Link Penalty Checker | XPilot';

  const description = isZh
    ? '免费在线 X（推特）280 加权字数计算与发帖前降权体检器：精确计算中文双倍权值与 t.co 链接 23 字符折算，实时预览「显示更多」折叠截断位置，检测外链限流、标签堆砌与 AI 味套话。'
    : 'Free X (Twitter) 280 weighted character counter and pre-flight reach checker. Preview exact "Show more" fold cutoffs, 23-char t.co URL weights, CJK double weights, outbound link penalties, and AI clichés.';

  const faqs = isZh
    ? [
      ['为什么我在推特（X）只写了 150 个中文字，系统却提示超出 280 字符限制？', 'X 采用官方「加权字符（Weighted Character）」计数规则：英文、数字与普通半角符号每个计 1 个权值，而中文、日文、韩文及绝大部分 Emoji 每个计 2 个权值！因此普通免费 X 账号最多只能发 140 个汉字（280 权值），蓝 V 长帖也会在 280 权值处被折叠为「显示更多」。'],
      ['推文里的长网址怎么计算字数？为什么主帖放外链会被降权？', '无论原始 URL 有多长（哪怕 200 个字符），X 都会通过 t.co 短链统一固定计为 23 个加权字符。但 X 推荐算法希望将用户留在站内，主帖直接放站外链接会显著压低「为你推荐（For You）」分发权重——把外链移到自己帖子的第 1 条评论回复是公认的高曝光做法。'],
      ['如何在 X 发帖输入框里直接呼出这个体检器？', '安装 XPilot Chrome 插件后，在 X 网页任意发帖框或回复框按下快捷键 Option+P（Windows 为 Alt+P），即可 0ms 本地弹出同款体检评分（7 天试用到期后该本地体检功能依然永久免费！）。'],
    ]
    : [
      ['How does X (Twitter) calculate the 280 weighted character limit?', 'X counts standard ASCII letters, numbers, and punctuation as 1 weighted character, CJK characters and most emojis as 2 weighted characters, and every http/https URL as a flat 23 weighted characters (via t.co wrapping) regardless of actual URL length.'],
      ['Do external links in an X post really hurt organic reach?', 'Yes. Posts containing external off-platform URLs consistently receive lower For You timeline distribution because they send users away from X. Keeping your main post link-free and placing the URL in reply #1 preserves reach while still driving clicks.'],
      ['Can I run this pre-flight check directly inside the X composer?', 'Yes! Install the XPilot Chrome extension and press Option+P (Alt+P) inside any X compose or reply box. Offline Pre-Flight character, fold-line, and link-penalty checks remain free forever even after your 7-day Pro trial ends.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({
        lang,
        url: isZh ? pair.zhUrl : pair.enUrl,
        name: isZh ? 'X (推特) 280 加权字数与外链降权体检器' : 'X (Twitter) 280 Weighted Character & Link Penalty Checker',
        description,
      }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'X 280 字数与降权体检器' : 'X Post & Link Penalty Checker', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js', '/tools.js'],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'tool_post_checker_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'X 280 加权字数 & 降权体检器' : 'X Weighted Character & Link Checker'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '免费在线工具 · 100% 本地 0ms 计算 · 不上传草稿' : 'FREE OFFLINE X PRE-FLIGHT CHECKER · 0MS'}</span>
        <h1>${isZh ? 'X (推特) 280 加权字数、折叠线 & 外链降权体检器' : 'X (Twitter) 280 Weighted Character &amp; Link Penalty Checker'}</h1>
        <p>${isZh
          ? '直接复用 XPilot 插件内置的 Pre-Flight 发帖体检引擎：精准折算汉字双倍权值与 t.co 链接 23 字符，标出「显示更多」折叠截断点，并提前排雷外链降权、标签过载与高频 AI 套话。'
          : 'Powered by XPilot’s Pre-Flight engine: accurately measures X’s 280 weighted limit (23-char URLs & double-weight CJK), previews the exact "Show more" fold cutoff, and flags external link reach penalties & AI clichés.'}</p>
      </div>

      <section class="tool-shell" id="xp-post-checker" aria-label="${isZh ? '推文体检编辑器' : 'X post pre-flight checker'}">
        <div class="tool-presets">
          <span class="tool-presets-lbl">${isZh ? '加载测试样例：' : 'Load Test Draft:'}</span>
          <button type="button" class="preset-chip" data-pc-sample="good">${isZh ? '✓ 高曝光清爽结构样例' : '✓ High-Reach Clean Post Sample'}</button>
          <button type="button" class="preset-chip" data-pc-sample="bad">${isZh ? '⚠️ 含外链 + 标签过多 + AI 腔样例' : '⚠️ Link Penalty + AI Cliché Sample'}</button>
        </div>

        <div class="checker-layout">
          <div>
            <div class="tool-field">
              <label for="pc-input">${isZh ? '粘贴或输入待发布的 X 推文草稿' : 'Paste or Type Your X (Twitter) Draft'}</label>
              <textarea id="pc-input" class="tool-textarea" rows="8" placeholder="${isZh ? '在这里输入推文正文…（草稿 100% 留在你的浏览器本地，绝不上传服务器）' : 'Type or paste your draft here… (100% local in your browser, never uploaded)'}"></textarea>
            </div>
            <div class="tool-btn-row">
              <button type="button" id="pc-strip-urls" class="tool-btn secondary">${isZh ? '一键移出站外链接（留到首评发）' : 'Strip External URLs for Reply #1'}</button>
              <button type="button" id="pc-copy" class="tool-btn">${isZh ? '复制当前正文' : 'Copy Draft'}</button>
              <span id="pc-toast" class="tool-toast" aria-live="polite"></span>
            </div>

            <div style="margin-top:20px">
              <strong style="font-size:13.5px;color:#334155">${isZh ? '信息流 280 折叠线实机预览：' : 'Timeline 280-Weight Fold Cutoff Preview:'}</strong>
              <div id="pc-fold" class="fold-preview"></div>
            </div>
          </div>

          <div class="score-panel">
            <div class="score-top">
              <span style="font-size:13.5px;font-weight:750;color:#475569">${isZh ? '🛫 发帖前综合健康分' : '🛫 Pre-Flight Reach Score'}</span>
              <span id="pc-score" class="score-big">100 / 100</span>
            </div>
            <div class="weight-bar-track" aria-hidden="true">
              <div id="pc-bar" class="weight-bar-fill" style="width:0%"></div>
            </div>
            <div class="metric-chips">
              <div class="metric-chip"><span>${isZh ? 'X 加权长度' : 'Weighted Chars'}</span><b id="pc-weight">0 / 280</b></div>
              <div class="metric-chip"><span>${isZh ? '自然字符数' : 'Raw Characters'}</span><b id="pc-chars">0</b></div>
              <div class="metric-chip"><span>${isZh ? '站外链接数' : 'External URLs'}</span><b id="pc-links">0</b></div>
              <div class="metric-chip"><span>${isZh ? '#话题标签数' : 'Hashtags'}</span><b id="pc-tags">0</b></div>
            </div>
            <ul id="pc-diags" class="diag-list" aria-live="polite"></ul>
          </div>
        </div>
      </section>

${S.renderCtaBanner(
  lang,
  'tool_post_checker',
  isZh ? '在 X 发帖框按 Option+P 直接实时体检 + 一键去 AI 味润色' : 'Press Option+P Right Inside X to Check & Polish Any Draft',
  isZh ? '装入 XPilot Chrome 插件：不仅永久免费保留 Option+P 本地体检，还能一键出 3 版分身润色或把长文拆成高完读 Thread 串推。' : 'Install XPilot in Chrome: offline Option+P checks stay free forever, plus 1-click AI voice rewrites and thread splitting during your 7-day free trial.'
)}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

/* ==========================================================================
   3. /tools/x-payout-calculator/
   ========================================================================== */
function renderPayoutCalculatorPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/tools/x-payout-calculator/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'X (推特/Twitter) 蓝 V 创作者收益计算器 & 500 万曝光达标天数测算 | XPilot'
    : 'X (Twitter) Creator Revenue Payout Calculator & 5M Impressions Tracker | XPilot';

  const description = isZh
    ? '免费在线 X（推特）蓝 V 创作者广告分成收益计算器：输入日均曝光与蓝 V 认证读者占比，即时测算距离 90 天 500 万曝光门槛还需几天，以及每 14 天双周发放收益区间。'
    : 'Free X (Twitter) Creator Revenue Sharing payout calculator and 5M impressions eligibility estimator. Model biweekly payouts based on verified viewer share and engagement.';

  const faqs = isZh
    ? [
      ['开通 X 蓝 V 创作者广告收益分成（Creator Revenue Sharing）需要满足什么硬门槛？', '需同时满足 3 项核心条件：① 订阅 X Premium（蓝 V）或认证机构账号；② 过去 90 天内累计获得至少 500 万次自然曝光（平均每天约 55,556 次曝光）；③ 拥有至少 500 名蓝 V 认证粉丝（Verified Followers）。'],
      ['为什么同样 100 万总曝光，不同博主的 X 收益相差几倍甚至十倍？', '因为 X 官方只根据「蓝 V 认证用户（Verified Users）产生的有效阅读与互动」结算收益！AI、科技、独立开发、美股加密等高净值赛道的蓝 V 读者占比往往高达 20%–35%，而泛娱乐搬运号的蓝 V 占比可能不足 3%。此外，你在别人帖子下的评论回复（Replies）就算拿了再高曝光也不计入你的创作者分成。'],
      ['怎么自动查看我自己账号真实的每日蓝 V 曝光占比和下次发放预估？', '安装 XPilot Chrome 插件并同步 X 数据分析页后，插件会自动根据你真实的每日认证曝光（Verified Views）与历史到账单价（$/1K Verified Views）校准测算下一期发放金额，并找出帮你带来最多蓝 V 粉丝的代表作。'],
    ]
    : [
      ['What are the exact X Creator Revenue Sharing eligibility requirements?', 'You need: (1) an active X Premium subscription, (2) at least 5,000,000 organic impressions across the last 90 days (~55,556 impressions/day), and (3) at least 500 Verified (X Premium) followers.'],
      ['Why do two accounts with 1M impressions earn wildly different X payouts?', 'X only pays for verified X Premium user engagement and views — unverified impressions earn $0. Niches like AI, software, finance, and startups often see 20%–35% verified viewer share, whereas general entertainment memes may see under 4%. Replies under other people’s posts also earn $0 unless you promote them into standalone original posts.'],
      ['Can XPilot track my real 5M impression countdown and calibrate my actual RPM?', 'Yes. Once installed in Chrome, XPilot reads your own X Analytics & Creator Rewards progress locally in your browser, tracks daily verified follower gains, and calibrates your exact $/1K verified-view payout rate from past biweekly payouts.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({
        lang,
        url: isZh ? pair.zhUrl : pair.enUrl,
        name: isZh ? 'X (推特) 蓝 V 创作者收益与 500 万曝光计算器' : 'X (Twitter) Creator Payout & 5M Impressions Calculator',
        description,
      }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'X 蓝 V 收益与 500 万曝光计算器' : 'X Creator Payout Calculator', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js', '/tools.js'],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'tool_payout_calc_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'X 蓝 V 收益 & 500 万曝光计算器' : 'X Payout & 5M Impressions Calculator'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '免费在线工具 · 按认证读者占比与 14 天发放周期精算' : 'FREE X MONETIZATION CALCULATOR'}</span>
        <h1>${isZh ? 'X (推特) 蓝 V 收益 & 500 万曝光达标计算器' : 'X (Twitter) Creator Payout &amp; 5M Impressions Calculator'}</h1>
        <p>${isZh
          ? '按 X 官方「仅计蓝 V 认证读者有效曝光 + 排除他人帖下回复曝光」规则建模：一键测算你距离 90 天 500 万曝光门槛还差多少天，以及每 14 天双周广告分成预估区间。'
          : 'Modeled on X’s real verified-impression payout rules (excluding non-monetized reply views): estimate your countdown to 5M impressions and your biweekly 14-day creator payout range.'}</p>
      </div>

      <section class="tool-shell" id="xp-payout-calc" aria-label="${isZh ? '蓝 V 收益计算器' : 'X creator payout calculator'}">
        <div class="tool-presets">
          <span class="tool-presets-lbl">${isZh ? '典型账号画像：' : 'Creator Benchmarks:'}</span>
          <button type="button" class="preset-chip" data-py-preset="climbing">${isZh ? '🌱 冲刺 500 万达标期账号' : '🌱 Climbing to 5M Eligibility'}</button>
          <button type="button" class="preset-chip" data-py-preset="tech_creator">${isZh ? '💻 科技/AI/出海腰部创作者' : '💻 Tech / AI / SaaS Creator'}</button>
          <button type="button" class="preset-chip" data-py-preset="high_scale">${isZh ? '🚀 高频日更头部蓝 V' : '🚀 High-Volume Daily Creator'}</button>
        </div>

        <div class="tool-grid cols-3">
          <div class="tool-field">
            <label for="py-cur90">${isZh ? '当前近 90 天累计总曝光' : 'Current 90-Day Impressions'}</label>
            <input id="py-cur90" class="tool-input" type="number" min="0" step="50000" value="2400000">
            <small>${isZh ? 'X 开通收益门槛为 5,000,000' : 'Eligibility threshold: 5,000,000'}</small>
          </div>
          <div class="tool-field">
            <label for="py-daily">${isZh ? '近期日均总曝光（Views / 天）' : 'Average Daily Impressions'}</label>
            <input id="py-daily" class="tool-input" type="number" min="0" step="5000" value="85000">
            <small>${isZh ? '90 天达标基准线为 55,556 / 天' : '5M in 90d baseline: 55,556 / day'}</small>
          </div>
          <div class="tool-field">
            <label for="py-vfol">${isZh ? '当前蓝 V 认证粉丝数' : 'Verified (Blue) Followers'}</label>
            <input id="py-vfol" class="tool-input" type="number" min="0" step="10" value="560">
            <small>${isZh ? 'X 开通收益门槛为 500 蓝 V 粉' : 'Eligibility threshold: 500 verified'}</small>
          </div>

          <div class="tool-field">
            <label for="py-vshare">${isZh ? '蓝 V 认证读者曝光占比：' : 'Verified Viewer Share: '}<span id="py-vshare-lbl">20%</span></label>
            <input id="py-vshare" type="range" min="2" max="55" step="1" value="20">
            <small>${isZh ? '科技/AI/金融通常 18%–32%，泛娱乐约 4%–10%' : 'Tech/Finance ~18%–32%; General ~4%–10%'}</small>
          </div>
          <div class="tool-field">
            <label for="py-rpm">${isZh ? '每千次蓝 V 曝光单价：' : 'RPM per 1K Verified Views: '}<span id="py-rpm-lbl">$0.026</span></label>
            <input id="py-rpm" type="range" min="0.008" max="0.065" step="0.002" value="0.026">
            <small>${isZh ? '折合每百万蓝 V 曝光约 $8–$65' : 'Equivalent to ~$8–$65 per 1M verified views'}</small>
          </div>
          <div class="tool-field">
            <label for="py-reply">${isZh ? '他人帖下回复流量占比：' : 'Non-Monetized Reply Share: '}<span id="py-reply-lbl">20%</span></label>
            <input id="py-reply" type="range" min="0" max="85" step="5" value="20">
            <small>${isZh ? '评论回复不计分成（可用 XPilot 一键提纯为主帖）' : 'Replies to others earn $0 until promoted to original posts'}</small>
          </div>
        </div>

        <div class="kpi-grid" aria-live="polite">
          <div class="kpi-card">
            <div class="kpi-lbl">${isZh ? '500 万曝光门槛完成度' : '5M Impressions Progress'}</div>
            <div class="kpi-val" id="py-kpi-progress">48%</div>
            <div class="kpi-sub" id="py-kpi-eta"></div>
          </div>
          <div class="kpi-card highlight">
            <div class="kpi-lbl">${isZh ? '每 14 天（双周）预估到账区间' : 'Estimated 14-Day Biweekly Payout'}</div>
            <div class="kpi-val" id="py-kpi-biweekly">$0 – $0</div>
            <div class="kpi-sub" id="py-kpi-biweekly-sub"></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-lbl">${isZh ? '月度 / 年度折算收益参考' : 'Monthly &amp; Annualized Run-Rate'}</div>
            <div class="kpi-val" id="py-kpi-monthly">$0 / mo</div>
            <div class="kpi-sub" id="py-kpi-monthly-sub"></div>
          </div>
        </div>
      </section>

${S.renderCtaBanner(
  lang,
  'tool_payout_calculator',
  isZh ? '在 X 右侧栏自动追踪真实蓝 V 曝光进度 + AI 批量排期冲刺 500 万' : 'Track Real Verified Views & Hit 5M Faster with XPilot in Chrome',
  isZh ? '装入 XPilot：自动读取真实认证曝光、用历史发放单价精准预估下期收益，并把高曝光评论一键提纯为有收益的原创主帖。' : 'Install XPilot to sync your real daily verified impressions, calibrate exact biweekly payout RPM, and turn high-view replies into monetized original posts.'
)}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

/* ==========================================================================
   4. /features/x-trend-finder/
   ========================================================================== */
function renderTrendFinderPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/features/x-trend-finder/';
  const pair = S.routePair(basePath);
  const k = isZh ? 'zh' : 'en';

  const title = isZh
    ? 'X (推特/Twitter) 免蓝 V 热点挖掘工具 · 24h 热榜、博主 7 天最火推文与关键词监控 | XPilot'
    : 'How to Find Viral Tweets on X (Twitter) — Live Velocity Radar, Creator Top Posts & Keyword Monitor | XPilot';

  const description = isZh
    ? '普通免费 X 账号无需开通蓝 V，在 X 右侧栏直接刷 6+1 实时热点榜與低粉爆款，查看信息流每小时曝光流速（自动去广告），一键透视任意博主近 7/30 天最火原创推文并监控 20 个关键词。'
    : 'Spot surging X (Twitter) trends without X Premium: live views-per-hour feed badges, ad-free browsing, any creator’s 7-day & 30-day top original posts, account region/rename verification, and 20-keyword monitoring.';

  const faqs = isZh
    ? [
      ['普通免费推特（X）账号没有开通蓝 V，真的能完整使用热点挖掘功能吗？', '100% 可以。XPilot 的 6+1 实时热点榜、信息流每小时流速标（含自动隐藏推广广告）、任意博主近 7/30 天高曝光原创榜、账号注册属地与改名次数核验、以及 24 小时 20 关键词监控均零蓝 V 门槛。新用户安装即享 7 天全功能免费试用，试用到期后仍免费保留热榜前 3 条预览与 Option+P 本地体检。'],
      ['XPilot 的信息流流速标是怎么帮我比别人早发现爆款的？', 'X 默认时间线把昨天 50 万阅读的旧帖和刚发 20 分钟冲到 3 万阅读的黑马新帖混在一起。XPilot 自动按发布时长折算「每小时曝光流速（Views/hr）」，刚起飞的新帖会直接亮起飙升徽章，让你第一时间吃瓜、投研或抢前排回复。'],
      ['查看任意博主近 7/30 天最火推文会污染我的关注列表吗？', '绝不会。随手点查任何账号的代表作完全是只读透视，不会关注对方，也不会修改你已保存的写作分身库。'],
    ]
    : [
      ['Do I need X Premium (Blue) or a paid X API key to use XPilot’s trend finder?', 'Neither! XPilot runs directly inside your signed-in Chrome browser on regular free X accounts with zero API key setup. Live velocity badges, promoted-ad hiding, any creator’s 7/30-day top posts, and 20-keyword monitoring all work without X Premium.'],
      ['How does the In-Feed Velocity Radar spot viral posts earlier than X’s native Trending tab?', 'X’s native Trending tab is cluttered with broad news and promoted noise. XPilot calculates live views-per-hour momentum on every post in your niche feed — flagging posts that are surging in their first 1–3 hours so you can join the conversation early.'],
      ['Does checking a creator’s 7-day top posts follow them or alter my account?', 'Never. Ad-hoc creator lookups are strictly read-only and never follow accounts or modify your saved persona library unless you explicitly click to save a writing voice.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'X 免蓝 V 热点挖掘与爆款透视' : 'X Viral Trend Finder & Creator Top Posts', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js'],
  });

  const leadShotName = isZh ? 'boards' : 'viral';
  const leadDims = S.MEDIA_DIMS[leadShotName][k];
  const creatorDims = S.MEDIA_DIMS.creator[k];
  const keywordDims = S.MEDIA_DIMS.keyword[k];

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'feature_trend_finder_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'X 热点挖掘与博主爆款透视' : 'X Viral Trend Finder'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '普通免费 X 账号与蓝 V 皆可用 · 免 API Key' : 'NO X PREMIUM OR API KEY REQUIRED'}</span>
        <h1>${isZh ? '免蓝 V 实时挖掘 X (推特) 热点、透视任意博主 7 天爆款' : 'Find Viral X (Twitter) Trends &amp; Any Creator’s 7-Day Top Posts'}</h1>
        <p>${isZh
          ? '不只是给创作者算收益：无论你是刷前沿 AI/科技动态、独立开发找用户痛点、出海运营找选题，还是投研盯赛道舆情，装上 XPilot 就能把嘈杂的 X 变成高信噪比实时情报雷达。'
          : 'Built for researchers, indie hackers, marketers, and everyday X power users — turn a noisy timeline into an ad-free real-time viral velocity radar right inside your X sidebar.'}</p>
        <div class="tool-btn-row" style="margin-top:22px">
          <a class="tool-btn" href="${S.esc(S.cwsUrl('feature_trend_finder_hero'))}">${isZh ? '免费安装 Chrome 插件（7 天全功能试用）↗' : 'Add to Chrome — 7-Day Free Trial ↗'}</a>
          <a class="tool-btn secondary" href="${isZh ? '/tools/x-search-builder/' : '/en/tools/x-search-builder/'}">${isZh ? '先试试在线爆款搜索器 →' : 'Try Free Web Search Builder →'}</a>
        </div>
      </div>

      <div class="seo-visual-split">
        <div>
          <span class="hub-tag guide">${isZh ? '能力 01 · 实时热点发现' : 'CAPABILITY 01 · REAL-TIME VELOCITY'}</span>
          <h2>${isZh ? '6+1 实时公开热榜 + 信息流每小时流速雷达（自动去广告）' : 'Live Views-Per-Hour Velocity Badges &amp; Automatic Ad Hiding'}</h2>
          <p>${isZh
            ? '右侧栏一键直刷「24h 现在最热」「上升最快」「低粉爆款（粉丝不足 1 万但单帖破 2 万曝光）」「海外在火中文未聊」与「7 天高收藏长文榜」；同时在首页信息流自动为每条推文打上每小时曝光流速徽章，并隐藏烦人的推广广告。'
            : 'Stop scrolling past promoted ads and yesterday’s stale threads. XPilot calculates hourly view velocity on every post in your feed, highlights surging breakouts in real time, and lets you find similar viral posts in one click.'}</p>
        </div>
        <img src="/assets/${leadShotName}-${k}.webp" width="${leadDims.w}" height="${leadDims.h}" alt="${isZh ? 'XPilot 6+1 实时热点榜与流速发现' : 'XPilot live in-feed velocity radar on X'}" fetchpriority="high">
      </div>

      <div class="seo-visual-split">
        <div>
          <span class="hub-tag">${isZh ? '能力 02 · Twemex 升级平替' : 'CAPABILITY 02 · MODERN TWEMEX REPLACEMENT'}</span>
          <h2>${isZh ? '一键透视任意博主近 7/30 天最高曝光原创代表作 & 属地改名核验' : 'Inspect Any Creator’s 7-Day &amp; 30-Day Top Original Posts + Account Verification'}</h2>
          <p>${isZh
            ? '遇到陌生博主不知道值不值得关注？点开主页一键提取其近 7 天或 30 天内曝光与互动最高的原创帖（自动过滤转推和碎回复），同时查看账号公开注册属地与历史改名次数，3 秒鉴别真干货大 V 与改名营销号。'
            : 'Visiting a new profile? Instantly pull their highest-impression original posts from the past 7 or 30 days (skipping retweets and replies) and check public account region & username rename history to verify credibility.'}</p>
        </div>
        <img src="/assets/creator-${k}.webp" width="${creatorDims.w}" height="${creatorDims.h}" alt="${isZh ? '透视任意 X 博主近 7 天代表作' : 'Inspect any X creator 7-day top posts'}" loading="lazy">
      </div>

      <div class="seo-visual-split">
        <div>
          <span class="hub-tag vs">${isZh ? '能力 03 · 零 API 费舆情盯盘' : 'CAPABILITY 03 · ZERO-API TOPIC RADAR'}</span>
          <h2>${isZh ? '24 小时精准监控 20 个赛道关键词，不错过客户痛点与新趋势' : '24-Hour Niche Monitor Across Up to 20 Keywords &amp; Hashtags'}</h2>
          <p>${isZh
            ? '无需购买每月上百美元的 X API：在插件内配置最多 20 个产品词、竞品词或赛道标签，自动剔除转推、广告与无关账号提及，把过去 24 小时的高信号新帖汇总成清爽列表。'
            : 'Skip $100+/mo X API tiers. Track up to 20 product keywords, competitor names, or niche hashtags over a rolling 24-hour window with retweets, ads, and self-posts automatically filtered out.'}</p>
        </div>
        <img src="/assets/keyword-${k}.webp" width="${keywordDims.w}" height="${keywordDims.h}" alt="${isZh ? 'XPilot 24 小时 20 关键词监控面板' : 'XPilot 24-hour 20-keyword monitor'}" loading="lazy">
      </div>

${S.renderCtaBanner(lang, 'feature_trend_finder')}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

/* ==========================================================================
   5. /vs/twemex/
   ========================================================================== */
function renderVsTwemexPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/vs/twemex/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'Twemex 停更替代插件推荐 · 原生适配 x.com 侧边栏查博主爆款推文 | XPilot'
    : 'Best Twemex Alternative for X.com (2026) — Sidebar Creator Top Posts & Velocity Radar | XPilot';

  const description = isZh
    ? 'Twemex 停更在 x.com 失效用不了？对比 Twemex 与 XPilot Chrome 插件：原生嵌入 x.com 右侧栏，一键查看任意博主近 7/30 天高曝光原创代表作、信息流实时流速标、20 关键词监控与 AI 写稿排期。'
    : 'Looking for a working Twemex alternative on x.com? Compare Twemex vs XPilot: native X sidebar for any creator’s 7/30-day top posts, live views-per-hour velocity badges, 20-keyword monitor, and Option+P draft checks.';

  const rows = isZh
    ? [
      ['x.com 新域名与新版界面兼容性', '✅ 持续维护更新（v1.3+），完整适配 x.com 经典版与新版界面', '❌ 长期停更，在 twitter.com 切至 x.com 后频繁失效或侧栏空白'],
      ['查看任意博主近期最火代表作', '✅ 一键按真实曝光/互动提取近 7 天或 30 天原创代表作（自动剔除转推与碎回复）', '⚠️ 依赖旧版搜索侧栏按历史总赞数粗排，常混入陈年旧帖'],
      ['信息流实时热度发现（免蓝 V）', '✅ 时间线每条帖子实时计算「每小时曝光流速」徽章 + 自动隐藏推广广告 + 中文 6+1 实时热榜', '❌ 无信息流流速计算，无法识别刚发布 1 小时正在飙升的新帖'],
      ['账号真伪核验（属地与改名次数）', '✅ 支持一键核验账号公开注册属地与历史改名次数', '❌ 不支持'],
      ['赛道关键词常驻监控', '✅ 支持最多 20 个关键词/标签 24h 自动过滤噪音巡检', '⚠️ 仅支持手动输入搜索指令'],
      ['发帖前字数折叠线 & 降权体检', '✅ 任意输入框按 Option+P 离线检测 280 折叠线、外链降权与 AI 套话（永久免费保留）', '❌ 不支持'],
      ['写作分身克隆与原生定时排期', '✅ 一键学习标杆博主文风批量写稿，直接写入 X 官方定时队列（内置 X Grok 免额外模型费）', '❌ 无写稿与排期能力'],
      ['免费试用与付费模式', '✅ 免绑卡 7 天全功能试用 + 永久免费基础工具；Pro 仅 ¥29.9/月起单次买断（绝不自动续费）', '已被收购并入高价月付 SaaS 套件（Tweet Hunter 体系）'],
    ]
    : [
      ['Native X.com Compatibility (2026)', '✅ Actively maintained (v1.3+) for both classic x.com and modern X web layouts', '❌ Unmaintained after acquisition; frequently breaks after twitter.com → x.com DOM changes'],
      ['Any Creator’s Recent Top Posts', '✅ 1-click 7-day & 30-day top original posts ranked by impressions or engagement (retweets & replies stripped)', '⚠️ Relied on legacy all-time likes search syntax; often surfaced outdated multi-year-old tweets'],
      ['Live In-Feed Viral Velocity Radar', '✅ Real-time views-per-hour badges right on timeline posts + automatic promoted-ad hiding', '❌ No feed velocity metrics or ad hiding'],
      ['Account Credibility Check', '✅ Public account region & username rename count lookup', '❌ Not available'],
      ['24-Hour Keyword Monitoring', '✅ Automated 24h monitor for up to 20 keywords/hashtags with spam & retweets removed', '⚠️ Manual search bar shortcuts only'],
      ['Option+P Pre-Flight Draft Checker', '✅ Instant offline 280 weighted char, fold-line, link penalty & AI cliché check (free forever)', '❌ Not available'],
      ['Voice Cloning & Native X Scheduling', '✅ Clone creator writing styles & batch-schedule into X’s native queue (built-in X Grok at $0 extra API fee)', '❌ Read-only sidebar utility'],
      ['Pricing & Subscription Model', '✅ 7-day free trial (no card) + free-forever local checks; optional $4.49/mo ($3.74/mo yearly) one-time pass', 'Folded into $49/mo+ Tweet Hunter recurring SaaS ecosystem'],
    ];

  const faqs = isZh
    ? [
      ['为什么以前很好用的 Twemex 现在在 X 上经常加载不出来？', 'Twemex 被 Tweet Hunter 团队收购后已停止独立迭代。随着平台彻底从 twitter.com 迁移至 x.com 并多次重构前端架构，旧版 Twemex 侧边栏脚本频繁失效。XPilot 原生针对最新 x.com 架构持续维护，补齐了侧栏爆款透视与实时流速雷达。'],
      ['我只想要像 Twemex 一样免费刷热点、看大 V 代表作和查字数，不写 AI 推文可以吗？', '完全可以！普通免费 X 账号装上 XPilot 即可免绑卡享 7 天全功能体验（含任意博主 7/30 天代表作、信息流流速标、6+1 热榜与 20 词监控），到期后也绝不扣费，依然保留热榜前 3 条预览与 Option+P 本地发帖体检，你还可以随时免费使用本站的「X 爆款高级搜索生成器」。'],
    ]
    : [
      ['Why did Twemex stop working properly on X.com?', 'After Twemex was acquired by the Tweet Hunter team, standalone extension updates stalled. As X migrated from twitter.com to x.com and updated its frontend architecture, Twemex’s legacy sidebar injection frequently broke. XPilot is built natively for modern x.com.'],
      ['Can I use XPilot strictly for research and reading without posting AI content?', 'Absolutely. XPilot never posts, replies, or schedules anything unless you explicitly click to do so. Many researchers, founders, and investors use XPilot purely for its ad-free feed velocity badges, creator 7/30-day top posts inspector, and 20-keyword monitor.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'Twemex 替代方案对比' : 'Twemex Alternative', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js'],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'vs_twemex_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'Twemex 停更替代方案' : 'Twemex Alternative'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '竞品平替深度对比 · 原生适配 X.COM' : 'TWEMEX REPLACEMENT FOR X.COM · 2026'}</span>
        <h1>${isZh ? 'Twemex 停更用不了？原生嵌入 x.com 侧边栏的升级替代方案' : 'The Modern Twemex Alternative Built Natively for X.com'}</h1>
        <p>${isZh
          ? '如果你怀念当年在侧边栏一眼看穿任意博主代表作的高效体验，XPilot 不仅在最新 x.com 上完整复现了「任意账号近 7/30 天高曝光原创榜」，还新增了信息流每小时流速雷达、去推广广告与 20 关键词监控。'
          : 'Miss seeing any profile’s best tweets right in your sidebar? XPilot brings back instant creator top-post discovery on modern x.com — and upgrades it with live hourly feed velocity badges, ad hiding, and 20-keyword monitoring.'}</p>
      </div>

      <div tabindex="0" role="region" aria-labelledby="twemex-cmp-caption" class="cmp-table-wrap">
        <table class="cmp-table" style="--col-2: 'XPilot'; --col-3: 'Twemex'">
          <caption id="twemex-cmp-caption">${isZh ? 'XPilot vs Twemex 核心能力逐项对比（2026 实测）' : 'XPilot vs Twemex Feature-by-Feature Comparison (2026)'}</caption>
          <thead>
            <tr>
              <th scope="col">${isZh ? '对比维度' : 'Capability'}</th>
              <th scope="col" class="is-xp">${isZh ? 'XPilot（xpilot.one）' : 'XPilot (xpilot.one)'}</th>
              <th scope="col">Twemex</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(([dim, xp, tw]) => `<tr>
              <th scope="row">${S.esc(dim)}</th>
              <td class="is-xp">${S.esc(xp)}</td>
              <td>${S.esc(tw)}</td>
            </tr>`).join('\n            ')}
          </tbody>
        </table>
      </div>

${S.renderCtaBanner(
  lang,
  'vs_twemex',
  isZh ? '30 秒替换失效的 Twemex，重新拥有丝滑的 X 侧边栏爆款雷达' : 'Replace Broken Twemex in 30 Seconds — Try XPilot Free for 7 Days',
  isZh ? '普通免费 X 账号与蓝 V 皆可用 · 免注册免绑卡免费试用 7 天全部功能' : 'Works on regular free X accounts and X Premium · 7-day full trial with no sign-up or credit card.'
)}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

/* ==========================================================================
   6. /vs/typefully-tweethunter/
   ========================================================================== */
function renderVsTypefullyTweetHunterPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/vs/typefully-tweethunter/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'Tweet Hunter 与 Typefully 高性价比平替 · 原生嵌入 X 侧栏免 $49/月订阅 | XPilot'
    : 'XPilot vs Typefully & Tweet Hunter — Native X Sidebar Alternative ($4.49 vs $49/mo)';

  const description = isZh
    ? '嫌 Tweet Hunter（$49/月）和 Typefully（$29/月）自动续费太贵、且不想给第三方后台授权 OAuth？对比 XPilot：原生嵌入 X 右侧栏直接写入官方排期，内置 X Grok 免额外模型费，¥29.9 起单次买断。'
    : 'Compare XPilot vs Tweet Hunter ($49/mo) and Typefully ($29/mo): native X sidebar workflow, direct X native scheduling with zero third-party OAuth tokens, built-in X Grok at $0 extra API cost, and $4.49 one-time passes.';

  const rows = isZh
    ? [
      ['月度与年度真实成本', '✅ 7 天免绑卡试用；月卡 ¥29.9（$4.49），年卡仅 ¥299（$44.90/年，折 ¥24.9/月）', '$49–$99 / 月（含 AI 版每年高达 $588–$1,188）', 'Creator / Team 档约 $12.50–$29 / 月（$150–$348 / 年）'],
      ['计费与自动扣费机制', '✅ 单次付清买断，到期绝不自动扣费，享 7 天无理由全额退款', '⚠️ 绑卡自动续费订阅制', '⚠️ 绑卡自动续费订阅制'],
      ['工作流形态与账号安全', '✅ 原生嵌入 x.com 右侧栏，直接写入 X 官方原生定时排期队列，无需把账号 OAuth 令牌交给外部网站', '外部独立 Web 后台，需授权第三方 OAuth 读写发帖权限', '外部独立 Web 编辑器，需授权第三方 OAuth 发帖权限'],
      ['AI 写稿模型与额外费用', '✅ 内置复用当前 X 会话 X Grok（$0 额外 API 费），同时支持自备 OpenAI / Claude / Gemini / DeepSeek Key', 'AI 写稿需高阶 $99/月套餐或受平台固定模型限制', 'AI 重写按套餐层级限制'],
      ['实时挖热点与信息流流速标', '✅ 信息流每小时流速雷达（去广告）+ 6+1 实时中文热榜 + 任意博主近 7/30 天原创代表作', '静态历史爆款语料库检索为主', '❌ 偏纯写作排期器，无实时热点雷达'],
      ['20 关键词监控与评论批量拟稿', '✅ 24h 监控 20 个赛道关键词 + 自动归集未回评论批量拟稿', '提供 CRM 与自动互动模块（高价档）', '基础评论与回复管理'],
      ['多平台同步（LinkedIn / Bluesky 等）', '专注深耕 X (Twitter) 原生生态与算法权重细节', '主打 X（关联 Taplio 需另付费）', '✅ 支持跨发 LinkedIn / Threads / Bluesky / Mastodon'],
    ]
    : [
      ['Real Monthly & Annual Cost', '✅ 7-day no-card trial; $4.49/mo one-time or $44.90/year ($3.74/mo)', '$49–$99/mo ($588–$1,188/year with AI writing tier)', '$12.50–$29/mo ($150–$348/year)'],
      ['Billing & Auto-Renewal', '✅ One-time pass — never auto-renews, 7-day full refund guarantee', '⚠️ Recurring credit-card subscription', '⚠️ Recurring credit-card subscription'],
      ['Workflow & Account Security', '✅ Lives natively inside x.com right sidebar & queues into X’s official native scheduler — zero third-party OAuth app tokens', 'External web dashboard requiring third-party OAuth write access', 'External web app requiring third-party OAuth write access'],
      ['AI Models & Extra API Fees', '✅ Built-in X Grok at $0 extra API cost + optional BYOK (OpenAI, Claude, Gemini, DeepSeek)', 'AI features locked behind higher $99/mo tier', 'Tier-limited built-in AI rewrites'],
      ['Live Trend & Creator Discovery', '✅ In-feed hourly velocity badges (ad-free) + any creator’s 7/30-day top original posts', 'Static historical viral tweet library', '❌ Minimal trend discovery; focused on drafting'],
      ['20-Keyword & Comment Outreach', '✅ 24h 20-keyword patrol + unanswered comment inbox with batch reply drafts', 'CRM & auto-plug suites', 'Basic reply tracking'],
      ['Multi-Platform Cross-Posting', 'Purpose-built 100% for X (Twitter) native mechanics & payout growth', 'X-focused (LinkedIn requires separate Taplio subscription)', '✅ Strong cross-posting to LinkedIn, Bluesky, Threads & Mastodon'],
    ];

  const faqs = isZh
    ? [
      ['什么时候选 XPilot 更合适，什么时候选 Typefully 更合适？', '如果你的主阵地是 X（Twitter），希望一边刷 X 一边实时看热点流速、拆解大 V 近 7 天爆款、监控 20 个赛道关键词并用 X 官方原生排期发帖，同时不想每年花两三千元订外部 SaaS，XPilot 是性价比高出 10 倍的选择；如果你需要用同一个独立网页编辑器把同一篇帖子一键同步发到 LinkedIn、Bluesky 和 Threads，Typefully 的多平台分发会更适合你。'],
      ['为什么「写入 X 官方原生排期」比第三方 OAuth 定时发帖更好？', '一是不需要向外部服务器授予你的 X 账号读写 OAuth 令牌，降低了第三方平台密钥泄露连坐封号的风险；二是排期直接存在 X 官方云端草稿队列（x.com/compose/post/unsent/scheduled），享受与手动原生发帖完全一致的推荐流权重，关掉电脑或卸载插件都会准点发出。'],
    ]
    : [
      ['When should I choose XPilot vs Typefully or Tweet Hunter?', 'Choose XPilot if X (Twitter) is your primary growth channel and you want real-time feed velocity discovery, creator 7-day top-post inspection, 20-keyword outreach, voice-cloned batch drafting, and native X scheduling right inside x.com for ~$3.74/mo instead of $49/mo. Choose Typefully if your top priority is cross-posting identical drafts simultaneously to LinkedIn, Bluesky, Threads, and Mastodon from a standalone mobile/web editor.'],
      ['Why does scheduling into X’s native scheduler matter?', 'First, you never hand third-party OAuth write tokens to an external SaaS server. Second, your queued posts live directly inside X’s official scheduled queue (x.com/compose/post/unsent/scheduled), so they publish reliably from X’s own servers with native post reach even when your browser is closed.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'XPilot vs Typefully & Tweet Hunter' : 'XPilot vs Typefully & Tweet Hunter', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js'],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'vs_typefully_tweethunter_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'Typefully & Tweet Hunter 平替对比' : 'vs Typefully & Tweet Hunter'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '海外高价 SaaS 平替对比 · 省下 90% 订阅费' : 'HONEST 2026 COMPARISON · SAVE 90% ON X GROWTH TOOLS'}</span>
        <h1>${isZh ? 'XPilot vs Tweet Hunter & Typefully：原生 X 侧栏平替，告别 $49/月自动续费' : 'XPilot vs Tweet Hunter &amp; Typefully — Native X Sidebar Power Without the $49/mo Bill'}</h1>
        <p>${isZh
          ? '很多创作者每个月花 $29–$99 订海外 X 运营后台，最后却发现还要来回切网页、手动找选题。XPilot 把实时热点雷达、博主 7 天爆款克隆、20 词巡检和原生排期全部塞进 X 右侧栏，按需买断仅折 ¥24.9/月起。'
          : 'Why pay $588/year for an external dashboard and hand over third-party OAuth tokens? XPilot embeds viral velocity discovery, voice cloning, 20-keyword outreach, and native X scheduling directly inside your X sidebar — starting at $4.49 one-time.'}</p>
      </div>

      <div tabindex="0" role="region" aria-labelledby="saas-cmp-caption" class="cmp-table-wrap">
        <table class="cmp-table" style="--col-2: 'XPilot'; --col-3: 'Tweet Hunter'; --col-4: 'Typefully'">
          <caption id="saas-cmp-caption">${isZh ? 'XPilot vs Tweet Hunter vs Typefully 全维度对比（价格 / 安全 / 热点 / AI）' : 'XPilot vs Tweet Hunter vs Typefully Side-by-Side Comparison'}</caption>
          <thead>
            <tr>
              <th scope="col">${isZh ? '对比维度' : 'Dimension'}</th>
              <th scope="col" class="is-xp">XPilot</th>
              <th scope="col">Tweet Hunter</th>
              <th scope="col">Typefully</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(([dim, xp, th, tf]) => `<tr>
              <th scope="row">${S.esc(dim)}</th>
              <td class="is-xp">${S.esc(xp)}</td>
              <td>${S.esc(th)}</td>
              <td>${S.esc(tf)}</td>
            </tr>`).join('\n            ')}
          </tbody>
        </table>
      </div>

${S.renderCtaBanner(
  lang,
  'vs_typefully_tweethunter',
  isZh ? '免绑卡免费体验 7 天全部 Pro 能力，自己实测对比' : 'Test XPilot Side-by-Side Free for 7 Days — Zero Credit Card Required',
  isZh ? '装入 Chrome 打开 X 立即生效 · 到期绝不自动扣费 · 最多支持 3 个 Chrome 配置共享' : 'Activates instantly on x.com · Never auto-charges · One-time passes shared across up to 3 Chrome profiles.'
)}
${S.renderFaqBox(lang, faqs)}
${renderRelatedStrip(lang, basePath)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = {
  renderSearchBuilderPage,
  renderPostCheckerPage,
  renderPayoutCalculatorPage,
  renderTrendFinderPage,
  renderVsTwemexPage,
  renderVsTypefullyTweetHunterPage,
};
