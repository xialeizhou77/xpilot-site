'use strict';
(() => {
  const root = document.getElementById('admin-root');
  if (!root) return;

  const t = (zh, en) => document.documentElement.lang.startsWith('zh') ? zh : en;

  const state = {
    days: 30,
    stats: null,
    user: null,
    selectedEmails: new Set(),
    userSearch: '',
    userFilter: 'all',
    discPercent: 20,
    discPlans: new Set(['month', 'quarter', 'year']),
    discMaxUses: 1,
    discValidDays: 30,
    discNote: '',
    discSendEmail: false,
    issuing: false,
    unresolvedOrders: new Map(),
  };

  const planName = plan => ({
    month: t('月卡', 'Monthly'),
    quarter: t('季卡', 'Quarterly'),
    year: t('年卡', 'Annual'),
  })[plan] || plan;
  const PLAN_BASE_CENTS = {
    month: { CNY: 2990, USD: 449 },
    quarter: { CNY: 8450, USD: 1249 },
    year: { CNY: 29900, USD: 4490 },
  };
  const DISC_PRESETS = [
    { label: '9折 (-10%)', pct: 10 },
    { label: '8折 (-20%)', pct: 20 },
    { label: '7折 (-30%)', pct: 30 },
    { label: '5折 (-50%)', pct: 50 },
    { label: '3折 (-70%)', pct: 70 },
    { label: '1折 (-90%)', pct: 90 },
    { label: '免单 (-100%)', pct: 100 },
  ];

  function calcDiscountedCents(baseCents, percentOff) {
    const bp = Math.round(Number(percentOff) * 100);
    if (!Number.isFinite(bp)) return baseCents;
    return Math.max(0, Math.round((baseCents * (10000 - bp)) / 10000));
  }

  function pctToFold(pct) {
    return Number(((100 - Number(pct)) / 10).toFixed(3));
  }

  function foldToPct(fold) {
    return Number((100 - Number(fold) * 10).toFixed(2));
  }

  function discountLabel(d) {
    return t(d.percentOff === 100 ? '免单 (-100%)' : `${d.fold}折 (-${d.percentOff}%)`, `${d.percentOff}% off`);
  }

  function selectionLabel() {
    return t(`已选 ${state.selectedEmails.size} 位用户`, `${state.selectedEmails.size} selected`);
  }

  function fmtDiscountBadge(d) {
    if (!d) return '';
    const label = t(d.percentOff === 100 ? '免单' : `${d.fold}折`, `${d.percentOff}% off`);
    const left = d.maxUses === 0 ? t('不限', 'Unlimited') : t(`剩${d.remainingUses}次`, `${d.remainingUses} left`);
    return `${label} · ${left}`;
  }

  function fmtPlanList(plans) {
    if (!Array.isArray(plans) || !plans.length) return '—';
    return plans.map(p => planName(p)).join(' / ');
  }

  function fmtExpDate(ms) {
    if (!ms) return t('永久有效', 'No expiry');
    return new Date(ms).toLocaleDateString(t('zh-CN', 'en-US'), { year: 'numeric', month: '2-digit', day: '2-digit' });
  }

  function getFilteredUsers() {
    const all = state.stats?.recentUsers || [];
    const q = state.userSearch.trim().toLowerCase();
    return all.filter(u => {
      if (state.userFilter === 'unpaid' && u.paidCount > 0) return false;
      if (state.userFilter === 'paid' && !(u.paidCount > 0)) return false;
      if (state.userFilter === 'discounted' && !u.discount?.usable) return false;
      if (q && !u.email.toLowerCase().includes(q) && !(u.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function fmtCny(cents) {
    return '¥' + ((cents || 0) / 100).toLocaleString(t('zh-CN', 'en-US'), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtCurrency(cur, cents) {
    const n = ((cents || 0) / 100).toLocaleString(t('zh-CN', 'en-US'), { minimumFractionDigits:2, maximumFractionDigits:2 });
    if (cur === 'CNY') return `¥${n}`;
    if (cur === 'USD') return `$${n}`;
    return `${cur} ${n}`;
  }

  function fmtTime(ms) {
    if (!ms) return '—';
    return new Date(ms).toLocaleString(t('zh-CN', 'en-US'), { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  const icon = path => `<svg class="adm-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

  const marks = {
    traffic: ['lime', '<path d="M3 24Q24-6 45 24 24 54 3 24Z"/><circle cx="24" cy="24" r="8" fill="white"/><circle cx="24" cy="24" r="3" fill="currentColor"/>'],
    users: ['plum', '<circle cx="18" cy="15" r="9"/><path d="M4 39q0-11 14-11t14 11Z"/><path d="M32 8a8 8 0 0 1 0 15m3 5q8 1 9 11h-6" fill="none"/>'],
    paid: ['orange', '<rect x="4" y="10" width="40" height="29" rx="5"/><path d="M4 18h40m-33 13h9"/><path d="m30 30 3 3 6-7" fill="none"/>'],
    revenue: ['sky', '<path d="M40 15V6L8 11q-4 1-4 6v18q0 5 5 5h33V16H8q-5-1-2-4Z"/><path d="M44 23H32a5 5 0 0 0 0 10h12Z" fill="white"/><path d="M33 28h.1"/>'],
    trends: ['orange', '<rect x="6" y="26" width="8" height="15" rx="2"/><rect x="20" y="19" width="8" height="22" rx="2"/><rect x="34" y="13" width="8" height="28" rx="2"/><path fill="none" d="M5 19 16 9l6 4L35 4m-8 0h8l-1 6"/>'],
    discount: ['plum', '<path d="M6 6h21l17 18-20 20L6 27Z"/><circle cx="15" cy="15" r="3" fill="white"/><path d="M21 26h.1M31 27h.1M27 21l-3 11"/>'],
    issue: ['lime', '<path d="M40 8a13 13 0 0 0-21 15L5 37v6h8v-5h6v-5h5l3-4A13 13 0 0 0 40 8Z"/><circle cx="33" cy="16" r="4" fill="white"/>'],
    gate: ['sky', '<rect x="9" y="19" width="30" height="23" rx="4"/><path d="M15 19v-5a9 9 0 0 1 18 0v5" fill="none"/><circle cx="24" cy="29" r="2"/><path d="M24 31v4"/>'],
  };
  function stamp(key) {
    const [tone, shape] = marks[key];
    return `<svg class="console-stamp" data-tone="${tone}" viewBox="0 0 48 48" aria-hidden="true">${shape}</svg>`;
  }

  function buildLineChart({ id, title, subtitle, series, primaryKey, primaryLabel, primaryColor, secondaryKey, secondaryLabel, secondaryColor, formatVal }) {
    if (!series.length) {
      return `<div class="adm-chart-card"><h3>${esc(title)}</h3><p class="acc-muted">${t('该时段暂无数据。', 'No data for this period.')}</p></div>`;
    }
    const W = 540;
    const H = 200;
    const padL = 44;
    const padR = 14;
    const padT = 16;
    const padB = 28;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const n = series.length || 1;
    const maxRaw = Math.max(
      1,
      ...series.map(d => Math.max(Number(d[primaryKey] || 0), secondaryKey ? Number(d[secondaryKey] || 0) : 0))
    );
    const maxY = maxRaw <= 4 ? 4 : Math.ceil(maxRaw * 1.15);

    const xAt = i => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    const yAt = v => padT + innerH - (v / maxY) * innerH;

    const pts1 = series.map((d, i) => [xAt(i), yAt(Number(d[primaryKey] || 0))]);
    const line1 = pts1.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const area1 = `${line1} L${pts1[pts1.length - 1][0].toFixed(1)},${(padT + innerH).toFixed(1)} L${pts1[0][0].toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

    let line2 = '';
    if (secondaryKey) {
      const pts2 = series.map((d, i) => [xAt(i), yAt(Number(d[secondaryKey] || 0))]);
      line2 = pts2.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    }

    const gridSteps = [0, 0.5, 1];
    const gridLines = gridSteps.map(r => {
      const y = padT + innerH * (1 - r);
      const val = Math.round(maxY * r);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--rule)" stroke-dasharray="3 3"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--muted)" font-size="11">${esc(formatVal(val, true))}</text>`;
    }).join('');

    const labelIdxs = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i);
    const xLabels = labelIdxs.map(i => `<text x="${xAt(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" fill="var(--muted)" font-size="11">${esc(series[i].day.slice(5))}</text>`).join('');

    const slotW = innerW / Math.max(n - 1, 1);
    const hitBars = series.map((d, i) => {
      const x = xAt(i);
      const left = Math.max(padL - 5, x - slotW / 2);
      const right = Math.min(W - padR + 5, x + slotW / 2);
      const v1 = Number(d[primaryKey] || 0);
      const v2 = secondaryKey ? Number(d[secondaryKey] || 0) : null;
      return `<g class="adm-hit" data-day="${esc(d.day)}" data-v1="${esc(formatVal(v1, false))}" data-l1="${esc(primaryLabel)}" ${secondaryKey ? `data-v2="${esc(formatVal(v2, false))}" data-l2="${esc(secondaryLabel)}"` : ''}>
        <path class="adm-guide-line" d="M${x.toFixed(1)} ${padT}v${innerH}" fill="none" stroke="var(--ink)" stroke-dasharray="3 5"/>
        <rect x="${left.toFixed(1)}" y="${padT}" width="${(right - left).toFixed(1)}" height="${innerH}" fill="transparent"/>
        <circle class="adm-dot" cx="${x.toFixed(1)}" cy="${yAt(v1).toFixed(1)}" r="4" fill="${primaryColor}" stroke="var(--sheet)" stroke-width="2"/>
      </g>`;
    }).join('');

    const totalPeriod = series.reduce((acc, d) => acc + Number(d[primaryKey] || 0), 0);
    return `
      <div class="adm-chart-card" data-chart-card="${id}">
        <div class="adm-chart-head">
          <div>
            <h3>${esc(title)}</h3>
            <small>${esc(subtitle)}</small>
          </div>
          <div class="adm-chart-stat">
            <strong>${esc(formatVal(totalPeriod, false))}</strong>
            <small>${t(`近 ${series.length} 天合计`, `Last ${series.length} days`)}</small>
          </div>
        </div>
        <div class="adm-chart-legend">
          <span><i style="background:${primaryColor}"></i>${esc(primaryLabel)}</span>
          ${secondaryKey ? `<span><i style="background:${secondaryColor}"></i>${esc(secondaryLabel)}</span>` : ''}
          <span class="adm-tip-readout" data-tip></span>
        </div>
        <svg class="adm-svg" tabindex="0" role="slider" aria-label="${esc(title)}"
             aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${n}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <defs>
            <linearGradient id="grad-${id}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.16"/>
              <stop offset="100%" stop-color="${primaryColor}" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          ${gridLines}
          <path d="${area1}" fill="url(#grad-${id})"/>
          <path d="${line1}" fill="none" stroke="${primaryColor}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
          ${line2 ? `<path d="${line2}" fill="none" stroke="${secondaryColor}" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
          ${xLabels}
          ${hitBars}
        </svg>
      </div>
    `;
  }

  function renderGate(mode) {
    state.unresolvedOrders.clear();
    const signIn = mode === 'login';
    const email = state.user?.email;
    const account = email ? `<bdi>${esc(email)}</bdi>` : t('当前账号', 'This account');
    const title = signIn ? t('管理员登录', 'Admin sign-in') : t('仅限管理员访问', 'Admins only');
    const message = signIn
      ? t('请用管理员邮箱登录。登录后，系统会自动验证你的访问权限。', 'Sign in with your admin email. We’ll check your access when you sign in.')
      : t(`${account} 没有管理员权限。请返回会员中心，或退出后使用管理员账号登录。`,
          `${account} doesn’t have admin access. Return to your account or sign out and use an admin email.`);
    root.dataset.view = mode;
    document.title = `${title} · XPilot`;
    root.innerHTML = `
      <div class="adm-gate">
        <div class="console-art" aria-hidden="true">
          <img src="/assets/pilot-cat.webp" alt="" width="1659" height="948">
        </div>
        <div class="adm-gate-sheet">
          <div class="adm-eyebrow">
            ${stamp('gate')}
            XPilot · ${t('运营后台', 'Operations')}
          </div>
          <h1 class="console-title">${title}</h1>
          <p>${message}</p>
          <a class="btn primary" href="${signIn ? '/account/?next=/admin/' : '/account/'}">
            ${signIn ? t('前往登录', 'Sign in') : t('返回会员中心', 'Back to account')}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    `;
  }

  function renderDashboard() {
    const st = state.stats;
    if (!st) return;
    root.dataset.view = 'dashboard';
    document.title = t('运营后台 · XPilot', 'Admin dashboard · XPilot');
    const s = st.summary;
    const curCny = s.revenueByCurrency?.CNY || 0;
    const curUsd = s.revenueByCurrency?.USD || 0;

    const filteredUsers = getFilteredUsers();
    const allChecked = filteredUsers.length > 0 && filteredUsers.every(u => state.selectedEmails.has(u.email.toLowerCase()));
    const discounts = st.discounts || [];
    const curFold = state.discPercent == null ? '' : String(pctToFold(state.discPercent));
    const issueResult = root.querySelector('#adm-issue-result:not([hidden])');
    const selectedText = [...state.selectedEmails].join('\n');

    root.innerHTML = `
      <div class="adm-header">
        <div class="adm-title">
          <h1 class="console-title">${t('运营数据后台', 'Admin dashboard')}</h1>
          <span class="adm-date">
            ${icon('M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18')}
            ${esc(st.today)} ${t('北京时间', 'UTC+8')}
          </span>
        </div>
        <nav class="adm-shortcuts" aria-label="${t('后台快捷入口','Dashboard shortcuts')}">
          <a href="#discounts">${t('设置折扣','Discounts')}</a>
          <a href="#issue">${t('签发激活码','Issue code')}</a>
          <a href="#orders">${t('最近订单','Orders')}</a>
          <a href="#accounts">${t('注册用户','Accounts')}</a>
        </nav>
        <button type="button" class="btn primary" id="adm-refresh">
          ${icon('M21 3v6h-6M3 21v-6h6M4 9a8.4 8.4 0 0 1 14-3l3 3M3 15l3 3a8.4 8.4 0 0 0 14-3')}
          ${t('刷新数据', 'Refresh')}
        </button>
      </div>

      <section class="adm-kpis">
        <article class="adm-kpi">
          <small>${stamp('traffic')}${t('今日访问', 'Traffic today')}</small>
          <div class="adm-kpi-val">${s.todayPv.toLocaleString()} <span class="adm-kpi-sub">PV / ${s.todayUv.toLocaleString()} UV</span></div>
          <div class="adm-kpi-foot">${t('部分页面累计 · ', 'Tracked totals · ')}${s.totalPv.toLocaleString()} PV · ${s.totalUv.toLocaleString()} UV</div>
        </article>
        <article class="adm-kpi">
          <small>${stamp('users')}${t('累计注册用户', 'Registered users')}</small>
          <div class="adm-kpi-val">${s.totalUsers.toLocaleString()}</div>
          <div class="adm-kpi-foot"><span class="is-ok">+${s.todayUsers}</span> ${t('今日新增注册', 'today')}</div>
        </article>
        <article class="adm-kpi">
          <small>${stamp('paid')}${t('累计付费用户', 'Paying customers')}</small>
          <div class="adm-kpi-val">${s.totalPaidUsers.toLocaleString()}</div>
          <div class="adm-kpi-foot"><span class="is-ok">+${s.todayPaidUsers}</span> ${t('今日新增', 'today')} · ${s.paidOrdersCount}${t(' 笔实付', ' orders')}<br>${t('付费用户占注册用户 ', 'Paid / registered ')}${s.conversionRate}%</div>
        </article>
        <article class="adm-kpi is-accent">
          <small>${stamp('revenue')}${t('累计实收', 'Net revenue')}</small>
          <div class="adm-kpi-val">${esc(fmtCny(s.totalRevenueCnyCents))}</div>
          <div class="adm-kpi-foot">${t('已扣退款 · 今日 ', 'Today ')}${esc(fmtCny(s.todayRevenueCnyCents))}<br>${esc(fmtCurrency('CNY', curCny))} + ${esc(fmtCurrency('USD', curUsd))}</div>
        </article>
      </section>

      <div class="adm-trend-head">
        <h2 id="adm-trend-title">${stamp('trends')}${t('数据趋势', 'Trends')}</h2>
        <div class="adm-ranges" role="group" aria-label="${t('统计周期', 'Date range')}">
          ${[7, 14, 30, 90].map(d => `<button type="button" class="${state.days === d ? 'is-active' : ''}" data-days="${d}" aria-pressed="${state.days === d}">${t(`${d} 天`, `${d} days`)}</button>`).join('')}
        </div>
      </div>
      <section class="adm-charts" aria-labelledby="adm-trend-title">
        ${buildLineChart({
          id: 'visits',
          title: t('每日访问量', 'Daily traffic'),
          subtitle: t('页面浏览量 (PV) 与独立访客数 (UV)', 'Page views and unique visitors'),
          series: st.series,
          primaryKey: 'pv',
          primaryLabel: t('PV 访问量', 'Page views'),
          primaryColor: 'var(--ink)',
          secondaryKey: 'uv',
          secondaryLabel: t('UV 独立访客', 'Unique visitors'),
          secondaryColor: 'var(--chart-teal)',
          formatVal: v => v.toLocaleString(t('zh-CN', 'en-US')),
        })}
        ${buildLineChart({
          id: 'users',
          title: t('每日新增注册用户', 'New accounts'),
          subtitle: t('通过邮箱验证码或 Google 登录的新账号', 'Daily sign-ups via email or Google'),
          series: st.series,
          primaryKey: 'newUsers',
          primaryLabel: t('新增注册', 'Sign-ups'),
          primaryColor: 'var(--chart-violet)',
          formatVal: v => v.toLocaleString(t('zh-CN', 'en-US')),
        })}
        ${buildLineChart({
          id: 'paid',
          title: t('每日新增付费用户', 'New customers'),
          subtitle: t('首次完成 Pro 付款的独立用户数', 'People buying Pro for the first time each day'),
          series: st.series,
          primaryKey: 'newPaidUsers',
          primaryLabel: t('新增付费用户', 'First purchases'),
          primaryColor: 'var(--chart-orange)',
          formatVal: v => v.toLocaleString(t('zh-CN', 'en-US')),
        })}
        ${buildLineChart({
          id: 'revenue',
          title: t('每日实收金额趋势 (¥)', 'Net revenue (¥)'),
          subtitle: t(`美元按 1:${st.usdToCnyRate} 折合人民币，已剔除退款订单`, `1 USD = ${st.usdToCnyRate} CNY, excluding refunds`),
          series: st.series,
          primaryKey: 'revenueCnyCents',
          primaryLabel: t('实收金额', 'Net revenue'),
          primaryColor: 'var(--chart-blue)',
          formatVal: (v, compact) => compact ? '¥' + Math.round(v / 100) : fmtCny(v),
        })}
      </section>

      <section class="adm-tools">
        <div class="adm-panel adm-disc-panel" id="discounts">
          <div class="adm-disc-head">
            <div>
              <h3>${stamp('discount')}${t('批量设置用户折扣', 'Account discounts')}</h3>
              <small class="acc-muted">${t('从下方用户列表勾选或直接粘贴邮箱，也可为未注册邮箱预留折扣。用户登录后可查看折后价，结账时自动生效。', 'Select accounts below or paste emails, including addresses that haven’t signed up yet. Customers see their price after sign-in and pay it at checkout without a code.')}</small>
            </div>
            <span class="auth-badge is-ok" id="adm-disc-count">${selectionLabel()}</span>
          </div>

          <form id="adm-disc-form" class="adm-disc-form">
            <div class="adm-disc-col">
              <div class="adm-disc-label-row">
                <label class="auth-label" for="adm-disc-emails">${t('目标邮箱（每行或逗号分隔）', 'Emails, separated by lines or commas')}</label>
                <div class="adm-disc-quick">
                  <button type="button" class="auth-link" data-pick="all">${t('全选当前列表', 'Select visible')}</button>
                  <button type="button" class="auth-link" data-pick="unpaid">${t('仅选未付费', 'All unpaid')}</button>
                  <button type="button" class="auth-link" data-pick="paid">${t('仅选已付费', 'All paid')}</button>
                  <button type="button" class="auth-link" data-pick="clear">${t('清空', 'Clear')}</button>
                </div>
              </div>
              <textarea id="adm-disc-emails" class="auth-input adm-disc-textarea" rows="5" placeholder="user1@example.com&#10;user2@example.com">${esc(selectedText)}</textarea>
            </div>

            <div class="adm-disc-col">
              <label class="auth-label">${t('任意折扣设置（快捷预设或自定义）', 'Preset or custom discount')}</label>
              <div class="adm-disc-presets">
                ${DISC_PRESETS.map(pr => `<button type="button" class="adm-preset ${Math.abs(state.discPercent - pr.pct) < 0.001 ? 'is-active' : ''}" data-preset-pct="${pr.pct}">${esc(t(pr.label, `${pr.pct}% off`))}</button>`).join('')}
              </div>
              <div class="adm-disc-inputs">
                <label>
                  <span>${t('折数（0–9.999 折）', 'Price in tenths (0–9.999)')}</span>
                  <input id="adm-disc-fold" type="number" required class="auth-input" min="0" max="9.999" step="0.001" value="${esc(curFold)}">
                </label>
                <label>
                  <span>${t('立减百分比（0.01%–100%）', 'Percent off (0.01–100%)')}</span>
                  <input id="adm-disc-pct" type="number" required class="auth-input" min="0.01" max="100" step="0.01" value="${esc(state.discPercent)}">
                </label>
              </div>
              <div class="adm-disc-preview" id="adm-disc-preview"></div>
            </div>

            <div class="adm-disc-options">
              <div class="adm-disc-plans">
                <span class="auth-label">${t('适用套餐：', 'Plans')}</span>
                ${['month', 'quarter', 'year'].map(p => `<label class="adm-check"><input type="checkbox" name="disc-plan" value="${p}" ${state.discPlans.has(p) ? 'checked' : ''}> ${planName(p)}</label>`).join('')}
              </div>
              <label class="adm-inline-field">
                <span>${t('可用次数', 'Use limit')}</span>
                <select id="adm-disc-max-uses" class="auth-input">
                  <option value="1" ${state.discMaxUses === 1 ? 'selected' : ''}>${t('限用 1 次', 'Once')}</option>
                  <option value="3" ${state.discMaxUses === 3 ? 'selected' : ''}>${t('限用 3 次', '3 times')}</option>
                  <option value="10" ${state.discMaxUses === 10 ? 'selected' : ''}>${t('限用 10 次', '10 times')}</option>
                  <option value="0" ${state.discMaxUses === 0 ? 'selected' : ''}>${t('不限次数', 'Unlimited')}</option>
                </select>
              </label>
              <label class="adm-inline-field">
                <span>${t('有效期', 'Expiry')}</span>
                <select id="adm-disc-valid-days" class="auth-input">
                  <option value="7" ${state.discValidDays === 7 ? 'selected' : ''}>${t('7 天', '7 days')}</option>
                  <option value="30" ${state.discValidDays === 30 ? 'selected' : ''}>${t('30 天', '30 days')}</option>
                  <option value="90" ${state.discValidDays === 90 ? 'selected' : ''}>${t('90 天', '90 days')}</option>
                  <option value="0" ${state.discValidDays === 0 ? 'selected' : ''}>${t('永久有效', 'No expiry')}</option>
                </select>
              </label>
              <input id="adm-disc-note" type="text" class="auth-input" maxlength="120" placeholder="${t('备注（选填，如：内测 VIP 专属）', 'Note (optional)')}" value="${esc(state.discNote)}">
              <label class="adm-check"><input type="checkbox" id="adm-disc-mail" ${state.discSendEmail ? 'checked' : ''}> ${t('自动发送专属折扣通知邮件（Resend）', 'Email customers via Resend')}</label>
              <div class="adm-disc-actions">
                <button type="submit" class="btn primary" id="adm-disc-submit">${t('批量应用折扣', 'Apply discounts')}</button>
                <button type="button" class="btn ghost" id="adm-disc-revoke">${t('批量取消已选折扣', 'Remove selected discounts')}</button>
              </div>
            </div>
          </form>
          <div class="adm-issue-result" id="adm-disc-result" hidden></div>
        </div>

        <div class="adm-panel" id="issue">
          <h3>${stamp('issue')}${t('签发激活码', 'Issue an activation code')}</h3>
          <form class="adm-issue-form" id="adm-issue-form">
            <input type="email" id="adm-issue-email" class="auth-input" placeholder="${t('接收邮箱（选填，填后可自动发邮件）', 'Recipient email (optional)')}">
            <select id="adm-issue-plan" class="auth-input">
              <option value="month">${t('Pro 月卡（1 个月）', 'Pro monthly (1 month)')}</option>
              <option value="quarter">${t('Pro 季卡（3 个月）', 'Pro quarterly (3 months)')}</option>
              <option value="year">${t('Pro 年卡（12 个月）', 'Pro annual (12 months)')}</option>
            </select>
            <label class="adm-check"><input type="checkbox" id="adm-issue-mail" checked> ${t('自动通过 Resend 发送激活码邮件', 'Email the code via Resend')}</label>
            <button type="submit" class="btn primary" ${state.issuing ? 'disabled' : ''}>${t('立即签发激活码', 'Issue code')}</button>
          </form>
          <div class="adm-issue-result" id="adm-issue-result" role="status" hidden></div>
        </div>
      </section>

      ${Array.isArray(st.purchasesByChannel) ? `
      <section class="adm-panel">
        <h3>${stamp('revenue')}${t(`近 ${st.days} 天各渠道的付费买家与订单`, `Paying buyers and orders by source · ${st.days} days`)}</h3>
        <p class="acc-muted">${t('仅统计 Waffo 已确认实收的正额订单。金额待核、退款和撤销按原订单日期单列。缺少渠道记录的订单归入未知。', 'Only confirmed positive Waffo charges count as paid. Unverified and reversed orders appear separately by original order date. Untagged orders appear under Unknown.')}</p>
        <div class="acc-table-wrap"><table class="acc-table">
          <thead><tr><th>${t('渠道','Source')}</th><th>${t('独立付费买家','Unique buyers')}</th><th>${t('首购买家','First-time buyers')}</th><th>${t('实付订单','Paid orders')}</th><th>${t('人民币订单 / 实收','CNY orders / total')}</th><th>${t('美元订单 / 实收','USD orders / total')}</th><th>${t('金额待核','Unverified')}</th><th>${t('退款或撤销','Reversed')}</th></tr></thead>
          <tbody>${st.purchasesByChannel.map(r => `<tr>
            <td>${r.channel === 'unknown' ? t('未知','Unknown') : esc(r.channel)}</td>
            <td>${esc(String(r.buyers ?? '—'))}</td><td>${esc(String(r.firstBuyers ?? '—'))}</td>
            <td>${esc(String(r.cnyOrders == null ? '—' : r.paid))}</td>
            <td>${esc(String(r.cnyOrders ?? '—'))} / ${esc(fmtCurrency('CNY',r.CNY))}</td>
            <td>${esc(String(r.usdOrders ?? '—'))} / ${esc(fmtCurrency('USD',r.USD))}</td>
            <td>${esc(String(r.pendingAmount))}</td><td>${esc(String(r.refunded))}</td></tr>`).join('') || `<tr><td colspan="8">${t('本期暂无订单','No orders in this period')}</td></tr>`}</tbody>
        </table></div>
        <p class="acc-muted">${t('每个渠道按邮箱去重，缺少有效邮箱的订单只计订单和实收。同一买家可能在多个渠道购买，各渠道买家数不能直接相加。首购仅归属该邮箱历史上最早一笔有效实付的渠道。', 'Each source counts a buyer once per email. Orders without a valid email count only toward orders and revenue. Buyers can use several sources, so do not add unique buyer counts across rows. A first-time buyer counts only for the source of their earliest valid payment on record.')}</p>
      </section>` : ''}

      <section class="adm-tables">
        <div class="adm-panel" id="orders">
          <h3>${stamp('paid')}${t(`最近订单（${st.recentOrders.length}）`, `Recent orders (${st.recentOrders.length})`)}</h3>
          ${!st.recentOrders.length ? `<p class="acc-muted">${t('暂无订单记录。', 'No orders yet.')}</p>` : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead><tr><th>${t('时间', 'Date')}</th><th>${t('订单号', 'Order ID')}</th><th>${t('邮箱', 'Email')}</th><th>${t('套餐', 'Plan')}</th><th>${t('实付', 'Paid')}</th><th>${t('来源/状态', 'Source / status')}</th><th>${t('操作', 'Actions')}</th></tr></thead>
                <tbody>
                  ${st.recentOrders.map(o => `
                    <tr>
                      <td>${esc(fmtTime(o.createdAt))}</td>
                      <td><code>${esc(o.orderId)}</code></td>
                      <td>${esc(o.email || '—')}</td>
                      <td>${esc(planName(o.plan))}</td>
                      <td>${o.amountCents > 0 ? esc(fmtCurrency(o.currency, o.amountCents)) : t('内部赠卡', 'Complimentary')}</td>
                      <td><span class="auth-badge ${o.status === 'paid' ? 'is-ok' : o.status === 'refunded' ? 'is-bad' : 'is-warn'}">${esc(o.source)} · ${esc(o.status)}</span>
                        ${o.source === 'waffo' && o.channel ? `<small style="display:block">${esc([o.channel,o.medium,o.campaign,o.landing,o.entry].filter(Boolean).join(' · '))}</small>` : ''}</td>
                      <td class="adm-ops">
                        <button type="button" class="auth-link adm-act" data-verb="reset" data-order="${esc(o.orderId)}">${t('清空设备', 'Reset devices')}</button>
                        ${o.status !== 'refunded' ? `<button type="button" class="auth-link is-bad adm-act" data-verb="revoke" data-order="${esc(o.orderId)}">${t('吊销', 'Revoke')}</button>` : ''}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="adm-panel" id="accounts">
          <div class="adm-users-head">
            <h3>${stamp('users')}${t(`注册用户列表（${filteredUsers.length} / ${st.recentUsers.length}）`, `Accounts (${filteredUsers.length} / ${st.recentUsers.length})`)}</h3>
            <div class="adm-users-filter">
              <input type="search" id="adm-user-search" class="auth-input adm-search" placeholder="${t('搜索邮箱或昵称…', 'Search email or name…')}" value="${esc(state.userSearch)}">
              <div class="adm-ranges" role="group" aria-label="${t('筛选用户', 'Filter users')}">
                ${[
                  ['all', t('全部', 'All')],
                  ['unpaid', t('未付费', 'Unpaid')],
                  ['paid', t('已付费', 'Paid')],
                  ['discounted', t('有折扣', 'Discounted')],
                ].map(([k, lbl]) => `<button type="button" class="${state.userFilter === k ? 'is-active' : ''}" data-user-filter="${k}" aria-pressed="${state.userFilter === k}">${lbl}</button>`).join('')}
              </div>
            </div>
          </div>
          ${!filteredUsers.length ? `<p class="acc-muted">${t('暂无符合条件的注册用户。', 'No accounts match this filter.')}</p>` : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead>
                  <tr>
                    <th><input type="checkbox" id="adm-check-all" ${allChecked ? 'checked' : ''} aria-label="${t('全选', 'Select all')}"></th>
                    <th>${t('注册时间', 'Signed up')}</th>
                    <th>${t('邮箱', 'Email')}</th>
                    <th>${t('方式', 'Method')}</th>
                    <th>${t('实付订单', 'Paid orders')}</th>
                    <th>${t('当前折扣', 'Discount')}</th>
                    <th>${t('最近登录', 'Last sign-in')}</th>
                    <th>${t('操作', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredUsers.map(u => {
                    const emailKey = u.email.toLowerCase();
                    const checked = state.selectedEmails.has(emailKey);
                    const d = u.discount;
                    const discBadge = d
                      ? `<span class="auth-badge ${d.usable ? 'is-ok' : 'is-warn'}">${esc(fmtDiscountBadge(d))}${!d.usable ? t(' (已失效)', ' (Inactive)') : ''}</span>`
                      : '<span class="acc-muted">—</span>';
                    return `
                      <tr>
                        <td><input type="checkbox" class="adm-user-check" data-email="${esc(emailKey)}" ${checked ? 'checked' : ''}></td>
                        <td>${esc(fmtTime(u.created))}</td>
                        <td>${esc(u.email)}</td>
                        <td><span class="auth-badge">${esc(u.provider)}</span></td>
                        <td>${u.paidCount > 0 ? `<span class="is-ok">${u.paidCount}${t(' 笔', '')}</span>` : '0'}</td>
                        <td>${discBadge}</td>
                        <td>${esc(fmtTime(u.lastLogin))}</td>
                        <td class="adm-ops">
                          ${d ? `<button type="button" class="auth-link is-bad adm-disc-one-revoke" data-email="${esc(emailKey)}">${t('取消折扣', 'Remove discount')}</button>` : `<button type="button" class="auth-link adm-disc-one-pick" data-email="${esc(emailKey)}">${t('选中打折', 'Select for discount')}</button>`}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="adm-panel">
          <h3>${stamp('discount')}${t(`已生效专属折扣（${discounts.length}）`, `Assigned discounts (${discounts.length})`)}</h3>
          ${!discounts.length ? `<p class="acc-muted">${t('暂无已配置的专属折扣。', 'No discounts assigned.')}</p>` : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead><tr><th>${t('邮箱', 'Email')}</th><th>${t('折扣', 'Discount')}</th><th>${t('适用套餐', 'Plans')}</th><th>${t('已用 / 上限', 'Uses / limit')}</th><th>${t('有效期', 'Expiry')}</th><th>${t('备注', 'Note')}</th><th>${t('操作', 'Actions')}</th></tr></thead>
                <tbody>
                  ${discounts.map(d => `
                    <tr>
                      <td>${esc(d.email)}</td>
                      <td><span class="auth-badge ${d.usable ? 'is-ok' : 'is-warn'}">${esc(discountLabel(d))}</span></td>
                      <td>${esc(fmtPlanList(d.plans))}</td>
                      <td>${d.usedCount} / ${d.maxUses === 0 ? t('不限', 'Unlimited') : d.maxUses}</td>
                      <td>${esc(fmtExpDate(d.expiresAt))}</td>
                      <td>${esc(d.note || '—')}</td>
                      <td><button type="button" class="auth-link is-bad adm-disc-one-revoke" data-email="${esc(d.email)}">${t('取消', 'Remove')}</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>
    `;

    // Refreshing statistics or filtering users must not discard an unmailed code.
    if (issueResult) root.querySelector('#adm-issue-result').replaceWith(issueResult);

    root.querySelectorAll('[data-days]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.days = Number(btn.dataset.days);
        loadStats();
      });
    });

    root.querySelector('#adm-refresh')?.addEventListener('click', loadStats);

    // One focus stop per plot. The latest observation is visible even without hover.
    root.querySelectorAll('[data-chart-card]').forEach(card => {
      const plot = card.querySelector('.adm-svg');
      const readout = card.querySelector('[data-tip]');
      const points = [...plot.querySelectorAll('.adm-hit')];
      let active;
      const select = index => {
        const next = Math.min(points.length - 1, Math.max(0, index));
        if (next === active) return;
        points[active]?.classList.remove('is-current');
        active = next;
        const point = points[active];
        point.classList.add('is-current');
        const d = point.dataset;
        readout.textContent = d.day + ' · ' + d.l1 + ' ' + d.v1 + (d.v2 === undefined ? '' : ' / ' + d.l2 + ' ' + d.v2);
        plot.setAttribute('aria-valuenow', active + 1);
        plot.setAttribute('aria-valuetext', readout.textContent);
      };
      points.forEach((hit, i) => hit.addEventListener('pointerenter', () => select(i)));
      plot.addEventListener('keydown', event => {
        const move = { ArrowLeft:active - 1, ArrowDown:active - 1, ArrowRight:active + 1,
          ArrowUp:active + 1, Home:0, End:points.length - 1 };
        if (!Object.hasOwn(move, event.key)) return;
        event.preventDefault();
        select(move[event.key]);
      });
      select(points.length - 1);
    });

    // Batch discount controls & live sync
    const syncDiscUi = () => {
      const cnt = root.querySelector('#adm-disc-count');
      if (cnt) cnt.textContent = selectionLabel();
      const ta = root.querySelector('#adm-disc-emails');
      if (ta) ta.value = [...state.selectedEmails].join('\n');
      root.querySelectorAll('.adm-user-check').forEach(cb => {
        cb.checked = state.selectedEmails.has(cb.dataset.email);
      });
      const allBox = root.querySelector('#adm-check-all');
      if (allBox) {
        const list = getFilteredUsers();
        allBox.checked = list.length > 0 && list.every(u => state.selectedEmails.has(u.email.toLowerCase()));
      }
    };

    const updateDiscPreview = () => {
      const preview = root.querySelector('#adm-disc-preview');
      if (!preview) return;
      preview.innerHTML = state.discPercent == null ? '' : ['month', 'quarter', 'year'].map(p => {
        const base = PLAN_BASE_CENTS[p];
        const dCny = calcDiscountedCents(base.CNY, state.discPercent);
        const dUsd = calcDiscountedCents(base.USD, state.discPercent);
        return `<div class="adm-disc-preview-item"><span>${planName(p)}</span><s>${fmtCurrency('CNY', base.CNY)}</s><strong>${fmtCurrency('CNY', dCny)}</strong><small>(${fmtCurrency('USD', dUsd)})</small></div>`;
      }).join('');
      root.querySelectorAll('[data-preset-pct]').forEach(btn => {
        btn.classList.toggle('is-active', Math.abs(state.discPercent - Number(btn.dataset.presetPct)) < 0.001);
      });
    };

    root.querySelector('#adm-disc-emails')?.addEventListener('input', e => {
      const tokens = String(e.target.value || '').split(/[\s,;，；]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      state.selectedEmails = new Set(tokens);
      const cnt = root.querySelector('#adm-disc-count');
      if (cnt) cnt.textContent = selectionLabel();
      root.querySelectorAll('.adm-user-check').forEach(cb => {
        cb.checked = state.selectedEmails.has(cb.dataset.email);
      });
    });

    root.querySelectorAll('[data-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.pick;
        const users = getFilteredUsers();
        if (mode === 'clear') state.selectedEmails.clear();
        else if (mode === 'all') users.forEach(u => state.selectedEmails.add(u.email.toLowerCase()));
        else if (mode === 'unpaid') {
          state.selectedEmails.clear();
          (st.recentUsers || []).filter(u => !(u.paidCount > 0)).forEach(u => state.selectedEmails.add(u.email.toLowerCase()));
        } else if (mode === 'paid') {
          state.selectedEmails.clear();
          (st.recentUsers || []).filter(u => u.paidCount > 0).forEach(u => state.selectedEmails.add(u.email.toLowerCase()));
        }
        syncDiscUi();
      });
    });

    root.querySelector('#adm-check-all')?.addEventListener('change', e => {
      const list = getFilteredUsers();
      if (e.target.checked) list.forEach(u => state.selectedEmails.add(u.email.toLowerCase()));
      else list.forEach(u => state.selectedEmails.delete(u.email.toLowerCase()));
      syncDiscUi();
    });

    root.querySelectorAll('.adm-user-check').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.selectedEmails.add(cb.dataset.email);
        else state.selectedEmails.delete(cb.dataset.email);
        syncDiscUi();
      });
    });

    updateDiscPreview();
    root.querySelectorAll('[data-preset-pct]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.discPercent = Number(btn.dataset.presetPct);
        const pctEl = root.querySelector('#adm-disc-pct');
        const foldEl = root.querySelector('#adm-disc-fold');
        if (pctEl) pctEl.value = state.discPercent;
        if (foldEl) foldEl.value = pctToFold(state.discPercent);
        updateDiscPreview();
      });
    });

    root.querySelector('#adm-disc-fold')?.addEventListener('input', e => {
      state.discPercent = e.target.validity.valid ? foldToPct(e.target.valueAsNumber) : null;
      const pctEl = root.querySelector('#adm-disc-pct');
      if (pctEl) pctEl.value = state.discPercent ?? '';
      updateDiscPreview();
    });

    root.querySelector('#adm-disc-pct')?.addEventListener('input', e => {
      state.discPercent = e.target.validity.valid ? e.target.valueAsNumber : null;
      const foldEl = root.querySelector('#adm-disc-fold');
      if (foldEl) foldEl.value = state.discPercent == null ? '' : pctToFold(state.discPercent);
      updateDiscPreview();
    });

    root.querySelectorAll('input[name="disc-plan"]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) state.discPlans.add(cb.value);
        else state.discPlans.delete(cb.value);
      });
    });

    root.querySelector('#adm-disc-max-uses')?.addEventListener('change', e => { state.discMaxUses = Number(e.target.value); });
    root.querySelector('#adm-disc-valid-days')?.addEventListener('change', e => { state.discValidDays = Number(e.target.value); });
    root.querySelector('#adm-disc-note')?.addEventListener('input', e => { state.discNote = e.target.value; });
    root.querySelector('#adm-disc-mail')?.addEventListener('change', e => { state.discSendEmail = e.target.checked; });

    root.querySelector('#adm-disc-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const out = root.querySelector('#adm-disc-result');
      const emailsRaw = root.querySelector('#adm-disc-emails')?.value || '';
      const emails = emailsRaw.split(/[\s,;，；]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      const plans = [...state.discPlans];
      out.hidden = false;
      if (!emails.length) { out.textContent = t('请先勾选或输入至少一个用户邮箱。', 'Select a user or enter at least one email address.'); return; }
      if (!plans.length) { out.textContent = t('请至少勾选一个适用套餐。', 'Select at least one plan.'); return; }
      if (!(state.discPercent > 0 && state.discPercent <= 100)) { out.textContent = t('折扣立减百分比必须在 0.01 到 100 之间。', 'Enter a discount between 0.01% and 100%.'); return; }
      const submitBtn = root.querySelector('#adm-disc-submit');
      submitBtn.disabled = true;
      out.textContent = t(`正在为 ${emails.length} 位用户批量应用折扣…`, `Applying discounts to ${emails.length} accounts…`);
      try {
        const res = await window.XPilotAuth.api('/admin/discounts/batch', {
          method: 'POST',
          body: JSON.stringify({
            emails,
            percentOff: state.discPercent,
            plans,
            maxUses: state.discMaxUses,
            validDays: state.discValidDays,
            note: state.discNote,
            sendEmail: state.discSendEmail,
          }),
        });
        const label = discountLabel(res);
        const mailInfo = state.discSendEmail ? t(
          ` · 邮件已发 ${res.emailsSent} 封${res.emailsFailed ? `（失败 ${res.emailsFailed}）` : ''}`,
          ` · Emails sent ${res.emailsSent}${res.emailsFailed ? ` (failed ${res.emailsFailed})` : ''}`
        ) : '';
        const invInfo = res.invalidEmails?.length ? t(' · 忽略无效邮箱：', ' · Invalid addresses skipped: ') + res.invalidEmails.join(', ') : '';
        out.innerHTML = `<strong>${t(`已成功为 ${res.updatedCount} 位用户设置 ${esc(label)}`, `Applied ${esc(label)} to ${res.updatedCount} accounts`)}</strong>${esc(mailInfo)}${esc(invInfo)}`;
        await loadStats();
        const nextOut = root.querySelector('#adm-disc-result');
        if (nextOut) { nextOut.hidden = false; nextOut.innerHTML = out.innerHTML; }
      } catch (err) {
        submitBtn.disabled = false;
        out.textContent = t('设置失败：', 'Could not apply discount: ') + (err.code || err.message);
      }
    });

    const revokeEmails = async emails => {
      const out = root.querySelector('#adm-disc-result');
      try {
        const res = await window.XPilotAuth.api('/admin/discounts/revoke', {
          method: 'POST',
          body: JSON.stringify({ emails }),
        });
        await loadStats();
        const nextOut = root.querySelector('#adm-disc-result');
        if (nextOut) {
          nextOut.hidden = false;
          nextOut.textContent = t(`已取消 ${res.revokedCount} 位用户的专属折扣。`, `Discounts removed for ${res.revokedCount} accounts.`);
        }
      } catch (err) {
        if (out) { out.hidden = false; out.textContent = t('取消失败：', 'Could not remove discount: ') + (err.code || err.message); }
      }
    };

    root.querySelector('#adm-disc-revoke')?.addEventListener('click', async () => {
      const emailsRaw = root.querySelector('#adm-disc-emails')?.value || '';
      const emails = emailsRaw.split(/[\s,;，；]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      if (!emails.length) { alert(t('请先勾选或输入要取消折扣的用户邮箱。', 'Select a user or enter an email address first.')); return; }
      if (!confirm(t(`确定取消这 ${emails.length} 位用户的专属折扣吗？`, `Remove discounts for ${emails.length} accounts?`))) return;
      await revokeEmails(emails);
    });

    root.querySelectorAll('.adm-disc-one-revoke').forEach(btn => {
      btn.addEventListener('click', async () => {
        const email = btn.dataset.email;
        if (!confirm(t(`确定取消 ${email} 的专属折扣吗？`, `Remove the discount for ${email}?`))) return;
        btn.disabled = true;
        await revokeEmails([email]);
      });
    });

    root.querySelectorAll('.adm-disc-one-pick').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedEmails.add(btn.dataset.email);
        syncDiscUi();
        root.querySelector('.adm-disc-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    root.querySelector('#adm-user-search')?.addEventListener('input', e => {
      state.userSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderDashboard();
      const input = root.querySelector('#adm-user-search');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    });

    root.querySelectorAll('[data-user-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.userFilter = btn.dataset.userFilter;
        renderDashboard();
      });
    });

    // Quick manual issue
    root.querySelector('#adm-issue-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (state.issuing) return;
      state.issuing = true;
      e.currentTarget.querySelector('button[type=submit]').disabled = true;
      const email = root.querySelector('#adm-issue-email').value.trim().toLowerCase();
      const plan = root.querySelector('#adm-issue-plan').value;
      const sendEmail = root.querySelector('#adm-issue-mail').checked;
      const out = root.querySelector('#adm-issue-result');
      // The API accepts a caller-supplied order ID. A lost response can
      // follow a successful issue, so keep that ID for same-page retries.
      const key = plan + '/' + email;
      const orderId = state.unresolvedOrders.get(key) || 'ADM_' + crypto.randomUUID();
      state.unresolvedOrders.set(key, orderId);
      out.hidden = false;
      out.textContent = t('正在签发激活码…', 'Issuing code…');
      try {
        const res = await window.XPilotAuth.api('/admin', {
          method: 'POST',
          body: JSON.stringify({ verb: 'issue', orderId, plan, email, sendEmail }),
          signal: globalThis.AbortSignal?.timeout?.(30000),
        });
        if (!root.contains(out)) return;
        state.unresolvedOrders.delete(key);
        const mail = sendEmail && email
          ? t('，已请求发送邮件，请核对收件箱 ', ' · Email requested. Check the inbox for ') + esc(email) : '';
        out.innerHTML = `<strong>${t('签发成功', 'Code issued')}</strong> · ${t('订单', 'Order')} <code>${esc(res.orderId)}</code>${mail}<br><code class="adm-code-box">${esc(res.code)}</code>`;
        await loadStats();
      } catch (err) {
        const message = err.code === 'duplicate_order'
          ? t('订单已存在，请核对订单记录，避免再次签发。', 'Order already exists. Check the order before issuing another code.')
          : t('未确认签发结果，请先核对订单记录。本页重试将沿用订单号。', 'Issue status unknown. Check orders first. Retrying here reuses the order ID.');
        out.textContent = message + ' ' + orderId + ' · ' + (err.code || err.message);
      } finally {
        state.issuing = false;
        const submit = root.querySelector('#adm-issue-form button[type=submit]');
        if (submit) submit.disabled = false;
      }
    });

    // Order actions
    root.querySelectorAll('.adm-act').forEach(btn => {
      btn.addEventListener('click', async () => {
        const verb = btn.dataset.verb;
        const orderId = btn.dataset.order;
        if (verb === 'revoke' && !confirm(t(`确定吊销订单 ${orderId} 吗？该激活码将立即失效。`, `Revoke order ${orderId}? The activation code will stop working immediately.`))) return;
        btn.disabled = true;
        try {
          await window.XPilotAuth.api('/admin', {
            method: 'POST',
            body: JSON.stringify({ verb, orderId }),
          });
          await loadStats();
        } catch (err) {
          btn.disabled = false;
          alert(t('操作失败：', 'Action failed: ') + (err.code || err.message));
        }
      });
    });
  }

  let statsRevision = 0;
  async function loadStats() {
    const revision = ++statsRevision;
    try {
      const stats = await window.XPilotAuth.api(`/admin/stats?days=${state.days}`, { method: 'GET' });
      if (revision !== statsRevision) return;
      state.stats = stats;
      root.querySelector('#adm-issue-result [role=alert]')?.remove();
      renderDashboard();
    } catch (e) {
      if (e.code === 'unauthorized' || e.status === 401 || e.status === 403) {
        ++statsRevision;
        state.stats = null;
        renderGate(state.user ? 'forbidden' : 'login');
      } else if (revision === statsRevision) {
        const issue = root.querySelector('#adm-issue-result:not([hidden])');
        if (issue) {
          const warning = issue.querySelector('[role=alert]') || document.createElement('p');
          warning.setAttribute('role', 'alert');
          warning.textContent = t('统计数据刷新失败，请稍后重试。', 'Could not refresh statistics. Try again later.');
          issue.append(warning);
          return;
        }
        root.dataset.view = 'error';
        root.innerHTML = `<div class="acc-empty"><p><span data-zh="加载统计失败：" data-en="Could not load stats: ">${t('加载统计失败：', 'Could not load stats: ')}</span>${esc(e.code || 'unavailable')}</p></div>`;
      }
    }
  }

  async function init() {
    const authState = await window.XPilotAuth.ready;
    state.user = authState.user;
    if (!state.user) { renderGate('login'); return; }
    if (!state.user.isAdmin) { renderGate('forbidden'); return; }
    await loadStats();
    // The fragment target only exists after the first authenticated render.
    if (/^#(discounts|issue|orders|accounts)$/.test(location.hash)) {
      root.querySelector(location.hash)?.scrollIntoView({ block: 'start' });
    }
  }

  document.querySelectorAll('[name="site-lang"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const view = root.dataset.view;
      if (view === 'login' || view === 'forbidden') renderGate(view);
      if (view === 'dashboard' && !root.querySelector('button:disabled')) {
        // Translate from the current snapshot. Keep drafts and issued codes in place.
        const fields = root.querySelectorAll('form :is(input, select, textarea)[id]');
        const message = root.querySelector('#adm-disc-result');
        renderDashboard();
        fields.forEach(field => {
          const next = root.querySelector('#' + field.id);
          if (field.type === 'checkbox') next.checked = field.checked;
          else next.value = field.value;
        });
        root.querySelector('#adm-disc-result').replaceWith(message);
      }
    });
  });

  init();
})();
