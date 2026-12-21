'use strict';
(() => {
  const root = document.getElementById('admin-root');
  if (!root) return;

  const state = {
    days: 30,
    stats: null,
    user: null,
    activeChartTip: null,
    selectedEmails: new Set(),
    userSearch: '',
    userFilter: 'all',
    discPercent: 20,
    discPlans: new Set(['month', 'quarter', 'year']),
    discMaxUses: 1,
    discValidDays: 30,
    discNote: '',
    discSendEmail: false,
  };

  const PLAN_NAMES = { month: '月卡', quarter: '季卡', year: '年卡' };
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
    return Number(((100 - Number(pct)) / 10).toFixed(2));
  }

  function foldToPct(fold) {
    return Number((100 - Number(fold) * 10).toFixed(2));
  }

  function fmtDiscountBadge(d) {
    if (!d) return '';
    const label = d.percentOff === 100 ? '免单' : `${d.fold}折`;
    const left = d.maxUses === 0 ? '不限' : `剩${d.remainingUses}次`;
    return `${label} · ${left}`;
  }

  function fmtPlanList(plans) {
    if (!Array.isArray(plans) || !plans.length) return '—';
    return plans.map(p => PLAN_NAMES[p] || p).join(' / ');
  }

  function fmtExpDate(ms) {
    if (!ms) return '永久有效';
    return new Date(ms).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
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
    return '¥' + ((cents || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtCurrency(cur, cents) {
    const n = ((cents || 0) / 100).toFixed(2);
    if (cur === 'CNY') return `¥${n}`;
    if (cur === 'USD') return `$${n}`;
    return `${cur} ${n}`;
  }

  function fmtTime(ms) {
    if (!ms) return '—';
    return new Date(ms).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function buildLineChart({ id, title, subtitle, series, primaryKey, primaryLabel, primaryColor, secondaryKey, secondaryLabel, secondaryColor, formatVal }) {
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
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#ffffff14" stroke-dasharray="3 3"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8b88a8" font-size="11">${esc(formatVal(val, true))}</text>`;
    }).join('');

    const labelIdxs = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i);
    const xLabels = labelIdxs.map(i => `<text x="${xAt(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" fill="#8b88a8" font-size="11">${esc(series[i].day.slice(5))}</text>`).join('');

    const slotW = innerW / Math.max(n, 1);
    const hitBars = series.map((d, i) => {
      const x = xAt(i);
      const v1 = Number(d[primaryKey] || 0);
      const v2 = secondaryKey ? Number(d[secondaryKey] || 0) : null;
      return `<g class="adm-hit" data-day="${esc(d.day)}" data-v1="${esc(formatVal(v1, false))}" data-l1="${esc(primaryLabel)}" ${secondaryKey ? `data-v2="${esc(formatVal(v2, false))}" data-l2="${esc(secondaryLabel)}"` : ''}>
        <rect x="${(x - slotW / 2).toFixed(1)}" y="${padT}" width="${Math.max(slotW, 8).toFixed(1)}" height="${innerH}" fill="transparent"/>
        <circle class="adm-dot" cx="${x.toFixed(1)}" cy="${yAt(v1).toFixed(1)}" r="4" fill="${primaryColor}" stroke="#0b0c18" stroke-width="2"/>
      </g>`;
    }).join('');

    const totalPeriod = series.reduce((acc, d) => acc + Number(d[primaryKey] || 0), 0);
    return `
      <div class="adm-chart-card" data-chart-card>
        <div class="adm-chart-head">
          <div>
            <h3>${esc(title)}</h3>
            <small>${esc(subtitle)}</small>
          </div>
          <div class="adm-chart-stat">
            <strong>${esc(formatVal(totalPeriod, false))}</strong>
            <small>近 ${series.length} 天合计</small>
          </div>
        </div>
        <div class="adm-chart-legend">
          <span><i style="background:${primaryColor}"></i>${esc(primaryLabel)}</span>
          ${secondaryKey ? `<span><i style="background:${secondaryColor}"></i>${esc(secondaryLabel)}</span>` : ''}
          <span class="adm-tip-readout" data-tip>悬停查看每日明细</span>
        </div>
        <svg class="adm-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <defs>
            <linearGradient id="grad-${id}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.38"/>
              <stop offset="100%" stop-color="${primaryColor}" stop-opacity="0.02"/>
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
    if (mode === 'login') {
      root.innerHTML = `
        <div class="acc-login-wrap">
          <div class="acc-login-card">
            <div class="auth-kicker">XPILOT ADMIN</div>
            <h2>管理员登录</h2>
            <p class="acc-login-sub">请先使用管理员邮箱（Google 或邮箱验证码）登录，系统将自动识别管理员权限。</p>
            <a class="btn primary auth-submit" href="/account/?next=/admin/">前往登录 →</a>
          </div>
        </div>
      `;
    } else {
      root.innerHTML = `
        <div class="acc-login-wrap">
          <div class="acc-login-card">
            <div class="auth-kicker">ACCESS DENIED</div>
            <h2>仅限管理员访问</h2>
            <p class="acc-login-sub">当前登录邮箱（${esc(state.user?.email || '')}）不在管理员白名单中。</p>
            <a class="btn ghost auth-submit" href="/account/">返回会员中心</a>
          </div>
        </div>
      `;
    }
  }

  function renderDashboard() {
    const st = state.stats;
    if (!st) return;
    const s = st.summary;
    const curCny = s.revenueByCurrency?.CNY || 0;
    const curUsd = s.revenueByCurrency?.USD || 0;

    const filteredUsers = getFilteredUsers();
    const allChecked = filteredUsers.length > 0 && filteredUsers.every(u => state.selectedEmails.has(u.email.toLowerCase()));
    const discounts = st.discounts || [];
    const curFold = pctToFold(state.discPercent);
    const previewHtml = ['month', 'quarter', 'year'].map(p => {
      const base = PLAN_BASE_CENTS[p];
      const dCny = calcDiscountedCents(base.CNY, state.discPercent);
      const dUsd = calcDiscountedCents(base.USD, state.discPercent);
      return `<div class="adm-disc-preview-item"><span>${PLAN_NAMES[p]}</span><s>${fmtCurrency('CNY', base.CNY)}</s><strong>${fmtCurrency('CNY', dCny)}</strong><small>(${fmtCurrency('USD', dUsd)})</small></div>`;
    }).join('');
    const selectedText = [...state.selectedEmails].join('\n');

    root.innerHTML = `
      <div class="adm-header">
        <div>
          <div class="auth-kicker">XPILOT OPERATIONS · ${esc(st.today)} (北京时间)</div>
          <h1>运营数据后台</h1>
        </div>
        <div class="adm-controls">
          <div class="adm-ranges">
            ${[7, 14, 30, 90].map(d => `<button type="button" class="${state.days === d ? 'is-active' : ''}" data-days="${d}">${d} 天</button>`).join('')}
          </div>
          <button type="button" class="btn ghost" id="adm-refresh">刷新数据</button>
        </div>
      </div>

      <section class="adm-kpis">
        <article class="adm-kpi">
          <small>今日访问量 (PV / UV)</small>
          <div class="adm-kpi-val">${s.todayPv.toLocaleString()} <span class="adm-kpi-sub">/ ${s.todayUv.toLocaleString()} UV</span></div>
          <div class="adm-kpi-foot">累计总访问：${s.totalPv.toLocaleString()} PV · ${s.totalUv.toLocaleString()} UV</div>
        </article>
        <article class="adm-kpi">
          <small>累计注册用户数</small>
          <div class="adm-kpi-val">${s.totalUsers.toLocaleString()}</div>
          <div class="adm-kpi-foot"><span class="is-ok">+${s.todayUsers}</span> 今日新增注册</div>
        </article>
        <article class="adm-kpi">
          <small>累计支付用户数</small>
          <div class="adm-kpi-val">${s.totalPaidUsers.toLocaleString()}</div>
          <div class="adm-kpi-foot"><span class="is-ok">+${s.todayPaidUsers}</span> 今日新增 · 转化率 ${s.conversionRate}% · ${s.paidOrdersCount} 笔实付</div>
        </article>
        <article class="adm-kpi is-accent">
          <small>当前累计实收金额（扣退款）</small>
          <div class="adm-kpi-val">${esc(fmtCny(s.totalRevenueCnyCents))}</div>
          <div class="adm-kpi-foot">人民币 ${esc(fmtCurrency('CNY', curCny))} + 美元 ${esc(fmtCurrency('USD', curUsd))} · 今日 ${esc(fmtCny(s.todayRevenueCnyCents))}</div>
        </article>
      </section>

      <section class="adm-charts">
        ${buildLineChart({
          id: 'visits',
          title: '每日访问量趋势',
          subtitle: '页面浏览量 (PV) 与独立访客数 (UV)',
          series: st.series,
          primaryKey: 'pv',
          primaryLabel: 'PV 访问量',
          primaryColor: '#9b74ff',
          secondaryKey: 'uv',
          secondaryLabel: 'UV 独立访客',
          secondaryColor: '#5eead4',
          formatVal: v => String(v),
        })}
        ${buildLineChart({
          id: 'users',
          title: '每日新增注册用户',
          subtitle: '通过邮箱验证码或 Google 登录的新账号',
          series: st.series,
          primaryKey: 'newUsers',
          primaryLabel: '新增注册',
          primaryColor: '#6ee7b7',
          formatVal: v => String(v),
        })}
        ${buildLineChart({
          id: 'paid',
          title: '每日新增付费用户',
          subtitle: '首次完成 Pro 付款的独立用户数',
          series: st.series,
          primaryKey: 'newPaidUsers',
          primaryLabel: '新增付费用户',
          primaryColor: '#fbbf24',
          formatVal: v => String(v),
        })}
        ${buildLineChart({
          id: 'revenue',
          title: '每日实收金额趋势 (¥)',
          subtitle: `美元按 1:${st.usdToCnyRate} 折合人民币，已剔除退款订单`,
          series: st.series,
          primaryKey: 'revenueCnyCents',
          primaryLabel: '实收金额',
          primaryColor: '#c084fc',
          formatVal: (v, compact) => compact ? '¥' + Math.round(v / 100) : fmtCny(v),
        })}
      </section>

      <section class="adm-tools">
        <div class="adm-panel adm-disc-panel">
          <div class="adm-disc-head">
            <div>
              <h3>批量用户打折（专属折后价，自动锁定收银台）</h3>
              <small class="acc-muted">勾选下方用户表或粘贴任意邮箱（支持未注册邮箱预分配）。用户登录官网后自动看到折后价，Waffo 结账页直接按折后金额收费且不泄露优惠码。</small>
            </div>
            <span class="auth-badge is-ok" id="adm-disc-count">已选 ${state.selectedEmails.size} 位用户</span>
          </div>

          <form id="adm-disc-form" class="adm-disc-form">
            <div class="adm-disc-col">
              <div class="adm-disc-label-row">
                <label class="auth-label" for="adm-disc-emails">目标邮箱（每行或逗号分隔）</label>
                <div class="adm-disc-quick">
                  <button type="button" class="auth-link" data-pick="all">全选当前列表</button>
                  <button type="button" class="auth-link" data-pick="unpaid">仅选未付费</button>
                  <button type="button" class="auth-link" data-pick="paid">仅选已付费</button>
                  <button type="button" class="auth-link" data-pick="clear">清空</button>
                </div>
              </div>
              <textarea id="adm-disc-emails" class="auth-input adm-disc-textarea" rows="5" placeholder="user1@example.com&#10;user2@example.com">${esc(selectedText)}</textarea>
            </div>

            <div class="adm-disc-col">
              <label class="auth-label">任意折扣设置（快捷预设或自定义）</label>
              <div class="adm-disc-presets">
                ${DISC_PRESETS.map(pr => `<button type="button" class="adm-preset ${Math.abs(state.discPercent - pr.pct) < 0.001 ? 'is-active' : ''}" data-preset-pct="${pr.pct}">${esc(pr.label)}</button>`).join('')}
              </div>
              <div class="adm-disc-inputs">
                <label>
                  <span>折数（0–9.99 折）</span>
                  <input id="adm-disc-fold" type="number" class="auth-input" min="0" max="9.99" step="0.01" value="${esc(curFold)}">
                </label>
                <label>
                  <span>立减百分比（0.01%–100%）</span>
                  <input id="adm-disc-pct" type="number" class="auth-input" min="0.01" max="100" step="0.01" value="${esc(state.discPercent)}">
                </label>
              </div>
              <div class="adm-disc-preview" id="adm-disc-preview">${previewHtml}</div>
            </div>

            <div class="adm-disc-options">
              <div class="adm-disc-plans">
                <span class="auth-label">适用套餐：</span>
                ${['month', 'quarter', 'year'].map(p => `<label class="adm-check"><input type="checkbox" name="disc-plan" value="${p}" ${state.discPlans.has(p) ? 'checked' : ''}> ${PLAN_NAMES[p]}</label>`).join('')}
              </div>
              <label class="adm-inline-field">
                <span>可用次数</span>
                <select id="adm-disc-max-uses" class="auth-input">
                  <option value="1" ${state.discMaxUses === 1 ? 'selected' : ''}>限用 1 次</option>
                  <option value="3" ${state.discMaxUses === 3 ? 'selected' : ''}>限用 3 次</option>
                  <option value="10" ${state.discMaxUses === 10 ? 'selected' : ''}>限用 10 次</option>
                  <option value="0" ${state.discMaxUses === 0 ? 'selected' : ''}>不限次数</option>
                </select>
              </label>
              <label class="adm-inline-field">
                <span>有效期</span>
                <select id="adm-disc-valid-days" class="auth-input">
                  <option value="7" ${state.discValidDays === 7 ? 'selected' : ''}>7 天</option>
                  <option value="30" ${state.discValidDays === 30 ? 'selected' : ''}>30 天</option>
                  <option value="90" ${state.discValidDays === 90 ? 'selected' : ''}>90 天</option>
                  <option value="0" ${state.discValidDays === 0 ? 'selected' : ''}>永久有效</option>
                </select>
              </label>
              <input id="adm-disc-note" type="text" class="auth-input" maxlength="120" placeholder="备注（选填，如：内测 VIP 专属）" value="${esc(state.discNote)}">
              <label class="adm-check"><input type="checkbox" id="adm-disc-mail" ${state.discSendEmail ? 'checked' : ''}> 自动发送专属折扣通知邮件（Resend）</label>
              <div class="adm-disc-actions">
                <button type="submit" class="btn primary" id="adm-disc-submit">批量应用折扣</button>
                <button type="button" class="btn ghost" id="adm-disc-revoke">批量取消已选折扣</button>
              </div>
            </div>
          </form>
          <div class="adm-issue-result" id="adm-disc-result" hidden></div>
        </div>

        <div class="adm-panel">
          <h3>快捷手动发码（内部体验 / 售后补发）</h3>
          <form class="adm-issue-form" id="adm-issue-form">
            <input type="email" id="adm-issue-email" class="auth-input" placeholder="接收邮箱（选填，填后可自动发邮件）">
            <select id="adm-issue-plan" class="auth-input">
              <option value="month">Pro 月卡（1 个月）</option>
              <option value="quarter">Pro 季卡（3 个月）</option>
              <option value="year">Pro 年卡（12 个月）</option>
            </select>
            <label class="adm-check"><input type="checkbox" id="adm-issue-mail" checked> 自动通过 Resend 发送激活码邮件</label>
            <button type="submit" class="btn primary">立即签发激活码</button>
          </form>
          <div class="adm-issue-result" id="adm-issue-result" hidden></div>
        </div>
      </section>

      <section class="adm-tables">
        <div class="adm-panel">
          <h3>最近订单（${st.recentOrders.length}）</h3>
          ${!st.recentOrders.length ? '<p class="acc-muted">暂无订单记录。</p>' : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead><tr><th>时间</th><th>订单号</th><th>邮箱</th><th>套餐</th><th>实付</th><th>来源/状态</th><th>操作</th></tr></thead>
                <tbody>
                  ${st.recentOrders.map(o => `
                    <tr>
                      <td>${esc(fmtTime(o.createdAt))}</td>
                      <td><code>${esc(o.orderId)}</code></td>
                      <td>${esc(o.email || '—')}</td>
                      <td>${esc(PLAN_NAMES[o.plan] || o.plan)}</td>
                      <td>${o.amountCents > 0 ? esc(fmtCurrency(o.currency, o.amountCents)) : '内部赠卡'}</td>
                      <td><span class="auth-badge ${o.status === 'paid' ? 'is-ok' : o.status === 'refunded' ? 'is-bad' : 'is-warn'}">${esc(o.source)} · ${esc(o.status)}</span></td>
                      <td class="adm-ops">
                        <button type="button" class="auth-link adm-act" data-verb="reset" data-order="${esc(o.orderId)}">清空设备</button>
                        ${o.status !== 'refunded' ? `<button type="button" class="auth-link is-bad adm-act" data-verb="revoke" data-order="${esc(o.orderId)}">吊销</button>` : ''}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="adm-panel">
          <div class="adm-users-head">
            <h3>注册用户列表（${filteredUsers.length} / ${st.recentUsers.length}）</h3>
            <div class="adm-users-filter">
              <input type="search" id="adm-user-search" class="auth-input adm-search" placeholder="搜索邮箱或昵称…" value="${esc(state.userSearch)}">
              <div class="adm-ranges">
                ${[
                  ['all', '全部'],
                  ['unpaid', '未付费'],
                  ['paid', '已付费'],
                  ['discounted', '有折扣'],
                ].map(([k, lbl]) => `<button type="button" class="${state.userFilter === k ? 'is-active' : ''}" data-user-filter="${k}">${lbl}</button>`).join('')}
              </div>
            </div>
          </div>
          ${!filteredUsers.length ? '<p class="acc-muted">暂无符合条件的注册用户。</p>' : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead>
                  <tr>
                    <th><input type="checkbox" id="adm-check-all" ${allChecked ? 'checked' : ''} aria-label="全选"></th>
                    <th>注册时间</th>
                    <th>邮箱</th>
                    <th>方式</th>
                    <th>实付订单</th>
                    <th>当前折扣</th>
                    <th>最近登录</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredUsers.map(u => {
                    const emailKey = u.email.toLowerCase();
                    const checked = state.selectedEmails.has(emailKey);
                    const d = u.discount;
                    const discBadge = d
                      ? `<span class="auth-badge ${d.usable ? 'is-ok' : 'is-warn'}">${esc(fmtDiscountBadge(d))}${!d.usable ? ' (已失效)' : ''}</span>`
                      : '<span class="acc-muted">—</span>';
                    return `
                      <tr>
                        <td><input type="checkbox" class="adm-user-check" data-email="${esc(emailKey)}" ${checked ? 'checked' : ''}></td>
                        <td>${esc(fmtTime(u.created))}</td>
                        <td>${esc(u.email)}</td>
                        <td><span class="auth-badge">${esc(u.provider)}</span></td>
                        <td>${u.paidCount > 0 ? `<span class="is-ok">${u.paidCount} 笔</span>` : '0'}</td>
                        <td>${discBadge}</td>
                        <td>${esc(fmtTime(u.lastLogin))}</td>
                        <td class="adm-ops">
                          ${d ? `<button type="button" class="auth-link is-bad adm-disc-one-revoke" data-email="${esc(emailKey)}">取消折扣</button>` : `<button type="button" class="auth-link adm-disc-one-pick" data-email="${esc(emailKey)}">选中打折</button>`}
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
          <h3>已生效专属折扣（${discounts.length}）</h3>
          ${!discounts.length ? '<p class="acc-muted">暂无已配置的专属折扣。</p>' : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead><tr><th>邮箱</th><th>折扣</th><th>适用套餐</th><th>已用 / 上限</th><th>有效期</th><th>备注</th><th>操作</th></tr></thead>
                <tbody>
                  ${discounts.map(d => `
                    <tr>
                      <td>${esc(d.email)}</td>
                      <td><span class="auth-badge ${d.usable ? 'is-ok' : 'is-warn'}">${d.percentOff === 100 ? '免单 (-100%)' : `${esc(d.fold)}折 (-${esc(d.percentOff)}%)`}</span></td>
                      <td>${esc(fmtPlanList(d.plans))}</td>
                      <td>${d.usedCount} / ${d.maxUses === 0 ? '不限' : d.maxUses}</td>
                      <td>${esc(fmtExpDate(d.expiresAt))}</td>
                      <td>${esc(d.note || '—')}</td>
                      <td><button type="button" class="auth-link is-bad adm-disc-one-revoke" data-email="${esc(d.email)}">取消</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>
    `;

    root.querySelectorAll('[data-days]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.days = Number(btn.dataset.days);
        loadStats();
      });
    });

    root.querySelector('#adm-refresh')?.addEventListener('click', loadStats);

    // Interactive chart hover tooltips
    root.querySelectorAll('[data-chart-card]').forEach(card => {
      const readout = card.querySelector('[data-tip]');
      card.querySelectorAll('.adm-hit').forEach(hit => {
        hit.addEventListener('mouseenter', () => {
          const d = hit.dataset;
          readout.textContent = d.v2 !== undefined
            ? `${d.day} · ${d.l1}: ${d.v1} / ${d.l2}: ${d.v2}`
            : `${d.day} · ${d.l1}: ${d.v1}`;
        });
      });
    });

    // Batch discount controls & live sync
    const syncDiscUi = () => {
      const cnt = root.querySelector('#adm-disc-count');
      if (cnt) cnt.textContent = `已选 ${state.selectedEmails.size} 位用户`;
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
      preview.innerHTML = ['month', 'quarter', 'year'].map(p => {
        const base = PLAN_BASE_CENTS[p];
        const dCny = calcDiscountedCents(base.CNY, state.discPercent);
        const dUsd = calcDiscountedCents(base.USD, state.discPercent);
        return `<div class="adm-disc-preview-item"><span>${PLAN_NAMES[p]}</span><s>${fmtCurrency('CNY', base.CNY)}</s><strong>${fmtCurrency('CNY', dCny)}</strong><small>(${fmtCurrency('USD', dUsd)})</small></div>`;
      }).join('');
      root.querySelectorAll('[data-preset-pct]').forEach(btn => {
        btn.classList.toggle('is-active', Math.abs(state.discPercent - Number(btn.dataset.presetPct)) < 0.001);
      });
    };

    root.querySelector('#adm-disc-emails')?.addEventListener('input', e => {
      const tokens = String(e.target.value || '').split(/[\s,;，；]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      state.selectedEmails = new Set(tokens);
      const cnt = root.querySelector('#adm-disc-count');
      if (cnt) cnt.textContent = `已选 ${state.selectedEmails.size} 位用户`;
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
      const v = Number(e.target.value);
      if (!Number.isFinite(v) || v < 0 || v >= 10) return;
      const pct = Math.min(100, Math.max(0.01, foldToPct(v)));
      state.discPercent = pct;
      const pctEl = root.querySelector('#adm-disc-pct');
      if (pctEl) pctEl.value = pct;
      updateDiscPreview();
    });

    root.querySelector('#adm-disc-pct')?.addEventListener('input', e => {
      const v = Number(e.target.value);
      if (!Number.isFinite(v) || v <= 0 || v > 100) return;
      state.discPercent = Number(v.toFixed(2));
      const foldEl = root.querySelector('#adm-disc-fold');
      if (foldEl) foldEl.value = pctToFold(state.discPercent);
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
      if (!emails.length) { out.textContent = '请先勾选或输入至少一个用户邮箱。'; return; }
      if (!plans.length) { out.textContent = '请至少勾选一个适用套餐。'; return; }
      if (!(state.discPercent > 0 && state.discPercent <= 100)) { out.textContent = '折扣立减百分比必须在 0.01 到 100 之间。'; return; }
      const submitBtn = root.querySelector('#adm-disc-submit');
      submitBtn.disabled = true;
      out.textContent = `正在为 ${emails.length} 位用户批量应用折扣…`;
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
        const label = res.percentOff === 100 ? '免单 (-100%)' : `${res.fold} 折 (-${res.percentOff}%)`;
        const mailInfo = state.discSendEmail ? ` · 邮件已发 ${res.emailsSent} 封${res.emailsFailed ? `（失败 ${res.emailsFailed}）` : ''}` : '';
        const invInfo = res.invalidEmails?.length ? ` · 忽略无效邮箱：${res.invalidEmails.join(', ')}` : '';
        out.innerHTML = `<strong>已成功为 ${res.updatedCount} 位用户设置 ${esc(label)}</strong>${esc(mailInfo)}${esc(invInfo)}`;
        await loadStats();
        const nextOut = root.querySelector('#adm-disc-result');
        if (nextOut) { nextOut.hidden = false; nextOut.innerHTML = out.innerHTML; }
      } catch (err) {
        submitBtn.disabled = false;
        out.textContent = '设置失败：' + (err.code || err.message);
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
          nextOut.textContent = `已取消 ${res.revokedCount} 位用户的专属折扣。`;
        }
      } catch (err) {
        if (out) { out.hidden = false; out.textContent = '取消失败：' + (err.code || err.message); }
      }
    };

    root.querySelector('#adm-disc-revoke')?.addEventListener('click', async () => {
      const emailsRaw = root.querySelector('#adm-disc-emails')?.value || '';
      const emails = emailsRaw.split(/[\s,;，；]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
      if (!emails.length) { alert('请先勾选或输入要取消折扣的用户邮箱。'); return; }
      if (!confirm(`确定取消这 ${emails.length} 位用户的专属折扣吗？`)) return;
      await revokeEmails(emails);
    });

    root.querySelectorAll('.adm-disc-one-revoke').forEach(btn => {
      btn.addEventListener('click', async () => {
        const email = btn.dataset.email;
        if (!confirm(`确定取消 ${email} 的专属折扣吗？`)) return;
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
      const email = root.querySelector('#adm-issue-email').value.trim().toLowerCase();
      const plan = root.querySelector('#adm-issue-plan').value;
      const sendEmail = root.querySelector('#adm-issue-mail').checked;
      const out = root.querySelector('#adm-issue-result');
      out.hidden = false;
      out.textContent = '正在签发激活码…';
      try {
        const res = await window.XPilotAuth.api('/admin', {
          method: 'POST',
          body: JSON.stringify({ verb: 'issue', plan, email, sendEmail }),
        });
        out.innerHTML = `<strong>签发成功</strong>（订单 <code>${esc(res.orderId)}</code>${res.delivered ? '，已发送邮件至 ' + esc(email) : ''}）：<br><code class="adm-code-box">${esc(res.code)}</code>`;
        loadStats();
      } catch (err) {
        out.textContent = '签发失败：' + (err.code || err.message);
      }
    });

    // Order actions
    root.querySelectorAll('.adm-act').forEach(btn => {
      btn.addEventListener('click', async () => {
        const verb = btn.dataset.verb;
        const orderId = btn.dataset.order;
        if (verb === 'revoke' && !confirm(`确定吊销订单 ${orderId} 吗？该激活码将立即失效。`)) return;
        btn.disabled = true;
        try {
          await window.XPilotAuth.api('/admin', {
            method: 'POST',
            body: JSON.stringify({ verb, orderId }),
          });
          await loadStats();
        } catch (err) {
          btn.disabled = false;
          alert('操作失败：' + (err.code || err.message));
        }
      });
    });
  }

  async function loadStats() {
    try {
      state.stats = await window.XPilotAuth.api(`/admin/stats?days=${state.days}`, { method: 'GET' });
      renderDashboard();
    } catch (e) {
      if (e.code === 'unauthorized') renderGate(state.user ? 'forbidden' : 'login');
      else root.innerHTML = `<div class="acc-empty"><p>加载统计失败：${esc(e.code || 'unavailable')}</p></div>`;
    }
  }

  async function init() {
    const authState = await window.XPilotAuth.ready;
    state.user = authState.user;
    if (!state.user) { renderGate('login'); return; }
    if (!state.user.isAdmin) { renderGate('forbidden'); return; }
    await loadStats();
  }

  init();
})();
