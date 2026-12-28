'use strict';

const S = require('./seo-shared');
const renderVisibility = require('./visibility');

// XPilot and its web tools, followed by the curated directory.
const DIRECTORY_TOOLS = [
  // Official featured #1
  {
    featured: true,
    cat: 'extension',
    nameZh: 'XPilot',
    nameEn: 'XPilot',
    descZh: '在 X（推特）侧栏看实时热榜、跟踪博主动态，用 AI 写稿并提交到 X 原生排期。',
    descEn: 'Follow Twitter trends and creators, draft with AI and schedule posts in the X sidebar.',
    url: S.cwsUrl('tools_dir_xpilot'),
    tagZh: '官方插件 · 7 天免费试用',
    tagEn: 'Official · 7-day free trial',
  },
  { cat: 'reading', nameZh: '推特高级搜索', icon: 'query', nameEn: 'X advanced search', descZh: '按作者、日期、关键词和点赞数生成 X 搜索指令，查找历史推文。', descEn: 'Find older Twitter posts by author, date, keyword and minimum likes.', url: '/tools/x-search-builder/', internal: true },
  { cat: 'analytics', nameZh: '查博主热门原创推文', icon: 'creator', nameEn: 'Creator top posts finder', descZh: '输入 @用户名匹配跨榜爆款，一键生成排除回复的近 7 天、30 天原创查询。', descEn: 'Match any @handle against live rankings and generate 7d/30d zero-reply queries.', url: '/features/top-tweets-by-user/', internal: true },
  { cat: 'writing', nameZh: 'X 爆款钩子与分身库', icon: 'hook', nameEn: 'X viral hooks & persona lab', descZh: '24 套去 AI 味开头填空工作台，实时测算 280 字数并生成 3 行写作分身提示词。', descEn: 'Customize 24 high-retention opening hooks and build a 3-line anti-AI persona card.', url: '/tools/x-viral-hooks/', internal: true },
  { cat: 'writing', nameZh: '推文字数检查', icon: 'count', nameEn: 'Tweet character counter', descZh: '在本机预估 X 帖子的加权字数，预览信息流折叠线、检查链接与超长部分。', descEn: 'Estimate weighted X post length, preview feed fold cutoff and strip external links.', url: '/tools/x-post-checker/', internal: true },
  { cat: 'analytics', nameZh: 'X 收益计算器', icon: 'payout', nameEn: 'X payout calculator', descZh: '按近 90 天认证用户首页曝光估算 50 万次达标天数，模拟获批后的双周收益。', descEn: 'Forecast when 90-day verified Home impressions reach 500,000 and model 14-day payouts.', url: '/tools/x-payout-calculator/', internal: true },
  { cat: 'extension', nameZh: 'X Viral Monitor', icon: 'trend', nameEn: 'X Viral Monitor', descZh: 'X 爆款监测插件，按小时查看帖子曝光增速。', descEn: 'Track viral posts on X and view hourly impression velocity.', url: 'https://chromewebstore.google.com/search/X%20Viral%20Monitor' },
  { cat: 'extension', nameZh: '互关检测助手 · 取关追踪', icon: 'people', nameEn: 'Mutual Follow Tracker', descZh: '找出取消互关的账号，区分取关与账号受限。', descEn: 'Detect unfollowed accounts and distinguish unfollows from restricted profiles.', url: 'https://chromewebstore.google.com/search/twitter%20unfollow%20checker' },
  { cat: 'extension', nameZh: 'BlueV X/Twitter 助手', icon: 'chat', nameEn: 'BlueV X Assistant', descZh: '发现爆文，用 AI 辅助回复、改写和发布长帖。', descEn: 'Spot viral posts and assist replies, rewrites and long posts with AI.', url: 'https://chromewebstore.google.com/search/BlueV%20Twitter' },
  { cat: 'extension', nameZh: '互关检测助手 · 标记与导出', icon: 'download', nameEn: 'Non-Follower Marker & CSV Export', descZh: '在关注列表标记未回关账号，支持导出 CSV。', descEn: 'Mark non-mutual follows directly in your list and export to CSV.', url: 'https://chromewebstore.google.com/search/twitter%20mutual%20follow%20csv' },
  { cat: 'analytics', nameZh: '蓝 V 大神 XGuru', nameEn: 'XGuru Analytics', descZh: '估算创作者收益，查看蓝 V 曝光占比和热门帖子。', descEn: 'Estimate creator payouts, verified view share and top posts.', url: 'https://chromewebstore.google.com/search/XGuru' },
  { cat: 'analytics', nameZh: 'XPilot 账号限流检测', icon: 'visibility', nameEn: 'XPilot visibility check', descZh: '输入用户名，自动核对公开主页、帖子直链与原帖下的回复。', descEn: 'Check a profile, post links and replies in public conversations.', url: '/tools/#visibility', internal: true },
  { cat: 'design', nameZh: 'XCircle 互动头像圈', icon: 'people', nameEn: 'XCircle Interaction Circle', descZh: '以自己的头像为中心，生成常互动好友的头像圈。', descEn: 'Generate a visual circle of your most interacted X friends.', url: 'https://xcircle.io/' },
  { cat: 'reading', nameZh: 'Thread Reader App', nameEn: 'Thread Reader App', descZh: '把一串连续帖子整理成长文，方便阅读和分享。', descEn: 'Unroll X threads into clean, shareable long-form articles.', url: 'https://threadreaderapp.com/' },
  { cat: 'design', nameZh: 'X 帖子截图工具', nameEn: 'X Post Screenshot', descZh: '粘贴帖子链接，调整背景和比例，导出高清配图。', descEn: 'Turn any public X post URL into a styled high-res image card.', url: 'https://poet.so/' },
  { cat: 'writing', nameZh: 'Tweet Hunter', nameEn: 'Tweet Hunter', descZh: '查找选题灵感，撰写和排期发布帖子（注意 2027 年关停迁移提示）。', descEn: 'Topic research, AI drafting and scheduling for X.', url: '/vs/typefully-tweethunter/#th-migration-heading', internal: true },
  { cat: 'reading', nameZh: 'Dewey 书签管理', icon: 'bookmark', nameEn: 'Dewey Bookmarks', descZh: '按标签整理 X 书签，搜索和导出收藏的内容。', descEn: 'Tag, search and export your saved X bookmarks.', url: 'https://getdewey.co/' },
  { cat: 'extension', nameZh: 'XCircle 浏览器插件', icon: 'people', nameEn: 'XCircle Browser Extension', descZh: '在 X 页面直接生成互动圈和查看互动关系。', descEn: 'Create interaction circles directly inside X.', url: 'https://chromewebstore.google.com/search/XCircle' },
  { cat: 'analytics', nameZh: 'TwKit 创作者工具箱', nameEn: 'TwKit Creator Toolkit', descZh: '查看中文区账号、帖子和话题榜单。', descEn: 'Browse creator, post and topic rankings for X.', url: 'https://twkit.com/' },
  { cat: 'writing', nameZh: 'Hypefury', icon: 'calendar', nameEn: 'Hypefury', descZh: '建立选题库，安排帖子和长帖的发布时间。', descEn: 'Queue ideas, threads and automated follow-up posts.', url: 'https://hypefury.com/' },
  { cat: 'design', nameZh: 'X Mosaic 头像拼图', nameEn: 'X Mosaic Avatar Grid', descZh: '将互动好友的头像按互动排名排成一张拼图。', descEn: 'Build a mosaic grid of your top interacting accounts.', url: 'https://chromewebstore.google.com/search/X%20Mosaic' },
  { cat: 'analytics', nameZh: 'Mootmap 关系图谱', icon: 'people', nameEn: 'Mootmap', descZh: '输入公开用户名，按互动频率绘制社交关系图。', descEn: 'Visualize public interaction frequency as a social graph.', url: 'https://mootmap.com/' },
  { cat: 'extension', nameZh: 'X 宝典助手', nameEn: 'X Baodian Assistant', descZh: '记录互关与疑似取关，查看帖子流速和 500K 进度。', descEn: 'Track mutuals, post velocity and 500K progress.', url: 'https://xbaodian.top/tools/' },
  { cat: 'extension', nameZh: '取关检测大王', icon: 'search', nameEn: 'Unfollow Inspector', descZh: '首次扫描建立互关名单，支持白名单与 CSV 导出。', descEn: 'Compare follower snapshots with whitelist and CSV export.', url: 'https://chromewebstore.google.com/search/unfollow%20twitter%20csv' },
  { cat: 'extension', nameZh: 'X Sort 热帖排序', icon: 'sort', nameEn: 'X Sort Top Posts', descZh: '按点赞数找出博主的热门帖子。', descEn: 'Sort any creator profile by top likes.', url: 'https://chromewebstore.google.com/search/X%20Sort' },
  { cat: 'extension', nameZh: 'BeyondV', nameEn: 'BeyondV', descZh: '追踪 X 互关与取关变化，回看刷过的热帖。', descEn: 'Track follow changes and revisit viral posts you scrolled past.', url: 'https://chromewebstore.google.com/search/BeyondV' },
  { cat: 'analytics', nameZh: 'Trends24 全球热搜', icon: 'trend', nameEn: 'Trends24', descZh: '分地区回看过去 24 小时的 X 热门话题趋势。', descEn: 'Track hourly X trending topics across countries over 24 hours.', url: 'https://trends24.in/' },
  { cat: 'extension', nameZh: 'X Follow Tracker', icon: 'people', nameEn: 'X Follow Tracker', descZh: '对比两次粉丝名单，查看新增粉丝与疑似取关账号。', descEn: 'Diff follower lists to spot new followers and unfollows.', url: 'https://chromewebstore.google.com/search/X%20Follow%20Tracker' },
  { cat: 'writing', nameZh: '闪电导入 Lightning', nameEn: 'Lightning Markdown Import', descZh: '把 Markdown 正文导入 X 长文编辑器，保留标题、粗体和列表。', descEn: 'Paste formatted Markdown straight into the X Articles editor.', url: 'https://chromewebstore.google.com/search/Markdown%20X%20Articles' },
  { cat: 'extension', nameZh: 'X 互关检测助手 · 历史对比', icon: 'history', nameEn: 'X Mutual History Diff', descZh: '对比历次扫描，查找掉粉和蓝 V 变化并加备注。', descEn: 'Compare historical follower scans and annotate accounts.', url: 'https://chromewebstore.google.com/search/twitter%20follower%20history' },
  { cat: 'reading', nameZh: 'X History 浏览记录', icon: 'history', nameEn: 'X History', descZh: '记录读过和互动过的帖子，按关键词找回漏存内容。', descEn: 'Search posts you already read or liked on X.', url: 'https://chromewebstore.google.com/search/X%20History' },
  { cat: 'reading', nameZh: 'Savory 书签整理', icon: 'bookmark', nameEn: 'Savory Bookmarks', descZh: '给 X 书签分组、加笔记和提醒，按语义检索收藏。', descEn: 'Organize X bookmarks with folders, notes and semantic search.', url: 'https://savory.so/' },
  { cat: 'extension', nameZh: 'KeepXClean 回复过滤', icon: 'chat', nameEn: 'KeepXClean', descZh: '按关键词和域名折叠广告和重复回复，净化评论区。', descEn: 'Collapse spam replies and ads by keyword or domain.', url: 'https://chromewebstore.google.com/search/KeepXClean' },
  { cat: 'extension', nameZh: 'Media Harvest 媒体保存', icon: 'download', nameEn: 'Media Harvest', descZh: '保存 X 帖子中的图片和视频，支持自定义文件名。', descEn: 'Save authorized images and videos from X posts with custom names.', url: 'https://chromewebstore.google.com/search/Media%20Harvest' },
  { cat: 'writing', nameZh: 'X Publish 官方嵌入', nameEn: 'X Publish', descZh: '粘贴公开帖子链接，生成可用于博客或网站的官方嵌入代码。', descEn: 'Official X embed code generator for blogs and articles.', url: 'https://publish.x.com/' },
  { cat: 'reading', nameZh: 'Control Panel for Twitter', icon: 'sort', nameEn: 'Control Panel for Twitter', descZh: '管理时间线，隐藏干扰内容与多余界面元素。', descEn: 'Customize your X timeline and hide algorithmic distractions.', url: 'https://chromewebstore.google.com/detail/control-panel-for-twitter/kpmjjdhbcfebcggdnlagcndoelnidfom' },
  { cat: 'reading', nameZh: 'Minimal Theme for X', nameEn: 'Minimal Theme for X', descZh: '精简 X 界面，自定义侧栏与时间线宽度。', descEn: 'Clean, distraction-free theme and column layout for X.', url: 'https://typefully.com/minimal-twitter' },
  { cat: 'reading', nameZh: 'Old Twitter Layout', nameEn: 'Old Twitter Layout', descZh: '把 X 切换回经典 Twitter 桌面布局。', descEn: 'Restore the classic desktop Twitter interface.', url: 'https://chromewebstore.google.com/search/Old%20Twitter%20Layout' },
  { cat: 'writing', nameZh: 'Typefully', nameEn: 'Typefully', descZh: '编辑长帖、团队协作写作与定时发布。', descEn: 'Draft threads, collaborate and schedule posts on X.', url: '/vs/typefully-tweethunter/#saas-cmp-caption', internal: true },
  { cat: 'writing', nameZh: 'Buffer', icon: 'calendar', nameEn: 'Buffer', descZh: '规划发布日历，统一管理多社交平台排期。', descEn: 'Plan and schedule content across X and other social channels.', url: 'https://buffer.com/' },
  { cat: 'analytics', nameZh: 'Fedica 受众分析', nameEn: 'Fedica', descZh: '分析社交受众画像与内容表现，辅助复盘。', descEn: 'Audience analytics and content performance breakdowns.', url: 'https://fedica.com/' },
  { cat: 'design', nameZh: 'Canva 可画', nameEn: 'Canva', descZh: '制作帖子配图、长文封面与社交媒体视觉素材。', descEn: 'Design post graphics, X Article covers and profile banners.', url: 'https://www.canva.com/' },
  { cat: 'reading', nameZh: 'X Pro (原 TweetDeck)', nameEn: 'X Pro', descZh: '官方多列视图，集中查看时间线、列表与实时搜索。', descEn: 'Official multi-column workspace for feeds, lists and live search.', url: 'https://pro.x.com/' },
];

const icons = {
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  close: '<path d="m6 6 12 12 M6 18 18 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  external: '<path d="M5 19 19 5M7 5h12v12"/>',
  trend: '<path d="m2 18 7-7 4 4 9-9m-7 0h7v7"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1q0-4 4-4h6q4 0 4 4v1M16 4a4 4 0 0 1 0 8m2 3q4 0 4 4v1"/>',
  chat: '<path d="M3 6q0-3 3-3h12q3 0 3 3v9q0 3-3 3H9l-6 4ZM8 9h8m-8 4h5"/>',
  download: '<path d="M12 3v12l-5-5m5 5 5-5M3 15v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/>',
  visibility: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  bookmark: '<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  sort: '<path d="M4 5h11M4 11h7m-7 6h3M17 9v12l-4-4m4 4 4-4"/>',
  history: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v5l3 2"/>',
  extension: '<path d="M5 4h4a3 3 0 0 1 6 0h4a1 1 0 0 1 1 1v4a3 3 0 0 0 0 6v4a1 1 0 0 1-1 1h-4a3 3 0 0 0-6 0H5a1 1 0 0 1-1-1v-4a3 3 0 0 1 0-6V5a1 1 0 0 1 1-1Z"/>',
  analytics: '<path d="M4 3v15a2 2 0 0 0 2 2h15M8 15v-4m5 4V5m5 10V8"/>',
  writing: '<path d="m4 15-1 6 6-1L21 8a2 2 0 0 0 0-3l-2-2a2 2 0 0 0-3 0L4 15Zm9-9 5 5"/>',
  design: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-4L6 21"/>',
  reading: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/>',
};

// Compact illustrations distinguish the built-in tools from external listings.
const stamps = {
  query: '<circle cx="18" cy="18" r="14.5" fill="#84d6ff"/><path d="m30 26 12 11q2 2-1 5t-5 1L25 31Z" fill="#fff"/><path d="M10 19q0-8 8-9" fill="none"/>',
  creator: '<rect x="4" y="9" width="40" height="31" rx="6" fill="#ff9964"/><circle cx="16" cy="21" r="5" fill="white"/><path d="M9 34a7 7 0 0 1 14 0Z" fill="white"/><path d="m27 27 5-5 3 2 5-7m-6 0h6v6" fill="none"/>',
  hook: '<path d="M9 8h28q6 0 6 6v16q0 6-6 6H20L9 44v-8q-5 0-5-6V14q0-6 5-6Z" fill="#c3afff"/><path d="M14 17v4m17-4v4m-14 5q6 6 13 0" fill="none"/>',
  count: '<path d="M3 31 31 3l14 14-28 28Z" fill="#ffb563"/><path d="m9 25 4 4m1-9 7 7m-2-12 4 4m1-9 7 7" fill="none"/>',
  payout: '<circle cx="24" cy="24" r="20" fill="#c3f83b"/><circle cx="24" cy="24" r="15" fill="none" stroke-width="1.5"/><path d="M30 17q-12-4-12 3t6 4q6 0 6 4t-12 4m6-20v4m0 17v3" fill="none"/>',
};
function cardIcon(item) {
  if (item.featured) return S.logo;
  const stamp = stamps[item.icon];
  if (!stamp) return icon(item.icon || item.cat);
  return `<svg class="td-stamp" width="42" height="42" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${stamp}</svg>`;
}

