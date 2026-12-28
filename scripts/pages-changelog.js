'use strict';

const S = require('./seo-shared');

function renderChangelogPage(lang) {
  const isZh = lang === 'zh';
  const t = (zh, en) => (isZh ? zh : en);
  const pfx = isZh ? '' : '/en';
  const home = isZh ? '/' : '/en/';
  const basePath = '/changelog/';
  const canonical = S.SITE_ORIGIN + pfx + basePath;

  const title = t(
    'XPilot 更新日志与本地优先安全架构 | 版本演进与 Chrome 权限说明',
    'XPilot Changelog & Local-First Security Architecture'
  );
  const description = t(
    '查看 XPilot Chrome 插件与 xpilot.one 网页创作台的真实版本更新记录（至 v1.3.29），以及本地优先存储、X 会话边界与 Chrome 扩展权限透明清单。',
    'Track verified XPilot Chrome extension and web Creator Studio releases through v1.3.29, plus our local-first storage architecture and Chrome permission transparency table.'
  );

  const crumbs = [
    [t('XPilot 首页', 'XPilot Home'), home],
    [t('更新日志与安全架构', 'Changelog & Architecture'), pfx + basePath],
  ];

  const releases = isZh
    ? [
      {
        ver: 'v1.3.29',
        date: '2026-12-28',
        cat: 'studio tools extension',
        tag: '网页与扩展协同',
        h2: '全站 ⌘K 命令面板、原帖速览抽屉、双语热榜覆盖与工具台全面升级',
        items: [
          ['全站 ⌘K / Ctrl+K 秒搜直达', '在任意公开页面按 ⌘K 即可跨 7 大实时榜单（210 条样本）、网页创作台与免费工具即时检索跳转。'],
          ['原帖爆款拆解抽屉与 CSV 导出', '点击热榜缩略图或「速览」即可离线对比跨榜名次、破圈倍数与收藏率，并支持一键导出当前筛选榜单 CSV。'],
          ['新增博主热门帖查询与爆款钩子库', '上线免登录「博主近 7/30 天热门原创查询器」与「24 套去 AI 味开头钩子 + 3 行写作分身生成器」。'],
          ['267 条英文主题摘要全覆盖', '英文版 7 大热榜与精选长文实现编辑级英文摘要覆盖，消除未翻译占位噪声。'],
        ],
      },
      {
        ver: 'v1.3.28',
        date: '2026-12-27',
        cat: 'studio extension security',
        tag: '网页创作台连接',
        h2: '网页创作台（Creator Studio）与 Chrome 扩展单会话授权复盘',
        items: [
          ['按需单会话连接扩展', '在 xpilot.one/studio/#insights 点击「连接 XPilot 插件」，在扩展确认标签页核对当前 X 账号并手动批准后，即可复盘近期最多 100 条已同步帖子。'],
          ['博主与单帖热力图复盘', '支持输入任意公开 @用户名或推文直链查看发帖时段热力图与互动分布，点击任意热力格即可反查对应帖子。'],
          ['随时断开与零第三方统计', '连接数据仅驻留当前标签页内存，随时可一键撤销授权；创作台页面完全不加载第三方统计脚本。'],
        ],
      },
      {
        ver: 'v1.3.26',
        date: '2026-12-26',
        cat: 'tools studio',
        tag: '公开榜单与诊断',
        h2: '7 大独立静态热榜专题页与免登录 X 账号公开可见性检测',
        items: [
          ['7 大榜单双语独立快照页', '上线 24h 飙升榜、曝光榜、低粉爆款、短时上升、海外热榜、热门长文与涨粉博主 14 个静态双语专题页，关闭 JavaScript 亦可完整阅读与跨榜锚点核对。'],
          ['免登录账号可见性排查', '在 /tools/#visibility 输入公开 @用户名即可核验主页状态、近期原创直链与原帖下可见回复，无需安装扩展或提供 Cookie。'],
          ['X 原创内容奖励 500K 计算器', '对齐 X 最新 90 天滚动首页认证曝光（排除回复）与 500 认证粉丝门槛，支持粘贴 90 天逐日明细推演达标日。'],
        ],
      },
      {
        ver: 'v1.3.18',
        date: '2026-12-24',
        cat: 'extension security',
        tag: '互动巡检与风控保护',
        h2: '自动巡检拟稿、可审阅批量回复与评论区批量点赞（支持随时急停）',
        items: [
          ['评论、小铃铛与 20 关键词自动巡检', '支持定时扫描未回复评论、VIP 关注博主新帖提醒与最多 20 个赛道关键词，自动剔除转推与免打扰名单并按原帖语言起草回复。'],
          ['人工勾选批量回复与一键停止', '所有 AI 回复草稿均可逐条修改；勾选确认后按随机安全间隔顺序发送，队列运行中随时可点「停止」取消剩余任务。'],
          ['本人帖子下评论批量点赞', '自动跳过本人、已赞与排除账号，限速执行并在遇到平台限流（429）时自动熔断暂停。'],
        ],
      },
      {
        ver: 'v1.3.13',
        date: '2026-12-22',
        cat: 'extension tools',
        tag: '普通账号体验解锁',
        h2: '免蓝 V 普通 X 账号看热榜、博主 7 天榜与 Option+P 零延迟发帖体检',
        items: [
          ['普通免费 X 账号完整体验选题雷达', '无需订阅 X Premium，在 7 天试用及 Pro 期间即可查看信息流每小时浏览量徽章、24h 热榜与博主「7天榜」（到期后仍免费保留热榜前 3 条预览）。'],
          ['Option+P / Alt+P 永久免费离线体检', '在 X 发帖框或回复框按下快捷键，0 毫秒本地检查 280 加权字数、折叠截断位置、站外链接与高频 AI 套话，试用结束后永久免费。'],
        ],
      },
      {
        ver: 'v1.2.0',
        date: '2026-12-19',
        cat: 'extension security',
        tag: '核心引擎架构',
        h2: '内置 X Grok 零额外 API 费写稿、BYOK 多模型路由与 X 原生排期集成',
        items: [
          ['复用本机 X Grok 免模型调用费', '已登录具备 Grok 权限的 X 账号可直接流式起草与提炼写作分身，XPilot 不加收任何 Token 差价；同时支持自配 OpenAI、Gemini、Claude、DeepSeek 与 OpenRouter 密钥。'],
          ['写入 X 原生定时队列', '确认账号与发布时间后直接提交至 X 官方原生排期系统，关掉电脑或浏览器也能准时发布，绝不把你的 X 登录凭证托管到第三方代发服务器。'],
        ],
      },
    ]
    : [
      {
        ver: 'v1.3.29',
        date: '2026-12-28',
        cat: 'studio tools extension',
        tag: 'Web & Extension Suite',
        h2: 'Global Cmd+K palette, viral post inspector, 267 English topic summaries & creator labs',
        items: [
          ['Global Cmd+K / Ctrl+K command palette', 'Jump across all seven live rankings (210 entries), Creator Studio workspaces, and browser utilities from any public page.'],
          ['Viral post inspector & one-click CSV export', 'Click any board thumbnail or Peek button to inspect cross-board ranks, breakout multiples, and save rates, or export filtered rankings to CSV.'],
          ['Creator Top Posts Finder & Viral Hooks Lab', 'Added no-sign-in lookup for any @handle’s 7-day/30-day originals plus 24 customizable opening hooks and a 3-line anti-AI persona builder.'],
          ['Complete English topic coverage', 'Expanded editorial English topic summaries to 267 ranked posts and X Articles across all English board views.'],
        ],
      },
      {
        ver: 'v1.3.28',
        date: '2026-12-27',
        cat: 'studio extension security',
        tag: 'Studio Bridge',
        h2: 'Session-approved Web Creator Studio to Chrome Extension analytics bridge',
        items: [
          ['Explicit per-session extension approval', 'Connect xpilot.one/en/studio/#insights to XPilot 1.3.28+ in Chrome after verifying your signed-in X handle in an explicit confirmation tab.'],
          ['Creator & permalink timing heatmaps', 'Review up to 100 synced posts or analyze any public @handle or post URL, filtering underlying posts directly by heatmap hour cell.'],
          ['Instant disconnect & zero third-party tracking', 'Connected analytics stay inside your tab memory and can be revoked anytime; Studio omits third-party analytics scripts.'],
        ],
      },
      {
        ver: 'v1.3.26',
        date: '2026-12-26',
        cat: 'tools studio',
        tag: 'Public Rankings & Diagnostics',
        h2: 'Seven standalone bilingual board reports & sign-in-free visibility check',
        items: [
          ['14 static bilingual board report pages', 'Published crawlable, no-JS-compatible ranking pages for Trending 24h, Most Viewed, Breakouts, Rising, Global, Articles, and Top Creators with cross-board anchors.'],
          ['Public X account visibility check', 'Inspect profile availability, recent original permalinks, and visible thread replies at /en/tools/#visibility using only a public @handle.'],
          ['90-day 500K Original Content Rewards calculator', 'Models rolling 90-day verified Home Timeline impressions (excluding replies), 500 verified followers, and 14-day payout scenarios.'],
        ],
      },
      {
        ver: 'v1.3.18',
        date: '2026-12-24',
        cat: 'extension security',
        tag: 'Engagement Guardrails',
        h2: 'Automatic scans, reviewable batch replies & paced batch likes with instant stop',
        items: [
          ['Comment, VIP Bell & 20-keyword patrol', 'Scans unanswered comments, bell notifications, and up to 20 keywords while excluding reposts and muted accounts, drafting in each post’s language.'],
          ['Human-reviewed batch replies with stop control', 'Edit every AI draft before sending individually or in paced batches, with one-click stop to cancel remaining actions immediately.'],
          ['Paced comment batch likes on your own posts', 'Skips your own handle, prior likes, and excluded accounts automatically, pausing safely on rate-limit responses.'],
        ],
      },
      {
        ver: 'v1.3.13',
        date: '2026-12-22',
        cat: 'extension tools',
        tag: 'Free X Account Support',
        h2: 'Trend radar & 7-day creator rankings on free X accounts + Option+P offline pre-flight',
        items: [
          ['Works without X Premium', 'Regular free X accounts can view in-feed hourly velocity badges, 24h boards, and 7-day creator top originals during trial and Pro (keeping top-3 trend previews free afterward).'],
          ['Free-forever Option+P / Alt+P draft check', 'Press the shortcut inside any X composer for a 0ms local check of 280 weighted characters, cutoff lines, external links, and stock AI clichés.'],
        ],
      },
      {
        ver: 'v1.2.0',
        date: '2026-12-19',
        cat: 'extension security',
        tag: 'Core Engine',
        h2: 'Built-in X Grok ($0 extra model fee), BYOK multi-model routing & native X scheduling',
        items: [
          ['Zero markup via built-in X Grok + BYOK', 'Draft posts and extract creator style cards using your existing X Grok access at $0 extra API cost, or connect OpenAI, Gemini, Claude, DeepSeek, or OpenRouter keys.'],
          ['Direct submission to X native scheduler', 'Queues approved drafts straight into X’s official scheduler so posts publish reliably offline without handing X credentials to third-party servers.'],
        ],
      },
    ];

  const permRows = isZh
    ? [
      ['storage（本地存储）', '在当前设备的 Chrome 本地保存草稿、写作分身风格卡、免回复名单与数据快照', '默认仅驻留本机浏览器，卸载扩展或清空扩展数据即同步移除'],
      ['https://x.com/* 与 twitter.com/*', '在 X 页面右侧挂载 XPilot 侧栏、显示每小时曝光徽章，并在你确认后通过当前会话提交排期或互动请求', '绝不收集你的 X 账号密码，也绝不把 X 会话 Cookie（ct0）转发至 XPilot 服务器'],
      ['https://api.xpilot.one/*', '核验 7 天免费试用状态、Pro 单次买断通行证额度与读取公开热榜缓存', '仅传输通行证/配额核验所需最小元数据，不上传你的私有推文草稿库'],
      ['https://xbangdan.com/*', '读取公开聚合的 X 热门推文、长文与涨粉博主榜单参考数据', '只读获取公开榜单条目，不携带你的 X 私密登录凭证'],
      ['可选 AI 模型域名（Optional Hosts）', '仅当你在设置中主动填入自有 OpenAI / Gemini / Claude / DeepSeek / OpenRouter 密钥时按需请求授权', '默认未激活；提示词仅直连你本人选定的模型服务商接口'],
    ]
    : [
      ['storage', 'Stores drafts, writing persona cards, exclusion lists, and analytics snapshots locally in Chrome on your device', 'Stays on your machine by default; clearing extension storage removes it'],
      ['https://x.com/* & twitter.com/*', 'Mounts the XPilot sidebar, renders views/hr badges, and submits schedules, replies, or likes in your active X tab after you confirm', 'Never collects your X password and never forwards X session cookies (ct0) to XPilot servers'],
      ['https://api.xpilot.one/*', 'Checks 7-day trial status, Pro pass allowance, and public board snapshots', 'Exchanges minimal membership/quota metadata without uploading your private draft library'],
      ['https://xbangdan.com/*', 'Fetches public aggregated X trend, article, and creator ranking snapshots', 'Read-only public board requests without your X authentication cookies'],
      ['Optional BYOK AI hosts', 'Requested only when you explicitly configure your own OpenAI, Gemini, Claude, DeepSeek, or OpenRouter API key', 'Inactive by default; prompts go straight from your browser to the provider you chose'],
    ];

  const faqs = isZh
    ? [
      ['如何确认我安装的是正版 XPilot 扩展？', '请认准唯一官网域名 xpilot.one 以及 Chrome 应用商店固定扩展 ID：dejfhjbmonpjnpiifeepkhhbjjaklmgn。我们与 tryxpilot.com、xpilot.ink 及 X Corp. 均无隶属关系。'],
      ['XPilot 会自动在后台帮我发帖或回复别人吗？', '不会无人值守直接外发。开启自动巡检后，XPilot 只会在本地为你起草候选回复；必须由你在界面核对并点击单条发送或勾选后点击「一键批量回复」，扩展才会在当前浏览器标签页向 X 提交请求，且随时可点停止。'],
    ]
    : [
      ['How do I verify the authentic XPilot Chrome extension?', 'Check that the website is xpilot.one and the Chrome Web Store listing ID is dejfhjbmonpjnpiifeepkhhbjjaklmgn. XPilot is independent and unaffiliated with tryxpilot.com, xpilot.ink, or X Corp.'],
      ['Does XPilot ever publish posts or replies without my confirmation?', 'No. Automatic scans only prepare candidate drafts locally. XPilot submits schedules, replies, or likes to X only after you review and confirm them, and any running batch can be stopped immediately.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    styles: ['/changelog.css'],
    scripts: ['/app.js', '/changelog.js'],
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      { '@type': 'CollectionPage', dateModified: '2026-12-28' },
      S.itemListNode({
        name: t('XPilot 版本更新记录', 'XPilot Release History'),
        items: releases.map((r) => [`XPilot ${r.ver} · ${r.h2}`, `${pfx}${basePath}#${r.ver.replace(/\./g, '-')}`]),
      }),
      S.breadcrumbNode(crumbs),
      S.faqNode(faqs),
    ],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'changelog_nav_' + lang })}
  <main class="seo-main" id="xp-changelog">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${crumbs[1][0]}</span>
      </nav>

      <div class="seo-hero">
        <h1>${t('XPilot 产品更新日志与本地安全架构', 'XPilot changelog & local-first security architecture')}</h1>
        <p>${t('持续记录 Chrome 扩展与 xpilot.one 网页工具台的每一次真实迭代，并公开所有浏览器权限用途与本地数据边界。',
          'Verified release milestones across the XPilot Chrome extension and xpilot.one web suite, alongside a transparent audit of every browser permission.')}</p>
      </div>

      <div class="clg-meta-strip">
        <div class="clg-stat">
          <span>${t('当前最新扩展版本', 'Latest extension build')}</span>
          <strong>v1.3.29 · MV3</strong>
        </div>
        <div class="clg-stat">
          <span>${t('数据与草稿默认位置', 'Default draft storage')}</span>
          <strong>${t('本机 Chrome 本地', 'Local Chrome device')}</strong>
        </div>
        <div class="clg-stat">
          <span>${t('内置 X Grok 模型附加费', 'Built-in X Grok markup')}</span>
          <strong>$0 / ¥0</strong>
        </div>
        <div class="clg-stat">
          <span>${t('官方商店唯一扩展 ID', 'Verified Chrome Store ID')}</span>
          <code>dejfhjbmonpjnpiifeepkhhbjjaklmgn</code>
        </div>
      </div>

      <div class="clg-filters" role="group" aria-label="${t('按模块筛选更新记录', 'Filter releases by module')}">
        <button type="button" data-clg-filter="all" aria-pressed="true">${t('全部更新', 'All releases')}</button>
        <button type="button" data-clg-filter="extension" aria-pressed="false">${t('Chrome 插件核心', 'Chrome extension')}</button>
        <button type="button" data-clg-filter="studio" aria-pressed="false">${t('网页创作台', 'Creator studio')}</button>
        <button type="button" data-clg-filter="tools" aria-pressed="false">${t('免费在线工具与榜单', 'Free web tools & boards')}</button>
        <button type="button" data-clg-filter="security" aria-pressed="false">${t('隐私与风控边界', 'Privacy & safety')}</button>
      </div>

      <section class="clg-timeline" aria-label="${t('版本时间线', 'Release timeline')}">
        ${releases.map((r) => `<article class="clg-entry" id="${r.ver.replace(/\./g, '-')}" data-clg-cat="${r.cat}">
          <div class="clg-ver">
            <strong>${S.esc(r.ver)}</strong>
            <time datetime="${r.date}">${r.date}</time>
            <small>${S.esc(r.tag)}</small>
          </div>
          <div class="clg-body">
            <h2>${S.esc(r.h2)}</h2>
            <ul>
              ${r.items.map(([lead, body]) => `<li><strong>${S.esc(lead)}</strong>${isZh ? '：' : ': '}${S.esc(body)}</li>`).join('\n              ')}
            </ul>
          </div>
        </article>`).join('\n        ')}
      </section>

      <section class="seo-content-sec" id="permissions" aria-labelledby="clg-perm-heading">
        <h2 id="clg-perm-heading">${t('Chrome 扩展权限与本地数据边界说明', 'Chrome Manifest V3 permissions & data boundary')}</h2>
        <p>${t('XPilot 采用零构建、可审计的原生 Manifest V3 架构。下表逐项列出扩展请求的权限、实际触发时机与隐私边界（完整条款见',
          'XPilot uses a clean Manifest V3 architecture. Every browser permission, when it runs, and what stays off our servers is listed below (see full details in our ')}<a class="tool-link" href="${home}privacy.html">${t('隐私政策', 'Privacy Policy')}</a>${t('）：', '):')}</p>
        <div tabindex="0" role="region" aria-labelledby="clg-perm-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('实际用途', 'Why it is needed')}'; --col-3: '${t('隐私与安全边界', 'Data boundary')}'">
            <caption id="clg-perm-caption">${t('XPilot Chrome 扩展权限用途与隐私边界对照表', 'XPilot Chrome extension permissions and privacy boundaries')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('权限 / 域名范围', 'Permission / Host')}</th>
                <th scope="col" class="is-xp">${t('实际功能用途', 'What it powers')}</th>
                <th scope="col">${t('安全与隐私边界', 'Security & privacy boundary')}</th>
              </tr>
            </thead>
            <tbody>
              ${permRows.map(([perm, use, bound]) => `<tr>
                <th scope="row"><code>${S.esc(perm)}</code></th>
                <td class="is-xp">${S.esc(use)}</td>
                <td>${S.esc(bound)}</td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>

${S.renderCtaBanner(
  lang,
  'changelog_cta_' + lang,
  t('安装最新版 XPilot，免费试用全部功能 7 天', 'Install the latest XPilot build with a 7-day free trial'),
  t('打开 Chrome 应用商店核对官方扩展 ID，安装后刷新 x.com 即可启用侧栏热榜、Option+P 发帖体检与内置 X Grok 写稿。无需注册或绑卡。',
    'Open the verified Chrome Web Store listing, add XPilot, and refresh x.com for live velocity badges, Option+P pre-flight checks, and built-in X Grok drafting.')
)}
${S.renderFaqBox(lang, faqs, t('版本与安全常见问题', 'Releases & security FAQ'))}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderChangelogPage };
