'use strict';

const S = require('./seo-shared');

function renderHomePage(lang) {
  const isZh = lang === 'zh';

  const title = isZh
    ? 'XPilot（X Pilot）官网 | 推特热榜、X 高级搜索与 Chrome 插件'
    : 'XPilot (X Pilot) | X (Twitter) Trends & Chrome Extension';

  const description = isZh
    ? '在 XPilot 官网免费查推特（X）热榜，比较热门推文的浏览量、收藏率和博主涨粉。用高级搜索找旧帖，检查推文字数，或安装 Chrome 插件在 X 侧栏写稿和排期。'
    : 'Explore seven X (Twitter) rankings, search posts by date and check tweet length for free. Install XPilot for Chrome to draft and schedule posts on X.';

  const faqs = isZh
    ? [
      [
        'XPilot（X Pilot）是什么？看推特热榜要装插件吗？',
        'XPilot 是独立的推特数据工具。打开 xpilot.one 就能免费浏览七个 X 榜单、按关键词找推文、收藏长文，不需要登录。想在刷推时查看每小时浏览量、用 AI 写草稿和排期，再安装 Chrome 插件。',
      ],
      [
        '没开蓝 V，能用 XPilot 看热点吗？',
        '可以。试用期间和 Pro 有效期内，普通 X 账号也能看热点榜、按浏览量查找博主的热门原创，或跟踪最多 20 个关键词。个人曝光历史和收益数据取决于你的 X 账号权限。',
      ],
      [
        '帖子旁边的 2k/h 是什么意思？',
        '这条帖子发布以来，平均每小时有 2,000 次浏览。比如一条帖子发了 10 小时，累计 2 万次浏览，旁边就会显示 2k/h。刚发出不到 6 分钟的帖子按 6 分钟计算。',
      ],
      [
        '怎么找一个博主最近最火的帖子？',
        '点帖子旁边的「7天榜」，就能看到这位博主过去一周的原创帖，按浏览量从高到低排列。回复和转帖不计入排名。在分身写稿页选中该博主，还可查看近 30 天曝光前 10。',
      ],
      [
        '写好草稿就会自动发出去吗？',
        '不会。你可以逐篇修改，核对账号和发布时间。点确认后，XPilot 才会把选中的帖子加入 X 原生排期。开启自动巡检后，AI 会为未回复的评论和关键词匹配的帖子拟稿。你可以单条发送，或勾选后点「一键批量回复」。在自己的帖子下，还能勾选评论批量点赞。',
      ],
      [
        '写稿需要自己的 API 密钥吗？',
        '如果你的 X 账号能用 Grok，就可以直接用它写稿，无需另配密钥。想换模型，可以在设置里接入 OpenAI、Gemini、DeepSeek 或 OpenRouter。生成配图需要自己的 Grok 图片 API 密钥，费用由服务商另计。',
      ],
      [
        '草稿存在哪儿？',
        '草稿、写作分身和数据快照默认保存在当前设备的 Chrome 里。使用 AI 起草或润色时，XPilot 会把提示词和相关内容发给你选用的模型。',
      ],
      [
        '7 天试用结束后，还能用什么？',
        '到期不扣费。你仍可在 X 输入框里按 Option+P 或 Alt+P 检查字数、折叠位置和外链。普通账号可以预览热榜前 3 条，蓝 V 账号可以继续看基础数据。',
      ],
      [
        'XPilot 是 X 官方的插件吗？',
        'XPilot 是独立开发的 Chrome 插件，官网是 xpilot.one。我们与 X Corp.、tryxpilot.com 和 xpilot.ink 均无隶属或合作关系。',
      ],
    ]
    : [
      [
        'What is XPilot (X Pilot)? Do I need the extension?',
        'XPilot is an independent tool for X (formerly Twitter). Browse seven boards, search posts and save articles on xpilot.one for free without signing in. Install the Chrome extension to see views per hour in your feed, draft with AI and schedule posts.',
      ],
      [
        'Do I need X Premium to see trends?',
        'No. During the trial or with XPilot Pro, a free X account can browse trends, see a creator’s top posts and track up to 20 keywords. Access to your own impression history and earnings depends on your X account.',
      ],
      [
        'What does 2k/h mean next to a post?',
        'The post has averaged 2,000 views per hour since it went live. For example, a post with 20,000 views after 10 hours shows 2k/h. For posts less than six minutes old, XPilot uses six minutes in the calculation.',
      ],
      [
        'How do I find a creator’s most popular posts?',
        'Click “7d top” next to a post. You’ll see the author’s original posts from the past week, ranked by views. The list excludes replies and reposts. Select a creator in the writing workspace for a separate 30-day top 10.',
      ],
      [
        'Does XPilot publish drafts automatically?',
        'No. You can edit each draft and check the account and time before you confirm. XPilot then adds the posts you selected to X’s scheduling queue. Automatic scans can draft replies to comments and keyword matches. Review the drafts, then send one or select several and click “Batch reply”. You can also select comments to like in batches on your own posts.',
      ],
      [
        'Do I need an API key to draft posts?',
        'If your X account has access to Grok, you can use it to write without a separate key. You can also connect OpenAI, Gemini, DeepSeek or OpenRouter in Settings. Images require your own Grok image API key and the provider bills you separately.',
      ],
      [
        'Where does XPilot save my drafts?',
        'Chrome stores your drafts, writing styles and analytics snapshots on this device by default. When you ask AI to write or edit a post, XPilot sends your prompt and the relevant text to the model you chose.',
      ],
      [
        'What stays free after the 7-day trial?',
        'There’s no automatic charge. In the X composer, press Option+P or Alt+P to check the character count, preview the cutoff and review links. Free X accounts can preview the top three trends. X Premium accounts keep the basic dashboard.',
      ],
      [
        'Is XPilot made by X?',
        'XPilot is an independent Chrome extension at xpilot.one. We have no affiliation with X Corp., tryxpilot.com or xpilot.ink.',
      ],
    ];

  const hubItems = isZh
    ? [
      ['X 创作台', '/studio/'],
      ['7 大 X 实时热榜', '/#boards'],
      ['X 账号限流检测', '/tools/#visibility'],
      ['30 篇高收藏 X 热门长文', '/#articles-gallery'],
      ['推特高级搜索', '/tools/x-search-builder/'],
      ['推文字数检查', '/tools/x-post-checker/'],
      ['X 收益计算器', '/tools/x-payout-calculator/'],
      ['XPilot 插件安装指南', '/extension/'],
      ['X 工具与插件导航', '/tools/'],
    ]
    : [
      ['Creator studio', '/en/studio/'],
      ['7 live X boards', '/en/#boards'],
      ['X shadowban check', '/en/tools/#visibility'],
      ['30 featured X articles', '/en/#articles-gallery'],
      ['X advanced search', '/en/tools/x-search-builder/'],
      ['Tweet character counter', '/en/tools/x-post-checker/'],
      ['X payout calculator', '/en/tools/x-payout-calculator/'],
      ['Install XPilot', '/en/extension/'],
      ['X tools and extensions', '/en/tools/'],
    ];

  const head = S.renderHead({
    lang,
    basePath: '/',
    title,
    description,
    jsonLdGraph: [
      S.webSiteNode(lang),
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.itemListNode({
        name: isZh ? 'XPilot 推特榜单与创作工具' : 'XPilot X rankings and creator tools',
        items: hubItems,
      }),
      S.faqNode(faqs),
    ],
    extraHead: `  <link rel="preconnect" href="https://api.xpilot.one" crossorigin>
  <link rel="preconnect" href="https://pbs.twimg.com" crossorigin>
  <link rel="preload" as="image" href="/assets/pilot-cat.webp" fetchpriority="high">`,
    version: S.ASSET_VER,
    scripts: ['/app.js', '/auth.js', '/board-source.js', '/inspector.js', '/boards.js', '/quiz.js', '/nova.js', '/film.js', '/player.js'],
    styles: ['/nova.css', '/boards.css', '/inspector.css', '/home-more.css', '/flight.css', '/quiz.css'],
  });

  const nova = require('./nova')(lang);
  const { renderBoardsHub } = require('./boards-hub');
  const more = require('./home-more');
  return `${head}
<body class="nova">
  ${S.renderHeader({ lang, basePath: '/' })}
  <main>
    ${renderBoardsHub(lang)}
    ${nova.intro}
    ${more(lang,faqs)}
  </main>

${S.renderFooter(lang)}
</body>
</html>
`.replace(/[ \t]+$/gm, '');
}

function renderPricingPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const cur = isZh ? 'CNY' : 'USD';

  const title = isZh
    ? 'XPilot 推特插件价格 | 7 天免费试用与 Pro 月卡、季卡、年卡'
    : 'XPilot Pricing — 7-Day Free Trial and Pro Passes';

  const description = isZh
    ? 'XPilot Pro 免费试用 7 天，无需绑卡。月卡 ¥29.90、季卡 ¥84.50、年卡 ¥299，按所选期限一次付清，到期不自动续费。查看试用结束后保留的功能、使用额度和 7 天退款政策。'
    : 'Try XPilot Pro free for 7 days without a card. Pay $4.49 for a month, $12.49 for 3 months or $44.90 for a year. Passes don’t renew automatically.';

  const faqs = isZh
    ? [
      ['我用的是普通 X 账号，能试用哪些功能？', '你可以查看热榜和博主近 7 天的热门原创，跟踪最多 20 个关键词，开启自动巡检，审阅后批量回复。还可以给自己帖子下的评论批量点赞、批量写稿并提交到 X 原生排期。购买 XPilot Pro 不会改变你在 X 上查看个人数据或收益的权限。'],
      ['试用或 Pro 到期后会怎样？', '到期不扣费。按 Option+P 或 Alt+P 仍可在本地检查草稿。普通账号可以预览热榜前 3 条，蓝 V 账号可以查看近 90 天的认证曝光进度、认证粉丝数和当天的浏览与涨粉情况。'],
      ['除了 Pro 费用，写稿和配图还要花钱吗？', '用内置 X Grok 写稿，XPilot 不另收模型调用费。生成配图需要你自己的 Grok 图片 API 密钥。使用自己的密钥写稿或配图，费用由对应服务商另计。'],
      ['写稿和配图的额度怎么算？', '试用和 Pro 每天可发起 100 次文本请求，每月最多生成 20 张配图。文本额度每天北京时间零点重置，配图额度每月 1 日重置。最多 3 个 Chrome 配置文件共享同一份 Pro 额度。保存草稿、检查字数和提交排期不消耗额度。'],
      ['有效期从哪天算？', '首次激活或绑定设备时开始计时。月卡、季卡和年卡分别可用 1、3 和 12 个自然月。'],
      ['怎么申请退款？', '购买后 7 个自然日内，把结账邮箱和 Waffo 订单号发到 xiatiantian0809@gmail.com，即可申请无理由全额退款。退款期限从购买日算起。'],
    ]
    : [
      ['What can I try with a free X account?', 'You can browse trends, see a creator’s top posts from the past week, track up to 20 keywords and schedule posts on X. Try automatic scans, batch replies and batch likes on comments under your own posts. XPilot Pro doesn’t change your access to analytics or earnings on X.'],
      ['What happens when my trial or pass ends?', 'You won’t be charged. Option+P or Alt+P still checks drafts locally. Free X accounts can preview the top three trends. X Premium accounts keep their 90-day verified impression progress, verified follower count and today’s views and follower changes.'],
      ['Do I pay extra for drafts or images?', 'You pay $0 extra model fees for drafts written with Grok in X. Images require your own Grok image API key. If you use your own key for text or images, your provider bills you separately.'],
      ['How many drafts and images can I generate?', 'The trial and Pro each allow 100 text requests a day and 20 images a month. Text limits reset daily and image limits reset on the first of each month, both at midnight Beijing time. Up to three Chrome profiles share your Pro allowance. Saving, checking and scheduling drafts don’t count toward it.'],
      ['When does my pass start?', 'Your pass starts when you first activate it or link a device. It lasts for 1, 3 or 12 calendar months, depending on the pass you choose.'],
      ['How do I request a refund?', 'Write to xiatiantian0809@gmail.com within 7 calendar days of purchase for a full refund. Include your Waffo order ID and the email address you used at checkout.'],
    ];

  const head = S.renderHead({
    lang,
    basePath: '/pricing/',
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '价格方案' : 'Pricing', isZh ? '/pricing/' : '/en/pricing/'],
      ]),
      S.faqNode(faqs),
    ],
    version: `${S.ASSET_VER}.1`,
    scripts: ['/features.js', '/app.js', '/auth.js'],
  });

  return `${head}
<body class="pricing-page">
${S.renderHeader({ lang, basePath: '/pricing/', campaign: isZh ? 'pricing_nav_zh' : 'pricing_nav_en' })}
  <main>
    <section id="pricing" class="plans wrap">
      <div class="pricing-intro">
        <h1>XPilot Pro <span>${isZh ? '免费试用 7 天' : '7-day free trial'}</span></h1>
        <p>${isZh
          ? '装好插件，打开 X 就能试用 Pro。无需注册 XPilot 账号，也不用绑卡。'
          : 'Install XPilot and open X to try Pro. You don’t need an XPilot account or a credit card.'}</p>
        <a class="btn primary trial" href="${S.esc(S.cwsUrl(isZh ? 'pricing_trial_zh' : 'pricing_trial_en'))}"><span>${isZh ? '添加至 Chrome' : 'Add to Chrome'}</span> ↗</a>
      </div>
      <div class="pricing-offers">
        <section aria-labelledby="rate-title" class="rates">
          <h2 id="rate-title">${isZh ? 'Pro 价格' : 'Pro passes'}</h2>
          <p class="rates-sub">${isZh
            ? '一次付清，到期不自动续费。支持支付宝、微信支付和国际银行卡。'
            : 'Pay once with a card, Apple Pay, Alipay or WeChat Pay. Passes don’t renew automatically.'}</p>
          <div class="tiers">
            ${S.passes(lang).map(({ plan, label, months, price, monthly, savings }) => `<article${plan === 'quarter' ? ' class="tier-featured"' : ''}>
              <h3>${require('./spot').badge(plan)}${label}</h3>
              <div class="cost"><b>${price}</b></div>
              <p class="tier-note">${isZh ? `有效期 ${months} 个自然月` : months === 1 ? 'One calendar month' : 'One-time payment'}${months === 1 ? '' : `<span class="tier-comparison"> · ${monthly}<br><strong>${isZh ? '比按月购买省 ' + savings : 'Save ' + savings + ' vs. monthly passes'}</strong></span>`}</p>
              <a class="btn ${plan === 'quarter' ? 'primary' : 'ghost'} tier-btn" data-plan="${plan}" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl(plan, cur))}"><span>${isZh ? '购买' : 'Buy '}${label}</span> ↗</a>
            </article>`).join('\n            ')}
          </div>
        </section>
        <div class="fine">
          <a href="${pfx}/refund.html">${isZh ? '7 天无理由全额退款政策' : '7-day full refund policy'}</a> · <a href="${pfx}/terms.html">${isZh ? '服务与计费条款' : 'Terms &amp; billing'}</a> · <a href="${pfx}/changelog/#permissions">${isZh ? '本地优先数据与权限透明说明' : 'Local-first privacy &amp; permissions'}</a>
        </div>
        <div class="pricing-trust-strip" aria-label="${isZh ? '计费与隐私保障' : 'Billing and privacy guarantees'}">
          <div><strong>${isZh ? '绝不自动续费' : 'Zero auto-renewal'}</strong><span>${isZh ? '单次买断所选期限，到期自动恢复免费保留层，绝无隐蔽扣款。' : 'One-time pass for your chosen term. Never charges your card again automatically.'}</span></div>
          <div><strong>${isZh ? '内置 X Grok 免模型费' : '$0 extra Grok model fee'}</strong><span>${isZh ? '复用你当前 X 账号的 Grok 写稿不加收 Token 差价；年卡成本不到按月订阅制工具（$29/月）的七分之一。' : 'Draft via built-in X Grok with $0 markup—saving over $300/yr vs. $29/mo recurring X SaaS tools.'}</span></div>
          <div><strong>${isZh ? '3 个 Chrome 配置共享' : 'Up to 3 Chrome profiles'}</strong><span>${isZh ? '工作号、个人号或笔记本电脑最多 3 个浏览器配置共用同一份 Pro 额度。' : 'Share one Pro allowance across up to three Chrome profiles on desktop.'}</span></div>
        </div>
      </div>
      <div class="included">
        <h2>${isZh ? 'Pro 包含哪些功能？' : 'What’s included in Pro?'}</h2>
        <div class="benefits"></div>
        <p id="feature-detail" class="benefit-detail" aria-live="polite" hidden></p>
        <div class="cmp-table-wrap pricing-matrix" style="--col-2:'${isZh ? '免费保留' : 'Free tier'}';--col-3:'${isZh ? '7 天免费试用' : '7-day trial'}';--col-4:'XPilot Pro'">
          <table class="cmp-table">
            <caption>${isZh ? '免费保留、7 天试用与 XPilot Pro 单次买断卡功能对照' : 'Capabilities across the free tier, 7-day trial and XPilot Pro passes'}</caption>
            <thead>
              <tr>
                <th scope="col">${isZh ? '能力模块' : 'Capability'}</th>
                <th scope="col">${isZh ? '到期免费保留' : 'Free after trial'}</th>
                <th scope="col">${isZh ? '7 天免费试用' : '7-day free trial'}</th>
                <th scope="col" class="is-xp">XPilot Pro</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">${isZh ? 'X 实时热榜与博主近 7 天热门帖' : 'Live boards &amp; 7-day creator top posts'}</th>
                <td>${isZh ? '普通账号预览热榜前 3 条' : 'Top 3 trend previews (free X)'}</td>
                <td>${isZh ? '完整榜单与 7 天热门原创' : 'Full boards &amp; 7d creator top'}</td>
                <td class="is-xp">${isZh ? '完整榜单与 7 天热门原创' : 'Full boards &amp; 7d creator top'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? '信息流每小时曝光徽章与去广告' : 'In-feed views/hr badges &amp; ad hiding'}</th>
                <td>${isZh ? '—' : '—'}</td>
                <td>${isZh ? '完整开启（普通 X 账号可用）' : 'Included (works on free X)'}</td>
                <td class="is-xp">${isZh ? '完整开启（普通 X 账号可用）' : 'Included (works on free X)'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? '内置 X Grok 写稿与分身克隆' : 'Built-in X Grok drafting &amp; voice cloning'}</th>
                <td>${isZh ? '—' : '—'}</td>
                <td>${isZh ? '每天 100 次文本，内置 X Grok 免模型费' : '100 text req/day · $0 extra model fee'}</td>
                <td class="is-xp">${isZh ? '每天 100 次文本，内置 X Grok 免模型费' : '100 text req/day · $0 extra model fee'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? '关键词巡检、批量回复与批量点赞' : 'Keyword patrol, batch replies &amp; batch likes'}</th>
                <td>${isZh ? '—' : '—'}</td>
                <td>${isZh ? '最多 20 个关键词 + 自动巡检与批量操作' : '20 keywords + automatic scans &amp; batches'}</td>
                <td class="is-xp">${isZh ? '最多 20 个关键词 + 自动巡检与批量操作' : '20 keywords + automatic scans &amp; batches'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? '90 天蓝 V 曝光与涨粉归因看板' : '90-day verified impressions &amp; follower analytics'}</th>
                <td>${isZh ? '蓝 V 账号保留 90 天进度与当天概况' : '90d progress &amp; today view (X Premium)'}</td>
                <td>${isZh ? '完整 90 天归因与高转化帖分析' : 'Full 90d attribution &amp; converters'}</td>
                <td class="is-xp">${isZh ? '完整 90 天归因与高转化帖分析' : 'Full 90d attribution &amp; converters'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? 'Option+P 本地字数、外链与折叠检查' : 'Option+P local 280-char &amp; link checker'}</th>
                <td>${isZh ? '永久免费使用' : 'Free forever'}</td>
                <td>${isZh ? '永久免费使用' : 'Free forever'}</td>
                <td class="is-xp">${isZh ? '永久免费使用' : 'Free forever'}</td>
              </tr>
              <tr>
                <th scope="row">${isZh ? '多设备授权与付费方式' : 'Profiles &amp; billing'}</th>
                <td>${isZh ? '¥0，无需绑卡' : '$0, no card required'}</td>
                <td>${isZh ? '¥0 试用 7 天，到期不扣费' : '$0 for 7 days, never auto-charges'}</td>
                <td class="is-xp">${isZh ? '单次买断不续费 · 最多 3 个 Chrome 配置共享' : 'One-time pass · Up to 3 Chrome profiles'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="wrap" id="faq">
      <h2><span>${isZh ? '试用与付费' : 'Trials and billing'}</span></h2>
      <div>
        ${faqs.map(([q, a], idx) => `<details${idx === 0 ? ' open' : ''}><summary><span>${S.esc(q)}</span></summary><p>${S.esc(a)}</p></details>`).join('\n        ')}
      </div>
    </section>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

// Keep the policy text and its in-page contents in sync across both locales.
function policyLayout(body, isZh, icon) {
  const links = [];
  const article = body.replace(/<h2>([0-9]+)\. (.*?)<\/h2>/g, (_, number, title) => {
    const id = 'section-' + number;
    links.push(`<a href="#${id}"><span>${number.padStart(2, '0')}</span>${title}</a>`);
    return `<h2 id="${id}">${number}. ${title}</h2>`;
  });
  const label = isZh ? '本页目录' : 'On this page';
  return `  <main class="prose-main wrap">
    <nav class="prose-index" aria-label="${label}">
      <strong>${label}</strong>
      ${links.join('\n      ')}
    </nav>
    <article class="prose">
      ${require('./spot').art(icon)}
${article}
    </article>
  </main>`;
}

function renderPrivacyPage(lang) {
  const isZh = lang === 'zh';
  const title = isZh ? '隐私政策 | XPilot' : 'Privacy Policy | XPilot';
  const description = isZh
    ? '了解 XPilot 扩展和官网如何处理 X 会话、账号与收益数据，哪些信息保存在本机，哪些会传给会员服务和所选 AI 服务，以及如何删除数据。'
    : 'How XPilot uses your X session, stores analytics and drafts, and shares data with membership and AI services. Learn how to manage or remove your data.';

  const head = S.renderHead({
    lang,
    basePath: '/privacy.html',
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '隐私政策' : 'Privacy Policy', isZh ? '/privacy.html' : '/en/privacy.html'],
      ]),
    ],
    scripts: ['/app.js'],
  });

  const bodyHtml = isZh
    ? `      <h1>隐私政策</h1>
      <p class="prose-meta">最后更新：2026 年 12 月 25 日 | 适用于 XPilot Chrome 扩展与 xpilot.one</p>

      <h2>1. 本地优先原则</h2>
      <p>XPilot 默认在本机处理创作数据。扩展在 X 页面使用当前登录会话，读取账号标识和 <code>ct0</code> Cookie，为发往 X 的请求提供安全校验。扩展不索取 X 密码，也不向 XPilot 服务器或第三方转发 X 会话 Cookie。</p>

      <h2>2. XPilot 在本机处理的数据范围</h2>
      <ul>
        <li>7 天试用期限与试用额度计数保存在当前 Chrome 配置文件中；通过插件清空本地创作缓存时会保留试用与会员绑定记录。</li>
        <li>扩展读取 X 页面及相关网络响应中的帖子、评论、排期、曝光、涨粉和互动数据。若账号能查看创作者收益，扩展还会读取发放金额和日期。统计记录按账号缓存在本机。</li>
        <li>偏好设置、博主名单、分身风格卡、免回复名单、草稿、分析记录和自配的 API Key 保存在浏览器中。</li>
        <li><code>Option+P</code> 字数检查在本机完成。提交可见性检测时，官网只把目标用户名发送到 XPilot 检测服务。服务通过 FxEmbed 查询公开资料、帖子和回复。检测无需登录 X，也不读取 X 登录信息。为避免重复查询，服务缓存用户名、帖子编号、时间和核对结果 10 分钟，并使用分时段散列的 IP 进行限流。</li>
      </ul>

      <h2>3. 数据何时发往其他服务</h2>
      <ul>
        <li><strong>公开热榜读取</strong>：扩展后台使用不携带任何凭据（<code>credentials: 'omit'</code>）的只读请求拉取 <code>xbangdan.com</code> 公开榜单页面，不发送任何 X 账号信息、草稿或 Cookie。</li>
        <li><strong>Chrome 跨设备同步</strong>：仅当你主动点击「备份到 Chrome」时，对标库、风格卡与黑名单才会通过你本人登录的 Google Chrome Sync 存储同步到你的其他设备。</li>
        <li><strong>X 操作</strong>：查询关键词或核对排期时，扩展可能临时打开 X 标签页。你确认后，扩展才会向 X 提交排期、回复或点赞请求。你可以单条操作，也可以选择多条后启动批量回复，或在自己的帖子下批量点赞。批量操作开始后可以随时停止剩余任务。</li>
        <li><strong>AI 服务</strong>：写稿、分析、润色、拟回复和配图时，提示词及相关帖子、评论、指标或草稿会发往 X 内的 Grok 或你选择的服务商。自配 API Key 用于向对应服务商认证。查询 Grok 额度时，扩展使用 X 签发的 Grok 专用令牌向 grok.com 请求额度信息。</li>
        <li><strong>自动巡检</strong>：开启后，扩展可定期搜索 X，并将匹配内容自动发往相应 AI 服务拟稿，无需逐条点击。可在巡检设置中关闭。</li>
        <li><strong>会员与额度</strong>：扩展与 <code>api.xpilot.one</code> 同步会员状态，缓存返回的账号邮箱和昵称。设备绑定使用随机凭证，手动激活时还会提交激活码。额度核验发送请求编号、类型和结果，无需草稿正文。</li>
        <li><strong>邮件提醒</strong>：逐帖开启后，同步时若达到目标，帖子 ID、目标值和事件编号会发给会员服务。Resend 处理订单邮箱和邮件内容以投递提醒。清除目标可停止后续提醒。</li>
        <li><strong>可选本地 CLI 桥接</strong>：仅当你主动开启并在本机启动桥接服务时，统计快照才会发往你本机的 <code>127.0.0.1</code> / <code>localhost</code>，数据不会离开你的电脑。</li>
        <li><strong>插件可选检测</strong>与上述官网公开查询分开。仅当你在插件里逐次确认请求来源和目标账号后，插件才会通过临时标签页在当前 X 会话内核对公开内容，向请求页面返回有限的可见性证据。</li>
        <li><strong>创作台</strong>中的搜索条件、已读记录、草稿、参考资料和计划时间保存在当前浏览器。清除本站数据会将它们删除。在插件中确认连接后，本次浏览器会话内打开复盘页会自动读取当前账号近期帖子，也能查询指定公开账号或帖子。插件仅向页面返回作者、帖子 ID、正文、时间、可用的曝光与互动数及样本状态。数据在本页内存中分析，不上传至官网服务器。可在复盘页断开连接。主动选作写作参考的内容会随草稿保存。在 X 上搜索时，你选择的检索词会发送给 X。</li>
        <li><strong>官网收藏</strong>：你收藏的帖子、博主、工具、标签和笔记只保存在当前浏览器中，登录后也不会同步到其他设备。可在「我的收藏」中移除条目，或清除本站的浏览器数据。导出的文件由你自行保管。</li>
        <li><strong>官网统计</strong>：公开页面使用 Google Analytics 4 统计访问、工具操作、商店链接点击、结账步骤和已确认的购买。创作台、高级搜索生成器、帖子检查器、账户、管理和支付返回页不加载 GA4。我们不会把搜索词、草稿或扩展本地内容作为统计事件参数发送。</li>
      </ul>

      <h2>4. 支付数据处理</h2>
      <p>购买 XPilot Pro 时，Waffo.com Limited（Waffo Pancake）托管收银台。我们不会接触或存储银行卡号或支付密码。为发码、核账及售后，我们记录订单号、金额、币种、套餐、状态和联系邮箱。</p>
      <p>本站在当前标签页临时保留首个可识别的来源、媒介、预设活动代码和入口页面类别。登录或免登录创建收银台时，这些类别和购买入口会随订单元数据交给 Waffo。XPilot 用已确认的订单和退款汇总各渠道的实收金额，在后台按订单邮箱去重统计买家。归因字段不含 GA 客户端标识、完整网址、邮箱或搜索内容。无法匹配的订单单独列出。</p>
      <p>从公开页发起结账时，当前标签页最多保留两小时的随机核对凭据。收银台仅收到凭据摘要。付款经核实且已发放权益后，公开页可向 GA4 报告随机交易编号、套餐、实付金额、币种及来源和入口类别。核对凭据、支付平台订单号和邮箱不会发给 GA4。关闭标签页或屏蔽统计可能导致漏记，不影响发码和后台核账。</p>

      <h2>5. 数据使用限制（Chrome Web Store Limited Use）</h2>
      <p>我们不出售或出租用户数据，不将数据用于广告定向、数据经纪或信用评估。上文列出的服务仅为相应功能处理必要数据。</p>

      <h2>6. 数据保留与删除</h2>
      <p>可在扩展设置中清理缓存或删除自配密钥，在会员中心解绑设备。清理或解绑不会删除服务器上的订单和提醒记录。要申请删除服务端数据，请联系 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>。</p>

      <h2>7. 联系方式</h2>
      <p>如对本隐私政策有任何疑问，请发送邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>。</p>`
    : `      <h1>Privacy Policy</h1>
      <p class="prose-meta">Last updated: December 25, 2026 | Applies to XPilot Chrome Extension and xpilot.one</p>

      <h2>1. Local-First Principle</h2>
      <p>XPilot processes creator data locally by default. On X pages, the extension uses your signed-in session and reads account identifiers and the <code>ct0</code> cookie to validate requests to X. It does not ask for your X password or forward X session cookies to XPilot servers or third parties.</p>

      <h2>2. Data Processed Locally on Your Device</h2>
      <ul>
        <li>Trial dates and local trial usage counters are stored in your Chrome profile. Clearing creator data inside the extension preserves trial and membership records.</li>
        <li>XPilot reads posts, comments, schedules, impressions, follower changes and engagement from X pages and related network responses. Where available, it reads creator payout amounts and dates. Metrics are cached locally by account.</li>
        <li>Your browser stores preferences, saved creator lists, style cards, blocklists, drafts, analysis history and any API keys you configure.</li>
        <li><code>Option+P</code> character checks run locally. When you submit a visibility check, the website sends only the target handle to the XPilot checking service. It uses FxEmbed to retrieve public profiles, posts and replies. No X login or session data is needed. We cache handles, post IDs, timestamps and observations for 10 minutes and use time-bucketed IP hashes for rate limiting.</li>
      </ul>

      <h2>3. When Data Goes to Other Services</h2>
      <ul>
        <li><strong>Public Trend Rankings</strong>: Public ranking lists from <code>xbangdan.com</code> are fetched strictly with <code>credentials: 'omit'</code> — no cookies, X account details, keywords, or drafts are sent.</li>
        <li><strong>Chrome Cross-Device Sync</strong>: Only when you explicitly click Backup to Chrome, your watchlists, style cards, and blacklists are synced via your own signed-in Google Chrome Sync storage.</li>
        <li><strong>Actions on X</strong>: Keyword searches and schedule checks may open temporary X tabs. XPilot submits schedules, replies and likes to X after you confirm. You can send one reply or select several and start a batch. You can also like selected comments in batches on your own posts. You can stop either batch to cancel remaining actions.</li>
        <li><strong>AI services</strong>: Writing, analysis, editing, reply drafts and image generation can send prompts and relevant posts, comments, metrics or drafts to Grok on X or your chosen provider. Your configured API key authenticates requests to its provider. For Grok credit checks, XPilot uses a Grok-specific token issued by X to request your balance from grok.com.</li>
        <li><strong>Automatic scans</strong>: When enabled, scans may periodically search X and send matches to the selected AI service for drafting without a separate click per match. Turn them off in patrol settings.</li>
        <li><strong>Membership and quotas</strong>: XPilot syncs membership status with <code>api.xpilot.one</code> and caches the returned account email and display name. Device linking uses a random credential. Manual activation also sends your activation code. Usage checks send request IDs, types and outcomes without draft text.</li>
        <li><strong>Email alerts</strong>: If you enable an alert for a post and a sync detects its target has been reached, the membership service receives the post ID, target and event ID. Resend processes the order email address and message for delivery. Clear the target to stop future alerts.</li>
        <li><strong>Optional Local CLI Bridge</strong>: Only when you explicitly enable the bridge and run the local server on your computer, snapshots are sent strictly to <code>127.0.0.1</code> or <code>localhost</code> on your own machine.</li>
        <li><strong>Optional extension checks</strong> are separate from public website checks. After you confirm the requester and target for each check, XPilot opens temporary tabs in your signed-in X session and returns limited visibility evidence to the requesting page.</li>
        <li><strong>Creator studio</strong> keeps saved searches, seen post IDs, drafts, references and planned times in this browser until you clear site data. After you approve the connection in XPilot, Analytics reads recent posts from your signed-in account and can look up public accounts and posts. The extension shares the author, post ID, text, time, available view and engagement counts and sample information with this page for in-memory analysis. The report is not uploaded to our servers. Disconnect in Analytics or end the browser session. A post you choose as a reference stays with its draft. Opening a search on X sends your search terms to X.</li>
        <li><strong>Saved items on the website</strong>: Saved posts, creators, tools, tags and notes stay in this browser, even when you sign in. Remove entries in Saved or clear site data in your browser. Exported files stay under your control.</li>
        <li><strong>Website analytics</strong>: Public pages use Google Analytics 4 to measure visits, tool actions, store clicks, checkout steps and verified purchases. Studio, the search builder, the post checker, account, admin and payment return pages do not load GA4. Search terms, drafts and local extension content are excluded from analytics event fields.</li>
      </ul>

      <h2>4. Payment Processing</h2>
      <p>Waffo.com Limited (Waffo Pancake) hosts checkout. We do not receive or store payment passwords or card numbers. We record order IDs, amounts, currencies, plans, payment status and contact email for licensing, reconciliation and support.</p>
      <p>The current tab temporarily remembers the first recognized source, medium, preset campaign code and landing page category. When we create a signed-in or guest checkout, those categories and the checkout entry are passed to Waffo in order metadata. XPilot groups confirmed payments and reversals by source and counts distinct buyers using the order email internally. Attribution fields exclude GA client IDs, full URLs, email addresses and search terms. Unmatched orders are reported separately.</p>
      <p>For checkout from a public page, the tab may keep a random verification token for up to two hours. Only its digest goes to the cashier. After we verify payment and issue access, a public page can report a random transaction ID, plan, actual charge, currency, source and entry category to GA4. We exclude the token, payment provider order number and email. Closing the tab or blocking analytics can prevent reporting without affecting access or reconciliation.</p>

      <h2>5. Chrome Web Store Limited Use Compliance</h2>
      <p>We do not sell or rent user data or use it for ad targeting, data brokering or credit decisions. We share only the data needed for the services described above.</p>

      <h2>6. Data Retention and Deletion</h2>
      <p>Clear cached data or remove provider keys in extension settings. Unlink devices on your account page. These actions do not delete order or alert records on the server. To request deletion, contact <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>.</p>

      <h2>7. Contact</h2>
      <p>Questions about this Privacy Policy may be sent to <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>.</p>`;

  return `${head}
