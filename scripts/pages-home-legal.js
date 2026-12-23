'use strict';

const S = require('./seo-shared');

function renderHomePage(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const cur = isZh ? 'CNY' : 'USD';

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
        '不会。XPilot 把耗时 90% 的选题监控、分身写稿和评论拟稿全部在后台自动化完成；最终写入 X 官方原生排期队列、批量发送回复或点赞均必须由你本人点击确认才触发，并内置拟人安全间隔与无需第三方 OAuth 授权的本地架构保护账号安全。',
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
        'Never. XPilot automates 90% of the heavy lifting in the background — spotting surging threads, drafting in your writing voice, and preparing reply queues — while final native X scheduling, batch replies, and likes only execute after your explicit click at human-paced intervals.',
      ],
      [
        'Which AI models work with XPilot, and does built-in X Grok cost extra API fees?',
        'Out of the box, XPilot works directly with built-in X Grok on your signed-in X session with zero API key setup and $0 extra model API fees. You can also bring your own API key for OpenAI, Claude, Gemini, DeepSeek, or OpenRouter in Settings (AI image generation requires your own Grok image API key, billed directly by your provider).',
      ],
      [
        'Are the daily AI limits enough for daily posting and outreach?',
        'Plenty for active operators: 100 AI text requests every day (a single batch run can draft multiple posts) plus 20 image generations per month, resetting daily at midnight Beijing time and shared across up to 3 Chrome profiles on Pro.',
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
    scripts: ['/app.js', '/auth.js'],
  });

  // Hero Tabs & Panels tailored per market:
  // - zh-CN: First tab is `boards` (6+1 实时热点榜 using ready-made /assets/boards-zh.webp, sidebar layout)
  // - en: First tab is `viral` (In-Feed Velocity Radar using /assets/viral-en.webp, wide layout — 100% cross-language!)
  const heroInitialLayout = isZh ? 'sidebar' : 'wide';
  const heroTabsHtml = isZh
    ? `              <button type="button" role="tab" id="ht-boards" data-select="boards" data-wide="false" aria-selected="true" aria-pressed="true">
                <span>🔥 免蓝V 24h热榜</span>
              </button>
              <button type="button" role="tab" id="ht-batch" data-select="batch" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>分身批量写稿排期</span>
              </button>
              <button type="button" role="tab" id="ht-creator" data-select="creator" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>博主 7 天爆款透视</span>
              </button>
              <button type="button" role="tab" id="ht-outreach" data-select="outreach" data-wide="true" aria-selected="false" aria-pressed="false">
                <span>20 词监控与截流</span>
              </button>
              <button type="button" role="tab" id="ht-dashboard" data-select="dashboard" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>涨粉收益看板</span>
              </button>`
    : `              <button type="button" role="tab" id="ht-viral" data-select="viral" data-wide="true" aria-selected="true" aria-pressed="true">
                <span>🔥 Live Velocity Radar</span>
              </button>
              <button type="button" role="tab" id="ht-creator" data-select="creator" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>Creator 7d Top Posts</span>
              </button>
              <button type="button" role="tab" id="ht-batch" data-select="batch" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>Batch Voice Schedule</span>
              </button>
              <button type="button" role="tab" id="ht-outreach" data-select="outreach" data-wide="true" aria-selected="false" aria-pressed="false">
                <span>20-Keyword Outreach</span>
              </button>
              <button type="button" role="tab" id="ht-dashboard" data-select="dashboard" data-wide="false" aria-selected="false" aria-pressed="false">
                <span>Growth &amp; Payouts</span>
              </button>`;

  const heroPanelsHtml = isZh
    ? `              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-boards" data-panel="boards">
                <button type="button" class="shot" aria-label="放大查看 24h 实时热点榜">${S.shotImgHtml('boards', 'zh', '免蓝 V 在 X 右侧栏直刷 6+1 实时热点榜、上升最快与低粉爆款', { lcp: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-batch" data-panel="batch" hidden>
                <button type="button" class="shot" aria-label="放大查看分身批量写稿排期">${S.shotImgHtml('batch', 'zh', 'AI 分身跨榜选题、批量写稿并排入 X 24 小时原生定时队列', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-creator" data-panel="creator" hidden>
                <button type="button" class="shot" aria-label="放大查看博主 7 天爆款透视">${S.shotImgHtml('creator', 'zh', '一键透视任意博主近 7 天高曝光原创代表作并克隆写作分身', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-outreach" data-panel="outreach" hidden>
                <button type="button" class="shot" aria-label="放大查看 20 关键词监控截流">${S.shotImgHtml('outreach', 'zh', '24 小时监控最多 20 个赛道关键词并按安全间隔批量回复', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-dashboard" data-panel="dashboard" hidden>
                <button type="button" class="shot" aria-label="放大查看涨粉收益看板">${S.shotImgHtml('dashboard', 'zh', '实时追踪曝光增速、蓝 V 500 万门槛进度与创作者收益预估', { hiddenAboveFold: true })}</button>
              </div>`
    : `              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-viral" data-panel="viral">
                <button type="button" class="shot" aria-label="Enlarge Live Feed Velocity Radar">${S.shotImgHtml('viral', 'en', 'Spot high-velocity breakout posts right in your X timeline with promoted ads hidden', { lcp: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-creator" data-panel="creator" hidden>
                <button type="button" class="shot" aria-label="Enlarge Creator 7-Day Top Posts">${S.shotImgHtml('creator', 'en', 'Inspect any X creator’s 7-day top original posts and clone their writing persona', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-batch" data-panel="batch" hidden>
                <button type="button" class="shot" aria-label="Enlarge Batch Voice Schedule">${S.shotImgHtml('batch', 'en', 'Batch-generate original drafts in your chosen persona and slot into X native schedule', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-outreach" data-panel="outreach" hidden>
                <button type="button" class="shot" aria-label="Enlarge 20-Keyword Outreach">${S.shotImgHtml('outreach', 'en', 'Monitor up to 20 niche keywords and send context-aware replies in paced batches', { hiddenAboveFold: true })}</button>
              </div>
              <div class="demo-panel" role="tabpanel" aria-labelledby="ht-dashboard" data-panel="dashboard" hidden>
                <button type="button" class="shot" aria-label="Enlarge Growth & Payouts Dashboard">${S.shotImgHtml('dashboard', 'en', 'Track daily verified views, 5M impressions progress, and biweekly payout estimates', { hiddenAboveFold: true })}</button>
              </div>`;

  return `${head}
<body class="home">
${S.renderHeader({ lang, basePath: '/', campaign: isZh ? 'home_nav_zh' : 'home_nav_en', isHome: true })}

  <main>
    <!-- HERO: DUAL-AUDIENCE POSITIONING (NON-BLUE TREND FINDER + CREATOR AI AUTOPILOT) -->
    <section class="hero" aria-labelledby="headline">
      <div class="hero-ambient" aria-hidden="true"></div>
      <div class="wrap hero-intro">
        <div class="hero-audience-pills">
          <span class="aud-pill emerald">${isZh ? '✓ 普通免费 X 账号：免蓝 V 刷热榜 · 看流速 · 扒博主 7 天爆款' : '✓ Free X Accounts: Live Feed Velocity · Any Creator’s 7d Top Posts'}</span>
          <span class="aud-pill">${isZh ? '✦ 创作者进阶：写作分身批量排期 · 20 词巡检 · 收益看板' : '✦ Creators: Voice Cloning · Native Batch Schedule · Payout Analytics'}</span>
        </div>
        <h1 id="headline">
          <span class="hl-line">${isZh ? '免蓝 V 实时挖掘 X 爆款热点' : 'Spot Viral X Trends &amp; Creator Top Posts'}</span>
          <span class="hl-line hl-accent">${isZh ? 'AI 全自动运营你的推特增长' : 'Put Your X (Twitter) Growth on AI Autopilot'}</span>
        </h1>
        <p class="hero-sub">${isZh
          ? '原生嵌入 X (Twitter) 右侧栏：实时聚合 6+1 热点榜与信息流每小时流速标（自动去广告），一键透视任意博主近 7/30 天代表作并监控 20 个赛道关键词；更支持克隆爆款写作分身、批量写稿写入 X 原生排期。'
          : 'Built right into your X (Twitter) sidebar: track live views-per-hour velocity in an ad-free feed, inspect any creator’s 7/30-day top original posts (Twemex alternative), monitor 20 keywords, and batch-schedule posts in your writing voice.'}</p>
        <div class="hero-cta-row">
          <a class="btn primary hero-cta" href="${S.esc(S.cwsUrl(isZh ? 'home_hero_zh' : 'home_hero_en'))}">
            <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#34a853"/><path fill="#ea4335" d="M3 8.5A15 15 0 0 1 29 8.5H16L10 20Z"/><path fill="#fbbc04" d="M29 8.5A15 15 0 0 1 16 31l6.5-11.3L16 8.5Z"/><circle cx="16" cy="16" r="6.8" fill="#4285f4" stroke="white" stroke-width="2"/></svg>
            <span>${isZh ? '免费试用 · 添加至 Chrome' : 'Free Trial · Add to Chrome'}</span>
          </a>
          <span class="hero-trust">${isZh
            ? '普通免费 X 账号与蓝 V 创作者皆可用 · 免费试用 7 天（免注册免绑卡 · 到期不自动扣费）'
            : 'Works with free X accounts &amp; X Premium creators · 7-day free trial (no sign-up or card · zero auto-charge)'}</span>
        </div>
      </div>

      <!-- REALISTIC X.COM BROWSER WINDOW + DOCKED XPILOT EXTENSION -->
      <div class="wrap hero-stage-wrap" data-deck id="hero-deck" data-layout="${heroInitialLayout}">
        <div class="x-browser">
          <div class="xb-chrome">
            <div class="xb-dots" aria-hidden="true"><i></i><i></i><i></i></div>
            <div class="xb-url" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>
              <span>x.com/home</span>
            </div>
            <div class="xb-tabs" role="tablist" aria-label="${isZh ? '首屏实机功能演示' : 'Live X sidebar scenarios'}">
${heroTabsHtml}
            </div>
            <div class="xb-actions">
              <button class="film-switch" type="button" aria-label="${isZh ? '暂停演示' : 'Pause demo'}"></button>
              <button type="button" class="xb-reel-btn" id="play-all" aria-haspopup="dialog">
                <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                <span>${isZh ? '8 步全景演示' : 'All 8 demos'}</span>
              </button>
            </div>
          </div>

          <div class="xb-viewport">
            <!-- Left Simulated X Host Context -->
            <div class="x-host-col" aria-hidden="true">
              <div class="xh-topbar">
                <strong>${isZh ? '为你推荐' : 'For you'}</strong>
                <span>${isZh ? '正在关注' : 'Following'}</span>
                <span class="xh-radar-on">${isZh ? '✦ 免蓝 V 流速雷达已开启 · 已自动过滤推广广告' : '✦ Live Velocity Radar On · Promoted Ads Hidden'}</span>
              </div>

              <div class="xh-post is-picked">
                <div class="xh-ava a1">AK</div>
                <div class="xh-main">
                  <div class="xh-meta">
                    <b>Andrej Karpathy</b>
                    <span>@karpathy · 2h</span>
                    <em class="xh-vel">${isZh ? '21.9万/时 · 飙升热帖' : '219K/hr · Surging'}</em>
                  </div>
                  <p>${isZh
                    ? '新一代 AI Agent 工作流正在把「手动拼提示词」变成后台持续运转的自动化流水线，单人团队的内容与研发产能被放大了 10 倍。'
                    : 'Autonomous AI agent workflows are replacing manual prompt tinkering with background pipelines, multiplying solo builder output 10x.'}</p>
                  <div class="xh-bar">
                    <span class="xh-check">${isZh ? '✓ 实时流速标命中 · 可一键看该博主 7 天代表作或借势改写' : '✓ Velocity spike detected · Inspect 7d top posts or draft a take'}</span>
                  </div>
                </div>
              </div>

              <div class="xh-post">
                <div class="xh-ava a2">SL</div>
                <div class="xh-main">
                  <div class="xh-meta">
                    <b>levelsio</b>
                    <span>@levelsio · 4h</span>
                    <em class="xh-vel soft">${isZh ? '8.4万/时 · 高转粉代表作' : '84K/hr · High conversion'}</em>
                  </div>
                  <p>${isZh
                    ? '保持每天在黄金活跃时段稳定输出真实观点、第一时间切入同赛道正在起飞的热门讨论，依然是 X 自然涨粉最快的方式。'
                    : 'Shipping authentic takes during peak hours and joining rising niche threads early remains the fastest organic growth loop on X.'}</p>
                  <div class="xh-bar">
                    <span class="xh-check muted">${isZh ? '✦ 已匹配 24h 关键词监控队列 · 回复草稿就绪' : '✦ Matched 24h keyword monitor · Reply draft ready'}</span>
                  </div>
                </div>
              </div>

              <div class="xh-float-grid">
                <div class="xh-float-card">
                  <div class="xhf-icon">
                    <svg class="line-icon" viewBox="0 0 24 24"><path d="M12 3l2.3 5.5L20 10.8l-5.7 2.3L12 18.6l-2.3-5.5L4 10.8l5.7-2.3Z"/></svg>
                  </div>
                  <div>
                    <strong>${isZh ? '任意博主 7/30 天爆款一键透视' : 'Any Creator’s 7/30d Top Posts'}</strong>
                    <span>${isZh ? '跳过转推水帖 · 附带属地与改名次数核验' : 'Twemex replacement · Region & rename check'}</span>
                  </div>
                </div>
                <div class="xh-float-card">
                  <div class="xhf-icon emerald">
                    <svg class="line-icon" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>
                  </div>
                  <div>
                    <strong>${isZh ? '24h 监控 20 个赛道关键词' : '24h Monitor Across 20 Keywords'}</strong>
                    <span>${isZh ? '过滤广告转推 · 第一时间捕捉新热点' : 'Noise filtered · Catch rising threads early'}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Docked XPilot Live Extension Panel -->
            <div class="x-ext-col">
${heroPanelsHtml}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 2: AI CONTENT GENERATION PIPELINE -->
    <section id="engine" class="engine-sec">
      <div class="wrap engine-grid" id="studio" data-deck>
        <div class="engine-copy">
          <h2>${isZh ? '从全网抓热点、扒大 V 代表作到整日排期，一套引擎全跑通' : 'From Spotting Breakout Posts to a Full Day of Native Scheduled Content'}</h2>
          <p class="sec-intro">${isZh
            ? '无论你是找行业情报选题，还是持续日更打造个人 IP：XPilot 替你盯住高增速话题，并用克隆好的写作分身并行生成零 AI 味的原创推文。'
            : 'Whether you research niche trends or publish daily: XPilot surfaces what is gaining velocity right now and drafts authentic posts in your chosen voice.'}</p>

          <div class="flow-cards" role="tablist" aria-label="${isZh ? '热点透视与分身写稿流程' : 'Trend discovery & AI writing workflow'}">
            <button type="button" role="tab" id="et-creator" data-select="creator" aria-selected="true" aria-pressed="true">
              <span class="fc-title">${isZh ? '透视任意博主近 7/30 天爆款代表作 & 克隆文风（Twemex 平替）' : 'Inspect Any Creator’s 7/30-Day Top Posts & Clone Their Voice'}</span>
              <span class="fc-desc">${isZh
                ? '打开任意 X 博主主页或榜单，一键提取其近 7/30 天最高曝光原创帖（自动剔除转推与碎回复），核验注册属地与改名记录，并可沉淀为可复用的写作分身。'
                : 'Open any X profile to surface their highest-performing original posts from the last 7 or 30 days, check account region/rename history, and save reusable style cards.'}</span>
            </button>

            <button type="button" role="tab" id="et-batch" data-select="batch" aria-selected="false" aria-pressed="false">
              <span class="fc-title">${isZh ? '勾选高潜热点话题，后台并行写稿写入 X 原生排期' : 'Batch-Generate Drafts & Slot Directly into X Native Scheduler'}</span>
              <span class="fc-desc">${isZh
                ? '内置 X Grok 免配 Key 零额外模型费（亦支持自备 OpenAI / Claude / DeepSeek Key），一次勾选多条潜力话题异步写稿，双滑块均匀排入 X 官方定时发布队列。'
                : 'Works out of the box with built-in X Grok ($0 extra model fee) or your own API key. Batch-draft up to 10 posts and queue them into X’s native scheduler.'}</span>
            </button>

            <button type="button" role="tab" id="et-thread" data-select="thread" aria-selected="false" aria-pressed="false">
              <span class="fc-title">${isZh ? '主帖评论区批量拟稿，拉满二次曝光权重' : 'Contextual Thread Reply Drafting in One Batch'}</span>
              <span class="fc-desc">${isZh
                ? '发帖后打开详情页，自动结合主帖语境为每条未回读者留言生成自然回复草稿，你审阅确认后一键按安全间隔发送。'
                : 'Open any of your own posts to draft context-aware replies for every unanswered reader comment, keeping conversation momentum high.'}</span>
            </button>

            <button type="button" role="tab" id="et-likes" data-select="likes" aria-selected="false" aria-pressed="false">
              <span class="fc-title">${isZh ? '智能过滤已赞与黑名单，拟人间隔回赞读者' : 'Smart-Filtered Batch Liking at Human Intervals'}</span>
              <span class="fc-desc">${isZh
                ? '自动跳过本人留言、已点过赞的评论与免打扰账号，按安全随机间隔一键回赞互动，遇限流自动熔断暂停。'
                : 'Automatically skip self-replies, prior likes, and excluded handles while warming up your comment section at safe jittered intervals.'}</span>
            </button>
          </div>
        </div>

        <div class="engine-showcase">
          <div class="es-aura" aria-hidden="true"></div>
          <div class="es-backcard" aria-hidden="true">
            <div class="es-bc-head">
              <span>𝕏</span>
              <strong>${isZh ? '实时高流速选题池' : 'Live High-Velocity Signals'}</strong>
            </div>
            <div class="es-bc-row"><i>✓</i><span>${isZh ? '上升最快 · AI Agent 自动化开发范式' : 'Surging · Autonomous AI coding workflows'}</span><em>+401%</em></div>
            <div class="es-bc-row"><i>✓</i><span>${isZh ? '低粉爆款 · 一人公司 SaaS 冷启动复盘' : 'Breakout · Solo SaaS launch playbook'}</span><em>+265%</em></div>
            <div class="es-bc-row"><i>✓</i><span>${isZh ? '高转粉帖 · 外链移至首评曝光暴涨实验' : 'High-Convert · Link-in-reply reach experiment'}</span><em>+188%</em></div>
          </div>

          <div class="es-front">
            <div class="demo-panel" role="tabpanel" aria-labelledby="et-creator" data-panel="creator">
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('creator', lang, isZh ? '一键透视博主近 7 天爆款并克隆写作分身' : 'Inspect creator 7-day top posts & clone voice')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="et-batch" data-panel="batch" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('batch', lang, isZh ? '跨榜勾选热帖，后台并行批量写稿排期' : 'Batch-generate drafts and schedule natively on X')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="et-thread" data-panel="thread" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('thread', lang, isZh ? '主帖评论区批量拟稿回复' : 'Contextual thread batch replies')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="et-likes" data-panel="likes" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('likes', lang, isZh ? '智能过滤批量回赞评论' : 'Smart-filtered batch likes')}</button>
            </div>
          </div>

          <div class="es-toolbar">
            <span>${isZh ? '点击卡片可全屏放大细节' : 'Click card to inspect full size'}</span>
            <button class="film-switch" type="button" aria-label="${isZh ? '暂停演示' : 'Pause demo'}"></button>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 3: 24/7 KEYWORD & VELOCITY RADAR -->
    <section id="autopilot" class="patrol-sec">
      <div class="wrap" data-deck>
        <div class="patrol-head">
          <h2>${isZh ? '信息流实时流速雷达 + 20 关键词监控，不错过任何破圈热点' : 'In-Feed Hourly Velocity Radar &amp; 20-Keyword Monitor'}</h2>
          <p class="sec-intro">${isZh
            ? '无需高价 API 或蓝 V 权限：刷 X 时间线自动标注每小时曝光增速并隐藏推广广告，后台定时扫描最多 20 个赛道关键词新帖。'
            : 'No expensive X API or Premium tier required: see live views-per-hour momentum right in your feed, hide promoted ads, and track 20 niche keywords.'}</p>
        </div>

        <div class="patrol-window">
          <div class="pw-bar">
            <div class="xb-dots" aria-hidden="true"><i></i><i></i><i></i></div>
            <div class="pw-tabs" role="tablist" aria-label="${isZh ? '流速雷达与自动巡检实录' : 'Velocity radar & keyword patrol demos'}">
              <button type="button" role="tab" id="pt-viral" data-select="viral" aria-selected="true" aria-pressed="true">
                <span>${isZh ? '信息流实时流速标' : 'In-Feed Velocity Radar'}</span>
              </button>
              <button type="button" role="tab" id="pt-keyword" data-select="keyword" aria-selected="false" aria-pressed="false">
                <span>${isZh ? '20 关键词精准监控' : '20-Keyword Monitor'}</span>
              </button>
              <button type="button" role="tab" id="pt-outreach" data-select="outreach" aria-selected="false" aria-pressed="false">
                <span>${isZh ? '一键批量外发回复' : 'Batch Reply Outreach'}</span>
              </button>
              <button type="button" role="tab" id="pt-inbox" data-select="inbox" aria-selected="false" aria-pressed="false">
                <span>${isZh ? '未回评论自动汇总' : 'Unanswered Inbox'}</span>
              </button>
            </div>
            <button class="film-switch" type="button" aria-label="${isZh ? '暂停演示' : 'Pause demo'}"></button>
          </div>

          <div class="pw-stage">
            <div class="demo-panel" role="tabpanel" aria-labelledby="pt-viral" data-panel="viral">
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('viral', lang, isZh ? '刷 X 首页自动亮起每小时高流速热度徽章并隐藏推广广告' : 'Live hourly velocity badges light up surging posts in an ad-free X feed')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="pt-keyword" data-panel="keyword" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('keyword', lang, isZh ? '监控最多 20 个赛道关键词，过滤转推广告并自动拟稿' : 'Track up to 20 niche keywords with retweets & ads filtered out')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="pt-outreach" data-panel="outreach" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('outreach', lang, isZh ? '勾选 AI 拟好的关键词回复草稿，按自然间隔依次发出' : 'Approve AI keyword reply drafts and send in paced batches')}</button>
            </div>
            <div class="demo-panel" role="tabpanel" aria-labelledby="pt-inbox" data-panel="inbox" hidden>
              <button type="button" class="shot" aria-label="${isZh ? '放大查看演示' : 'Enlarge demo'}">${S.shotImgHtml('inbox', lang, isZh ? '自动汇总近 24 小时所有未回复读者留言并对照原帖拟稿' : 'Collect unanswered reader comments from the last 24h with ready replies')}</button>
            </div>
          </div>

          <div class="pw-caption">
            <p data-description="viral"><span>${isZh
              ? '刷时间线时自动计算每条推文的每小时曝光增速，飙升苗头帖直接亮起热度标并自动屏蔽推广广告；悬停看互动率，点一下立即搜同类热帖或借势改写。'
              : 'Live views-per-hour badges highlight breakout posts while they are still climbing and hide promoted ads; hover for engagement metrics or click once to find similar viral posts.'}</span></p>
            <p data-description="keyword" hidden><span>${isZh
              ? '设置最多 20 个赛道关键词或竞品词，自动剔除广告、转推与低质噪音，精准锁定过去 24 小时正在起飞的原创讨论。'
              : 'Monitor up to 20 niche keywords, competitor names, or hashtags across the last 24 hours with retweets and spam automatically removed.'}</span></p>
            <p data-description="outreach" hidden><span>${isZh
              ? '集中审阅为高潜热帖拟好的互动草稿，勾选认可的回复后按拟人安全间隔逐条送达，高频混脸熟抢占前排曝光。'
              : 'Review context-aware reply drafts in one clean queue, pick the conversations worth joining, and send at safe natural intervals.'}</span></p>
            <p data-description="inbox" hidden><span>${isZh
              ? '自动归集近 24 小时内你所有帖子下尚未回复的读者留言，结合主帖上下文生成得体答复，零遗漏维护核心粉丝。'
              : 'Gather unanswered comments across your posts from the past 24 hours, review tailored replies alongside original context, and reply in one batch.'}</span></p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 4: BENTO CAPABILITIES -->
    <section id="capabilities" class="bento-sec">
      <div class="wrap">
        <div class="bento-head">
          <h2>${isZh ? '打开 X 即拥有完整的热点情报与 AI 创作工作台' : 'A Complete Trend Intelligence &amp; AI Writing Studio Inside X'}</h2>
          <p class="sec-intro">${isZh
            ? '告别在十几个外部 SaaS 标签页之间来回复制粘贴，也无需把账号 OAuth 权限交给第三方后台。'
            : 'Stop paying $29–$49/mo for external dashboards or handing over third-party OAuth tokens. Everything runs natively inside X.'}</p>
        </div>

        <div class="bento-grid">
          <article class="bento-card span-7">
            <div class="bc-copy">
              <div class="bc-icon">
                <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z"/></svg>
              </div>
              <h3>${isZh ? '免蓝 V 跨榜热点雷达 & 任意博主爆款透视' : 'Ad-Free Velocity Radar &amp; Creator 7/30-Day Top Posts'}</h3>
              <p>${isZh
                ? '中文圈独享 6+1 实时热榜（现在最热、上升最快、低粉爆款、海外在火、长文榜、冠军博主），全球通用信息流流速标与任意账号近 7/30 天代表作 + 注册属地/改名次数核验。'
                : 'Spot surging posts right in your timeline, inspect any X profile’s 7-day or 30-day top original posts in one click, verify public account region & rename history, and clone top voices.'}</p>
            </div>
            <div class="bc-preview" aria-hidden="true">
              <div class="mini-voices">
                <div class="mv-row">
                  <span class="mv-ava v1">K</span>
                  <div class="mv-info"><b>@karpathy</b><span>${isZh ? '近 7 天代表作 · 极简硬核短句' : '7d Top Posts · Crisp technical hooks'}</span></div>
                  <em>${isZh ? '可透视' : 'Ready'}</em>
                </div>
                <div class="mv-row">
                  <span class="mv-ava v2">S</span>
                  <div class="mv-info"><b>@sama</b><span>${isZh ? '近 30 天高赞 · 宏大趋势判断' : '30d Top Posts · High-conviction brevity'}</span></div>
                  <em>${isZh ? '可透视' : 'Ready'}</em>
                </div>
                <div class="mv-row">
                  <span class="mv-ava v3">L</span>
                  <div class="mv-info"><b>@levelsio</b><span>${isZh ? '独立开发实录 · 高互动收尾' : 'Indie build logs · High-reply cadence'}</span></div>
                  <em>${isZh ? '可透视' : 'Ready'}</em>
                </div>
              </div>
            </div>
          </article>

          <article class="bento-card span-5">
            <div class="bc-copy">
              <div class="bc-icon">
                <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4Z"/></svg>
              </div>
              <h3>${isZh ? 'Option+P 0ms 本地降权体检、润色与拆串推' : 'Option+P 0ms Local Pre-Flight Audit &amp; Thread Splitter'}</h3>
              <p>${isZh
                ? '在任意 X 输入框按 Option+P 即刻检测 280 加权字数折叠线、外链降权风险与 AI 腔（试用到期后仍永久免费可用！），并支持三版润色或一键拆成 Thread。'
                : 'Press Option+P in any X box to check weighted 280-char fold cutoffs, outbound link penalties, and AI clichés offline (stays free forever!), plus 3-way voice polish & thread splitting.'}</p>
            </div>
            <div class="bc-preview" aria-hidden="true">
              <div class="mini-audit">
                <div class="ma-top">
                  <strong>${isZh ? '发帖前体检 · 96 分' : 'Pre-Flight Score · 96 / 100'}</strong>
                  <span>${isZh ? '✓ 零 AI 套话 · 零外链降权' : '✓ Zero AI clichés · Clean reach'}</span>
                </div>
                <div class="ma-bar"><i style="width:96%"></i></div>
                <div class="ma-modes">
                  <span class="on">${isZh ? '✦ 三版润色' : '✦ 3 Rewrites'}</span>
                  <span>${isZh ? '拆成 Thread' : 'Split Thread'}</span>
                  <span>${isZh ? '回复转主帖' : 'Reply → Post'}</span>
                </div>
              </div>
            </div>
          </article>

          <article class="bento-card span-4">
            <div class="bc-icon">
              <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4m8-4v4"/></svg>
            </div>
            <h3>${isZh ? '24h 可视化双滑块原生排期' : '24h Visual Slider &amp; Native X Scheduling'}</h3>
            <p>${isZh
              ? '自动回读 X 已排期队列避让时段冲突，把多篇新草稿直接写入 X 官方定时队列，关机也能准点发布。'
              : 'Reads your existing X scheduled queue to avoid collisions and slots new drafts directly into X’s native scheduler.'}</p>
          </article>

          <article class="bento-card span-4">
            <div class="bc-icon">
              <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>
            </div>
            <h3>${isZh ? '内置 X Grok 免额外模型费 + 多模型自选' : 'Built-In X Grok ($0 API Fee) + BYOK'}</h3>
            <p>${isZh
              ? '默认复用当前 X 会话内置 Grok 零门槛写稿拆解；亦支持自备 OpenAI、Claude、Gemini、DeepSeek 接口密钥。'
              : 'Zero API key setup with built-in X Grok at no extra model fee, plus optional BYOK for OpenAI, Claude, Gemini & DeepSeek.'}</p>
          </article>

          <article class="bento-card span-4">
            <div class="bc-icon">
              <svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V11m5 8V6m5 13v-5m5 5V4"/></svg>
            </div>
            <h3>${isZh ? '90 天涨粉归因与 500 万曝光收益看板' : '90-Day Follower Attribution &amp; Payout Tracker'}</h3>
            <p>${isZh
              ? '定位每千次曝光转粉最高的代表作，实时追踪蓝 V 500 万认证曝光达标进度并结合历史单价估算下期收益。'
              : 'Pinpoint highest follower-converting posts, track 5M verified impressions progress, and calibrate biweekly payout estimates.'}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- NEW SECTION: FREE ONLINE X TOOLS & ALTERNATIVE GUIDES HUB -->
    <section id="tools-hub" class="seo-hub-sec" aria-labelledby="hub-heading">
      <div class="wrap">
        <div class="seo-hub-head">
          <h2 id="hub-heading">${isZh ? '免费在线 X (推特) 运营工具箱 & 深度对比指南' : 'Free Online X (Twitter) Growth Tools &amp; Comparison Guides'}</h2>
          <p>${isZh
            ? '无需登录、零服务器上传、打开即用——把 XPilot 核心本地算法拆成 3 个免费网页小工具，助你立刻搜爆款、查降权、算收益。'
            : '100% free, zero sign-up, instant client-side tools powered by XPilot’s core algorithms — build viral searches, check link penalties, and calculate payouts.'}</p>
        </div>
        <div class="seo-hub-grid">
${S.renderHubCards(lang)}
        </div>
      </div>
    </section>

    <!-- SECTION 5: PRICING (COMPATIBLE WITH AUTH.JS & WAFFO) -->
    <section id="pricing" class="plans wrap">
      <section aria-labelledby="rate-title" class="rates">
        <div class="rates-head">
          <h2 id="rate-title">${isZh ? '先免费试用 7 天全部功能，满意再按需单次买断' : 'Try Every Feature Free for 7 Days — Pay Once Only If You Love It'}</h2>
          <p class="rates-sub">${isZh
            ? '装入 Chrome 打开 X 自动解锁 7 天全功能试用 · 支持支付宝、微信支付与国际银行卡 · 7 天无理由全额退款'
            : 'Install and open X for an instant 7-day full trial · Pay once via Card, Apple Pay, Alipay, or WeChat Pay · 7-day full refund guarantee'}</p>
        </div>

        <div class="trial-starter">
          <div class="ts-main">
            <div class="ts-title-row">
              <h3>${isZh ? '新用户专享 · 免费试用 + 永久免费基础工具' : 'Starter · 7-Day Full Trial + Free Forever Local Tools'}</h3>
              <span class="ts-price"><b>${isZh ? '¥0' : '$0'}</b><small>${isZh ? ' / 完整 7 天（168 小时）全功能解锁' : ' / Full 7-day (168h) Pro unlock'}</small></span>
            </div>
            <p>${isZh
              ? '无需注册登录、无需绑卡、到期绝不自动扣费；试用期完整包含每天 100 次 AI 请求与每月 20 张配图额度，到期后仍永久保留 Option+P 本地字数体检、热榜前 3 条预览与基础进度看板。'
              : 'No account sign-up, no credit card, zero auto-renewal. Includes 100 AI requests/day and 20 images/month during trial — and keeps offline Option+P pre-flight checks, top-3 trend previews, and basic stats free forever.'}</p>
          </div>
          <a class="btn primary ts-cta" href="${S.esc(S.cwsUrl(isZh ? 'home_trial_zh' : 'home_trial_en'))}">
            <span>${isZh ? '免费试用 · 立即安装' : 'Start Free Trial'}</span> ↗
          </a>
        </div>

        <ul class="pro-perks">
          <li>${isZh ? '每日 100 次 AI 写稿、拆解与自动巡检（内置 X Grok 免额外模型费）' : '100 AI writing, breakdown &amp; patrol requests/day (built-in X Grok at $0 extra model fee)'}</li>
          <li>${isZh ? '完整 6+1 实时热榜、任意博主 7/30 天爆款透视与 X 原生批量排期' : 'Unlimited creator 7/30-day top posts, velocity radar, voice cloning &amp; native X batch scheduling'}</li>
          <li>${isZh ? '最多 3 个 Chrome 浏览器配置文件共享同一份 Pro 额度' : 'Share one Pro pass across up to 3 Chrome browser profiles'}</li>
          <li>${isZh ? '90 天全周期涨粉归因、蓝 V 门槛进度与 AI 数据复盘顾问' : 'Full 90-day follower conversion attribution &amp; AI analytics consultant'}</li>
        </ul>

        <div class="tiers">
          <article>
            <h3>${isZh ? '月度通行证' : 'Monthly Pass'}</h3>
            <div class="cost"><b>${isZh ? '¥29.90' : '$4.49'}</b></div>
            <p class="tier-note">${isZh ? '1 个自然月 · 单次买断不续费 · 3 配置共享' : '1 calendar month · One-time pass · Up to 3 profiles'}</p>
            <a class="btn ghost tier-btn" data-plan="month" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('month', cur))}"><span>${isZh ? '购买月卡' : 'Buy Monthly'}</span> ↗</a>
          </article>

          <article class="tier-featured">
            <h3>${isZh ? '季度通行证（主力推荐）' : 'Quarterly Pass (Most Popular)'}</h3>
            <div class="cost"><b>${isZh ? '¥84.50' : '$12.49'}</b></div>
            <p class="tier-note">${isZh ? '3 个自然月 · 折合 ¥28.1/月（省 6%）' : '3 calendar months · $4.16/mo (Save 6%)'}</p>
            <a class="btn primary tier-btn" data-plan="quarter" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('quarter', cur))}"><span>${isZh ? '购买季卡' : 'Buy Quarterly'}</span> ↗</a>
          </article>

          <article>
            <h3>${isZh ? '年度通行证（长期超值）' : 'Yearly Pass (Best Value)'}</h3>
            <div class="cost"><b>${isZh ? '¥299' : '$44.90'}</b></div>
            <p class="tier-note">${isZh ? '12 个自然月 · 折合 ¥24.9/月（省 17%）' : '12 calendar months · $3.74/mo (Save 17%)'}</p>
            <a class="btn ghost tier-btn" data-plan="year" target="_blank" rel="noopener noreferrer" href="${S.esc(S.waffoUrl('year', cur))}"><span>${isZh ? '购买年卡' : 'Buy Yearly'}</span> ↗</a>
          </article>
        </div>
      </section>

      <div class="fine">
        <span>${isZh ? '不确定是否适合？先装入 Chrome 免费体验 7 天全部功能。' : 'Not sure yet? Install the Chrome extension first for a free 7-day full trial.'}</span>
        <a href="${pfx}/refund.html">${isZh ? '7 天无理由全额退款' : '7-day full refund policy'}</a> · <a href="${pfx}/terms.html">${isZh ? '计费条款' : 'Billing terms'}</a>
      </div>
    </section>

    <!-- SECTION 6: FAQ -->
    <section class="wrap faq-sec" id="faq" aria-labelledby="faq-heading">
      <div class="faq-lead">
        <h2 id="faq-heading">${isZh ? '常见问题' : 'Frequently Asked Questions'}</h2>
        <p>${isZh
          ? '关于普通账号免蓝 V 挖热点、自动化安全边界、本地隐私、内置模型费用与买断计费的透明说明。'
          : 'Clear answers on non-Premium trend discovery, automation safety, local privacy, built-in X Grok, and one-time passes.'}</p>
      </div>
      <div class="faq-list">
        ${faqs.map(([q, a], idx) => `<details${idx === 0 ? ' open' : ''}>
          <summary><span>${S.esc(q)}</span></summary>
          <p>${S.esc(a)}</p>
        </details>`).join('\n        ')}
      </div>
    </section>

    <!-- CLOSING BANNER -->
    <section class="closing-sec">
      <div class="wrap">
        <div class="closing-card">
          <h2>${isZh ? '30 秒装入 Chrome，免蓝 V 挖热点 & 体验 AI 自动运营' : 'Install in 30 Seconds — Spot Viral Trends &amp; Automate X Growth'}</h2>
          <p>${isZh
            ? '打开 X 自动激活 7 天全功能免费试用，无需注册绑卡，普通免费账号与蓝 V 创作者皆可即装即用。'
            : 'Open X for an instant 7-day full-feature free trial with zero sign-up or card required — built for both free X accounts and Premium creators.'}</p>
          <a class="btn primary hero-cta" href="${S.esc(S.cwsUrl(isZh ? 'home_closing_zh' : 'home_closing_en'))}">
            <span>${isZh ? '免费试用 · 添加至 Chrome' : 'Free Trial · Add to Chrome'}</span> ↗
          </a>
        </div>
      </div>
    </section>

    <!-- 8-STEP FULL WALKTHROUGH MODAL -->
    <dialog id="reel" closedby="any" aria-labelledby="reel-title">
      <div class="reel-head">
        <strong id="reel-title">${isZh ? 'XPilot 热点挖掘与自动运营 8 步实机演示' : 'XPilot 8-Step Trend Radar &amp; Automation Walkthrough'}</strong>
        <form method="dialog"><button aria-label="${isZh ? '关闭' : 'Close'}">×</button></form>
      </div>
      <div class="reel-body">
        <div class="reel-menu">
          <button type="button" data-scene="viral"><span>${isZh ? '1. 信息流流速雷达' : '1. Feed velocity radar'}</span></button>
          <button type="button" data-scene="creator"><span>${isZh ? '2. 博主 7 天爆款与分身' : '2. Creator 7d top posts'}</span></button>
          <button type="button" data-scene="batch"><span>${isZh ? '3. 分身批量写帖排期' : '3. Batch voice schedule'}</span></button>
          <button type="button" data-scene="keyword"><span>${isZh ? '4. 20 关键词自动监控' : '4. 20-keyword monitor'}</span></button>
          <button type="button" data-scene="outreach"><span>${isZh ? '5. 批量外发互动回复' : '5. Batch reply outreach'}</span></button>
          <button type="button" data-scene="inbox"><span>${isZh ? '6. 未回评论汇总拟稿' : '6. Unanswered inbox'}</span></button>
          <button type="button" data-scene="thread"><span>${isZh ? '7. 主帖评论批量回复' : '7. Thread batch replies'}</span></button>
          <button type="button" data-scene="likes"><span>${isZh ? '8. 智能过滤批量点赞' : '8. Smart batch likes'}</span></button>
        </div>
        <div class="reel-player">
          <div class="reel-view"></div>
          <button type="button" class="reel-scale" aria-pressed="false"><span>${isZh ? '放大查看' : 'Zoom in'}</span><span>${isZh ? '适应窗口' : 'Fit to screen'}</span></button>
          <div class="reel-controls">
            <button type="button" data-move="-1">← <span>${isZh ? '上一步' : 'Previous'}</span></button>
            <button type="button" class="film-switch"></button>
            <button type="button" data-move="1"><span>${isZh ? '下一步' : 'Next'}</span> →</button>
          </div>
        </div>
      </div>
    </dialog>

    <dialog id="zoom" closedby="any" aria-label="${isZh ? '高清演示预览' : 'High-resolution demo preview'}">
      <form method="dialog"><button aria-label="${isZh ? '关闭' : 'Close'}">×</button></form>
      <div></div>
    </dialog>
  </main>

${S.renderFooter(lang)}
</body>
</html>
`;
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
      <div class="kicker">XPILOT PRO</div>
      <h1>${isZh ? '十大核心功能 · 一次买断绝不自动续费' : '10 Core Features · One-Time Pass, Zero Auto-Renewal'}</h1>
      <p>${isZh
        ? '新用户装入 Chrome 自动免费试用 7 天全部功能（免注册免绑卡 · 普通免费 X 账号与蓝 V 创作者皆可用）。'
        : 'Try every feature free for 7 days on install — no sign-up or card required, works with free X accounts &amp; X Premium creators.'}</p>
      <div class="included">
        <div class="benefits"></div>
        <p id="feature-detail" class="benefit-detail" aria-live="polite" hidden></p>
      </div>
      <a class="btn primary trial" href="${S.esc(S.cwsUrl(isZh ? 'pricing_trial_zh' : 'pricing_trial_en'))}"><span>${isZh ? '免费试用 · 添加至 Chrome' : 'Free Trial · Add to Chrome'}</span> ↗</a>

      <section aria-labelledby="rate-title" class="rates">
        <h2 id="rate-title">${isZh ? 'Pro 通行证价格' : 'XPilot Pro One-Time Passes'}</h2>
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
  <main class="prose-main">
    <div class="container prose">
${bodyHtml}
    </div>
  </main>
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
  <main class="prose-main">
    <div class="container prose">
${bodyHtml}
    </div>
  </main>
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
  <main class="prose-main">
    <div class="container prose">
${bodyHtml}
    </div>
  </main>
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
<body class="seo-page">
  <header id="site-header">
    <div class="wrap bar">
      <a class="brand" href="/"><img src="/assets/brand.png" width="32" height="32" alt="XPilot">XPilot</a>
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
      <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu">☰</button>
    </div>
  </header>

  <main class="seo-main">
    <div class="wrap">
      <div class="seo-hero">
        <span class="seo-kicker">404 · PAGE NOT FOUND</span>
        <h1>页面未找到 · This page moved or doesn’t exist</h1>
        <p>你可以返回 XPilot 中英文官网首页，或立即使用下方零门槛的免费 X (Twitter) 在线工具与热点挖掘指南：</p>
        <div class="tool-btn-row" style="margin-top:22px">
          <a class="tool-btn" href="/">返回中文首页 →</a>
          <a class="tool-btn secondary" href="/en/">Go to English Home →</a>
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
