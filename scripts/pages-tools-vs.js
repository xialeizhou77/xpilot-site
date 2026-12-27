'use strict';

const S = require('./seo-shared');

function renderRelatedStrip(lang, excludePath) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const items = isZh
    ? [
      ['/tools/', '插件目录', '', 'X 插件与工具', '按类别查找浏览器插件、写作工具和数据分析服务。'],
      ['/features/x-trend-finder/', '指南', 'guide', '在 X 上找热点', '看每小时浏览量，找出博主这一周的热门原创。'],
      ['/vs/twemex/', '工具对比', 'vs', 'XPilot 与 Twemex', '比较两款侧栏工具如何查找博主的热门帖。'],
      ['/vs/typefully-tweethunter/', '迁移与对比', 'vs', 'Tweet Hunter 关停迁移与 Typefully 对比', '查看 2027-01-31 停服前的数据备份清单，对比 XPilot 与 Typefully。'],
    ]
    : [
      ['/tools/', 'Directory', '', 'X tools and extensions', 'Find extensions, writing tools and analytics by category.'],
      ['/features/x-trend-finder/', 'Guide', 'guide', 'Find trends on X', 'Compare views per hour and see a creator’s top posts this week.'],
      ['/vs/twemex/', 'Comparison', 'vs', 'XPilot vs. Twemex', 'See how each sidebar helps you find a creator’s top posts.'],
      ['/vs/typefully-tweethunter/', 'Migration & comparison', 'vs', 'Tweet Hunter Migration & Typefully', 'What to back up before Jan 31, 2027 and how XPilot compares with Typefully.'],
    ];

  const filtered = items.filter(([path]) => path !== excludePath).slice(0, 3);
  return `      <section class="seo-content-sec" aria-labelledby="related-heading">
        <h2 id="related-heading">${isZh ? '更多工具与指南' : 'More tools and guides'}</h2>
        <div class="seo-hub-grid">
          ${filtered.map(([path, tag, cls, h3, p]) => `<a class="hub-card" href="${pfx}${path}">
            <div>
              <span class="hub-tag${cls ? ' ' + cls : ''}">${S.esc(tag)}</span>
              <h3>${S.esc(h3)}</h3>
              <p>${S.esc(p)}</p>
            </div>
            <span class="hub-go">${isZh ? '查看 →' : 'Open →'}</span>
          </a>`).join('\n          ')}
        </div>
      </section>`;
}

function renderTrendFinderPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/features/x-trend-finder/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'X（推特）热点挖掘指南 · 24 小时热榜、博主热门帖与关键词监控 | XPilot'
    : 'X (Twitter) Trend Finder, Top Posts and Keyword Tracking | XPilot';

  const description = isZh
    ? '普通 X 账号也可以用 XPilot 看 24 小时热榜。比较每小时平均浏览量，查找博主 7 天榜和分身写稿页的 30 天曝光前 10，跟踪最多 20 个关键词。'
    : 'Find trending posts on X without X Premium. Compare average views per hour, check 7-day top posts or the 30-day top 10 in the writing workspace and follow up to 20 keywords.';

  const faqs = isZh
    ? [
      ['没有蓝 V，可以看热榜吗？', '可以。登录普通 X 账号就行，无需 X API 密钥。7 天试用期内可以看完整榜单，到期后仍能预览热榜前 3 条。'],
      ['推文旁的 10k/h 是什么意思？', '例如，一条帖子发了半小时，有 5,000 次浏览，平均每小时就是 1 万次。这个数按发布以来的浏览量计算，不能用来预测下一小时的浏览量。'],
      ['查看热门帖会自动关注博主吗？', '不会。查看榜单不会改动关注列表。保存写作分身也需要你单独操作。'],
    ]
    : [
      ['Can I use the trend finder with a free X account?', 'Yes. Sign in to X in Chrome. You don’t need an X API key. You can see the full rankings during the 7-day trial and preview the top three entries after it ends.'],
      ['What does 10k/h mean?', 'A post with 5,000 views in its first half hour averages 10,000 views per hour. The badge shows an average since publication. It can’t predict the next hour.'],
      ['Will looking up a creator’s top posts follow them?', 'No. Viewing the list leaves your follows unchanged. Saving a writing style takes a separate action.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'X 热点挖掘指南' : 'X trend finder', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js', '/tools.js'],
  });

  const t = (zh, en) => isZh ? zh : en;
  // Static examples, so reading the guide never requires a live X account.
  const sheet = (mode, title, subtitle, body) => `<figure class="trend-example trend-${mode}">
          <div class="trend-sheet">
            <figcaption><b>${S.logo}XPilot</b><span>${t('示例数据', 'Sample data')}</span></figcaption>
            <div class="trend-period"><strong>${title}</strong><span>${subtitle}</span></div>
            ${body}
          </div>
        </figure>`;
  const topics = [
    [t('一个人做产品', 'Building solo'), 401],
    [t('AI 视频工作流', 'AI video workflows'), 112],
    [t('开源设计工具', 'Open design tools'), 46],
    [t('周末上线计划', 'Weekend launches'), 38],
    [t('第一位客户', 'The first customer'), 32],
  ];
  const board = sheet('board', t('上升最快', 'Fastest rising'), t('近 6 小时新增帖数', 'New posts in 6h'),
    topics.map(([topic, count], i) => `<div class="trend-rank"><em>0${i + 1}</em><span>${topic}</span><b>+${count}</b></div>`).join(''));
  const posts = [
    [t('第一个客户付款前只问了我一句「能导出数据吗？」', 'My first customer had one question. Could she export her data?'), '58,300'],
    [t('产品上线那天，我花了三个小时回邮件。', 'I spent three hours answering emails on launch day.'), '21,700'],
  ];
  const creator = sheet('creator', t('热门原创', 'Top posts'), t('近 7 天', 'Last 7 days'),
    `<div class="trend-author"><i aria-hidden="true">M</i>Mika <span>@mikabuilds</span></div>
    ${posts.map(([text, views]) => `<div class="trend-entry">${text}<small>${views} ${t('次曝光', 'views')}</small></div>`).join('')}`);
  const matches = [
    ['@mikabuilds', t('12 分钟前', '12m ago'), t('做<mark>独立开发</mark>的朋友，你们怎么处理退款？', 'If you’re <mark>building solo</mark>, how do you handle refunds?')],
    ['@linwrites', t('38 分钟前', '38m ago'), t('想给新项目找一款<mark>开源设计工具</mark>，有什么推荐？', 'Any favorite <mark>open design tools</mark> for a new project?')],
  ];
  const monitor = sheet('monitor', t('关键词巡检', 'Keyword monitor'), t('近 24 小时', 'Last 24 hours'),
    matches.map(([handle, ago, text]) => `<div class="trend-entry"><div class="trend-author">${handle}<span>${ago}</span></div>${text}</div>`).join(''));
  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'feature_trend_finder_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'X 热点挖掘指南' : 'X trend finder'}</span>
      </nav>

      <section class="seo-visual-split trend-lead">
        <div class="seo-hero">
          <span class="seo-kicker">${t('普通 X 账号可用', 'Works with a free X account')}</span>
          <h1>${t('怎么在 X 上找热门推文？', 'How to find trending posts on X')}</h1>
          <p>${t('在 XPilot 侧栏打开「上升最快」，看过去 6 小时每个话题新增了多少条帖子。想读具体的内容，就切换到「24h最火」。', 'Open Rising in the XPilot sidebar to see how many new posts each topic drew in the last six hours. Switch to Top 24h to read the most popular posts.')}</p>
          <div class="tool-btn-row">
            <a class="tool-btn" href="${S.esc(S.cwsUrl('feature_trend_finder_hero'))}">${t('添加到 Chrome ↗', 'Add to Chrome ↗')}</a>
            <a class="tool-link" href="${isZh ? '/#boards' : '/en/#boards'}">${t('查看实时热榜 →', 'Browse live boards →')}</a>
          </div>
          <small>${t('免费试用 7 天，无需绑卡', '7-day trial · No credit card required')}</small>
        </div>
        ${board}
      </section>

      <section class="seo-content-sec" aria-labelledby="vph-compare-heading">
        <span class="seo-kicker">${t('两帖均速对比 · 可直接改数复算', 'Two-post velocity comparator · Editable example')}</span>
        <h2 id="vph-compare-heading">${t('为什么累计浏览更少的帖子，平均每小时浏览更高？', 'Why can a post with fewer total views rank faster per hour?')}</h2>
        <p>${t('帖子 A 发了 10 小时有 20,000 次浏览，平均每小时 2,000 次；帖子 B 刚发半小时有 5,000 次浏览，平均每小时 10,000 次。若两条来自同一位博主，按累计浏览排 7 天榜时 A 在前，按平均流速看则是 B 快 5 倍。', 'Post A has 20,000 views after 10 hours (2,000 views/h). Post B has 5,000 views in 30 minutes (10,000 views/h). On an author’s 7-day total-views list Post A ranks higher, while average views per hour puts Post B 5x ahead.')}</p>
        <div class="tool-shell vph-shell" id="xp-vph-compare">
          <div class="tool-presets">
            <span class="tool-presets-lbl">${t('对比算例', 'Examples')}</span>
            <button type="button" class="preset-chip" data-vph-preset="reversal">${t('新旧帖排名反转（20k/10h vs 5k/0.5h）', 'Rank reversal (20k/10h vs 5k/0.5h)')}</button>
            <button type="button" class="preset-chip" data-vph-preset="fresh">${t('刚发 3 分钟新帖（6 分钟保底折算）', '3-minute-old post (6-min floor)')}</button>
          </div>
          <div class="vph-compare-grid">
            <div class="vph-post-card">
              <div class="vph-card-head"><strong>${t('帖子 A', 'Post A')}</strong><span class="vph-badge" id="vph-a-out">2,000 /h</span></div>
              <div class="tool-grid cols-2">
                <div class="tool-field">
                  <label for="vph-a-views">${t('累计公开浏览量', 'Public views')}</label>
                  <input id="vph-a-views" class="tool-input" type="number" min="0" step="1" value="20000">
                </div>
                <div class="tool-field">
                  <label for="vph-a-hours">${t('发布至今（小时）', 'Hours since posted')}</label>
                  <input id="vph-a-hours" class="tool-input" type="number" min="0" step="any" value="10">
                </div>
              </div>
              <small id="vph-a-note" class="kpi-sub">${t('累计 20,000 次浏览', '20,000 total views')}</small>
            </div>
            <div class="vph-post-card is-fast">
              <div class="vph-card-head"><strong>${t('帖子 B', 'Post B')}</strong><span class="vph-badge" id="vph-b-out">10,000 /h</span></div>
              <div class="tool-grid cols-2">
                <div class="tool-field">
                  <label for="vph-b-views">${t('累计公开浏览量', 'Public views')}</label>
                  <input id="vph-b-views" class="tool-input" type="number" min="0" step="1" value="5000">
                </div>
                <div class="tool-field">
                  <label for="vph-b-hours">${t('发布至今（小时）', 'Hours since posted')}</label>
                  <input id="vph-b-hours" class="tool-input" type="number" min="0" step="any" value="0.5">
                </div>
              </div>
              <small id="vph-b-note" class="kpi-sub">${t('累计 5,000 次浏览', '5,000 total views')}</small>
            </div>
          </div>
          <div class="tool-output-box vph-output">
            <p id="vph-error" class="vph-err" role="alert"></p>
            <p id="vph-summary" class="vph-sum">${t('帖子 B 的平均每小时浏览量是帖子 A 的 5 倍。按累计浏览量比较时，帖子 A 排在前面。', 'Post B averages 5x as many views per hour as Post A. Post A leads in total views.')}</p>
            <p class="kpi-sub">${t('计算口径：累计浏览量 ÷ max(发布后小时数, 0.1)。发布不足 6 分钟统一按 6 分钟（0.1 小时）折算；该指标为发布以来的平均速度，不代表过去一小时净新增，也不能预测下一小时走势（例如帖子 B 可能刚冲高回落）。', 'Formula: total views ÷ max(hours since post, 0.1). Posts under 6 minutes old use a 6-minute (0.1h) minimum age. Views/h measures the average pace since publication — not last-hour net gain or a forecast for the next hour.')}</p>
            <div class="tool-btn-row">
              <a class="tool-btn" href="${S.esc(S.cwsUrl('feature_trend_vph_compare'))}">${t('在 X 的每条帖子旁看均速 ↗', 'See views/h next to posts on X ↗')}</a>
              <a class="tool-link" href="${isZh ? '/#boards' : '/en/#boards'}">${t('查看每小时曝光排行 →', 'See posts ranked by views per hour →')}</a>
            </div>
          </div>
        </div>
      </section>

      <section class="seo-visual-split trend-profile">
        <div>
          <span class="seo-kicker">${t('博主主页', 'Profiles')}</span>
          <h2>${t('这位博主最近哪篇帖子浏览量最高？', 'Which posts got the most views?')}</h2>
          <p>${t('点开「7天榜」，按浏览量查看该博主近 7 天已读取的原创帖。在分身写稿页选中该博主，可看近 30 天曝光前 10。侧栏还会显示 X 公开的账号地区和改名次数。', 'Open the 7-day list to rank available original posts by views. Select that creator in the writing workspace to see up to 10 top posts from the last 30 days. You can also check the account’s region and username changes when X makes them public.')}</p>
        </div>
        ${creator}
      </section>

      <section class="seo-visual-split">
        <div>
          <span class="seo-kicker">${t('关键词监控', 'Keyword tracking')}</span>
          <h2>${t('谁在讨论你的产品？', 'Who’s talking about your product?')}</h2>
          <p>${t('把产品名、常见缩写或话题标签加到列表里，最多可以保存 20 个。XPilot 会汇总过去 24 小时提到这些词的帖子，过滤转推和广告。开启自动巡检后，AI 可为匹配的帖子拟稿。你可以修改草稿，勾选后批量回复。', 'Track up to 20 terms, including product names, abbreviations and hashtags. XPilot collects matches from the past 24 hours and filters out reposts and ads. Turn on automatic scans to draft replies, then edit and send selected replies in a batch.')}</p>
        </div>
        ${monitor}
      </section>

      <section class="seo-content-sec" aria-labelledby="more-search">
        <h2 id="more-search">${t('从热榜追溯到原帖', 'Trace a trend to the original posts')}</h2>
        <p>${t('想知道热度从哪天开始？记下榜单上的作者和关键词，在高级搜索里把起始日期往前移一周，再切到「最新」逐条核对发布时间。', 'To see when a topic took off, note the author and keyword, move the start date back a week in advanced search, then check timestamps in Latest.')}</p>
        <div class="tool-btn-row">
          <a class="tool-link" href="${t('/', '/en/')}boards/speed/">${t('查看推特飙升榜 →', 'See the trend rankings →')}</a>
          <a class="tool-link" href="${t('/', '/en/')}tools/x-search-builder/">${t('按作者和日期搜索 →', 'Search by author and date →')}</a>
          <a class="tool-link" href="${t('/', '/en/')}extension/">${t('安装 XPilot 插件 →', 'XPilot setup guide →')}</a>
        </div>
      </section>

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

function renderVsTwemexPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/vs/twemex/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'Twemex 替代方案 · 用 XPilot 在 X 侧栏查找热门推文'
    : 'XPilot vs. Twemex | An X Sidebar Alternative for Finding Top Posts';

  const description = isZh
    ? '在 X 侧栏查看博主的热门帖，如何选择 Twemex 和 XPilot？比较两个插件的时间范围、搜索方式和免费功能。'
    : 'Compare XPilot and Twemex (Tweet Hunter X) for finding a creator’s top posts in the X sidebar. See which time periods, search tools and free features each offers.';

  const rows = isZh
    ? [
      ['博主热门帖', '7 天榜按浏览量排列原创帖。分身写稿页另有 30 天曝光前 10。', 'Highlights 展示博主历来的热门帖。'],
      ['最近的讨论', '在信息流查看平均每小时浏览量，在侧栏看 24 小时热榜。', 'Recent Hits 汇总时间线上近期的热门帖。'],
      ['找特定内容', '跟踪最多 20 个关键词，查看过去 24 小时的匹配结果。', '在侧栏用 /user 搜当前博主，用 /me 搜自己的帖子。'],
      ['查看账号', '查看 X 公开的账号地区和改名次数。', 'Our Conversations 列出你和这位博主以前的对话。'],
      ['免费功能', '免费试用 7 天，结束后仍可检查草稿字数和外链。', '原有的 Twemex 功能可免费使用。'],
    ]
    : [
      ['Top posts', '7-day original posts ranked by views. The writing workspace shows a separate 30-day top 10.', 'Highlights shows a creator’s most popular posts of all time.'],
      ['Recent activity', 'Average views per hour in your feed and a 24-hour ranking in the sidebar.', 'Recent Hits surfaces popular posts from your timeline.'],
      ['Search', 'Track up to 20 keywords and review matches from the last 24 hours.', 'Use /user to search the current profile or /me to search your own posts.'],
      ['Profiles', 'Check the region and username changes that X makes public.', 'Our Conversations shows your past exchanges with the author.'],
      ['Free access', 'Try the extension for 7 days. Local character and link checks stay free.', 'The original Twemex features are free.'],
    ];

  const faqs = isZh
    ? [
      ['为什么打开 Twemex 会看到 Tweet Hunter X？主站关闭会影响它吗？', 'Twemex 在 Chrome 应用商店现名为 Tweet Hunter X（浏览器侧栏扩展）。Tweet Hunter 官方已公告自 2026 年 12 月 15 日起停止新用户订阅，并将于 2027 年 1 月 31 日关闭主站服务，但该公告未单独说明侧栏扩展的下架时间。本页仅对比侧栏功能，扩展实际可用性以商店条目与 X 页面运行现状为准。'],
      ['我只想读帖子，必须用 AI 写稿吗？', '看热榜和查看博主的热门原创不需要启动写稿功能。试用结束后，普通 X 账号还可以预览热榜前 3 条。'],
    ]
    : [
      ['Why does Twemex appear as Tweet Hunter X, and does the shutdown affect it?', 'Twemex is listed on the Chrome Web Store as Tweet Hunter X. Tweet Hunter announced that it stopped accepting new customers on December 15, 2026 and will close its main service on January 31, 2027, without specifying a separate removal date for the sidebar extension. This page compares browser sidebar features based on current listing availability.'],
      ['Can I use XPilot just to read posts?', 'Yes. You can check trends and a creator’s most viewed posts without generating drafts. After the trial, free X accounts can still preview the top three entries on the trends list.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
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
        <span>${isZh ? 'Twemex 替代方案' : 'Twemex Alternative'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '工具对比 · X 侧边栏' : 'Compare tools · X sidebar'}</span>
        <h1>${isZh ? 'Twemex 替代方案对比' : 'An alternative to Twemex for X'}</h1>
        <p>${isZh ? '想看某位博主历来的热门帖，可以用 Twemex 的 Highlights。在 XPilot 中，点开「7天榜」，按浏览量查看该博主近 7 天已读取的原创帖。在分身写稿页选中该博主，可看近 30 天曝光前 10。' : 'Use Twemex Highlights to find a creator’s most popular posts of all time. Open the 7-day list to rank available original posts by views. Select that creator in the writing workspace to see up to 10 top posts from the last 30 days.'}</p>
      </div>

      <div tabindex="0" role="region" aria-labelledby="twemex-cmp-caption" class="cmp-table-wrap">
        <table class="cmp-table" style="--col-2: 'XPilot'; --col-3: 'Twemex'">
          <caption id="twemex-cmp-caption">${isZh ? 'XPilot 与 Twemex 的侧栏功能' : 'XPilot and Twemex sidebar features'}</caption>
          <thead>
            <tr>
              <th scope="col">${isZh ? '功能' : 'Feature'}</th>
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
      <p class="kpi-sub">${isZh ? '公开页面与公告 · 核对日期 2026-12-23' : 'Public page & notice · checked 2026-12-23'} ·
        <a class="tool-link" href="https://twemex.tweethunter.io/">Twemex (Tweet Hunter X)</a> ·
        <a class="tool-link" href="https://intercom.help/tweethunter/en/articles/19020141-tweethunter-is-closing-what-you-need-to-know">${isZh ? 'Tweet Hunter 关停公告' : 'Tweet Hunter closing notice'}</a>
      </p>

${S.renderCtaBanner(
  lang,
  'vs_twemex',
  isZh ? '在 X 侧栏查看博主的热门帖' : 'Find a creator’s top posts in the X sidebar',
  isZh ? '安装 XPilot，在 X 帖子旁点开「7天榜」。' : 'Install XPilot and open the 7-day list beside a post on X.'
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

function renderVsTypefullyTweetHunterPage(lang) {
  const isZh = lang === 'zh';
  const basePath = '/vs/typefully-tweethunter/';
  const pair = S.routePair(basePath);

  const title = isZh
    ? 'Tweet Hunter 关停迁移指南 · XPilot 与 Typefully 选型对比'
    : 'Tweet Hunter Shutdown Migration Guide | XPilot vs. Typefully';

  const description = isZh
    ? 'Tweet Hunter 已停收新用户并将于 2027 年 1 月 31 日关闭。查看停服前 CSV 导出与排期转移核对清单，对比 XPilot（X 侧栏选题与原生排期）和 Typefully（多人审稿与跨平台发布）。'
    : 'Tweet Hunter closes on January 31, 2027 and no longer accepts new sign-ups. Follow the pre-shutdown CSV and queue migration checklist, and compare XPilot with Typefully.';

  const rows = isZh
    ? [
      ['当前服务状态', '正常运营。支持 7 天免绑卡试用；Pro 月卡 ¥29.90、季卡 ¥84.50、年卡 ¥299，单次买断不自动续费。', '2026-12-15 起已停止新用户订阅与试用，自动私信于 2026-12-31 停止，主站将于 2027-01-31 关闭。', '正常运营。提供免费计划与付费订阅套餐，详见 Typefully 价格页。'],
      ['在哪里写稿', 'X 网页右侧栏', '独立网页工作台（服务至 2027-01-31）', '可与团队共享的独立网页编辑器'],
      ['怎么找选题', '在 X 信息流看平均每小时浏览量、24 小时热榜和博主 7 天榜和分身写稿页的 30 天曝光前 10。', '按关键词或博主搜索历史热门推文库（停服前可把收藏导出为 CSV）。', '把想法存成草稿，邀请同事一起讨论与改稿。'],
      ['AI 辅助写作', '可用内置 X Grok 起草和润色（免额外模型 API 费），也可接入自备模型密钥。', '提供改写、长串推文选题和开头建议（随主站于 2027-01-31 停用）。', '在编辑器内根据写作风格改写或扩写草稿。'],
      ['排期与迁移方式', '不支持自动导入外部 CSV；确认新草稿后直接写入 X 原生排期列表。', '2027-01-31 之后的定时任务不会发布，排期队列需提前逐条手工另存。', '在共享日历里人工重建队列、审稿并安排多平台发布时间。'],
      ['私信与跟进边界', '不提供自动私信或 CRM 导入。可监控最多 20 个关键词，自动巡检未回评论，审阅后批量回复。', '联系人名单与自动私信（Auto DM 将于 2026-12-31 提前停止）。', '在草稿上评论协作，提及需要审稿的同事。'],
      ['支持发布平台', '仅 X（Twitter）', 'X', 'X、LinkedIn、Threads、Bluesky 和 Mastodon'],
    ]
    : [
      ['Service & billing status', 'Active. 7-day free trial (no card). One-time Pro passes ($4.49/mo, $12.49/quarter, $44.90/yr) never auto-renew.', 'Closed to new customers since Dec 15, 2026; Auto DM stops Dec 31, 2026; shuts down Jan 31, 2027.', 'Active. Free plan and recurring paid subscriptions (see Typefully pricing).'],
      ['Where you write', 'Inside the X right sidebar in Chrome', 'Standalone web dashboard (until Jan 31, 2027)', 'A shared web editor for individuals and teams'],
      ['Topic research', 'Compare average views per hour, 24h trending boards and 7-day creator rankings, plus a 30-day top 10 in the writing workspace.', 'Search a historical viral post library (export saved posts to CSV before shutdown).', 'Save ideas as drafts and collaborate on threads with teammates.'],
      ['AI writing', 'Draft or revise with built-in X Grok ($0 extra model fee) or connect your own API key.', 'Thread hooks and post rewrites (available to existing users until Jan 31, 2027).', 'Rewrite or expand drafts inside the Typefully editor.'],
      ['Scheduling & migration', 'No automatic CSV import; review and add posts directly into X’s native scheduled queue.', 'Posts scheduled after Jan 31, 2027 will not publish; copy your scheduled queue manually.', 'Rebuild and schedule queues across platforms on a shared calendar.'],
      ['DMs & outreach', 'No Auto DM or CRM import. Track up to 20 keywords, scan unanswered comments automatically and review drafts before sending batch replies.', 'Lead lists and Auto DM (Auto DM ends Dec 31, 2026).', 'Inline draft comments and teammate review mentions.'],
      ['Supported platforms', 'X (Twitter) only', 'X', 'X, LinkedIn, Threads, Bluesky and Mastodon'],
    ];

  const faqs = isZh
    ? [
      ['Tweet Hunter 在 2027 年 1 月 31 日关闭前，我需要先备份什么？', '请先在 Tweet Hunter 后台将草稿、已发帖、收藏和列表导出为 CSV 保存。官方排期队列不支持自动跨平台结转，2027 年 1 月 31 日之后的定时任务不会发出，请单独复制每条待发内容，并在重建排期时逐一核对日期、时区和图片视频附件，避免漏发或在新旧工具间重复排期。'],
      ['XPilot 能一键导入 Tweet Hunter 数据或替代它的全部功能吗？', '不能一键导入 CSV、不迁移联系人 CRM，也不提供自动私信。如果你主要是一个人在 X 上找选题、看博主近期高浏览原创、起草帖子并写入 X 原生排期，可以用 XPilot 接替日常选题与写稿；如果你需要团队多人审稿或同步发到 LinkedIn、Threads、Bluesky，建议选择 Typefully。'],
      ['用 XPilot 排好时间后，在哪里核对已排期的帖子？', '在 XPilot 确认提交后，直接打开 X 发帖框里的「已排期」列表即可看到该条帖子并核对正文与时间。若列表尚未显示，请先检查提交状态，避免重复排期。'],
    ]
    : [
      ['What should I back up before Tweet Hunter closes on January 31, 2027?', 'Export your drafts, published posts, saved posts and lists as CSV from Tweet Hunter before January 31, 2027. Copy your scheduled queue separately because posts scheduled after January 31 will not publish. Double-check dates, time zones and media attachments when rebuilding your queue so nothing is double-posted.'],
      ['Can XPilot automatically import my Tweet Hunter data or replace every feature?', 'No. XPilot does not offer one-click CSV import, CRM contact migration or automated direct messages. Choose XPilot if you work solo inside X and want in-feed views per hour, 7-day creator rankings and a 30-day top 10 in the writing workspace, AI drafting and native X scheduling. Choose Typefully if you need team review workflows or cross-posting to LinkedIn, Threads, Bluesky and Mastodon.'],
      ['Where can I verify posts scheduled with XPilot?', 'After you confirm a post in XPilot, open X’s native Scheduled Posts list in the composer to verify the text, media and timestamp. If a post does not appear yet, check the submission status before retrying.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? 'Tweet Hunter 关停迁移与选型' : 'Tweet Hunter Migration & Typefully', isZh ? pair.zhPath : pair.enPath],
      ]),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js'],
  });

  const migrationNotice = isZh
    ? `      <section class="tool-output-box migration-box" aria-labelledby="th-migration-heading">
        <span class="tool-output-lbl" id="th-migration-heading">停服迁移提示 · 核对日期 2026-12-23</span>
        <p>还在用 Tweet Hunter？请在 <strong>2027 年 1 月 31 日</strong>前备份草稿、已发帖、收藏和列表。官方支持这些内容导出为 CSV。排期队列需要另行复制，1 月 31 日之后的任务不会发布。逐条核对时间、时区和附件，避免在新旧工具中重复排期。如果你要在 X 内查找选题、整理草稿，可以试用 XPilot。需要多人审稿或跨平台发布，可以先试 Typefully。</p>
        <ul class="migration-list">
          <li><strong>关键时间节点</strong>：2026 年 12 月 15 日起已停止新用户注册与试用；2026 年 12 月 31 日停止自动私信（Auto DM）；2027 年 1 月 31 日正式关停服务。</li>
          <li><strong>诚实替代边界</strong>：XPilot 不支持一键导入 Tweet Hunter CSV、不提供客户 CRM 迁移，也不支持自动发私信；仅聚焦 X 站内热点流速、博主 7 天榜、分身写稿页的 30 天曝光前 10、辅助拟稿与写入 X 原生排期。</li>
        </ul>
      </section>`
    : `      <section class="tool-output-box migration-box" aria-labelledby="th-migration-heading">
        <span class="tool-output-lbl" id="th-migration-heading">Shutdown migration notice · Checked Dec 23, 2026</span>
        <p>Tweet Hunter closes on <strong>January 31, 2027</strong>. Export drafts, published posts, saved posts and lists as CSV before the deadline. Copy your scheduled posts separately. Check dates, time zones and attachments before rebuilding your queue. Try XPilot for research and drafting inside X, or Typefully for team review and cross-platform publishing.</p>
        <ul class="migration-list">
          <li><strong>Key dates</strong>: Closed to new sign-ups since December 15, 2026; automated DMs stop on December 31, 2026; full service shuts down on January 31, 2027.</li>
          <li><strong>What XPilot does not replace</strong>: XPilot does not offer one-click CSV import, CRM contact migration or automated DMs. It focuses on in-feed views per hour, 7-day creator rankings and a 30-day top 10 in the writing workspace, drafting and native X scheduling.</li>
        </ul>
      </section>`;

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'vs_typefully_tweethunter_nav' })}
  <main class="seo-main">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="Breadcrumb">
        <a href="${isZh ? '/' : '/en/'}">${isZh ? 'XPilot 首页' : 'XPilot Home'}</a>
        <span>/</span>
        <span>${isZh ? 'Tweet Hunter 迁移与 Typefully 对比' : 'Tweet Hunter Migration & Typefully'}</span>
      </nav>

      <div class="seo-hero">
        <span class="seo-kicker">${isZh ? '迁移指南与选型 · 写作与排期' : 'Migration guide &amp; comparison · Writing &amp; scheduling'}</span>
        <h1>${isZh ? 'Tweet Hunter 关停迁移与 XPilot / Typefully 对比' : 'Tweet Hunter Migration Guide: XPilot vs. Typefully'}</h1>
        <p>${isZh ? 'Tweet Hunter 宣布于 2027 年 1 月 31 日停运后，单人做 X 选题与排期可以用 XPilot 在 X 右侧栏接替；需要多人协同审稿或同步发往 LinkedIn、Threads、Bluesky 的团队更适合 Typefully。' : 'With Tweet Hunter shutting down on January 31, 2027, solo creators can move X topic research and native scheduling into the XPilot sidebar, while teams that need shared review or multi-platform publishing fit Typefully.'}</p>
      </div>

${migrationNotice}

      <div tabindex="0" role="region" aria-labelledby="saas-cmp-caption" class="cmp-table-wrap">
        <table class="cmp-table" style="--col-2: 'XPilot'; --col-3: 'Tweet Hunter'; --col-4: 'Typefully'">
          <caption id="saas-cmp-caption">${isZh ? '服务状态、迁移边界与工作流对比' : 'Service status, migration boundaries and workflow comparison'}</caption>
          <thead>
            <tr>
              <th scope="col">${isZh ? '对比维度' : 'Dimension'}</th>
              <th scope="col" class="is-xp">XPilot</th>
              <th scope="col">${isZh ? 'Tweet Hunter（待关停）' : 'Tweet Hunter (Closing)'}</th>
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
      <p class="kpi-sub">${isZh ? '官方公告与方案说明 · 核对日期 2026-12-23' : 'Official notice &amp; plan details · checked 2026-12-23'} ·
        <a class="tool-link" href="https://intercom.help/tweethunter/en/articles/19020141-tweethunter-is-closing-what-you-need-to-know">${isZh ? 'Tweet Hunter 关停公告' : 'Tweet Hunter closing announcement'}</a> ·
        <a class="tool-link" href="${isZh ? '/pricing/' : '/en/pricing/'}">${isZh ? 'XPilot 价格与试用限制' : 'XPilot pricing &amp; limits'}</a> ·
        <a class="tool-link" href="https://typefully.com/pricing">Typefully</a>
      </p>

${S.renderCtaBanner(
  lang,
  'vs_typefully_tweethunter',
  isZh ? '在 X 侧栏接续选题与排期' : 'Research and draft right inside X',
  isZh ? 'XPilot Pro 可免绑卡免费试用 7 天，确认草稿后直接写入 X 原生排期列表。' : 'Try XPilot Pro free for 7 days without a card, and add confirmed drafts directly to X’s native schedule.'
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
  renderTrendFinderPage,
  renderVsTwemexPage,
  renderVsTypefullyTweetHunterPage,
};
