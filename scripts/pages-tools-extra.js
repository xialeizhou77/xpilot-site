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

// Complete curated X ecosystem directory (XPilot pinned #1 + all 37 tools from xbaodian.top/tools/)
const DIRECTORY_TOOLS = [
  // Official featured #1
  {
    featured: true,
    cat: 'extension',
    nameZh: 'XPilot（本站官方插件）',
    nameEn: 'XPilot (Official Extension)',
    descZh: 'X 原生右侧栏全自动运营副驾：7 大实时榜单、推文每小时流速、博主 7 天榜、大V小铃铛抢评、多语言关键词巡检与 AI 分身排期。免绑卡试用 7 天。',
    descEn: 'All-in-One X sidebar copilot: 7 live boards, views/hour badges, 7-day creator top posts, VIP Bell alerts, multi-language keyword patrol & AI scheduling. 7-day free trial.',
    url: S.cwsUrl('tools_dir_xpilot'),
    tagZh: '官方主力 · 7天免费试用',
    tagEn: 'Official · 7-day free trial',
  },
  { cat: 'extension', nameZh: 'X Viral Monitor', nameEn: 'X Viral Monitor', descZh: 'X 爆款监测插件，按小时查看帖子曝光增速。', descEn: 'Track viral posts on X and view hourly impression velocity.', url: 'https://chromewebstore.google.com/search/X%20Viral%20Monitor' },
  { cat: 'extension', nameZh: '互关检测助手 · 取关追踪', nameEn: 'Mutual Follow Tracker', descZh: '找出取消互关的账号，区分取关与账号受限。', descEn: 'Detect unfollowed accounts and distinguish unfollows from restricted profiles.', url: 'https://chromewebstore.google.com/search/twitter%20unfollow%20checker' },
  { cat: 'extension', nameZh: 'BlueV X/Twitter 助手', nameEn: 'BlueV X Assistant', descZh: '发现爆文，用 AI 辅助回复、改写和发布长帖。', descEn: 'Spot viral posts and assist replies, rewrites and long posts with AI.', url: 'https://chromewebstore.google.com/search/BlueV%20Twitter' },
  { cat: 'extension', nameZh: '互关检测助手 · 标记与导出', nameEn: 'Non-Follower Marker & CSV Export', descZh: '在关注列表标记未回关账号，支持导出 CSV。', descEn: 'Mark non-mutual follows directly in your list and export to CSV.', url: 'https://chromewebstore.google.com/search/twitter%20mutual%20follow%20csv' },
  { cat: 'analytics', nameZh: '蓝 V 大神 XGuru', nameEn: 'XGuru Analytics', descZh: '估算创作者收益，查看蓝 V 曝光占比和热门帖子。', descEn: 'Estimate creator payouts, verified view share and top posts.', url: 'https://chromewebstore.google.com/search/XGuru' },
  { cat: 'analytics', nameZh: '影子封禁检测', nameEn: 'Shadowban Checker', descZh: '检查账号搜索和回复是否可见，第三方结果仅供参考。', descEn: 'Check whether search and reply visibility look restricted.', url: 'https://hisubway.online/shadowban/' },
  { cat: 'design', nameZh: 'XCircle 互动头像圈', nameEn: 'XCircle Interaction Circle', descZh: '以自己的头像为中心，生成常互动好友的头像圈。', descEn: 'Generate a visual circle of your most interacted X friends.', url: 'https://xcircle.io/' },
  { cat: 'reading', nameZh: 'Thread Reader App', nameEn: 'Thread Reader App', descZh: '把一串连续帖子整理成长文，方便阅读和分享。', descEn: 'Unroll X threads into clean, shareable long-form articles.', url: 'https://threadreaderapp.com/' },
  { cat: 'design', nameZh: 'X 帖子截图工具', nameEn: 'X Post Screenshot', descZh: '粘贴帖子链接，调整背景和比例，导出高清配图。', descEn: 'Turn any public X post URL into a styled high-res image card.', url: 'https://poet.so/' },
  { cat: 'writing', nameZh: 'Tweet Hunter', nameEn: 'Tweet Hunter', descZh: '查找选题灵感，撰写和排期发布帖子（注意 2027 年关停迁移提示）。', descEn: 'Topic research, AI drafting and scheduling for X.', url: '/vs/typefully-tweethunter/', internal: true },
  { cat: 'reading', nameZh: 'Dewey 书签管理', nameEn: 'Dewey Bookmarks', descZh: '按标签整理 X 书签，搜索和导出收藏的内容。', descEn: 'Tag, search and export your saved X bookmarks.', url: 'https://getdewey.co/' },
  { cat: 'extension', nameZh: 'XCircle 浏览器插件', nameEn: 'XCircle Browser Extension', descZh: '在 X 页面直接生成互动圈和查看互动关系。', descEn: 'Create interaction circles directly inside X.', url: 'https://chromewebstore.google.com/search/XCircle' },
  { cat: 'analytics', nameZh: 'TwKit 创作者工具箱', nameEn: 'TwKit Creator Toolkit', descZh: '查看中文区账号、帖子和话题榜单。', descEn: 'Browse creator, post and topic rankings for X.', url: 'https://twkit.com/' },
  { cat: 'writing', nameZh: 'Hypefury', nameEn: 'Hypefury', descZh: '建立选题库，安排帖子和长帖的发布时间。', descEn: 'Queue ideas, threads and automated follow-up posts.', url: 'https://hypefury.com/' },
  { cat: 'design', nameZh: 'X Mosaic 头像拼图', nameEn: 'X Mosaic Avatar Grid', descZh: '将互动好友的头像按互动排名排成一张拼图。', descEn: 'Build a mosaic grid of your top interacting accounts.', url: 'https://chromewebstore.google.com/search/X%20Mosaic' },
  { cat: 'analytics', nameZh: 'Mootmap 关系图谱', nameEn: 'Mootmap', descZh: '输入公开用户名，按互动频率绘制社交关系图。', descEn: 'Visualize public interaction frequency as a social graph.', url: 'https://mootmap.com/' },
  { cat: 'extension', nameZh: 'X 宝典助手', nameEn: 'X Baodian Assistant', descZh: '记录互关与疑似取关，查看帖子流速和 500K 进度。', descEn: 'Track mutuals, post velocity and 500K progress.', url: 'https://xbaodian.top/tools/' },
  { cat: 'extension', nameZh: '取关检测大王', nameEn: 'Unfollow Inspector', descZh: '首次扫描建立互关名单，支持白名单与 CSV 导出。', descEn: 'Compare follower snapshots with whitelist and CSV export.', url: 'https://chromewebstore.google.com/search/unfollow%20twitter%20csv' },
  { cat: 'extension', nameZh: 'X Sort 热帖排序', nameEn: 'X Sort Top Posts', descZh: '按点赞数找出博主的热门帖子。', descEn: 'Sort any creator profile by top likes.', url: 'https://chromewebstore.google.com/search/X%20Sort' },
  { cat: 'extension', nameZh: 'BeyondV', nameEn: 'BeyondV', descZh: '追踪 X 互关与取关变化，回看刷过的热帖。', descEn: 'Track follow changes and revisit viral posts you scrolled past.', url: 'https://chromewebstore.google.com/search/BeyondV' },
  { cat: 'analytics', nameZh: 'Trends24 全球热搜', nameEn: 'Trends24', descZh: '分地区回看过去 24 小时的 X 热门话题趋势。', descEn: 'Track hourly X trending topics across countries over 24 hours.', url: 'https://trends24.in/' },
  { cat: 'extension', nameZh: 'X Follow Tracker', nameEn: 'X Follow Tracker', descZh: '对比两次粉丝名单，查看新增粉丝与疑似取关账号。', descEn: 'Diff follower lists to spot new followers and unfollows.', url: 'https://chromewebstore.google.com/search/X%20Follow%20Tracker' },
  { cat: 'writing', nameZh: '闪电导入 Lightning', nameEn: 'Lightning Markdown Import', descZh: '把 Markdown 正文导入 X 长文编辑器，保留标题、粗体和列表。', descEn: 'Paste formatted Markdown straight into the X Articles editor.', url: 'https://chromewebstore.google.com/search/Markdown%20X%20Articles' },
  { cat: 'extension', nameZh: 'X 互关检测助手 · 历史对比', nameEn: 'X Mutual History Diff', descZh: '对比历次扫描，查找掉粉和蓝 V 变化并加备注。', descEn: 'Compare historical follower scans and annotate accounts.', url: 'https://chromewebstore.google.com/search/twitter%20follower%20history' },
  { cat: 'reading', nameZh: 'X History 浏览记录', nameEn: 'X History', descZh: '记录读过和互动过的帖子，按关键词找回漏存内容。', descEn: 'Search posts you already read or liked on X.', url: 'https://chromewebstore.google.com/search/X%20History' },
  { cat: 'reading', nameZh: 'Savory 书签整理', nameEn: 'Savory Bookmarks', descZh: '给 X 书签分组、加笔记和提醒，按语义检索收藏。', descEn: 'Organize X bookmarks with folders, notes and semantic search.', url: 'https://savory.so/' },
  { cat: 'extension', nameZh: 'KeepXClean 回复过滤', nameEn: 'KeepXClean', descZh: '按关键词和域名折叠广告和重复回复，净化评论区。', descEn: 'Collapse spam replies and ads by keyword or domain.', url: 'https://chromewebstore.google.com/search/KeepXClean' },
  { cat: 'extension', nameZh: 'Media Harvest 媒体保存', nameEn: 'Media Harvest', descZh: '保存 X 帖子中的图片和视频，支持自定义文件名。', descEn: 'Save authorized images and videos from X posts with custom names.', url: 'https://chromewebstore.google.com/search/Media%20Harvest' },
  { cat: 'writing', nameZh: 'X Publish 官方嵌入', nameEn: 'X Publish', descZh: '粘贴公开帖子链接，生成可用于博客或网站的官方嵌入代码。', descEn: 'Official X embed code generator for blogs and articles.', url: 'https://publish.x.com/' },
  { cat: 'reading', nameZh: 'Control Panel for Twitter', nameEn: 'Control Panel for Twitter', descZh: '管理时间线，隐藏干扰内容与多余界面元素。', descEn: 'Customize your X timeline and hide algorithmic distractions.', url: 'https://chromewebstore.google.com/detail/control-panel-for-twitter/kpmjjdhbcfebcggdnlagcndoelnidfom' },
  { cat: 'reading', nameZh: 'Minimal Theme for X', nameEn: 'Minimal Theme for X', descZh: '精简 X 界面，自定义侧栏与时间线宽度。', descEn: 'Clean, distraction-free theme and column layout for X.', url: 'https://typefully.com/minimal-twitter' },
  { cat: 'reading', nameZh: 'Old Twitter Layout', nameEn: 'Old Twitter Layout', descZh: '把 X 切换回经典 Twitter 桌面布局。', descEn: 'Restore the classic desktop Twitter interface.', url: 'https://chromewebstore.google.com/search/Old%20Twitter%20Layout' },
  { cat: 'writing', nameZh: 'Typefully', nameEn: 'Typefully', descZh: '编辑长帖、团队协作写作与定时发布。', descEn: 'Draft threads, collaborate and schedule posts on X.', url: '/vs/typefully-tweethunter/', internal: true },
  { cat: 'writing', nameZh: 'Buffer', nameEn: 'Buffer', descZh: '规划发布日历，统一管理多社交平台排期。', descEn: 'Plan and schedule content across X and other social channels.', url: 'https://buffer.com/' },
  { cat: 'analytics', nameZh: 'Fedica 受众分析', nameEn: 'Fedica', descZh: '分析社交受众画像与内容表现，辅助复盘。', descEn: 'Audience analytics and content performance breakdowns.', url: 'https://fedica.com/' },
  { cat: 'design', nameZh: 'Canva 可画', nameEn: 'Canva', descZh: '制作帖子配图、长文封面与社交媒体视觉素材。', descEn: 'Design post graphics, X Article covers and profile banners.', url: 'https://www.canva.com/' },
  { cat: 'reading', nameZh: 'X Pro (原 TweetDeck)', nameEn: 'X Pro', descZh: '官方多列视图，集中查看时间线、列表与实时搜索。', descEn: 'Official multi-column workspace for feeds, lists and live search.', url: 'https://pro.x.com/' },
];

function renderToolsDirectoryPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const basePath = '/tools/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'X 免费工具箱与 38 款插件导航 · 6 款在线工具即开即用 | XPilot'
    : 'Free X (Twitter) Tools & 38 Curated Extensions | XPilot';
  const description = isZh
    ? '免费使用 6 款浏览器本地 X 运营工具（500K 收益计算器、发帖检查、去除 AI 水印、个人简介画布、选题灵感卡、高级搜索），并一站浏览 38 款精选 X 插件与工具。'
    : 'Use 6 free browser-local X tools (Payout Calculator, Post Checker, AI Watermark Cleaner, Bio Studio, Topic Cards, Search Builder) plus a curated directory of 38 X extensions.';

  const dirFaqs = isZh
    ? [
      ['这 6 款 X 在线运营工具收费吗？需要登录 X 账号吗？', '全部永久免费且无需登录 X 或 XPilot 账号。6 款工具全部在你的浏览器本地纯前端运行，不会上传你的草稿、简介或查询数据。'],
      ['官网工具和 XPilot Chrome 插件有什么区别？', '官网提供免登直刷的 7 大实时榜单、30 篇热门长文和 6 款独立工具；装上 XPilot Chrome 插件后，这些能力会直接嵌进 x.com 右侧栏，额外支持信息流每小时流速标注、博主 7 天榜、大V小铃铛抢评、多语种关键词巡检和 AI 分身一键排期。'],
      ['普通非蓝 V 的 X 账号能用这些工具和插件吗？', '可以。官网所有榜单和工具对所有用户开放；XPilot 插件也支持普通 X 账号免绑卡试用 7 天全功能，到期不自动扣费。'],
    ]
    : [
      ['Are the 6 online X tools free and private?', 'Yes. All six tools are completely free, require no sign-in, and run 100% locally in your browser without uploading your drafts or profile text.'],
      ['How do the web tools compare with the XPilot Chrome extension?', 'xpilot.one lets you browse 7 live boards, 30 featured articles and 6 standalone web tools with zero setup. Installing the XPilot Chrome extension brings velocity badges, 7-day creator top posts, VIP Bell reply alerts and native AI scheduling directly inside x.com.'],
      ['Can I use XPilot with a free non-Premium X account?', 'Yes. All web tools and boards are free for everyone, and the Chrome extension includes a 7-day no-card trial for both free and Premium X accounts.'],
    ];

  const builtinTools = isZh
    ? [
      ['/tools/x-payout-calculator/', '500K 收益计算器', '核对近 90 天认证曝光进度，模拟蓝 V 创作者收益。'],
      ['/tools/x-post-checker/', '发帖前检查', '检测 280 加权字数、折叠线、外链与常见 AI 套话。'],
      ['/tools/ai-watermark-cleaner/', '去除 AI 水印', '一键清除 ChatGPT / Claude 复制文本里的零宽字符与不可见水印。'],
      ['/tools/x-bio-studio/', '个人简介画布', '所见即所得预览 X 个人主页、160 字计数与人设 Bio 模板。'],
      ['/tools/x-topic-cards/', '选题灵感卡', '按赛道与钩子类型一键抽取高互动选题卡与开篇提纲。'],
      ['/tools/x-search-builder/', 'X 高级搜索生成器', '按博主、日期、语言和最低点赞数快速生成搜索指令。'],
    ]
    : [
      ['/tools/x-payout-calculator/', '500K Payout Calculator', 'Track 90-day verified impression progress and simulate creator payouts.'],
      ['/tools/x-post-checker/', 'Post Checker', 'Audit 280 weighted chars, fold line, external links and AI clichés.'],
      ['/tools/ai-watermark-cleaner/', 'AI Watermark Cleaner', 'Strip zero-width characters, narrow spaces and hidden AI watermarks.'],
      ['/tools/x-bio-studio/', 'X Bio Studio', 'Live X profile preview with 160-char counter and proven bio templates.'],
      ['/tools/x-topic-cards/', 'Topic Inspiration Cards', 'Draw high-engagement X post angles, hooks and outlines by niche.'],
      ['/tools/x-search-builder/', 'X Search Builder', 'Build exact X advanced search queries by author, date and likes.'],
    ];

  const cats = isZh
    ? [['all', '全部'], ['extension', '浏览器插件'], ['writing', '写作发布'], ['analytics', '数据分析'], ['design', '设计配图'], ['reading', '阅读效率']]
    : [['all', 'All'], ['extension', 'Extensions'], ['writing', 'Writing & Scheduling'], ['analytics', 'Analytics'], ['design', 'Design & Visuals'], ['reading', 'Reading & Focus']];

  const catName = Object.fromEntries(cats);

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    version: `${S.ASSET_VER}.6`,
    scripts: ['/app.js', '/tools-extra.js'],
    jsonLdGraph: [
      S.organizationNode(),
      {
        '@type': 'CollectionPage',
        name: title,
        url: isZh ? pair.zhUrl : pair.enUrl,
        inLanguage: isZh ? 'zh-CN' : 'en',
        description,
        isPartOf: { '@id': `${S.SITE_ORIGIN}/#website` },
      },
      S.itemListNode({
        name: isZh ? 'XPilot 6 款免费在线 X 工具与官方插件' : '6 Free Online X Tools & XPilot Extension',
        items: [
          ...builtinTools.map(([href, h3]) => [h3, `${pfx}${href}`]),
          [isZh ? 'XPilot Chrome 扩展（官方主力）' : 'XPilot Chrome Extension', S.CWS_BASE],
        ],
      }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '免费工具与插件导航' : 'Tools & Directory', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(dirFaqs),
    ],
  });

  return `${head}
<body>
${S.renderHeader({ lang, basePath, campaign: `tools_dir_nav_${lang}` })}
  <main class="seo-main">
    <div class="wrap">
      <div class="seo-breadcrumb"><a href="${pfx}/">${isZh ? '首页' : 'Home'}</a><span>/</span><span>${isZh ? '免费工具与插件导航' : 'Tools & Directory'}</span></div>

      <section class="seo-hero">
        <h1>${isZh ? 'X 免费工具箱与精选插件导航' : 'Free X Tools & Curated Extension Directory'}</h1>
        <p class="seo-lead">${isZh ? '6 款免登录、纯本地运行的在线运营工具直接免费用；下方同步整理 38 款主流 X 浏览器插件、写作发布与数据分析工具。' : 'Six free browser-local creator tools you can use right now without signing in, plus a categorized directory of 38 X extensions and utilities.'}</p>
      </section>

      <section class="seo-content-sec" aria-labelledby="builtin-tools-h">
        <h2 id="builtin-tools-h">${isZh ? '6 款免费在线工具（打开即用）' : '6 Free Online Tools'}</h2>
        <div class="seo-hub-grid">
          ${builtinTools.map(([href, h3, p]) => `<a class="hub-card" href="${pfx}${href}">
            <div>
              <span class="hub-tag">${isZh ? '免费在线工具' : 'Free tool'}</span>
              <h3>${S.esc(h3)}</h3>
              <p>${S.esc(p)}</p>
            </div>
            <span class="hub-go">${isZh ? '立即使用 →' : 'Open tool →'}</span>
          </a>`).join('\n          ')}
        </div>
      </section>

      <section id="tools-dir-root" class="seo-content-sec" aria-labelledby="dir-heading">
        <div class="td-head">
          <h2 id="dir-heading">${isZh ? '精选 X 插件与运营工具目录' : 'Curated X Extensions & Utilities'} (<span id="tools-dir-count">${DIRECTORY_TOOLS.length}</span>)</h2>
          <input id="tools-dir-search" class="td-search" type="search" placeholder="${isZh ? '搜索插件或功能关键词…' : 'Search tools or capabilities…'}" aria-label="${isZh ? '搜索工具目录' : 'Search directory'}">
        </div>
        <div class="td-cats" role="group" aria-label="${isZh ? '按分类筛选' : 'Filter by category'}">
          ${cats.map(([id, label], i) => `<button type="button" class="td-cat" data-dir-cat="${id}" aria-pressed="${i === 0}">${S.esc(label)}</button>`).join('')}
        </div>
        <div class="td-grid">
          ${DIRECTORY_TOOLS.map((item) => {
            const name = isZh ? item.nameZh : item.nameEn;
            const desc = isZh ? item.descZh : item.descEn;
            const href = item.internal ? `${pfx}${item.url}` : item.url;
            const extAttrs = item.internal ? '' : ' target="_blank" rel="noopener noreferrer"';
            const hay = isZh
              ? `${item.nameZh} ${item.nameEn} ${item.descZh} ${catName[item.cat] || ''}`
              : `${item.nameEn} ${item.descEn} ${catName[item.cat] || ''}`;
            return `<a class="td-card${item.featured ? ' is-featured' : ''}" data-tool-card data-cat="${item.cat}" data-hay="${S.esc(hay)}" href="${S.esc(href)}"${extAttrs}>
            <div class="td-card-top">
              <strong>${S.esc(name)}</strong>
              <span class="td-cat-lbl">${S.esc(item.featured ? (isZh ? item.tagZh : item.tagEn) : (catName[item.cat] || item.cat))}</span>
            </div>
            <p>${S.esc(desc)}</p>
            <span class="td-go">${item.featured ? (isZh ? '前往 Chrome 商店免费安装 ↗' : 'Install on Chrome Web Store ↗') : (isZh ? '查看入口 ↗' : 'Visit ↗')}</span>
          </a>`;
          }).join('\n          ')}
        </div>
      </section>

      ${S.renderFaqBox(lang, dirFaqs)}
      ${S.renderCtaBanner(lang, `tools_dir_cta_${lang}`)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

function renderWatermarkCleanerPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const basePath = '/tools/ai-watermark-cleaner/';
  const pair = S.routePair(basePath);
  const title = isZh
    ? '去除 AI 水印工具 · 一键清除零宽字符与隐藏空格 | XPilot'
    : 'Free AI Watermark Cleaner — Strip Hidden Unicode | XPilot';
  const description = isZh
    ? '免费在浏览器本地检测并清除 ChatGPT、Claude、Gemini 复制文案中的零宽字符（ZWSP/ZWNJ/ZWJ/BOM）、窄空格、软连字符和隐藏排版水印。'
    : 'Detect and strip hidden zero-width characters, narrow non-breaking spaces, soft hyphens and AI formatting watermarks locally in your browser.';

  const faqs = isZh
    ? [
      ['什么是 AI 文本隐形水印？', '部分 AI 工具或富文本编辑器会在复制的文本里夹带零宽空格（U+200B）、窄不换行空格（U+202F）、软连字符（U+00AD）等肉眼看不见的 Unicode 字符，容易导致排版异常、字数多算或被识别为机生文本。'],
      ['我的文案会上传到服务器吗？', '不会。本工具 100% 在你的浏览器本地实时处理，断网也能运行，不会发送任何文字到后端。'],
    ]
    : [
      ['What are invisible AI text watermarks?', 'Some AI chats and rich-text editors insert invisible Unicode characters such as zero-width spaces (U+200B), narrow non-breaking spaces (U+202F) or soft hyphens (U+00AD). Cleaning them avoids formatting glitches and inflated character counts.'],
      ['Is my text uploaded anywhere?', 'No. Cleaning runs 100% locally in your browser and works offline.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    version: `${S.ASSET_VER}.3`,
    scripts: ['/app.js', '/tools-extra.js'],
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({ lang, url: isZh ? pair.zhUrl : pair.enUrl, name: isZh ? '去除 AI 水印工具' : 'AI Watermark Cleaner', description }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '免费工具' : 'Tools', `${pfx}/tools/`],
        [isZh ? '去除 AI 水印' : 'AI Watermark Cleaner', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
  });

  return `${head}
<body>
${S.renderHeader({ lang, basePath, campaign: `wm_nav_${lang}` })}
  <main class="seo-main">
    <div class="wrap">
      <div class="seo-breadcrumb"><a href="${pfx}/">${isZh ? '首页' : 'Home'}</a><span>/</span><a href="${pfx}/tools/">${isZh ? '免费工具' : 'Tools'}</a><span>/</span><span>${isZh ? '去除 AI 水印' : 'AI Watermark Cleaner'}</span></div>

      <section class="seo-hero">
        <h1>${isZh ? '去除 AI 文本隐形水印' : 'Remove Hidden AI Text Watermarks'}</h1>
        <p class="seo-lead">${isZh ? '粘贴文案立即扫描零宽字符、窄空格、软连字符与异常空白，100% 浏览器本地净化并一键复制。' : 'Paste any draft to strip zero-width spaces, narrow non-breaking spaces, soft hyphens and hidden formatting characters locally.'}</p>
      </section>

      <section id="wm-cleaner-root" class="tool-workbench" aria-label="${isZh ? '去水印工作台' : 'Watermark cleaner workspace'}">
        <div class="wm-stats">
          <div><span id="wm-stat-total">0</span><small>${isZh ? '共清理异常字符' : 'Total cleaned'}</small></div>
          <div><span id="wm-stat-zw">0</span><small>${isZh ? '零宽/软连字符' : 'Zero-width / soft hyphen'}</small></div>
          <div><span id="wm-stat-space">0</span><small>${isZh ? '窄空格 / NBSP' : 'Narrow / NBSP spaces'}</small></div>
          <div><span id="wm-stat-extra">0</span><small>${isZh ? '标点规范化' : 'Punctuation normalized'}</small></div>
        </div>
        <div class="wm-opts">
          <label><input id="wm-opt-quotes" type="checkbox"> ${isZh ? '将弯引号（“”）转为直引号' : 'Convert curly quotes to straight quotes'}</label>
          <label><input id="wm-opt-dash" type="checkbox"> ${isZh ? '将长破折号（—）转为标准短横线' : 'Normalize em-dashes (—) to hyphens'}</label>
          <div class="wm-btns">
            <button id="wm-sample" type="button" class="btn-sec">${isZh ? '填入示例' : 'Load sample'}</button>
            <button id="wm-clear" type="button" class="btn-sec">${isZh ? '清空' : 'Clear'}</button>
          </div>
        </div>
        <div class="wm-panes">
          <div>
            <label for="wm-input" class="wm-lbl">${isZh ? '原始文本' : 'Original text'}</label>
            <textarea id="wm-input" class="wm-ta" rows="9" placeholder="${isZh ? '把从 AI 对话或文档复制的文字粘贴到这里…' : 'Paste text copied from an AI chat or editor…'}"></textarea>
          </div>
          <div>
            <div class="wm-lbl-row">
              <label for="wm-output" class="wm-lbl">${isZh ? '净化结果（可直接发 X）' : 'Cleaned text (ready for X)'}</label>
              <button id="wm-copy" type="button" class="btn primary">${isZh ? '复制纯净文本' : 'Copy clean text'}</button>
            </div>
            <textarea id="wm-output" class="wm-ta" rows="9" readonly></textarea>
          </div>
        </div>
      </section>

      ${S.renderFaqBox(lang, faqs)}
      ${S.renderCtaBanner(lang, `wm_cta_${lang}`)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

function renderBioStudioPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const basePath = '/tools/x-bio-studio/';
  const pair = S.routePair(basePath);
  const title = isZh
    ? 'X 个人简介画布 · 主页 Bio 实时预览与 160 字计数 | XPilot'
    : 'X Bio Studio — Live Profile Preview & 160 Counter | XPilot';
  const description = isZh
    ? '免费在线编辑与预览你的 X（Twitter）个人主页：支持 160 字实时计数、头像与头图配色模拟、4 套高转化创作者 Bio 模板一键套用。'
    : 'Preview your X (Twitter) profile card live with a 160-character bio counter, custom avatar & banner colors, and creator bio templates.';

  const faqs = isZh
    ? [
      ['X（Twitter）个人简介最多能写多少个字？', 'X 个人简介（Bio）硬上限为 160 个字符（中英文与换行符均计入）。本画布实时显示剩余字数，避免粘贴到 X 后被截断。'],
      ['高转化的 X 创作者简介怎么写更容易涨粉？', '推荐三行结构：第一行写清你的身份和细分方向，第二行放代表作品、成果或官网链接建立信任，第三行写明关注你每天能获得什么价值。'],
      ['本地试换的头像或填写的简介会被保存上传吗？', '不会。本工具 100% 在本地浏览器运行，选中的本地头像仅在当前页面通过内存预览，不会上传到任何服务器。'],
    ]
    : [
      ['What is the X (Twitter) bio character limit?', 'X limits profile bios to 160 characters including spaces, emojis and line breaks. X Bio Studio counts in real time so your bio never gets truncated.'],
      ['What makes a high-converting X creator bio?', 'A clear 3-line structure works best: line 1 states who you are and your niche, line 2 shows proof or your flagship link, and line 3 tells visitors why to follow you.'],
      ['Is my preview avatar or bio text uploaded anywhere?', 'No. Everything runs locally in your browser—local avatar previews never leave your device.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    version: `${S.ASSET_VER}.6`,
    scripts: ['/app.js', '/tools-extra.js'],
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({ lang, url: isZh ? pair.zhUrl : pair.enUrl, name: isZh ? 'X 个人简介画布' : 'X Profile Bio Studio', description }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '免费工具' : 'Tools', `${pfx}/tools/`],
        [isZh ? '个人简介画布' : 'X Bio Studio', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
  });

  return `${head}
<body>
${S.renderHeader({ lang, basePath, campaign: `bio_nav_${lang}` })}
  <main class="seo-main">
    <div class="wrap">
      <div class="seo-breadcrumb"><a href="${pfx}/">${isZh ? '首页' : 'Home'}</a><span>/</span><a href="${pfx}/tools/">${isZh ? '免费工具' : 'Tools'}</a><span>/</span><span>${isZh ? '个人简介画布' : 'X Bio Studio'}</span></div>

      <section class="seo-hero">
        <h1>${isZh ? 'X 个人简介画布' : 'X Profile Bio Studio'}</h1>
        <p class="seo-lead">${isZh ? '把主页当成你的落地页：实时预览头像、头图、160 字简介排版与链接展示效果，改好一键复制。' : 'Treat your X profile like a landing page. Preview your avatar, banner, 160-character bio and link live, then copy in one click.'}</p>
      </section>

      <section id="bio-studio-root" class="tool-workbench bio-grid" aria-label="${isZh ? '个人简介编辑器' : 'Bio preview editor'}">
        <div class="bio-form">
          <div class="bio-tpls">
            <span>${isZh ? '快捷人设模板：' : 'Quick templates:'}</span>
            <button type="button" data-bio-tpl="indie">${isZh ? '独立开发' : 'Indie Builder'}</button>
            <button type="button" data-bio-tpl="ai">${isZh ? 'AI 工作流' : 'AI Workflows'}</button>
            <button type="button" data-bio-tpl="growth">${isZh ? 'X 增长博主' : 'X Growth'}</button>
            <button type="button" data-bio-tpl="invest">${isZh ? '行业研究' : 'Tech Research'}</button>
          </div>
          <label class="bio-field"><span>${isZh ? '显示昵称' : 'Display name'}</span><input id="bio-name" type="text" maxlength="50" value="${isZh ? 'Leo | AI 独立开发' : 'Leo | Indie Builder'}"></label>
          <label class="bio-field"><span>${isZh ? '用户名 (@handle)' : 'Handle'}</span><input id="bio-handle" type="text" maxlength="20" value="sorry2sea"></label>
          <label class="bio-field">
            <span class="bio-field-row"><span>${isZh ? '个人简介（上限 160 字）' : 'Bio (160 chars max)'}</span><em id="bio-char-count">0 / 160</em></span>
            <textarea id="bio-text" rows="4">${isZh ? '全职独立开发，把算法与 AI 做成真实产品\n近期作品：xpilot.one（X 实时热榜与自动运营插件）\n日常拆解增长机制与 0→1 实战' : 'Building practical AI tools in public\nCreator of xpilot.one (Live X trends & growth copilot)\nSharing growth breakdowns & shipping logs'}</textarea>
          </label>
          <div class="bio-two">
            <label class="bio-field"><span>${isZh ? '地区' : 'Location'}</span><input id="bio-loc" type="text" maxlength="30" value="${isZh ? '北京 / 远程' : 'Remote'}"></label>
            <label class="bio-field"><span>${isZh ? '网站链接' : 'Website'}</span><input id="bio-link" type="text" maxlength="60" value="xpilot.one"></label>
          </div>
          <div class="bio-two">
            <label class="bio-check"><input id="bio-verified" type="checkbox" checked> ${isZh ? '显示蓝 V 徽章' : 'Show verified badge'}</label>
            <label class="bio-upload">${isZh ? '本地试换头像' : 'Preview local avatar'}<input id="bio-avatar-file" type="file" accept="image/*"></label>
          </div>
          <div class="bio-banners">
            <span>${isZh ? '头图色调：' : 'Banner tone:'}</span>
            <button type="button" data-banner-bg="linear-gradient(135deg,#3b4c1c,#7e9449)" aria-pressed="true">${isZh ? '橄榄绿' : 'Olive'}</button>
            <button type="button" data-banner-bg="linear-gradient(135deg,#1d2633,#3e526b)" aria-pressed="false">${isZh ? '深海蓝' : 'Slate'}</button>
            <button type="button" data-banner-bg="linear-gradient(135deg,#5a3c28,#b87242)" aria-pressed="false">${isZh ? '暖陶棕' : 'Warm Earth'}</button>
            <button type="button" data-banner-bg="linear-gradient(135deg,#22231e,#4b4d42)" aria-pressed="false">${isZh ? '极简黑' : 'Charcoal'}</button>
          </div>
          <button id="bio-copy" type="button" class="btn primary">${isZh ? '一键复制简介文案' : 'Copy bio text'}</button>
        </div>

        <div class="bio-preview-col">
          <div class="bio-card">
            <div id="bio-pv-banner" class="bio-banner" style="background:linear-gradient(135deg,#3b4c1c,#7e9449)"></div>
            <div class="bio-card-body">
              <div class="bio-top-row">
                <div id="bio-pv-avatar" class="bio-avatar">L</div>
                <span class="bio-follow-pill">${isZh ? '关注' : 'Follow'}</span>
              </div>
              <div class="bio-name-row">
                <strong id="bio-pv-name">${isZh ? 'Leo | AI 独立开发' : 'Leo | Indie Builder'}</strong>
                <span id="bio-pv-badge" class="bio-verified" aria-label="Verified">✓</span>
              </div>
              <div id="bio-pv-handle" class="bio-handle">@sorry2sea</div>
              <p id="bio-pv-text" class="bio-pv-bio"></p>
              <div class="bio-meta-row">
                <span id="bio-pv-loc"></span>
                <span id="bio-pv-link" class="bio-link-txt"></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      ${S.renderFaqBox(lang, faqs)}
      ${S.renderCtaBanner(lang, `bio_cta_${lang}`)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

function renderTopicCardsPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const basePath = '/tools/x-topic-cards/';
  const pair = S.routePair(basePath);
  const title = isZh
    ? 'X 选题灵感卡 · 高互动钩子句式与内容提纲生成器 | XPilot'
    : 'X Topic Cards — Viral Post Hooks & Outlines | XPilot';
  const description = isZh
    ? '不知道今天发什么？按赛道与爆款结构一键抽取 X 选题灵感卡，直接获取高互动开篇钩子与 3 步写作提纲。'
    : 'Never stare at a blank composer. Draw X topic cards by niche and hook angle with ready-to-use openers and 3-step outlines.';

  const faqs = isZh
    ? [
      ['为什么开篇钩子（Hook）决定 X 推文的初始曝光？', 'X 信息流会在前 280 加权字符（约 140 个中文字）处折叠正文并显示「显示更多」。具备反差、数据或明确收益的前两行能显著拉高停留时长、展开点击率与收藏率。'],
      ['怎么把选题卡和实时热点结合起来写爆款？', '先去 XPilot 官网首页刷 24h 飙升榜、低粉爆款榜或海外在火榜挑一个真实热点，再套用本页抽取的实操复盘 / 反常识 / 数据拆解提纲，10 分钟即可写出高互动原创帖。'],
      ['装上 XPilot 插件能自动帮我基于热榜起草吗？', '可以。XPilot Chrome 插件支持跨榜勾选热帖并按你克隆的博主写作风格批量写稿，编辑确认后直接提交到 X 原生排期。'],
    ]
    : [
      ['Why does the opening hook matter so much on X?', 'X folds longer posts after 280 weighted characters. A sharp opener with concrete proof, contrast or curiosity drives higher dwell time, expand clicks and bookmarks.'],
      ['How should I combine topic cards with live X trends?', 'Pick a fast-rising topic from the 7 live boards on the XPilot homepage, then map it onto a Case Study, Contrarian or Data Teardown outline drawn here to draft an original take in minutes.'],
      ['Can XPilot draft posts directly from trending boards?', 'Yes. The XPilot Chrome extension lets you select posts across live boards, generate drafts in your cloned writing style, and schedule them natively on X after review.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    version: `${S.ASSET_VER}.6`,
    scripts: ['/app.js', '/tools-extra.js'],
    jsonLdGraph: [
      S.organizationNode(),
      webToolNode({ lang, url: isZh ? pair.zhUrl : pair.enUrl, name: isZh ? 'X 选题灵感卡' : 'X Topic Inspiration Cards', description }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '免费工具' : 'Tools', `${pfx}/tools/`],
        [isZh ? '选题灵感卡' : 'Topic Cards', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
  });

  return `${head}
<body>
${S.renderHeader({ lang, basePath, campaign: `tc_nav_${lang}` })}
  <main class="seo-main">
    <div class="wrap">
      <div class="seo-breadcrumb"><a href="${pfx}/">${isZh ? '首页' : 'Home'}</a><span>/</span><a href="${pfx}/tools/">${isZh ? '免费工具' : 'Tools'}</a><span>/</span><span>${isZh ? '选题灵感卡' : 'Topic Cards'}</span></div>

      <section class="seo-hero">
        <h1>${isZh ? 'X 选题灵感卡' : 'X Topic Inspiration Cards'}</h1>
        <p class="seo-lead">${isZh ? '按赛道和爆款切入角度抽卡，直接拿到经过验证的开篇钩子与 3 步内容提纲；装上 XPilot 可结合每日实时热榜一键生成草稿。' : 'Pick a niche and hook angle to get proven post structures you can draft in minutes — or pair with XPilot to draft directly from live boards.'}</p>
      </section>

      <section id="topic-cards-root" class="tool-workbench" aria-label="${isZh ? '选题灵感卡工作台' : 'Topic card deck'}">
        <div class="tc-bar">
          <label>${isZh ? '赛道' : 'Niche'}
            <select id="tc-niche">
              <option value="all">${isZh ? '全部赛道' : 'All niches'}</option>
              <option value="ai">${isZh ? 'AI 实战' : 'AI Workflows'}</option>
              <option value="indie">${isZh ? '独立开发' : 'Indie Dev'}</option>
              <option value="growth">${isZh ? 'X 增长' : 'X Growth'}</option>
              <option value="tech">${isZh ? '科技效率' : 'Tech & Tools'}</option>
              <option value="biz">${isZh ? '商业变现' : 'Business'}</option>
              <option value="review">${isZh ? '公开复盘' : 'Build in Public'}</option>
            </select>
          </label>
          <label>${isZh ? '钩子类型' : 'Angle'}
            <select id="tc-angle">
              <option value="all">${isZh ? '全部角度' : 'All angles'}</option>
              <option value="case">${isZh ? '实操复盘' : 'Case Study'}</option>
              <option value="contrarian">${isZh ? '反常识视角' : 'Contrarian'}</option>
              <option value="data">${isZh ? '数据拆解' : 'Data Teardown'}</option>
              <option value="list">${isZh ? '清单盘点' : 'Curated List'}</option>
              <option value="trend">${isZh ? '热点借势' : 'Trend Take'}</option>
            </select>
          </label>
          <button id="tc-shuffle" type="button" class="btn primary">${isZh ? '随机洗牌抽卡' : 'Shuffle cards'}</button>
        </div>
        <div id="tc-grid" class="tc-grid"></div>
      </section>

      ${S.renderFaqBox(lang, faqs)}
      ${S.renderCtaBanner(lang, `tc_cta_${lang}`)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = {
  DIRECTORY_TOOLS,
  renderToolsDirectoryPage,
  renderWatermarkCleanerPage,
  renderBioStudioPage,
  renderTopicCardsPage,
};