<body class="legal">
${S.renderHeader({ lang, basePath: '/privacy.html', campaign: isZh ? 'privacy_nav_zh' : 'privacy_nav_en' })}
${policyLayout(bodyHtml, isZh, 'privacy')}
${S.renderFooter(lang)}
</body>
</html>
`;
}

function renderTermsPage(lang) {
  const isZh = lang === 'zh';
  const title = isZh ? '服务条款与计费说明 | XPilot' : 'Terms of Service & Billing | XPilot';
  const description = isZh
    ? 'XPilot Chrome 扩展与 xpilot.one 服务条款、单次买断收费标准、内置 X Grok 免额外模型费说明及 7 天无理由退款规则。'
    : 'Terms of Service, one-time pass fee standards, built-in X Grok model policy, and 7-day refund terms for XPilot on xpilot.one.';

  const head = S.renderHead({
    lang,
    basePath: '/terms.html',
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '服务条款' : 'Terms of Service', isZh ? '/terms.html' : '/en/terms.html'],
      ]),
    ],
    scripts: ['/app.js'],
  });

  const bodyHtml = isZh
    ? `      <h1>服务条款</h1>
      <p class="prose-meta">最后更新：2026 年 12 月 23 日 | 官网：xpilot.one</p>

      <h2>1. 条款接受</h2>
      <p>访问 xpilot.one、使用本站免费在线工具、安装 XPilot 浏览器扩展或购买 XPilot Pro 付费通行证，即表示你同意遵守本服务条款。</p>

      <h2>2. 服务说明</h2>
      <p>XPilot 为普通 X（Twitter）用户与创作者提供实时热点挖掘、任意博主代表作透视、本地数据分析、发帖前体检、写作辅助及原生排期工具。XPilot 为独立研发产品，与 X Corp. 没有任何官方隶属、关联或背书关系。</p>

      <h2>3. 收费标准、AI 模型费用与计费周期</h2>
      <div class="table-wrap"><table class="spec-table">
        <tr><th>套餐</th><th>人民币 (CNY)</th><th>美元 (USD)</th><th>有效期</th></tr>
        <tr><th>全功能免费试用</th><td>¥0</td><td>$0</td><td>连续 7 天（168 小时）</td></tr>
        <tr><th>免费基础层（到期后保留）</th><td>¥0</td><td>$0</td><td>永久保留本地体检、热榜前 3 条预览与基础看板</td></tr>
        <tr><th>Pro 月度通行证</th><td>¥29.90</td><td>$4.49</td><td>1 个自然月（单次买断）</td></tr>
        <tr><th>Pro 季度通行证</th><td>¥84.50</td><td>$12.49</td><td>3 个自然月（单次买断）</td></tr>
        <tr><th>Pro 年度通行证</th><td>¥299</td><td>$44.90</td><td>12 个自然月（单次买断）</td></tr>
      </table></div>
      <p>中文页面以人民币（CNY）计价，英文及其他语言页面以美元（USD）计价。每张通行证均为一次性付清买断，到期绝不自动续费。有效期从首次激活或绑定设备起按自然月计算。</p>
      <p>首次安装使用 XPilot 起自动享连续 168 小时（7 天）全功能免费试用，无需绑卡，到期绝不自动扣款。试用或 Pro 到期落入免费基础层后，仍保留 <code>Option+P</code> 本地 280 字数/折叠线/外链检查、非蓝 V 热榜前 3 条公开预览，以及蓝 V 账号 90 天认证曝光进度、认证粉丝进度、今日实时曝光与 1 天涨粉概览。</p>
      <p><strong>AI 额度与模型费用说明</strong>：试用与 Pro 均包含每天 100 次 AI 文本请求与每月 20 张智能配图额度（北京时间每日零点重置，Pro 最多支持 3 个 Chrome 配置文件共享额度）。<strong>使用 XPilot 默认内置的 X Grok 通道（基于当前已登录 X 会话）无任何额外模型 API 费用</strong>；仅当你主动接入自备的第三方模型 API Key（如 OpenAI / Claude / Gemini / DeepSeek）或使用自备的 Grok 图片 API Key 生成配图时，相关第三方 API 调用费由对应模型服务商另行计收。</p>

      <h2>4. 订单、收单与名义销售方（Merchant of Record）</h2>
      <p>本站全部付费订单由在线经销商及名义销售方 Waffo.com Limited（Waffo Pancake）处理，负责收单、适用税费（VAT/GST）代收、账单咨询、开票以及原路退款执行。</p>

      <h2>5. 合规使用与违约处置</h2>
      <ul>
        <li>你需确保对 XPilot 的使用符合适用法律法规及 X 平台服务条款。</li>
        <li>禁止将 XPilot 用于发送垃圾骚扰信息、恶意刷量或侵犯第三方合法权益。</li>
        <li>付费激活码仅供购买者本人在最多 3 个 Chrome 配置文件中使用，不得公开分发或倒卖。</li>
      </ul>

      <h2>6. 开源许可说明</h2>
      <p>XPilot 客户端扩展源码遵循 GNU AGPL-3.0-only 开源协议分发并保留上游开源贡献者归属。Pro 通行证提供第 3 节列明的云端授权与额度服务。</p>

      <h2>7. 退款与无需取消政策</h2>
      <p>因所有通行证均为单次买断、无自动续费，你无需执行“取消订阅”操作。自购买之日起 7 个自然日内可按退款政策申请 100% 无理由全额退款。</p>

      <h2>8. 免责声明与责任限制</h2>
      <p>XPilot 按「现状」提供服务。由于第三方平台页面结构或接口可能随时调整，部分功能在适配更新前可能短暂受影响。在法律允许的最大范围内，XPilot 不对间接或附带损失承担责任。</p>

      <h2>9. 联系方式</h2>
      <p>如对本服务条款、计费或订单有任何疑问，请发邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>。</p>`
    : `      <h1>Terms of Service</h1>
      <p class="prose-meta">Last updated: December 23, 2026 | Domain: xpilot.one</p>

      <h2>1. Acceptance of Terms</h2>
      <p>By accessing xpilot.one, using our free online tools, installing the XPilot browser extension, or purchasing a paid XPilot Pro pass, you agree to these Terms of Service.</p>

      <h2>2. Description of Service</h2>
      <p>XPilot provides real-time viral trend discovery, creator top-posts inspection, local-first analytics, pre-flight draft auditing, AI writing assistance, and native scheduling tools for X (Twitter) users and creators. XPilot is an independent product and is not affiliated with, endorsed by, or sponsored by X Corp.</p>

      <h2>3. Fee Standards, AI Model Costs &amp; Billing Cycle</h2>
      <div class="table-wrap"><table class="spec-table">
        <tr><th>Plan</th><th>CNY</th><th>USD</th><th>Duration</th></tr>
        <tr><th>Full-Feature Free Trial</th><td>¥0</td><td>$0</td><td>7 days (168 hours)</td></tr>
        <tr><th>Free Basic Tier (After Expiry)</th><td>¥0</td><td>$0</td><td>Keeps local Option+P checks, top-3 trend previews &amp; basic dashboard</td></tr>
        <tr><th>Pro Monthly Pass</th><td>¥29.90</td><td>$4.49</td><td>1 calendar month (one-time)</td></tr>
        <tr><th>Pro Quarterly Pass</th><td>¥84.50</td><td>$12.49</td><td>3 calendar months (one-time)</td></tr>
        <tr><th>Pro Yearly Pass</th><td>¥299</td><td>$44.90</td><td>12 calendar months (one-time)</td></tr>
      </table></div>
      <p>Chinese pages display CNY; English pages display USD. Every pass is paid once upfront and never renews automatically. Validity starts on first activation or device binding and runs for the calendar months shown above.</p>
      <p>Your 168-hour (7-day) full-feature trial starts automatically on first use in Chrome with no credit card required and no automatic charge. After a trial or pass expires, you retain free offline <code>Option+P</code> pre-flight checks, top-3 public trend previews for non-Premium accounts, and 90-day verified impression progress, verified follower progress, today’s live views, and 1-day follower trends for X Premium accounts.</p>
      <p><strong>AI Quotas &amp; Model Fees</strong>: Both the 7-day trial and Pro include 100 AI text requests per day and 20 image generations per month, resetting daily at midnight Beijing time (shared across up to 3 Chrome profiles on Pro). <strong>Using XPilot’s built-in X Grok integration on your signed-in X session incurs $0 extra model API fees</strong>; third-party provider fees apply only if you choose to configure your own external LLM API key (e.g., OpenAI, Claude, Gemini, DeepSeek) or your own Grok image API key.</p>

      <h2>4. Orders, Billing &amp; Merchant of Record</h2>
      <p>Our online order process is conducted by our reseller and Merchant of Record, Waffo.com Limited (Waffo Pancake), which handles payment processing, applicable VAT/GST collection, billing inquiries, invoicing, and refund execution.</p>

      <h2>5. Acceptable Use &amp; License Limits</h2>
      <ul>
        <li>You are responsible for ensuring your use of XPilot complies with applicable laws and the X Terms of Service.</li>
        <li>You may not use XPilot to send spam, harass other users, manipulate platform engagement artificially, or infringe third-party rights.</li>
        <li>Paid license keys are for individual use across up to 3 Chrome profiles and may not be resold or shared publicly.</li>
      </ul>

      <h2>6. Open-Source License</h2>
      <p>The XPilot client extension source code is distributed under the GNU Affero General Public License v3.0 (AGPL-3.0-only) with attribution to upstream contributors. Pro provides the cloud authorization and quota allowances listed in Section 3.</p>

      <h2>7. Refunds &amp; Zero-Cancellation Policy</h2>
      <p>Because passes never auto-renew, no subscription cancellation is ever required. You may request a 100% full refund within 7 calendar days of purchase under our Refund Policy.</p>

      <h2>8. Disclaimer &amp; Limitation of Liability</h2>
      <p>XPilot is provided on an as-is basis. Because XPilot interacts with web pages operated by third parties, layout or API changes by X may temporarily affect certain features until an update is released. To the maximum extent permitted by law, XPilot is not liable for indirect or consequential damages.</p>

      <h2>9. Contact</h2>
      <p>For questions about these Terms, billing, or your order, email us at <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>.</p>`;

  return `${head}
<body class="legal">
${S.renderHeader({ lang, basePath: '/terms.html', campaign: isZh ? 'terms_nav_zh' : 'terms_nav_en' })}
${policyLayout(bodyHtml, isZh, 'terms')}
${S.renderFooter(lang)}
</body>
</html>
`;
}

function renderRefundPage(lang) {
  const isZh = lang === 'zh';
  const title = isZh ? '退款政策（7 天无理由全额退款）| XPilot' : 'Refund Policy (7-Day Full Refund Guarantee) | XPilot';
  const description = isZh
    ? 'XPilot Pro 通行证 7 天无理由 100% 全额退款政策、申请流程与原路退回说明。'
    : '7-day no-questions-asked 100% full refund policy and step-by-step refund instructions for XPilot Pro passes.';

  const head = S.renderHead({
    lang,
    basePath: '/refund.html',
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.breadcrumbNode([
        [isZh ? '首页' : 'Home', isZh ? '/' : '/en/'],
        [isZh ? '退款政策' : 'Refund Policy', isZh ? '/refund.html' : '/en/refund.html'],
      ]),
    ],
    scripts: ['/app.js'],
  });

  const bodyHtml = isZh
    ? `      <h1>退款政策</h1>
      <p class="prose-meta">最后更新：2026 年 12 月 23 日 | 7 天无理由全额退款保障</p>

      <h2>1. 7 天无理由 100% 全额退款窗口</h2>
      <p>XPilot 提供无需绑卡的 7 天全功能免费试用。下述 7 天退款保障期从付费订单实际购买之日算起，与免费试用期分别独立计算。</p>
      <p>我们希望你毫无顾虑地体验 XPilot Pro。无论出于任何原因，只要在购买付费通行证之日起 7 个自然日内不满意，均可申请 100% 无理由全额退款。</p>

      <h2>2. 退款申请三步流程</h2>
      <ol>
        <li>发送邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>，邮件标题注明「申请退款 / Refund Request」。</li>
        <li>在邮件中附上你在结账收银台填写的邮箱地址，以及订单回执邮件中的 Waffo 订单号。</li>
        <li>我们会在 2 个工作日内确认并发起 100% 原路退款。</li>
      </ol>

      <h2>3. 原路退回到账时间</h2>
      <p>退款由名义销售方 Waffo.com Limited 原路退回至你付款时的支付方式（支付宝、微信支付、Visa/Mastercard 银行卡或 Apple Pay）。视支付渠道与发卡行结算速度，通常在发起后 1 至 10 个工作日内到账。</p>

      <h2>4. 误操作重复扣款或技术异常</h2>
      <p>如遇到误操作重复购买或激活技术异常，任何时候均可发送邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>，我们会第一时间优先协助排查或办理退款。</p>`
    : `      <h1>Refund Policy</h1>
      <p class="prose-meta">Last updated: December 23, 2026 | 7-Day Full Refund Guarantee</p>

      <h2>1. 7-Day No-Questions-Asked Refund Window</h2>
      <p>XPilot’s 7-day free trial requires no payment or card. The 7-day refund guarantee window below starts on your paid order purchase date and is completely separate from the free trial.</p>
      <p>We want you to feel 100% confident trying XPilot Pro. If you are not satisfied for any reason, you may request a 100% full refund within 7 calendar days of your purchase date.</p>

      <h2>2. How to Request a Refund</h2>
      <ol>
        <li>Send an email to <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a> with the subject line <strong>Refund Request</strong>.</li>
        <li>Include the email address used at checkout and your Waffo order ID from your receipt email.</li>
        <li>We review and initiate approved refunds within 2 business days.</li>
      </ol>

      <h2>3. Refund Processing Time</h2>
      <p>Refunds are returned to your original payment method (Card, Apple Pay, Alipay, or WeChat Pay) by our Merchant of Record, Waffo.com Limited. Depending on your bank or wallet provider, funds typically appear within 1 to 10 business days after initiation.</p>

      <h2>4. Duplicate Charges or Technical Issues</h2>
      <p>If you ever experience an accidental duplicate purchase or a technical issue activating your pass, contact <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a> anytime and we will resolve or refund it promptly.</p>`;

  return `${head}
<body class="legal">
${S.renderHeader({ lang, basePath: '/refund.html', campaign: isZh ? 'refund_nav_zh' : 'refund_nav_en' })}
${policyLayout(bodyHtml, isZh, 'refund')}
${S.renderFooter(lang)}
</body>
</html>
`;
}

function render404Page() {
  const head = S.renderHead({
    lang: 'zh',
    basePath: '/',
    title: '404 页面未找到 · Page Not Found | XPilot',
    description: '你访问的页面不存在或已移动。返回 XPilot 首页，查看实时热榜或查询账号可见性。',
    noindex: true,
    scripts: ['/app.js'],
  });

  return `${head}
<body class="seo-page not-found">
  <header id="site-header" class="site-top">
    <div class="wrap bar">
      <a class="brand" href="/">${S.logo}XPilot</a>
      <nav id="nav" aria-label="404 navigation">
        <a href="/">中文首页</a>
        <a href="/en/">English Home</a>
        <a href="/features/x-trend-finder/">热点挖掘</a>
        <a href="/tools/">工具导航</a>
        <a href="/pricing/">价格方案</a>
      </nav>
      <div class="lang" aria-label="Language switcher">
        <a class="lang-link" href="/" hreflang="zh-CN">中文</a>
        <a class="lang-link" href="/en/" hreflang="en">EN</a>
      </div>
      <a class="btn nav-cta" href="${S.esc(S.cwsUrl('404_page'))}">免费试用 / Free Trial ↗</a>
      <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 8H21M3 16H21"/></svg></button>
    </div>
  </header>

  <main class="seo-main">
    <div class="wrap">
      <div class="missing-page">
        <div class="kicker">XPILOT &nbsp; / &nbsp; 404</div>
        <h1>页面<em>未找到</em><span lang="en">Page not found</span></h1>
        <p>你可以返回首页，也可以从下方查看限流检测和热点指南。</p>
        <div class="missing-actions">
          <a class="btn primary" href="/">返回中文首页 →</a>
          <a class="btn ghost" href="/en/">Go to English Home →</a>
        </div>
      </div>

      <div class="seo-hub-grid">
${S.renderHubCards('zh')}
      </div>
    </div>
  </main>

${S.renderFooter('zh')}
</body>
</html>
`;
}

module.exports = {
  renderHomePage,
  renderPricingPage,
  renderPrivacyPage,
  renderTermsPage,
  renderRefundPage,
  render404Page,
};
