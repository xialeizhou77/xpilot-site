'use strict';

const S = require('./seo-shared');

function renderHomePage(lang) {
  const isZh = lang === 'zh';

  const title = isZh
    ? 'XPilot · X (推特/Twitter) 热点挖掘雷达、爆款透视与 AI 自动运营 Chrome 插件'
    : 'XPilot — X (Twitter) Viral Trend Finder, Creator Top Posts & AI Growth Chrome Extension';

  const description = isZh
    ? '原生嵌入 X (推特) 右侧栏：普通免费账号免蓝 V 实时刷 6+1 热点榜、看信息流流速标、扒任意博主 7 天爆款代表作并监控 20 个关键词；创作者一键克隆写作分身、批量排期与追踪蓝 V 收益。免费试用 7 天。'
    : 'Lives natively inside your X (Twitter) sidebar: spot surging trends with live hourly velocity badges, inspect any creator’s 7-day top posts, monitor 20 keywords, run Option+P draft checks, clone voices & schedule natively. 7-day free trial.';

  const faqs = isZh
    ? [
      [
        '没有开通 X 蓝 V（Premium）的普通免费账号能用 XPilot 挖掘热点吗？',
        '完全可以！XPilot 专为普通 X 用户与创作者双人群设计。无需订阅 X 蓝 V，免费 X 账号装上即可直接使用 6+1 实时热点榜（24h 最热、上升最快、低粉爆款、海外在火、长文榜、冠军博主）、信息流每小时流速雷达（自动隐藏推广广告）、透视任意博主近 7/30 天高曝光代表作与账号注册属地/改名核验、20 关键词监控及 Option+P 发帖前体检。仅个人账号历史曝光与创作者广告收益分成受 X 官方限制需蓝 V。',
      ],
      [
        '7 天免费试用到期后还能继续免费用哪些功能？',
        '试用到期绝不会自动扣费。到期后，非蓝 V 普通用户仍永久免费保留热榜前 3 条公开预览与任意输入框 Option+P（Alt+P）本地 280 加权字数/折叠线/外链降权体检；蓝 V 账号免费保留 90 天认证曝光进度、认证粉丝进度、今日实时曝光与 1 天涨粉概览。解锁完整热榜、AI 分身写稿排期与自动巡检只需按需买断激活 Pro。',
      ],
      [
        'AI 全自动运营会未经确认乱发帖或影响账号安全吗？',
        '不会。XPilot 在后台完成选题监控、分身写稿和评论拟稿；最终写入 X 官方原生排期队列、批量发送回复或点赞均必须由你本人点击确认才触发，并内置拟人安全间隔与无需第三方 OAuth 授权的本地架构保护账号安全。',
      ],
      [
        '支持哪些 AI 模型？使用内置 X Grok 需要额外付模型 API 费吗？',
        '开箱即支持直接复用你当前已登录 X 会话自带的内置 X Grok 完成分身拆解、批量写稿与排期，无需配置 API Key，也没有任何额外模型 API 费用；同时也支持在设置中一键接入你自备的 OpenAI、Claude、Gemini、DeepSeek 或 OpenRouter 密钥（Grok 智能配图需自备图片 API Key，由对应服务商按量计费）。',
      ],
      [
        '每天的 AI 生成额度够日更和高频互动吗？',
        '非常充裕。试用与 Pro 均包含每天 100 次 AI 文本请求（批量写稿一次可产出多篇）与每月 20 张智能配图额度，每日北京时间零点自动重置。Pro 会员还可在最多 3 个 Chrome 浏览器配置文件之间共享同一份额度。',
      ],
      [
        '我的账号数据和草稿保存在哪里？',
        '你的草稿箱、写作分身卡与账号分析快照默认保存在本机 Chrome 浏览器本地存储中，不上传第三方内容服务器，也绝不收集你的 X 密码或会话 Cookie；仅在校验试用/Pro 授权与额度计数时连接 api.xpilot.one。',
      ],
      [
        '买断卡如何计费、激活与申请 7 天无理由退款？',
        '月卡（¥29.90）、季卡（¥84.50）、年卡（¥299）均为一次性付清买断，从首次输入激活码或网页绑定设备起按自然月计算，绝不自动续费。购买 7 个自然日内发送订单号与结账邮箱至 xiatiantian0809@gmail.com 即可办理 100% 无理由全额退款（名义销售方为 Waffo.com Limited）。',
      ],
      [
        'XPilot 是 X 官方出品吗？与网上其他同名工具有什么区别？',
        'XPilot（唯一官方网站 https://xpilot.one/，Chrome 商店 ID：dejfhjbmonpjnpiifeepkhhbjjaklmgn）是面向 X 用户与创作者独立研发的 Chrome 浏览器扩展，与 X Corp.、tryxpilot.com 及 xpilot.ink 无任何隶属或关联关系。',
      ],
    ]
    : [
      [
        'Can I use XPilot to find viral trends on X without an X Premium (Blue) subscription?',
        'Yes! Regular free X accounts can use XPilot’s live in-feed views-per-hour velocity badges (with promoted ads hidden), inspect any creator’s 7-day and 30-day top original posts (a modern Twemex alternative), verify public account region and username rename history, monitor up to 20 niche keywords, and run Option+P pre-flight draft checks — no X Premium subscription required. Only your own personal X Analytics & Creator Revenue Sharing dashboard requires X Premium due to X’s platform rules.',
      ],
      [
        'What stays free after the 7-day free trial ends?',
        'There is zero automatic charge when your 7-day trial ends. Free X accounts permanently keep offline Option+P (Alt+P) 280 weighted character, fold-line, and link-penalty checks plus top-3 trending previews; X Premium accounts also keep 90-day verified impression progress, verified follower tracking, today’s live views, and 1-day follower summaries. Upgrade to an XPilot Pro one-time pass anytime for full AI automation.',
      ],
      [
        'Will XPilot publish posts or replies without my confirmation?',
        'Never. XPilot works in the background — spotting surging threads, drafting in your writing voice, and preparing reply queues — while final native X scheduling, batch replies, and likes only execute after your explicit click at human-paced intervals.',
      ],
      [
        'Which AI models work with XPilot, and does built-in X Grok cost extra API fees?',
        'Out of the box, XPilot works directly with built-in X Grok on your signed-in X session with zero API key setup and $0 extra model API fees. You can also bring your own API key for OpenAI, Claude, Gemini, DeepSeek, or OpenRouter in Settings (AI image generation requires your own Grok image API key, billed directly by your provider).',
      ],
      [
        'Are the daily AI limits enough for daily posting and outreach?',
        'The trial and Pro include 100 AI text requests a day and 20 image generations a month. The text allowance resets at midnight Beijing time. One batch can draft several posts. On Pro, up to three Chrome profiles share these limits.',
      ],
      [
        'Where are my X analytics and drafts stored?',
        'Your drafts, writing persona style cards, and analytics snapshots are stored locally inside Chrome on your machine. XPilot never collects your X password or session cookies and only contacts api.xpilot.one to verify trial/Pro status and quota counts.',
      ],
      [
        'How do one-time passes and the 7-day refund guarantee work?',
        'Monthly ($4.49), Quarterly ($12.49), and Yearly ($44.90) passes are one-time payments valid for 1, 3, or 12 calendar months from activation — never an auto-renewing subscription. Email your order ID to xiatiantian0809@gmail.com within 7 calendar days of purchase for a 100% no-questions-asked refund (Merchant of Record: Waffo.com Limited).',
      ],
      [
        'Is XPilot affiliated with X Corp. or other similarly named sites?',
        'XPilot (official website https://xpilot.one/, Chrome Web Store ID dejfhjbmonpjnpiifeepkhhbjjaklmgn) is an independent Chrome extension and is not affiliated with X Corp., tryxpilot.com, or xpilot.ink.',
      ],
    ];

  const head = S.renderHead({
    lang,
    basePath: '/',
    title,
    description,
    jsonLdGraph: [
      S.organizationNode(),
      S.softwareApplicationNode(lang),
      S.faqNode(faqs),
    ],
    scripts: ['/app.js', '/auth.js', '/nova.js', '/film.js', '/player.js'],
    styles: ['/nova.css', '/home-more.css'],
  });

  const nova = require('./nova')(lang);
  const more = require('./home-more');
  return `${head}
<body class="nova">
  ${nova.header}
  <main>
    ${nova.intro}
    ${more(lang,faqs)}
    ${nova.end}
  </main>

${S.renderFooter(lang).replace(/<a class="brand"[^>]*>.*?<\/a>/, nova.brand)}
</body>
</html>
`.replace(/[ \t]+$/gm, '');
}

function renderPricingPage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const cur = isZh ? 'CNY' : 'USD';

  const title = isZh
    ? '价格方案 · XPilot 7 天免费试用与单次买断通行证（不自动续费）'
    : 'Pricing — XPilot 7-Day Free Trial & One-Time Passes (No Subscription)';

  const description = isZh
    ? '免费安装试用 XPilot 全部功能 7 天（免注册免绑卡）。对比免费永久保留能力与 Pro 月卡（¥29.90）、季卡（¥84.50）、年卡（¥299）单次买断方案，内置 X Grok 免额外模型费，享 7 天无理由全额退款。'
    : 'Try every XPilot feature free for 7 days with no credit card. Compare free-forever tools and one-time Monthly ($4.49), Quarterly ($12.49), and Yearly ($44.90) Pro passes with zero auto-renewal and a 7-day refund guarantee.';

  const faqs = isZh
    ? [
      ['普通免费 X 账号（未开蓝 V）购买或试用有意义吗？', '非常有价值。除个人账号历史曝光与创作者广告收益分成受 X 官方限制需蓝 V 外，XPilot 的 6+1 实时热榜、信息流流速标（去广告）、任意博主 7/30 天高曝光代表作透视、20 关键词监控、Option+P 降权体检、写作分身克隆与 X 原生批量定时排期均对免费 X 账号完整开放。'],
      ['7 天试用到期后还能免费使用什么？', '试用或 Pro 通行证到期后绝不自动扣费。非蓝 V 账号永久免费保留热榜前 3 条预览与 Option+P 本地 280 字数/折叠线/外链降权体检；蓝 V 账号同时保留 90 天认证曝光进度、认证粉丝进度、今日实时曝光与 1 天涨粉趋势。'],
      ['使用 AI 写稿和排期有额外的模型 API 费用吗？', '使用 XPilot 默认内置的 X Grok 通道（复用你当前已登录的 X 会话）完成分身拆解、批量写稿、润色与巡检拟稿，无需额外支付任何模型 API 费用！仅当你在设置中主动接入自备的第三方模型 API Key（如 OpenAI / Claude / DeepSeek），或使用自备的 Grok 图片 API Key 生成配图时，才由对应模型服务商按实际调用计费。'],
      ['每天和每月的 AI 额度是多少？', '试用与 Pro 均包含每天 100 次 AI 文本请求、每月 20 张 Grok 智能配图额度，按北京时间每日零点自动重置。Pro 通行证支持在最多 3 个 Chrome 浏览器配置文件间共享额度。保存草稿、本地体检与原生排期均不消耗 AI 次数。'],
      ['买断通行证如何计费与申请退款？', '月卡、季卡、年卡均为单次付清买断，从首次激活起按自然月计算（1 / 3 / 12 个月），到期不会自动续费。自购买之日起 7 个自然日内，发送订单号与结账邮箱至 xiatiantian0809@gmail.com 即可申请 100% 无理由全额退款（名义销售方：Waffo.com Limited）。'],
    ]
    : [
      ['Does XPilot work for regular free X accounts without X Premium?', 'Yes. Free X accounts get full access to the live in-feed velocity radar (ad-free), any creator’s 7-day and 30-day top original posts, 20-keyword monitoring, Option+P pre-flight checks, voice cloning, and native X batch scheduling. Only your own personal X Analytics & Creator Revenue Sharing metrics require X Premium on X’s side.'],
      ['What stays free after the 7-day trial or pass expires?', 'There is never an automatic charge. After expiry, you permanently keep offline Option+P 280-character/fold-line/link-penalty checks and top-3 trending previews (plus 90-day verified impression progress, today’s views, and 1-day follower trends for X Premium accounts).'],
      ['Are there extra AI model API fees?', 'No extra model API fees when using XPilot’s built-in X Grok integration on your signed-in X session for voice breakdowns, batch writing, polishing, and reply drafting. External provider fees apply only if you choose to plug in your own third-party API key (OpenAI, Claude, Gemini, DeepSeek) or your own Grok image generation API key.'],
      ['What are the daily and monthly AI limits?', '100 AI text requests per day and 20 Grok image generations per month, resetting at midnight Beijing time. Pro passes share these limits across up to 3 Chrome profiles. Local pre-flight checks, saving drafts, and native scheduling are unlimited and free.'],
      ['How do billing and the 7-day refund guarantee work?', 'Each pass is a one-time payment lasting 1, 3, or 12 calendar months from first activation — no recurring subscription. Email your order ID and checkout email to xiatiantian0809@gmail.com within 7 calendar days of purchase for a full refund (Merchant of Record: Waffo.com Limited).'],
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
    scripts: ['/features.js', '/app.js', '/auth.js'],
  });

  return `${head}
<body class="pricing-page">
${S.renderHeader({ lang, basePath: '/pricing/', campaign: isZh ? 'pricing_nav_zh' : 'pricing_nav_en' })}
  <main>
    <section id="pricing" class="plans wrap">
      <div class="pricing-intro">
        <div class="kicker">XPILOT PRO · ${isZh ? '价格方案' : 'PRICING'}</div>
        <h1>${isZh ? '先试用，再选期限。' : 'Try it first. Pick a pass.'}</h1>
        <p>${isZh
          ? '安装即可免费试用全部功能 7 天，无需注册或绑卡。普通 X 账号和蓝 V 均可使用。'
          : 'Try every feature free for 7 days on install — no sign-up or card required, works with free X accounts &amp; X Premium creators.'}</p>
        <a class="btn primary trial" href="${S.esc(S.cwsUrl(isZh ? 'pricing_trial_zh' : 'pricing_trial_en'))}"><span>${isZh ? '免费试用 · 添加至 Chrome' : 'Free Trial · Add to Chrome'}</span> ↗</a>
      </div>
      <div class="pricing-offers">
        <section aria-labelledby="rate-title" class="rates">
          <h2 id="rate-title">${isZh ? 'Pro 通行证' : 'One-time Pro passes'}</h2>
          <p class="rates-sub">${isZh
            ? '按所选时长一次付清 · 绝不自动续费 · 内置 X Grok 免额外模型费 · 支持支付宝 / 微信支付 / 国际银行卡'
            : 'Pay once per pass · Never auto-renews · Built-in X Grok at $0 extra model fee · Card, Apple Pay, Alipay &amp; WeChat Pay'}</p>
          <div class="tiers">
            <article>
              <h3>${isZh ? '月度通行证' : 'Monthly Pass'}</h3>
              <div class="cost"><b>${isZh ? '¥29.90' : '$4.49'}</b></div>
              <p class="tier-note">${isZh ? '1 个自然月 · 最多 3 个配置共享' : '1 calendar month · Up to 3 Chrome profiles'}</p>
              <a class="btn ghost tier-btn" data-plan="month" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('month', cur))}"><span>${isZh ? '购买月卡' : 'Buy Monthly'}</span> ↗</a>
            </article>
            <article class="tier-featured">
              <h3>${isZh ? '季度通行证（推荐）' : 'Quarterly Pass (Popular)'}</h3>
              <div class="cost"><b>${isZh ? '¥84.50' : '$12.49'}</b></div>
              <p class="tier-note">${isZh ? '3 个自然月 · 折合 ¥28.1/月（省 6%）' : '3 calendar months · $4.16/mo (Save 6%)'}</p>
              <a class="btn primary tier-btn" data-plan="quarter" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('quarter', cur))}"><span>${isZh ? '购买季卡' : 'Buy Quarterly'}</span> ↗</a>
            </article>
            <article>
              <h3>${isZh ? '年度通行证（超值）' : 'Yearly Pass (Best Value)'}</h3>
              <div class="cost"><b>${isZh ? '¥299' : '$44.90'}</b></div>
              <p class="tier-note">${isZh ? '12 个自然月 · 折合 ¥24.9/月（省 17%）' : '12 calendar months · $3.74/mo (Save 17%)'}</p>
              <a class="btn ghost tier-btn" data-plan="year" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('year', cur))}"><span>${isZh ? '购买年卡' : 'Buy Yearly'}</span> ↗</a>
            </article>
          </div>
        </section>
        <div class="fine">
          <a href="${pfx}/refund.html">${isZh ? '7 天无理由全额退款政策' : '7-day full refund policy'}</a> · <a href="${pfx}/terms.html">${isZh ? '服务与计费条款' : 'Terms &amp; billing'}</a>
        </div>
      </div>
      <div class="included">
        <h2>${isZh ? '通行证包含哪些功能？' : 'What’s included?'}</h2>
        <div class="benefits"></div>
        <p id="feature-detail" class="benefit-detail" aria-live="polite" hidden></p>
      </div>
    </section>

    <section class="wrap" id="faq">
      <h2><span>${isZh ? '定价与计费常见问题' : 'Pricing &amp; Billing FAQ'}</span></h2>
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
function policyLayout(body, isZh) {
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
${article}
    </article>
  </main>`;
}

function renderPrivacyPage(lang) {
  const isZh = lang === 'zh';
  const title = isZh ? '隐私政策 | XPilot' : 'Privacy Policy | XPilot';
  const description = isZh
    ? 'XPilot Chrome 浏览器扩展与 xpilot.one 官方网站隐私政策：本地优先架构、零密码/Cookie 收集与数据最小化承诺。'
    : 'Privacy Policy for the XPilot Chrome extension and xpilot.one website: local-first storage, zero credential collection, and Chrome Web Store Limited Use compliance.';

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
      <p class="prose-meta">最后更新：2026 年 12 月 23 日 | 适用于 XPilot Chrome 扩展与 xpilot.one</p>

      <h2>1. 本地优先原则</h2>
      <p>XPilot 是一款本地优先（Local-First）架构的 Chrome 浏览器扩展。我们不部署用户浏览行为追踪服务器，不接入第三方广告追踪代码，绝不收集、读取或上传你的 X 账号密码或会话 Cookie。</p>

      <h2>2. XPilot 在本机处理的数据范围</h2>
      <ul>
        <li>7 天试用期限与试用额度计数保存在当前 Chrome 配置文件中；通过插件清空本地创作缓存时会保留试用与会员绑定记录。</li>
        <li>你在当前浏览器会话中访问 X 时可见的统计与公开帖子信息（每日曝光、认证曝光、涨粉变化、帖子互动指标与创作者收益概览），默认仅保存在你本机的 <code>chrome.storage.local</code> 中。</li>
        <li>你的偏好设置、保存的对标博主名单、写作分身风格卡、免回复黑名单、草稿箱与历史分析记录均保存在你的本地设备上。</li>
        <li><code>Option+P</code> 发帖前体检评分、网站在线工具（爆款搜索生成器、280 字数体检器、收益计算器）与本地增长遥测 100% 在浏览器离线计算，不发起任何内容上传请求。</li>
      </ul>

      <h2>3. 可选的离机网络请求</h2>
      <ul>
        <li><strong>公开热榜读取</strong>：扩展后台使用不携带任何凭据（<code>credentials: 'omit'</code>）的只读请求拉取 <code>xbangdan.com</code> 公开榜单页面，不发送任何 X 账号信息、草稿或 Cookie。</li>
        <li><strong>Chrome 跨设备同步</strong>：仅当你主动点击「备份到 Chrome」时，对标库、风格卡与黑名单才会通过你本人登录的 Google Chrome Sync 存储同步到你的其他设备。</li>
        <li><strong>AI 生成请求</strong>：当你触发写稿、拆解、润色、巡检拟稿或配图时，相关提示词与必要上下文会直接发往你所选的模型通道（内置 X Grok 或你自备 API Key 的模型服务商）。</li>
        <li><strong>会员与额度核验</strong>：试用与 Pro 激活及额度校验会向 <code>api.xpilot.one</code> 发送设备随机凭证与额度计数事件（计数无需上传推文草稿正文）。</li>
        <li><strong>可选本地 CLI 桥接</strong>：仅当你主动开启并在本机启动桥接服务时，统计快照才会发往你本机的 <code>127.0.0.1</code> / <code>localhost</code>，数据不会离开你的电脑。</li>
        <li><strong>官网聚合访问统计</strong>：<code>xpilot.one</code> 官网页面使用 Google Analytics 4 统计匿名聚合访问量与 Chrome 商店跳转点击，用于优化教程与免费工具体验；你的搜索词、推文草稿及 Chrome 扩展本地数据绝不发往统计服务。</li>
      </ul>

      <h2>4. 支付数据处理</h2>
      <p>当你在 xpilot.one 购买 XPilot Pro 通行证时，支付收银台由名义销售方 Waffo.com Limited（Waffo Pancake）托管。我们不会接触或存储你的银行卡号或支付账户密码，仅接收用于发放激活授权与售后支持的订单确认号、套餐档位与结账联系邮箱。</p>

      <h2>5. 数据不共享承诺（Chrome Web Store Limited Use）</h2>
      <p>我们严格遵守 Chrome 应用商店用户数据政策（包括 Limited Use 限制使用要求）：绝不向任何第三方出售、出租或转让用户数据，绝不用于广告定向、数据经纪或信用评估。</p>

      <h2>6. 数据保留与删除</h2>
      <p>你可随时在扩展设置中一键清空本机缓存数据，或在会员中心解绑设备。如需删除服务端会员账户记录，请发送邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>。</p>

      <h2>7. 联系方式</h2>
      <p>如对本隐私政策有任何疑问，请发送邮件至 <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>。</p>`
    : `      <h1>Privacy Policy</h1>
      <p class="prose-meta">Last updated: December 23, 2026 | Applies to XPilot Chrome Extension and xpilot.one</p>

      <h2>1. Local-First Principle</h2>
      <p>XPilot is engineered as a local-first Chrome extension. We do not run third-party advertising trackers, and we never collect, read, or transmit your X password or session cookies to our servers.</p>

      <h2>2. Data Processed Locally on Your Device</h2>
      <ul>
        <li>Trial dates and local trial usage counters are stored in your Chrome profile. Clearing creator data inside the extension preserves trial and membership records.</li>
        <li>X metrics and public post metadata visible in your active browser session (impressions, verified impressions, follower deltas, engagement metrics, and payout summaries) are stored locally in your browser via <code>chrome.storage.local</code>.</li>
        <li>User preferences, saved benchmark creator handles, writing voice style cards, reply blacklists, drafts, and analysis history stay locally on your device.</li>
        <li><code>Option+P</code> Pre-Flight draft scoring, the free web tools on xpilot.one, and local growth telemetry run 100% offline in your browser with zero content uploads.</li>
      </ul>

      <h2>3. Optional Off-Device Network Requests</h2>
      <ul>
        <li><strong>Public Trend Rankings</strong>: Public ranking lists from <code>xbangdan.com</code> are fetched strictly with <code>credentials: 'omit'</code> — no cookies, X account details, keywords, or drafts are sent.</li>
        <li><strong>Chrome Cross-Device Sync</strong>: Only when you explicitly click Backup to Chrome, your watchlists, style cards, and blacklists are synced via your own signed-in Google Chrome Sync storage.</li>
        <li><strong>AI Requests</strong>: When you run AI writing, voice analysis, polishing, reply drafting, or image generation, prompts and relevant context are sent directly to your selected provider (built-in X Grok or your configured BYOK endpoint).</li>
        <li><strong>Membership &amp; Quota Verification</strong>: Trial/Pro status and quota checks send random device credentials and quota events to <code>api.xpilot.one</code> without requiring your draft text.</li>
        <li><strong>Optional Local CLI Bridge</strong>: Only when you explicitly enable the bridge and run the local server on your computer, snapshots are sent strictly to <code>127.0.0.1</code> or <code>localhost</code> on your own machine.</li>
        <li><strong>Website Aggregate Analytics</strong>: Public pages on <code>xpilot.one</code> use Google Analytics 4 to measure aggregate visits and Chrome Web Store install-link clicks. Your free-tool inputs, post drafts, and Chrome extension data are never sent to analytics.</li>
      </ul>

      <h2>4. Payment Processing</h2>
      <p>When you purchase an XPilot Pro pass on xpilot.one, checkout is hosted by our Merchant of Record, Waffo.com Limited (Waffo Pancake). We never receive or store your credit card numbers or payment credentials — only your order confirmation ID, pass tier, and checkout email needed to deliver your license and support.</p>

      <h2>5. Chrome Web Store Limited Use Compliance</h2>
      <p>We strictly comply with the Chrome Web Store User Data Policy, including the Limited Use requirements: we never sell, rent, or transfer user data to third parties for advertising, data brokering, or creditworthiness evaluation.</p>

      <h2>6. Data Retention and Deletion</h2>
      <p>You can clear local extension data anytime in XPilot Settings or unbind devices in your Account page. To request deletion of server-side membership records, contact <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>.</p>

      <h2>7. Contact</h2>
      <p>Questions about this Privacy Policy may be sent to <a href="mailto:xiatiantian0809@gmail.com">xiatiantian0809@gmail.com</a>.</p>`;

  return `${head}
<body class="legal">
${S.renderHeader({ lang, basePath: '/privacy.html', campaign: isZh ? 'privacy_nav_zh' : 'privacy_nav_en' })}
${policyLayout(bodyHtml, isZh)}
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
      <p>首次安装使用 XPilot 起自动享连续 168 小时（7 天）全功能免费试用，无需绑卡，到期绝不自动扣款。试用或 Pro 到期落入免费基础层后，仍保留 <code>Option+P</code> 本地 280 字数/折叠线/外链降权体检、非蓝 V 热榜前 3 条公开预览，以及蓝 V 账号 90 天认证曝光进度、认证粉丝进度、今日实时曝光与 1 天涨粉概览。</p>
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
${policyLayout(bodyHtml, isZh)}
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
${policyLayout(bodyHtml, isZh)}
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
    description: '你访问的页面不存在或已移动。返回 XPilot 首页或直接使用免费在线 X 运营工具。',
    noindex: true,
    scripts: ['/app.js'],
  });

  return `${head}
<body class="seo-page not-found">
  <header id="site-header">
    <div class="wrap bar">
      <a class="brand" href="/">${S.logo}XPilot</a>
      <nav id="nav" aria-label="404 navigation">
        <a href="/">中文首页</a>
        <a href="/en/">English Home</a>
        <a href="/features/x-trend-finder/">热点挖掘</a>
        <a href="/tools/x-search-builder/">免费工具</a>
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
        <h1>页面未找到<span lang="en">Page not found</span></h1>
        <p>你可以返回首页，或继续使用下方的免费工具。</p>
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
