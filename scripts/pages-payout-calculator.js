'use strict';

const S = require('./seo-shared');

function renderRelatedTools(lang) {
  const isZh = lang === 'zh';
  const pfx = isZh ? '' : '/en';
  const items = isZh
    ? [
      ['/tools/x-search-builder/', '免费工具', '', '推特高级搜索生成器', '按作者、日期、关键词和点赞数组合搜索指令，查找历史爆款。'],
      ['/tools/x-post-checker/', '免费工具', '', '推文字数计算器', '在本机检查 280 加权字符、外链与折叠位置，草稿不上传。'],
      ['/features/x-trend-finder/', '指南', 'guide', '在 X 上找热点', '看每小时浏览量，找出博主这一周的热门原创。'],
    ]
    : [
      ['/tools/x-search-builder/', 'Free tool', '', 'X advanced search builder', 'Combine author, date, phrase and likes to find older posts on X.'],
      ['/tools/x-post-checker/', 'Free tool', '', 'X character counter', 'Check weighted characters, t.co links and the 280-character limit locally.'],
      ['/features/x-trend-finder/', 'Guide', 'guide', 'Find trends on X', 'Compare views per hour and see a creator’s top posts this week.'],
    ];

  return `      <section class="seo-content-sec" aria-labelledby="related-heading">
        <h2 id="related-heading">${isZh ? '更多免费工具与指南' : 'More free tools and guides'}</h2>
        <div class="seo-hub-grid">
          ${items.map(([path, tag, cls, h3, p]) => `<a class="hub-card" href="${pfx}${path}">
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

function renderPayoutCalculatorPage(lang) {
  const isZh = lang === 'zh';
  const t = (zh, en) => (isZh ? zh : en);
  const home = t('/', '/en/');
  const basePath = '/tools/x-payout-calculator/';
  const route = home + 'tools/x-payout-calculator/';
  const canonical = S.SITE_ORIGIN + route;

  const name = t('X 原创内容奖励计算器', 'X Original Content Rewards Calculator');
  const title = t(
    'X 原创内容奖励计算器 · 90 天 50 万曝光与收益估算 | XPilot',
    'X Original Content Rewards Calculator · 90-Day Forecast | XPilot'
  );
  const description = t(
    '按近 90 天来自已认证用户的首页时间线曝光（排除回复），估算何时达到 50 万次，核对 500 名已认证粉丝门槛，并可模拟获批后的双周收益。',
    'Forecast when your rolling 90-day count could reach 500,000 verified Home Timeline impressions excluding replies. Check follower progress and model 14-day earnings.'
  );
  const crumbs = [
    [t('XPilot 首页', 'XPilot Home'), home],
    [t('推特工具', 'X tools'), home + 'tools/'],
    [name, route],
  ];

  const faqs = isZh
    ? [
      ['X 官方规则｜满足两个数字就能加入吗？', '近 90 天来自已认证用户的首页时间线曝光须至少 50 万次（不含回复），并有至少 500 名已认证粉丝。申请人还须年满 18 岁，位于支持地区，持有符合要求的有效订阅，使用合规的个人或企业账号并持续发布原创内容。政治或政府组织不符合条件。最终由 X 审核。'],
      ['X 官方规则｜哪些曝光能产生奖励？', '合规原创内容须在 Premium 用户的首页时间线中至少有 50% 可见。同一账号对同一帖只计一次。付费、推广、虚假或人为制造的曝光不计。通过自动化方式创建或发布的内容也不符合奖励条件。'],
      ['XPilot 估算｜为什么差 5 万次，每天新增 6,000 次还要 50 天？', '若近 90 天的 45 万次曝光均匀分布，每天有 5,000 次移出，净增只有 1,000 次。提供明细后，模型每天扣除最早一天的实际曝光。假设未来每天新增相同，第 90 天起总量固定。预测只针对曝光，粉丝数单独核对。'],
      ['XPilot 估算｜怎样设置单价？', '用同一期间的奖励金额除以该期合格曝光，再乘 1,000。不要混用跨期到账金额与单期曝光。X 未公布固定单价。模型按相同速度外推 30 天，不考虑历史余额、费用或税款。X 当前每两周处理一次付款，最低 30 美元，实际金额和时间以 X 为准。'],
    ]
    : [
      ['X rules · Do both counts guarantee entry?', 'You need at least 500,000 Home Timeline impressions from verified users over 90 days, excluding replies, and 500 verified followers. Applicants must be 18 or older, in a supported country, with an eligible subscription and a personal or business account in good standing that actively publishes original work. Political and government organizations are excluded. X reviews applications.'],
      ['X rules · Which impressions can earn rewards?', 'A Premium viewer must see at least half of an eligible original post in the Home Timeline. Each account counts once per post. Paid, promoted, artificial and fraudulent impressions are excluded. Content created or posted through automation is ineligible.'],
      ['XPilot estimate · Why can a gap of 50,000 take 50 days at 6,000 per day?', 'With 450,000 impressions spread evenly over 90 days, 5,000 expire daily. The net gain is 1,000 per day. With daily history, we remove the actual oldest day instead. New daily volume stays constant, so the total stabilizes on day 90. The forecast covers impressions only. Followers are checked separately.'],
      ['XPilot estimate · How should I set the rate?', 'Divide earnings by qualified impressions for the same period and multiply by 1,000. Avoid mixing payments covering multiple periods with a single period of impressions. X publishes no fixed rate. We extrapolate 30 days at the same pace, ignoring balances, fees and taxes. X currently processes payouts every two weeks with a $30 minimum. Actual amounts and dates can vary.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    styles: ['/payout-calculator.css'],
    scripts: ['/app.js', '/payout-calculator.js'],
    jsonLdGraph: [
      S.organizationNode(),
      {
        '@type': 'WebApplication',
        '@id': canonical + '#tool',
        url: canonical,
        name,
        description,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web',
        inLanguage: t('zh-CN', 'en'),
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
${S.renderHeader({ lang, basePath, campaign: 'tool_payout_calc_nav_' + lang })}
  <main class="seo-main py-page">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a><span aria-hidden="true">/</span>
        <a href="${home}tools/">${crumbs[1][0]}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${name}</span>
      </nav>

      <div class="seo-hero">
        ${require('./spot').art('payout')}
        <span class="seo-kicker">${t('免费工具 · X 原创内容奖励', 'Free tool · X Original Content Rewards')}</span>
        ${require('./spot').title('payout', lang)}
        <p>${t('X 申请门槛看近 90 天已认证用户在首页时间线产生的曝光，排除回复。请用 Creator Studio 中符合这一口径的数据。达到数量门槛后仍需申请和审核。', 'For entry, X counts Home Timeline impressions from verified users over the last 90 days, excluding replies. Use the matching metric in Creator Studio. X reviews all applications.')}</p>
      </div>

      <section class="tool-shell" id="xp-payout-calc" aria-label="${name}">
        <div class="tool-presets">
          <span class="tool-presets-lbl">${t('申请示例 · 会替换历史', 'Entry examples · replace history')}</span>
          <button type="button" class="preset-chip" data-py-preset="climbing">${t('稳步增长', 'Growing')}</button>
          <button type="button" class="preset-chip" data-py-preset="plateau">${t('增长停滞', 'Plateau')}</button>
          <button type="button" class="preset-chip" data-py-preset="met">${t('刚好达标', 'At target')}</button>
        </div>
        <div class="tool-grid cols-3">
          <div class="tool-field">
            <label for="py-cur90">${t('近 90 天申请曝光', '90-day entry impressions')}</label>
            <input id="py-cur90" class="tool-input" type="number" min="0" required value="450000">
            <small>${t('目标 500,000 次，勿填全站总曝光', 'Target 500,000. Exclude other views.')}</small>
          </div>
          <div class="tool-field">
            <label for="py-daily">${t('预计每天新增申请曝光', 'Expected new entry impressions per day')}</label>
            <input id="py-daily" class="tool-input" type="number" min="0" required value="6000">
            <small>${t('若每天相同，长期需每天至少 5,556 次', 'A steady 5,556 per day sustains the target.')}</small>
          </div>
          <div class="tool-field">
            <label for="py-vfol">${t('当前已认证粉丝数', 'Verified followers today')}</label>
            <input id="py-vfol" class="tool-input" type="number" min="0" required value="420">
            <small>${t('目标 500 人，单独核对', 'Target 500. Checked separately.')}</small>
          </div>
        </div>
        <details class="tool-fold">
          <summary>${t('添加逐日曝光明细（可选）', 'Add daily impression counts (optional)')}</summary>
          <div class="tool-field">
            <label for="py-history">${t('从最早到最近，粘贴 90 个整数，以空格、换行或逗号分隔，数字中不要加千分位。', 'Paste 90 integers from oldest to newest. Use spaces, line breaks or commas. Omit thousands separators.')}</label>
            <textarea id="py-history" class="tool-textarea" spellcheck="false"></textarea>
            <small>${t('明细合计会替代上方总量，清空后恢复。', 'Daily counts override the total until cleared.')}</small>
          </div>
        </details>
        <div class="kpi-sub py-model-note">${t('XPilot 假设未来日增不变，每天移出最早一天。没有明细时，将总量均摊至 90 天。所有计算仅在当前浏览器本地执行。', 'XPilot keeps future daily volume constant and removes the oldest day. Without daily counts, we spread the total evenly over 90 days. Calculations stay in your browser.')}</div>

        <div class="tool-output-box py-scenario-box">
          <strong>${t('获批后的收益模拟 · 可选', 'Earnings after approval · optional')}</strong>
          <p class="kpi-sub">${t('仅计算合规原创内容。Premium 用户须在首页时间线看到至少一半帖子，每人每帖只计一次。自动化创建或发布的内容不计。', 'Use eligible original posts only. Premium viewers must see at least half the post in the Home Timeline. Count each viewer once per post. Exclude content created or posted through automation.')}</p>
          <div class="tool-grid cols-3">
            <div class="tool-field">
              <label for="py-qualified">${t('预计 14 天合格曝光', 'Qualified impressions in 14 days')}</label>
              <input id="py-qualified" class="tool-input" type="number" min="0">
            </div>
            <div class="tool-field">
              <label for="py-rpm">${t('假设每千次收益（美元）', 'Assumed USD per 1,000')}</label>
              <input id="py-rpm" class="tool-input" type="number" min="0" step="0.000001">
            </div>
            <div class="tool-field">
              <small>${t('估算金额 = 合格曝光 ÷ 1,000 × 假设单价。X 未公布固定单价。每两周处理一次付款，最低 30 美元。此处不预测到账。', 'Estimate = qualified impressions ÷ 1,000 × assumed rate. X publishes no fixed rate. Payouts are processed every two weeks with a $30 minimum. Actual transfers may differ.')}</small>
            </div>
          </div>
        </div>
        <div id="py-error" role="alert"></div>
        <div id="py-results" aria-live="polite" hidden>
          <div class="kpi-grid">
            <div class="kpi-card highlight">
              <div class="kpi-lbl">${t('申请曝光进度', 'Entry impressions')}</div>
              <div class="kpi-val" id="py-kpi-progress"></div>
              <div class="kpi-meter" aria-hidden="true"><span id="py-progress-bar"></span></div>
              <div class="kpi-sub" id="py-kpi-eta"></div>
            </div>
            <div class="kpi-card">
              <div class="kpi-lbl">${t('已认证粉丝', 'Verified followers')}</div>
              <div class="kpi-val" id="py-kpi-followers"></div>
              <div class="kpi-sub" id="py-kpi-status"></div>
            </div>
            <div class="kpi-card">
              <div class="kpi-lbl">${t('获批后 14 天假设收益', '14-day scenario after approval')}</div>
              <div class="kpi-val" id="py-kpi-biweekly"></div>
              <div class="kpi-sub" id="py-kpi-biweekly-sub"></div>
            </div>
          </div>
          <div id="py-chart" class="py-chart" aria-hidden="true"></div>
        </div>
        <noscript><p>${t('请启用 JavaScript 计算。', 'Enable JavaScript to calculate.')}</p></noscript>
      </section>

      <section class="seo-content-sec" aria-labelledby="rewards-summary-heading">
        <h2 id="rewards-summary-heading">${t('X 原创内容奖励门槛与结算规则速查', 'X Original Content Rewards rules at a glance')}</h2>
        <div tabindex="0" role="region" aria-labelledby="rewards-summary-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('官方口径', 'Official requirement')}'; --col-3: '${t('测算与核对说明', 'Notes for modeling')}'">
            <caption id="rewards-summary-caption">${t('X 原创内容奖励（Original Content Rewards）核心指标对照表', 'Key thresholds and payout rules for X Original Content Rewards')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('核对项', 'Requirement')}</th>
                <th scope="col" class="is-xp">${t('当前标准', 'Current threshold')}</th>
                <th scope="col">${t('说明', 'Details')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">${t('近 90 天申请曝光', '90-day entry impressions')}</th>
                <td class="is-xp">${t('至少 500,000 次', 'At least 500,000')}</td>
                <td>${t('仅计已认证用户在首页时间线（Home Timeline）产生的曝光，排除回复；每日匀速维持需日均至少 5,556 次。', 'Counts verified Home Timeline impressions over a rolling 90-day window, excluding replies; sustaining the rolling total at a flat pace requires at least 5,556/day.')}</td>
              </tr>
              <tr>
                <th scope="row">${t('已认证粉丝数', 'Verified followers')}</th>
                <td class="is-xp">${t('至少 500 人', 'At least 500')}</td>
                <td>${t('与 90 天曝光分开核对，需同时达标并持有有效合规订阅。', 'Checked separately from impressions alongside an eligible active subscription.')}</td>
              </tr>
              <tr>
                <th scope="row">${t('有效原创与可见口径', 'Qualified post visibility')}</th>
                <td class="is-xp">${t('首页时间线 ≥ 50% 可见', 'At least 50% visible in Home Timeline')}</td>
                <td>${t('同一 Premium 账号对同一帖只计一次；付费推广、虚假曝光与自动化创建或发布的内容不计入。', 'Counted once per Premium viewer per post; paid, promoted, artificial impressions and automated content are excluded.')}</td>
              </tr>
              <tr>
                <th scope="row">${t('结算周期与最低门槛', 'Payout cadence & minimum')}</th>
                <td class="is-xp">${t('每两周一次 · 最低 30 美元', 'Every 2 weeks · $30 minimum')}</td>
                <td>${t('X 未公布固定千次单价，实际到账以 X 结算为准；旧版 Creator Revenue Sharing 已于 2026-09-07 结束。', 'X publishes no fixed rate per 1,000 impressions; actual payouts vary. The previous Creator Revenue Sharing program ended on 2026-09-07.')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <p class="kpi-sub py-sources">${t('官方来源 · 核对日期 2026-12-28', 'Official sources · checked 2026-12-28')} ·
        <a class="tool-link" href="https://help.x.com/en/using-x/original-content-rewards" rel="noopener noreferrer" target="_blank">${t('X 原创内容奖励规则 ↗', 'X program rules ↗')}</a> ·
        <a class="tool-link" href="https://legal.x.com/en/original-content-rewards-terms.html" rel="noopener noreferrer" target="_blank">${t('计划条款（第 5 节）↗', 'Terms (§5) ↗')}</a> ·
        <a class="tool-link" href="https://help.x.com/en/using-x/creator-revenue-sharing" rel="noopener noreferrer" target="_blank">${t('旧计划已于 2026-09-07 结束 ↗', 'Previous program ended 2026-09-07 ↗')}</a>
      </p>
${S.renderFaqBox(lang, faqs)}
${S.renderCtaBanner(
  lang,
  'tool_payout_calculator_' + lang,
  t('在 X 侧栏查看增长趋势', 'Follow your growth in the X sidebar'),
  t('用 XPilot 回顾曝光与涨粉变化。申请状态和实际收益请在 X Creator Studio 查看。', 'Review impression and follower trends with XPilot. Check X Creator Studio for application status and actual earnings.')
)}
${renderRelatedTools(lang)}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderPayoutCalculatorPage };
