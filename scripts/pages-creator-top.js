'use strict';

const fs = require('node:fs');
const path = require('node:path');
const S = require('./seo-shared');
const { normalizeHandle } = require('../creator-lookup');

const DATA_PATH = path.join(__dirname, '../data/boards.json');
const EN_TOPICS_PATH = path.join(__dirname, '../data/board-topics-en.json');

function activeEnglishTopicsMap() {
  try {
    const snap = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    const allEn = JSON.parse(fs.readFileSync(EN_TOPICS_PATH, 'utf8'));
    const map = {};
    for (const [key, list] of Object.entries(snap.lists || {})) {
      if (key === 'creators') continue;
      for (const row of list || []) {
        const m = String(row.url || '').match(/\/status\/(\d{1,22})/);
        if (m && allEn['post-' + m[1]]) {
          map['post-' + m[1]] = allEn['post-' + m[1]];
        }
      }
    }
    return map;
  } catch {
    return {};
  }
}

function pickSampleHandles() {
  try {
    const snap = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    const counts = new Map();
    for (const [key, list] of Object.entries(snap.lists || {})) {
      if (key === 'creators') continue;
      for (const row of list || []) {
        const h = normalizeHandle(row.handle || row.author || row.url);
        if (h) counts.set(h, (counts.get(h) || 0) + 1);
      }
    }
    const ranked = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([h]) => h)
      .slice(0, 5);
    if (ranked.length >= 4) return ranked;
  } catch {}
  return ['satyanadella', 'addyosmani', 'NewsFromGoogle', 'elonmusk'];
}

function renderCreatorTopPage(lang) {
  const isZh = lang === 'zh';
  const t = (zh, en) => (isZh ? zh : en);
  const pfx = isZh ? '' : '/en';
  const home = isZh ? '/' : '/en/';
  const basePath = '/features/top-tweets-by-user/';
  const canonical = S.SITE_ORIGIN + pfx + basePath;

  const title = t(
    '怎么查推特博主热门推文？按浏览量排近 7 天与 30 天原创 | XPilot',
    'Find Most Popular Tweets by User on X (7d & 30d) | XPilot'
  );
  const description = t(
    '输入任意 X（推特）@用户名，立即匹配当前 7 大热榜在榜推文，一键生成排除回复与转推的近 7 天、30 天原创检索指令，或用 XPilot 侧栏按浏览量直出博主 7 天榜与 30 天前 10。',
    'Enter any X (Twitter) @handle to match live ranked breakout posts, generate 7-day and 30-day zero-reply search queries, or rank a creator’s top originals by views in XPilot.'
  );

  const crumbs = [
    [t('XPilot 首页', 'XPilot Home'), home],
    [t('查博主热门原创', 'Top Posts by User'), pfx + basePath],
  ];

  const faqs = isZh
    ? [
      ['X 自带高级搜索和 XPilot「7天榜」有什么区别？', 'X 搜索框支持 min_faves: 按点赞门槛筛选，但无法直接把某位博主近 7 天的原创推文按真实总浏览量（Views）从高到低排列。XPilot 侧栏的「7天榜」会自动剔除回复和转推，直接按公开浏览量列出该博主过去一周最受关注的原创帖；在分身写稿页选中该博主，还可查看近 30 天曝光前 10。'],
      ['没有开通 X Premium 蓝 V，也能查别人的热门推文吗？', '可以。本页在线查询工具无需登录即可拼接搜索指令并核对 24h 在榜样本；在 Chrome 安装 XPilot 后，7 天免费试用期及 Pro 有效期内，普通免费 X 账号也能直接点开任意帖子旁的「7天榜」。'],
      ['为什么有些刚发的推文没出现在博主 7 天榜顶部？', '「7天榜」按累计总浏览量排序，发布已满一两天的帖子有更长时间积累曝光。如果你想判断哪条新帖起势更快，请同时对照帖子旁的每小时平均浏览量（如 10k/h）。'],
      ['在上方输入框填写的 @用户名 会被记录吗？', '不会。本页为免统计本地工具页，不加载第三方分析脚本，输入内容仅在你的浏览器本地匹配静态榜单快照并生成指令；只有当你主动点击「在 X 看热门/最新」时，浏览器才会打开 X 搜索结果页。'],
    ]
    : [
      ['How does XPilot’s “7d top” differ from X native advanced search?', 'X search supports min_faves: to filter by minimum likes, and Top sorting blends recency and engagement, so high-view bookmark-heavy posts with modest likes can be buried. XPilot’s “7d top” excludes replies and reposts and ranks a creator’s available originals from the past 7 days strictly by public view counts, plus a separate 30-day top 10 in the writing workspace.'],
      ['Can I check a creator’s top posts with a free X account?', 'Yes. The lookup builder on this page runs in your browser with no sign-in. Inside X, free X accounts can open “7d top” on any creator during XPilot’s 7-day trial or with an active Pro pass.'],
      ['Why might a brand-new post rank lower on a 7-day views list?', 'A 7-day ranking sorts by cumulative views, giving older posts more hours to accumulate reach. Check the hourly velocity badge (such as 10k/h) beside a post to spot new posts gaining momentum fastest.'],
      ['Does XPilot log the @handles I type into this lookup tool?', 'No. This tool omits third-party analytics and matches handles locally against the public board snapshot in your browser. Nothing is sent to X unless you click “Top on X” or “Latest on X”.'],
    ];

  const samples = pickSampleHandles();

  const cmpRows = isZh
    ? [
      ['排序核心口径', '按公开总浏览量（Views）从高到低严格排序，同时展示每小时均速', 'Top 综合热度与时效混合排序，仅能靠 min_faves: 卡点赞下限', '高收藏长帖或干货帖点赞未必最高，按浏览量排不易漏掉破圈选题'],
      ['排除回复与转推', '自动剔除所有回复帖、纯转推与无浏览数据的条目', '需手动拼接 -filter:replies -filter:retweets（本页生成器已默认勾选）', '避免博主日常碎碎念回复淹没真正的主线原创'],
      ['时间窗口切换', '帖子旁一键看「近 7 天榜」；分身写稿台支持看「近 30 天曝光前 10」', '需手动计算并输入 UTC 日期 since:YYYY-MM-DD 与 until:', '快速区分「本周刚爆的新方向」与「过去一月验证过的常青母题」'],
      ['后续创作衔接', '看中代表作可直接提取 3 行写作分身卡，或参考结构起草新帖', '仅能逐条打开阅读或手动复制链接', '在 X 页面内一站完成「找对标 → 提炼风格 → 拟稿排期」'],
    ]
    : [
      ['Ranking metric', 'Sorted strictly by cumulative public views, alongside views-per-hour pace', 'Blended “Top” relevance or manual min_faves: minimum like thresholds', 'Surfaces high-reach, high-bookmark posts even when like counts are modest'],
      ['Reply & repost noise', 'Automatically excludes replies, pure reposts and entries missing view counts', 'Requires -filter:replies -filter:retweets operators (pre-filled above)', 'Keeps casual replies from burying a creator’s flagship original posts'],
      ['Time windows', '1-click “7d top” beside any post + “30-day top 10” inside the writing workspace', 'Manual UTC calendar dates via since:YYYY-MM-DD and until:', 'Separates this week’s breakout angle from proven 30-day pillar topics'],
      ['Drafting workflow', 'Extract a reusable 3-line voice style card or draft directly into X’s native queue', 'Manual reading and copy-pasting across tabs', 'Moves from creator research to scheduled draft without leaving X'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    styles: ['/creator-lookup.css'],
    scripts: ['/app.js', '/creator-lookup.js'],
    jsonLdGraph: [
      S.organizationNode(),
      {
        '@type': 'WebApplication',
        '@id': canonical + '#tool',
        url: canonical,
        name: t('XPilot 推特博主热门原创查询器', 'XPilot Creator Top Posts Finder'),
        description,
        inLanguage: t('zh-CN', 'en'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: t('CNY', 'USD') },
        publisher: { '@id': S.SITE_ORIGIN + '/#organization' },
      },
      S.breadcrumbNode(crumbs),
      S.faqNode(faqs),
    ],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'feature_creator_top_nav_' + lang })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${crumbs[1][0]}</span>
      </nav>

      <div class="seo-hero">
        <h1>${t('查任意 X 博主近 7 天与 30 天最火的原创推文', 'Find any X creator’s most popular original posts')}</h1>
        <p>${t('输入 @用户名或主页链接，先在本地核对该博主是否登上了当前 7 大实时热榜，同时一键生成自动剔除回复与转推的 7 天 / 30 天原创检索指令。',
          'Enter any @handle or profile URL to check live appearances across seven X rankings and build a zero-reply 7-day or 30-day search query in one click.')}</p>
      </div>

      <section class="tool-shell cl-shell" id="xp-creator-lookup" aria-label="${t('博主热门推文查询器', 'Creator top posts lookup')}">
        <div class="cl-samples">
          <span class="cl-samples-lbl">${t('试试当前在榜博主', 'Try live ranked handles')}</span>
          ${samples.map((h) => `<button type="button" class="preset-chip" data-cl-sample="${S.esc(h)}">@${S.esc(h)}</button>`).join('\n          ')}
        </div>

        <div class="cl-grid">
          <div class="cl-controls">
            <div class="tool-field">
              <label for="cl-handle">${t('博主 @用户名 或 X 主页链接', 'Creator @handle or X profile URL')}</label>
              <div class="cl-handle-wrap">
                <span class="cl-handle-at" aria-hidden="true">@</span>
                <input id="cl-handle" type="text" autocomplete="off" spellcheck="false" maxlength="120" placeholder="${S.esc(samples[0] || 'satyanadella')}">
              </div>
            </div>

            <div class="tool-field">
              <label>${t('统计时间范围（自动排除回复与转推）', 'Time window (replies & reposts excluded)')}</label>
              <div class="cl-window-pills" role="group" aria-label="${t('选择时间窗', 'Select time window')}">
                <button type="button" data-cl-window="7" aria-pressed="true">${t('近 7 天原创', 'Last 7 days')}</button>
                <button type="button" data-cl-window="30" aria-pressed="false">${t('近 30 天原创', 'Last 30 days')}</button>
                <button type="button" data-cl-window="90" aria-pressed="false">${t('近 90 天代表作', 'Last 90 days')}</button>
                <button type="button" data-cl-window="0" aria-pressed="false">${t('不限时间（历史高赞）', 'All time')}</button>
              </div>
            </div>

            <div class="cl-sub-filters">
              <div class="tool-field">
                <label for="cl-min-faves">${t('最低点赞门槛（可选）', 'Minimum likes (optional)')}</label>
                <select id="cl-min-faves" class="tool-input">
                  <option value="0">${t('不设门槛（看全部原创，适合新号/周复盘）', 'No minimum (all originals)')}</option>
                  <option value="50">${t('至少 50 赞（过滤日常帖）', '50+ likes')}</option>
                  <option value="200">${t('至少 200 赞（小爆款）', '200+ likes')}</option>
                  <option value="1000">${t('至少 1,000 赞（破圈代表作）', '1,000+ likes')}</option>
                </select>
              </div>
              <div class="cl-checks">
                <label><input id="cl-media-only" type="checkbox"><span>${t('仅图文/视频', 'Media only')}</span></label>
                <label><input id="cl-no-links" type="checkbox"><span>${t('排除站外链接', 'Exclude external links')}</span></label>
              </div>
            </div>
          </div>

          <aside class="cl-output" aria-labelledby="cl-out-heading">
            <h2 id="cl-out-heading">${t('生成的精准原创检索指令', 'Ready-to-run X original query')}</h2>
            <code id="cl-query-out" class="is-placeholder" aria-live="polite">from:${S.esc(samples[0] || 'handle')} since:2026-12-22 -filter:replies -filter:retweets</code>
            <div class="tool-btn-row">
              <button type="button" class="tool-btn" id="cl-open-top" disabled>${t('在 X 看热门 ↗', 'Top on X ↗')}</button>
              <button type="button" class="tool-btn secondary" id="cl-open-latest" disabled>${t('在 X 看最新 ↗', 'Latest on X ↗')}</button>
              <button type="button" class="tool-btn secondary" id="cl-copy" disabled>${t('复制指令', 'Copy query')}</button>
            </div>
            <div id="cl-toast" role="status"></div>
            <small class="kpi-sub">${t('提示：X 网页查看搜索结果需已登录 X 账号。想按真实总浏览量而非混合热度排序，可在 X 侧栏直接点开 XPilot「7天榜」。',
              'Note: Viewing search results on x.com requires signing in to X. To sort strictly by total public views, open XPilot’s “7d top” inside X.')}</small>
          </aside>
        </div>

        <div id="cl-live-matches" hidden aria-live="polite">
          <h3 id="cl-matches-title"></h3>
          <div id="cl-matches-list"></div>
        </div>
      </section>

      <section class="seo-content-sec" aria-labelledby="cl-cmp-heading">
        <h2 id="cl-cmp-heading">${t('按浏览量排代表作 vs. 用 X 搜索卡点赞门槛', 'Sorting by total views vs. X minimum-likes search')}</h2>
        <p>${t('很多深度复盘帖、工具清单或长推的「收藏数与总浏览量」极高，但点赞数未必排第一。下表对比网页搜索语法与 XPilot 浏览器侧栏在拆解对标博主时的差异：',
          'Deep tutorials and bookmark-heavy threads often earn massive views with modest like counts. Here is how X search operators compare with XPilot’s in-sidebar creator rankings:')}</p>
        <div tabindex="0" role="region" aria-labelledby="cl-cmp-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('XPilot 侧栏（7天榜 / 30天前10）', 'XPilot Sidebar (7d / 30d)')}'; --col-3: '${t('X 高级搜索指令', 'X Advanced Search')}'; --col-4: '${t('实战选型建议', 'When to use')}'">
            <caption id="cl-cmp-caption">${t('查找指定 X 博主热门原创推文的两种方式对比', 'Comparing two ways to find a creator’s top original posts on X')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('对比维度', 'Dimension')}</th>
                <th scope="col" class="is-xp">${t('XPilot 侧栏（7天榜 / 30天前10）', 'XPilot Sidebar (7d / 30d)')}</th>
                <th scope="col">${t('X 高级搜索指令', 'X Advanced Search')}</th>
                <th scope="col">${t('实战意义', 'Practical impact')}</th>
              </tr>
            </thead>
            <tbody>
              ${cmpRows.map(([dim, xp, xs, why]) => `<tr>
                <th scope="row">${S.esc(dim)}</th>
                <td class="is-xp">${S.esc(xp)}</td>
                <td>${S.esc(xs)}</td>
                <td>${S.esc(why)}</td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="seo-content-sec" aria-labelledby="cl-workflow-heading">
        <h2 id="cl-workflow-heading">${t('三步完成对标博主拆解与二创选题', 'A 3-step workflow for studying benchmark creators')}</h2>
        <div class="seo-hub-grid">
          <a class="hub-card" href="${pfx}/boards/creators/">
            <div>
              <span class="hub-tag">${t('第 1 步 · 找上升期黑马', 'Step 1 · Spot rising accounts')}</span>
              <h3>${t('先看涨粉博主榜与低粉爆款榜', 'Check Top Creators & Breakouts')}</h3>
              <p>${t('百万大号发一句话也能有高赞，参考价值有限；优先研究近期单日猛涨粉或低粉高曝光倍数的同赛道账号。',
                'Mega-accounts get views on anything. Study peers on the Breakouts and Top Creators boards whose topics carry the reach.')}</p>
            </div>
            <span class="hub-go">${t('浏览涨粉博主榜 →', 'Open Top Creators →')}</span>
          </a>
          <a class="hub-card" href="${pfx}/features/x-trend-finder/">
            <div>
              <span class="hub-tag guide">${t('第 2 步 · 比对均速与总量', 'Step 2 · Compare pace & totals')}</span>
              <h3>${t('区分「刚起势新帖」与「周冠军」', 'Separate fresh velocity from weekly totals')}</h3>
              <p>${t('用 7 天总浏览量看什么母题最稳，再用每小时浏览量（Views/h）抓今天正在起量的新切口。',
                'Use 7-day total views to learn proven pillar topics, and hourly views to catch angles taking off right now.')}</p>
            </div>
            <span class="hub-go">${t('试用双帖流速对比器 →', 'Compare post velocity →')}</span>
          </a>
          <a class="hub-card" href="${pfx}/tools/x-viral-hooks/">
            <div>
              <span class="hub-tag">${t('第 3 步 · 换上自己的经历起草', 'Step 3 · Draft with your own proof')}</span>
              <h3>${t('复用开头结构，杜绝照搬与 AI 腔', 'Adapt the hook, keep your own voice')}</h3>
              <p>${t('提取对方「第一句怎么留人、中间怎么给证据」，配合爆款钩子库与 3 行写作分身卡写出原创草稿。',
                'Borrow the structural pacing—never the text—and pair it with a 3-line persona card in the Viral Hooks Lab.')}</p>
            </div>
            <span class="hub-go">${t('打开爆款钩子与分身库 →', 'Open Viral Hooks Lab →')}</span>
          </a>
        </div>
      </section>

${S.renderCtaBanner(
  lang,
  'feature_creator_top_cta_' + lang,
  t('在 X 刷到好博主，一键点开他的「7天榜」', 'Click “7d top” beside any creator directly inside X'),
  t('安装 XPilot Chrome 插件后，无需切出页面拼搜索语法，帖子旁一键按浏览量列出该作者近 7 天热门原创，分身写稿台同步提供近 30 天曝光前 10。免费试用 7 天，无需绑卡。',
    'Install XPilot for Chrome to rank any author’s 7-day original posts by views right beside their tweet, plus inspect their 30-day top 10 in the writing workspace. 7-day free trial, no card required.')
)}
${S.renderFaqBox(lang, faqs, t('博主热门推文查询常见问题', 'Creator top posts FAQ'))}
    </div>
    ${isZh ? '' : `<script id="cl-en-topics" type="application/json">${JSON.stringify(activeEnglishTopicsMap()).replace(/</g, '\\u003c')}</script>`}
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderCreatorTopPage };
