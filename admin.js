'use strict';
(() => {
  const root = document.getElementById('admin-root');
  if (!root) return;

  const state = {
    days: 30,
    stats: null,
    user: null,
    activeChartTip: null,
  };

  const PLAN_NAMES = { month: '月卡', quarter: '季卡', year: '年卡' };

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
          <h3>最近注册用户（${st.recentUsers.length}）</h3>
          ${!st.recentUsers.length ? '<p class="acc-muted">暂无注册用户。</p>' : `
            <div class="acc-table-wrap">
              <table class="acc-table">
                <thead><tr><th>注册时间</th><th>邮箱</th><th>方式</th><th>实付订单</th><th>最近登录</th></tr></thead>
                <tbody>
                  ${st.recentUsers.map(u => `
                    <tr>
                      <td>${esc(fmtTime(u.created))}</td>
                      <td>${esc(u.email)}</td>
                      <td><span class="auth-badge">${esc(u.provider)}</span></td>
                      <td>${u.paidCount > 0 ? `<span class="is-ok">${u.paidCount} 笔</span>` : '0'}</td>
                      <td>${esc(fmtTime(u.lastLogin))}</td>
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
