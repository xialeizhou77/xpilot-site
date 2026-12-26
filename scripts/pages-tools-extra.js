'use strict';

const S = require('./seo-shared');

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
  { cat: 'analytics', nameZh: 'XPilot 账号限流检测', nameEn: 'XPilot visibility check', descZh: '输入用户名，自动核对公开主页、帖子直链与原帖下的回复。', descEn: 'Check a profile, post links and replies in public conversations.', url: '/#visibility', internal: true },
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

  const title = isZh ? 'X 插件与工具目录 · 账号限流检测 | XPilot' : 'X Extensions, Tools & Account Visibility Check | XPilot';
  const heading = isZh ? 'X 插件与工具目录' : 'X tools and extensions';
  const checkLabel = isZh ? '账号限流检测' : 'Check account visibility';
  const description = isZh
    ? '按分类和关键词查找 X 浏览器插件、写作发布、数据分析、设计与阅读工具，也可前往 XPilot 首页检查账号可见性。'
    : 'Find X extensions and tools for publishing, analytics, design and reading. Check your account visibility on the XPilot homepage.';

  const dirFaqs = isZh
    ? [
      ['怎么查找合适的插件？', '选择分类，再输入工具名或功能关键词。清空搜索框并选择「全部」就能恢复完整目录。'],
      ['目录里的工具都免费吗？', '浏览目录无需付费。第三方工具的定价、试用和账号要求请以各自网站或商店页面为准。'],
      ['账号限流检测能确认 X 是否限制了账号吗？', '检测结果仅供排查可见性问题，不能确认 X 是否采取了限流措施。'],
    ]
    : [
      ['How can I find a tool?', 'Choose a category and search for a name or feature. Clear the search box and select All to restore the full directory.'],
      ['Are all the tools free?', 'The directory is free to browse. Check each provider’s website or store listing for pricing, trial terms and account requirements.'],
      ['Can the visibility check confirm a restriction?', 'The results can help investigate visibility issues. They cannot confirm whether X has restricted an account.'],
    ];

  const cats = isZh
    ? [['all', '全部'], ['extension', '浏览器插件'], ['writing', '写作发布'], ['analytics', '数据分析'], ['design', '设计配图'], ['reading', '阅读效率']]
    : [['all', 'All'], ['extension', 'Extensions'], ['writing', 'Writing & Scheduling'], ['analytics', 'Analytics'], ['design', 'Design & Visuals'], ['reading', 'Reading & Focus']];

  const catName = Object.fromEntries(cats);
  const toolHref = item => item.internal ? `${pfx}${item.url}` : item.url;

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
        name: heading,
        items: DIRECTORY_TOOLS.map(item => [isZh ? item.nameZh : item.nameEn, toolHref(item)]),
      }),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [heading, isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(dirFaqs),
    ],
  });

  return `${head}
<body>
${S.renderHeader({ lang, basePath, campaign: `tools_dir_nav_${lang}` })}
  <main class="seo-main">
    <div class="wrap">
      <div class="seo-breadcrumb"><a href="${pfx}/">${isZh ? '首页' : 'Home'}</a><span>/</span><span>${heading}</span></div>

      <section class="seo-hero td-intro">
        <div>
          <h1>${heading}</h1>
          <p class="seo-lead">${isZh ? '按用途筛选插件，或输入名称和功能关键词。' : 'Browse by category or search for a name or feature.'}</p>
        </div>
        <a class="btn primary" href="${pfx}/#visibility">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.3"/>
          </svg>
          ${checkLabel} →
        </a>
      </section>

      <section id="tools-dir-root" class="seo-content-sec" aria-labelledby="dir-heading">
        <div class="td-head">
          <h2 id="dir-heading">${isZh ? '精选工具' : 'Curated tools'} (<span id="tools-dir-count">${DIRECTORY_TOOLS.length}</span>)</h2>
          <input id="tools-dir-search" class="td-search" type="search" placeholder="${isZh ? '搜索插件或功能关键词…' : 'Search tools or capabilities…'}" aria-label="${isZh ? '搜索工具目录' : 'Search directory'}">
        </div>
        <div class="td-cats" role="group" aria-label="${isZh ? '按分类筛选' : 'Filter by category'}">
          ${cats.map(([id, label], i) => `<button type="button" class="td-cat" data-dir-cat="${id}" aria-pressed="${i === 0}">${S.esc(label)}</button>`).join('')}
        </div>
        <div class="td-grid">
          ${DIRECTORY_TOOLS.map((item) => {
            const name = isZh ? item.nameZh : item.nameEn;
            const desc = isZh ? item.descZh : item.descEn;
            const href = toolHref(item);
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

module.exports = { DIRECTORY_TOOLS, renderToolsDirectoryPage };