function icon(key) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;
}

function renderToolsDirectoryPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const basePath = '/tools/';
  const pair = S.routePair(basePath);

  const title = isZh ? '推特（X）插件与工具目录 | 高级搜索、字数与账号限流检测 | XPilot' : 'X (Twitter) Tools, Extensions & Account Visibility Check | XPilot';
  const heading = isZh ? '推特（X）插件与工具目录' : 'X (Twitter) tools and extensions';
  const t = (zh, en) => isZh ? zh : en;
  const description = isZh
    ? '免费检查推特账号的公开可见性，按作者和日期查找历史推文，计算推文字数。按分类筛选 X 浏览器插件、写作发布、数据分析与阅读工具。'
    : 'Check X account visibility, build an advanced search or count tweet characters. Browse Twitter tools for writing, analytics, design and reading.';

  const dirFaqs = isZh
    ? [
      ['哪些 XPilot 工具无需登录或装插件就能直接用？', '本页的 X 公开账号可见性检测、推特高级搜索生成器、推文 280 加权字数计算器、X 原创内容奖励计算器、7 个实时热榜以及网页创作台的选题和长帖分段都可直接在浏览器使用，无需注册账号，也不要求安装扩展。'],
      ['怎么按任务在目录里快速找到合适的 X 工具？', `先看上方「按使用场景选择 X 工具」对照表，或按浏览器插件、写作发布、数据分析、设计配图、阅读效率五个分类筛选，再输入关键词检索。清空搜索框并切回「全部」即可恢复 ${DIRECTORY_TOOLS.length} 款工具的完整列表。`],
      ['搜索旧推文和计算推文字数分别该用哪一个？', '查找指定作者、日期区间或最低点赞数的历史推文，用「推特高级搜索生成器」组合 from:、since:、until: 等指令；检查中英文混排、表情和 t.co 链接是否超出 280 加权字符上限，用「推文字数检查」。'],
      ['目录里的工具都免费吗？', '浏览本目录以及使用 XPilot 网页端榜单与工具均无需付费。第三方工具的定价、试用条件和账号权限请以各自官网或 Chrome 商店页面为准。'],
      ['账号限流检测能确认 X 是否限制了账号吗？', '检测结果通过公开资料、帖子直链和原帖回复记录排查可见性异常，仅供辅助定位问题，不能代替 X 官方确认是否存在限流措施。'],
    ]
    : [
      ['Which XPilot tools work without signing in or installing an extension?', 'The public X account visibility check on this page, the X advanced search builder, the 280 weighted tweet character counter, the X Original Content Rewards calculator, all seven live X boards, and the web creator studio work directly in your browser with no account or extension required.'],
      ['How can I find the right X tool in this directory?', `Open the workflow guide above for common workflows, or filter the ${DIRECTORY_TOOLS.length}-tool catalog across Extensions, Writing, Analytics, Design and Reading and type a keyword. Clear the search box and select All to restore every listing.`],
      ['Which tool should I use to find old tweets or count weighted characters?', 'Use the X advanced search builder to combine operators such as from:, since:, until: and min_faves: for historical posts. Use the tweet character counter to check the 280 weighted character limit across English, CJK characters, emoji and 23-character t.co links.'],
      ['Are all the tools in the directory free?', 'Browsing this directory and using XPilot’s web boards and browser utilities is free. Check each third-party provider’s website or Chrome Web Store listing for pricing, trial terms and account requirements.'],
      ['Can the visibility check confirm a restriction?', 'The check inspects public profiles, post permalinks and visible replies in public threads to help investigate reach issues. It cannot confirm whether X has applied an internal restriction.'],
    ];

  const taskRows = isZh
    ? [
      ['查某位博主近 7 天或 30 天最火的原创推文', '博主热门原创查询器', '输入 @用户名即时核对 7 大实时热榜在榜记录，并生成自动剔除回复与转推的原创检索指令。', `${pfx}/features/top-tweets-by-user/`, '打开博主查询器 →'],
      ['解决第一句卡壳与提炼去 AI 味写作分身', 'X 爆款钩子与分身模板库', '内置 24 套跨赛道开头填空模板与 3 行写作分身生成器，纯本地测算 280 加权字数。', `${pfx}/tools/x-viral-hooks/`, '打开钩子与分身库 →'],
      ['按作者、日期或点赞数找旧推文', '推特高级搜索生成器', '免登录本地拼接 from:、since:、until:、min_faves: 与 -filter:replies 指令，一键打开 X 热门或最新结果。', `${pfx}/tools/x-search-builder/`, '打开搜索生成器 →'],
      ['检查中英文、表情与外链是否超 280 字', '推文 280 字数计算器', '按 X 加权规则（英文 1、汉字与表情 2、链接固定 23）实时预览信息流卡片并支持一键移除站外链接。', `${pfx}/tools/x-post-checker/`, '打开字数计算器 →'],
      ['估算何时达到 90 天 50 万曝光与收益门槛', 'X 原创内容奖励计算器', '按近 90 天已认证用户首页时间线曝光（不含回复）与 500 认证粉丝核对达标天数，并可模拟获批后的 14 天收益。', `${pfx}/tools/x-payout-calculator/`, '打开奖励计算器 →'],
      ['核对公开主页、帖子与回复是否可见', 'X 账号公开可见性检测', '输入 @用户名即可核查主页公开状态、近期帖子直链与原帖下可见回复，无需登录 X。', `${pfx}/tools/#visibility`, '开始检测 →'],
      ['发现近 24 小时飙升帖与低粉黑马', '7 大 X 实时热榜', '按每小时浏览量、曝光倍数、收藏率和单日涨粉对比热门推文、X Articles 长文与成长博主。', `${pfx}/boards/speed/`, '查看 24h 飙升榜 →'],
      ['跨榜整理选题并自动拆成长帖 Thread', '网页版 X 创作台', '跨 6 个内容榜搜索与收藏参考帖，在浏览器本地自动将长文按 280 字符规则拆分为编号串推。', `${pfx}/studio/`, '进入创作台 →'],
      ['在 X 信息流直接看每小时流速与博主 7 天榜', 'XPilot Chrome 插件', '刷推时在帖子旁查看每小时浏览量、博主 7 天热门原创、关键词巡检、Option+P 字数检查与原生排期。', `${pfx}/extension/`, '查看插件指南 →'],
    ]
    : [
      ['Find any creator’s top originals from 7 or 30 days', 'Creator top posts finder', 'Match any @handle across seven live rankings and generate zero-reply 7-day or 30-day search queries locally.', `${pfx}/features/top-tweets-by-user/`, 'Open creator lookup →'],
      ['Fix weak first lines & build an anti-AI persona', 'X viral hooks & persona lab', 'Customize 24 opening hook templates with a live 280-char meter and generate a 3-line writing persona prompt.', `${pfx}/tools/x-viral-hooks/`, 'Open hooks & voice lab →'],
      ['Find old tweets by author, date or likes', 'X advanced search builder', 'Combine from:, since:, until:, min_faves: and -filter:replies locally, then copy or open Top and Latest results on X.', `${pfx}/tools/x-search-builder/`, 'Open search builder →'],
      ['Check 280 weighted characters & t.co links', 'Tweet character counter', 'Count English (1), CJK and emoji (2) and links (23) with a live X feed preview, highlight overflow and strip external links.', `${pfx}/tools/x-post-checker/`, 'Open character counter →'],
      ['Forecast 90-day 500k impressions & rewards', 'X Original Content Rewards calculator', 'Project when rolling 90-day verified Home Timeline impressions (excluding replies) hit 500,000, track 500 verified followers and model 14-day payouts.', `${pfx}/tools/x-payout-calculator/`, 'Open rewards calculator →'],
      ['Inspect public profile & reply visibility', 'X account visibility check', 'Enter any public @handle to inspect profile availability, post permalinks and matching replies without signing in to X.', `${pfx}/tools/#visibility`, 'Run visibility check →'],
      ['Spot fast-moving posts & small-account breakouts', 'Seven live X boards', 'Compare hourly views, views-to-followers breakout ratios, bookmark rates and daily creator gains across seven boards.', `${pfx}/boards/speed/`, 'Browse 24h trending →'],
      ['Research topics & split long drafts into threads', 'Web X Creator Studio', 'Search across six content boards, save references locally and split long drafts into numbered threads in your browser.', `${pfx}/studio/`, 'Open creator studio →'],
      ['See views/hour & 7-day creator tops inside X', 'XPilot Chrome extension', 'View hourly velocity badges directly in your X timeline, check 7-day creator top posts, track keywords and schedule posts.', `${pfx}/extension/`, 'See extension guide →'],
    ];

  const cats = isZh
    ? [['all', '全部'], ['extension', '浏览器插件'], ['writing', '写作发布'], ['analytics', '数据分析'], ['design', '设计配图'], ['reading', '阅读效率']]
    : [['all', 'All'], ['extension', 'Extensions'], ['writing', 'Writing'], ['analytics', 'Analytics'], ['design', 'Design'], ['reading', 'Reading']];

  const catName = Object.fromEntries(cats);
  const toolHref = item => item.internal ? `${pfx}${item.url}` : item.url;

  function actionLabel(item) {
    if (item.url === '/tools/#visibility') return t('开始检测', 'Check visibility');
    if (item.url === '/features/top-tweets-by-user/' || item.url.startsWith('/tools/')) return t('使用工具', 'Open tool');
    if (item.url.includes('#th-migration-heading')) return t('迁移指南', 'Migration guide');
    if (item.internal) return t('查看对比', 'Compare tools');
    if (item.url.startsWith('https://chromewebstore.google.com/search/')) return t('在商店中搜索', 'Search Chrome Web Store');
    if (item.url.startsWith('https://chromewebstore.google.com/')) return t('前往 Chrome 商店', 'Chrome Web Store');
    return t('访问网站', 'Visit site');
  }

  function toolCard(item) {
    const name = t(item.nameZh, item.nameEn);
    const desc = t(item.descZh, item.descEn);
    const category = catName[item.cat];
    const tag = item.featured ? t(item.tagZh, item.tagEn) : category;
    const extAttrs = item.internal ? '' : ' target="_blank" rel="noopener noreferrer"';
    const hay = [...new Set([name, item.nameEn, desc, category, tag])].join(' ');
    return `<article class="td-card${item.featured ? ' is-featured' : ''}" data-tool-card data-cat="${item.cat}" data-hay="${S.esc(hay)}">
            <a class="td-link" href="${S.esc(toolHref(item))}"${extAttrs}>
              <div class="td-card-top">
                <span class="td-icon">${cardIcon(item)}</span>
                <h3>${S.esc(name)}</h3>
              </div>
              <p>${S.esc(desc)}</p>
              <div class="td-card-foot">
                <span>${S.esc(tag)}</span>
                <span class="td-go">${actionLabel(item)}${icon(item.internal ? 'arrow' : 'external')}</span>
              </div>
            </a>
          </article>`;
  }

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    version: S.ASSET_VER,
    styles: ['/tools-directory.css'],
    scripts: ['/app.js', '/tools-extra.js', '/visibility-core.js', '/visibility.js'],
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
  <main class="seo-main tools-directory">
    <div class="wrap">
      <div class="seo-hero">
        ${require('./spot').art('tools')}
        ${require('./spot').title('tools',lang)}
        <p>${t(`查热门推文、找选题、拆长帖。按任务搜索 ${DIRECTORY_TOOLS.length} 款工具，XPilot 网页工具免登录。`,
          `Search ${DIRECTORY_TOOLS.length} tools for research, writing and analytics. Use XPilot web tools without signing in.`)}</p>
      </div>
      ${require('./studio').shortcuts(lang)}
      ${renderVisibility(lang)}
      <details class="td-guide">
        <summary id="td-task-guide">${t('按使用场景选择 X 工具', 'Choose an X tool by workflow')}</summary>
        <div tabindex="0" role="region" aria-labelledby="td-task-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('推荐工具', 'Tool')}'; --col-3: '${t('适用场景与说明', 'What it does')}'">
            <caption id="td-task-caption">${t('XPilot 网页工具与插件核心场景速查', 'Quick workflow guide to XPilot web tools and extension')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('你想完成的任务', 'Task')}</th>
                <th scope="col" class="is-xp">${t('推荐工具', 'Recommended tool')}</th>
                <th scope="col">${t('适用场景与入口', 'Details & entry')}</th>
              </tr>
            </thead>
            <tbody>
              ${taskRows.map(([task, tool, detail, href, go]) => `<tr>
                <th scope="row">${S.esc(task)}</th>
                <td class="is-xp"><strong>${S.esc(tool)}</strong></td>
                <td>${S.esc(detail)} <a class="tool-link" href="${S.esc(href)}">${S.esc(go)}</a></td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </details>
      <section id="tools-dir-root" aria-labelledby="dir-heading">
        <div class="td-head">
          <h2 id="dir-heading" aria-live="polite" aria-atomic="true">${t('精选工具', 'Curated tools')} <span id="tools-dir-count">${DIRECTORY_TOOLS.length}</span></h2>
          <div class="td-search">
            ${icon('search')}
            <input id="tools-dir-search" type="search" autocomplete="off" maxlength="150" placeholder="${t('搜索工具名称或功能', 'Search tools or features')}" aria-label="${t('搜索工具目录', 'Search directory')}">
            <button type="button" id="tools-dir-clear" aria-label="${t('清空搜索', 'Clear search')}" hidden>${icon('close')}</button>
          </div>
        </div>
        <div class="td-cats" role="group" aria-label="${t('按分类筛选', 'Filter by category')}">
          ${cats.map(([id, label], i) => {
            const count = DIRECTORY_TOOLS.filter(item => !i || item.cat === id).length;
            return `<button type="button" data-dir-cat="${id}" aria-pressed="${i === 0}">${S.esc(label)} <span id="td-count-${id}">${count}</span></button>`;
          }).join('')}
        </div>
        <div class="td-grid">
          ${DIRECTORY_TOOLS.map(toolCard).join('\n          ')}
        </div>
        <div id="tools-dir-empty" hidden>
          ${icon('search')}
          <h3>${t('没有找到匹配的工具', 'No matching tools')}</h3>
          <p>${t('试试更短的关键词，或切换分类。', 'Try a shorter search or switch categories.')}</p>
          <button type="button" id="tools-dir-reset">${t('清空筛选', 'Reset filters')}</button>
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
