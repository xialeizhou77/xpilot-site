'use strict';
(() => {
  const root = document.getElementById('account-root');
  if (!root) return;

  const state = {
    tab: new URLSearchParams(location.search).get('tab') || 'overview',
    user: null,
    googleClientId: '',
    data: null,
    otpEmail: '',
    cooldownUntil: 0,
    timer: null,
  };

  const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
  const t = (zh, en) => (lang() === 'zh' ? zh : en);

  const PLAN_NAMES = {
    month: { zh: 'Pro 月卡', en: 'Pro Monthly' },
    quarter: { zh: 'Pro 季卡', en: 'Pro Quarterly' },
    year: { zh: 'Pro 年卡', en: 'Pro Yearly' },
  };
  const PLAN_BASE_CENTS = {
    month: { CNY: 2990, USD: 449 },
    quarter: { CNY: 8450, USD: 1249 },
    year: { CNY: 29900, USD: 4490 },
  };
  function calcDiscCents(baseCents, percentOff) {
    const bp = Math.round(Number(percentOff) * 100);
    return Math.max(0, Math.round((baseCents * (10000 - bp)) / 10000));
  }
  function fmtDiscPrice(plan) {
    const isZh = lang() === 'zh';
    const cur = isZh ? 'CNY' : 'USD';
    const base = PLAN_BASE_CENTS[plan][cur];
    const baseStr = isZh ? `¥${(base / 100).toFixed(2)}` : `$${(base / 100).toFixed(2)}`;
    const d = state.data?.discount;
    if (d?.usable && Array.isArray(d.plans) && d.plans.includes(plan)) {
      const next = calcDiscCents(base, d.percentOff);
      const nextStr = isZh ? `¥${(next / 100).toFixed(2)}` : `$${(next / 100).toFixed(2)}`;
      const badge = d.percentOff === 100 ? (isZh ? '免单' : '100% OFF') : (isZh ? `${d.fold}折` : `${d.percentOff}% OFF`);
      return `<s class="acc-price-old">${esc(baseStr)}</s><span>${esc(nextStr)}</span> <span class="cost-badge">${esc(badge)}</span>`;
    }
    return esc(baseStr);
  }
  function renderDiscountBanner() {
    const d = state.data?.discount;
    if (!d?.usable) return '';
    const isZh = lang() === 'zh';
    const badge = d.percentOff === 100 ? (isZh ? '限时免单' : '100% OFF') : (isZh ? `${d.fold} 折` : `${d.percentOff}% OFF`);
    const expText = d.expiresAt
      ? (isZh ? `有效期至 ${new Date(d.expiresAt).toLocaleDateString('zh-CN')}` : `Valid until ${new Date(d.expiresAt).toISOString().slice(0, 10)}`)
      : (isZh ? '长期有效' : 'No expiry');
    const usesText = d.maxUses === 0
      ? (isZh ? '不限次数' : 'Unlimited uses')
      : (isZh ? `剩余 ${d.remainingUses} 次` : `${d.remainingUses} use(s) left`);
    return `
      <div class="disc-banner acc-disc-banner">
        <span class="cost-badge">${esc(isZh ? `专属 ${badge}` : `EXCLUSIVE ${badge}`)}</span>
        <span>${esc(isZh ? `下单时收银台自动锁定折扣 · ${usesText} · ${expText}` : `Locked automatically at checkout · ${usesText} · ${expText}`)}</span>
        <a class="auth-link" href="/pricing/">${esc(isZh ? '去使用 →' : 'Use now →')}</a>
      </div>
    `;
  }
  const STATUS_MAP = {
    active: { zh: '生效中', en: 'Active', cls: 'is-ok' },
    unused: { zh: '待激活', en: 'Ready to activate', cls: 'is-warn' },
    expired: { zh: '已到期', en: 'Expired', cls: '' },
    revoked: { zh: '已撤权', en: 'Revoked', cls: 'is-bad' },
  };

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function fmtDate(ms) {
    if (!ms) return t('首次激活起计时', 'Starts on activation');
    return new Date(ms).toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function fmtDateTime(ms) {
    if (!ms) return '—';
    return new Date(ms).toLocaleString(lang() === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  function fmtMoney(currency, cents) {
    if (!cents) return t('内部/未记录', '—');
    const val = (cents / 100).toFixed(2);
    if (currency === 'CNY') return `¥${val}`;
    if (currency === 'USD') return `$${val}`;
    return `${currency} ${val}`;
  }

  function api() { return window.XPilotAuth.api; }
  function errText(code) { return window.XPilotAuth.errText(code); }

  function setMsg(text, isError = false) {
    const el = root.querySelector('.acc-msg');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-bad', !!isError);
    el.classList.toggle('is-ok', !!text && !isError);
    el.hidden = !text;
  }

  function startCooldown() {
    clearInterval(state.timer);
    const tick = () => {
      const btn = root.querySelector('#acc-resend');
      if (!btn) { clearInterval(state.timer); return; }
      const left = Math.ceil((state.cooldownUntil - Date.now()) / 1000);
      if (left > 0) {
        btn.disabled = true;
        btn.textContent = t(`${left} 秒后可重发`, `Resend in ${left}s`);
      } else {
        btn.disabled = false;
        btn.textContent = t('重新发送验证码', 'Resend code');
        clearInterval(state.timer);
      }
    };
    tick();
    state.timer = setInterval(tick, 500);
  }

  function renderSignedOut() {
    const inVerify = !!state.otpEmail;
    const nextUrl = new URLSearchParams(location.search).get('next') || '';
    root.innerHTML = `
      <div class="acc-login-wrap">
        <div class="acc-login-card">
          <img class="acc-login-logo" src="/assets/brand.png" width="52" height="52" alt="XPilot">
          <h2>${esc(t('登录 XPilot', 'Sign in to XPilot'))}</h2>
          <p class="acc-login-sub">${esc(t('登录后查看购买记录，管理会员权益与已绑定设备', 'Manage your Pro membership, orders, and bound Chrome profiles'))}</p>
          ${state.googleClientId ? `<div class="auth-google" id="acc-google-slot"></div><div class="auth-divider"><span>${esc(t('或使用邮箱 6 位验证码免密登录', 'or continue with 6-digit email code'))}</span></div>` : ''}
          <form class="auth-form" id="acc-email-form">
            <label class="auth-label" for="acc-email">${esc(t('邮箱地址', 'Email address'))}</label>
            <input id="acc-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(state.otpEmail)}" ${inVerify ? 'readonly' : ''}>
            ${inVerify ? `
              <label class="auth-label" for="acc-code">${esc(t('6 位邮箱验证码', '6-digit verification code'))}</label>
              <input id="acc-code" class="auth-input auth-code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000" required>
              <button type="submit" class="btn primary auth-submit">${esc(t('验证并登录', 'Verify & sign in'))}</button>
              <div class="auth-row">
                <button type="button" class="auth-link" id="acc-resend">${esc(t('重新发送验证码', 'Resend code'))}</button>
                <button type="button" class="auth-link" id="acc-change">${esc(t('更换邮箱', 'Change email'))}</button>
              </div>
            ` : `
              <button type="submit" class="btn primary auth-submit">${esc(t('发送 6 位验证码', 'Send 6-digit code'))}</button>
            `}
          </form>
          <p class="auth-msg acc-msg" hidden></p>
          <p class="acc-login-tip">${esc(t('已开通 Pro？使用原付款邮箱登录即可自动同步你的全部订单与会员状态。', 'Already bought Pro? Sign in with your checkout email to sync your passes automatically.'))}</p>
        </div>
      </div>
    `;

    if (state.googleClientId) {
      window.XPilotAuth.mountGoogleButton(root.querySelector('#acc-google-slot'), async user => {
        state.user = user;
        if (nextUrl && nextUrl.startsWith('/')) { location.href = nextUrl; return; }
        await loadAccountData();
      }, msg => setMsg(msg, true));
    }

    const form = root.querySelector('#acc-email-form');
    const emailEl = root.querySelector('#acc-email');
    const codeEl = root.querySelector('#acc-code');
    const submitBtn = root.querySelector('.auth-submit');

    if (inVerify) {
      codeEl?.focus();
      startCooldown();
      root.querySelector('#acc-change')?.addEventListener('click', () => {
        state.otpEmail = '';
        renderSignedOut();
      });
      root.querySelector('#acc-resend')?.addEventListener('click', async () => {
        if (Date.now() < state.cooldownUntil) return;
        setMsg(t('正在重新发送…', 'Resending…'));
        try {
          const d = await api()('/auth/email/start', { method: 'POST', body: JSON.stringify({ email: state.otpEmail, lang: lang() }) });
          state.cooldownUntil = Date.now() + (d.cooldownSeconds || 45) * 1000;
          startCooldown();
          setMsg(t(`新验证码已发至 ${state.otpEmail}`, `New code sent to ${state.otpEmail}`));
        } catch (e) { setMsg(errText(e.code), true); }
      });
    } else {
      emailEl?.focus();
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!inVerify) {
        const email = emailEl.value.trim().toLowerCase();
        if (!email) return;
        submitBtn.disabled = true;
        setMsg(t('正在发送验证码…', 'Sending code…'));
        try {
          const d = await api()('/auth/email/start', { method: 'POST', body: JSON.stringify({ email, lang: lang() }) });
          state.otpEmail = d.email;
          state.cooldownUntil = Date.now() + (d.cooldownSeconds || 45) * 1000;
          renderSignedOut();
          setMsg(t(`6 位验证码已发送至 ${d.email}（10 分钟内有效）`, `6-digit code sent to ${d.email} (valid 10 min)`));
        } catch (err) {
          submitBtn.disabled = false;
          setMsg(errText(err.code), true);
        }
      } else {
        const code = codeEl.value.replace(/\D/g, '').slice(0, 6);
        if (code.length !== 6) { setMsg(errText('invalid_code'), true); return; }
        submitBtn.disabled = true;
        setMsg(t('正在登录…', 'Signing in…'));
        try {
          const d = await api()('/auth/email/verify', { method: 'POST', body: JSON.stringify({ email: state.otpEmail, code }) });
          state.user = d.user;
          state.otpEmail = '';
          window.XPilotAuth.setUser(d.user);
          if (nextUrl && nextUrl.startsWith('/')) { location.href = nextUrl; return; }
          await loadAccountData();
        } catch (err) {
          submitBtn.disabled = false;
          setMsg(errText(err.code), true);
        }
      }
    });
  }

  function renderOverviewPane() {
    const s = state.data?.summary || {};
    if (s.isPro) {
      const planLabel = PLAN_NAMES[s.activePlan] ? t(PLAN_NAMES[s.activePlan].zh, PLAN_NAMES[s.activePlan].en) : 'XPilot Pro';
      const st = STATUS_MAP[s.status] || { zh: '生效中', en: 'Active', cls: 'is-ok' };
      const textPct = Math.min(100, Math.round(((s.usedToday || 0) / (s.limitText || 100)) * 100));
      const imgPct = Math.min(100, Math.round(((s.photosMonth || 0) / (s.limitImages || 20)) * 100));
      return `
        <h2>${esc(t('会员概览', 'Membership overview'))}</h2>
        ${renderDiscountBanner()}
        <div class="acc-hero is-pro">
          <div class="acc-hero-head">
            <div>
              <div class="acc-kicker">XPILOT PRO</div>
              <h3>${esc(planLabel)} <span class="auth-badge ${st.cls}">${esc(t(st.zh, st.en))}</span></h3>
              <p>${esc(t(`有效期至：${fmtDate(s.expires)} · 一次性买断，到期不自动续费`, `Valid until: ${fmtDate(s.expires)} · One-time pass, no auto-renewal`))}</p>
            </div>
            <a class="btn ghost" href="/pricing/">${esc(t('续购 / 升级', 'Extend pass'))} →</a>
          </div>
          <div class="acc-quota-grid">
            <div class="acc-quota-box">
              <div class="acc-quota-top"><span>${esc(t('今日 AI 文本额度', 'Daily AI text'))}</span><strong>${s.usedToday || 0} / ${s.limitText || 100}</strong></div>
              <div class="acc-bar"><i style="width:${textPct}%"></i></div>
            </div>
            <div class="acc-quota-box">
              <div class="acc-quota-top"><span>${esc(t('本月 Grok 配图额度', 'Monthly Grok images'))}</span><strong>${s.photosMonth || 0} / ${s.limitImages || 20}</strong></div>
              <div class="acc-bar"><i style="width:${imgPct}%"></i></div>
            </div>
            <div class="acc-quota-box">
              <div class="acc-quota-top"><span>${esc(t('已绑定 Chrome 配置', 'Bound Chrome profiles'))}</span><strong>${s.deviceCount || 0} / ${s.seats || 3}</strong></div>
              <div class="acc-bar"><i style="width:${Math.round(((s.deviceCount || 0) / (s.seats || 3)) * 100)}%"></i></div>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <h2>${esc(t('会员概览', 'Membership overview'))}</h2>
      ${renderDiscountBanner()}
      <div class="acc-hero">
        <div class="acc-hero-head">
          <div>
            <div class="acc-kicker">XPILOT PRO ✦</div>
            <h3>${esc(t('升级 XPilot Pro', 'Upgrade to XPilot Pro'))}</h3>
            <p>${esc(t('解锁自动巡检批量回复、博主写作分身、分身批量排期与 100 次/日 AI 额度，3 个 Chrome 配置共享。', 'Unlock automated reply scans, creator voice personas, batch scheduling, and 100 daily AI requests across 3 Chrome profiles.'))}</p>
          </div>
          <a class="btn primary" href="/pricing/">${esc(t('查看 Pro 方案', 'View Pro plans'))} →</a>
        </div>
      </div>
      <div class="acc-quick-plans">
        <article>
          <h4>${esc(t('月度 Pro', 'Pro Monthly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('month')}</div>
          <small>${esc(t('1 个自然月 · 不自动续费', '1 month · One-time'))}</small>
          <button type="button" class="btn ghost acc-buy" data-plan="month">${esc(t('立即购买', 'Buy Monthly'))} ↗</button>
        </article>
        <article class="is-featured">
          <h4>${esc(t('季度 Pro', 'Pro Quarterly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('quarter')}</div>
          <small>${esc(t('3 个自然月 · 省 6%', '3 months · Save 6%'))}</small>
          <button type="button" class="btn primary acc-buy" data-plan="quarter">${esc(t('立即购买', 'Buy Quarterly'))} ↗</button>
        </article>
        <article>
          <h4>${esc(t('年度 Pro', 'Pro Yearly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('year')}</div>
          <small>${esc(t('12 个自然月 · 省 17%', '12 months · Save 17%'))}</small>
          <button type="button" class="btn ghost acc-buy" data-plan="year">${esc(t('立即购买', 'Buy Yearly'))} ↗</button>
        </article>
      </div>
      <p class="acc-note">${esc(t(`下单后将自动跳过邮箱填写，激活码直接发送至 ${state.user.email}。`, `Checkout skips email entry and delivers your code directly to ${state.user.email}.`))}</p>
    `;
  }

  function renderOrdersPane() {
    const orders = state.data?.orders || [];
    if (!orders.length) {
      return `
        <h2>${esc(t('购买记录', 'Order history'))}</h2>
        <div class="acc-empty">
          <p>${esc(t('当前邮箱下暂无购买记录。', 'No orders found under this email yet.'))}</p>
          <a class="btn primary" href="/pricing/">${esc(t('选购 Pro 套餐', 'Browse Pro plans'))}</a>
        </div>
      `;
    }
    return `
      <h2>${esc(t('购买记录', 'Order history'))}</h2>
      <div class="acc-table-wrap">
        <table class="acc-table">
          <thead>
            <tr>
              <th>${esc(t('套餐', 'Plan'))}</th>
              <th>${esc(t('订单号', 'Order ID'))}</th>
              <th>${esc(t('金额', 'Amount'))}</th>
              <th>${esc(t('状态', 'Status'))}</th>
              <th>${esc(t('有效期', 'Valid until'))}</th>
              <th>${esc(t('设备', 'Profiles'))}</th>
            </tr>
          </thead>
          <tbody>
            ${orders.map(o => {
              const plan = PLAN_NAMES[o.plan] ? t(PLAN_NAMES[o.plan].zh, PLAN_NAMES[o.plan].en) : o.plan;
              const st = STATUS_MAP[o.status] || { zh: o.status, en: o.status, cls: '' };
              return `
                <tr>
                  <td><strong>${esc(plan)}</strong></td>
                  <td><code>${esc(o.orderId || '—')}</code></td>
                  <td>${esc(fmtMoney(o.currency, o.amountCents))}</td>
                  <td><span class="auth-badge ${st.cls}">${esc(t(st.zh, st.en))}</span></td>
                  <td>${esc(fmtDate(o.expires))}</td>
                  <td>${o.deviceCount} / ${o.seats}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDevicesPane() {
    const orders = (state.data?.orders || []).filter(o => o.status === 'active' || o.status === 'unused');
    return `
      <h2>${esc(t('设备与激活', 'Devices & activation'))}</h2>
      <div class="acc-guide">
        <h4>${esc(t('3 步在 Chrome 激活 XPilot Pro', 'Activate XPilot Pro in 3 steps'))}</h4>
        <ol>
          <li>${esc(t('在邮箱中查收来自 noreply@xpilot.one 的激活码邮件（以 xp_ 开头）。', 'Find your activation code (starts with xp_) in the email from noreply@xpilot.one.'))}</li>
          <li>${esc(t('打开 X (x.com) 的 XPilot 侧栏 →「设置 → 会员与额度」。', 'Open the XPilot sidebar on X (x.com) → Settings → Plan & usage.'))}</li>
          <li>${esc(t('粘贴激活码点激活，每张卡最多同时绑定 3 个 Chrome 配置文件。', 'Paste your code and activate. Each pass supports up to 3 Chrome profiles.'))}</li>
        </ol>
      </div>
      ${!orders.length ? `<div class="acc-empty"><p>${esc(t('当前没有有效会员卡或已绑定设备。', 'No active passes or bound Chrome profiles yet.'))}</p></div>` : orders.map(o => {
        const plan = PLAN_NAMES[o.plan] ? t(PLAN_NAMES[o.plan].zh, PLAN_NAMES[o.plan].en) : o.plan;
        return `
          <div class="acc-device-card">
            <div class="acc-device-head">
              <strong>${esc(plan)} · <code>${esc(o.orderId || '—')}</code></strong>
              <span>${o.deviceCount} / ${o.seats} ${esc(t('个已绑定配置', 'bound profiles'))}</span>
            </div>
            ${!o.devices?.length ? `<p class="acc-muted">${esc(t('尚未绑定任何 Chrome 配置（首次激活后开始计算有效期）。', 'No Chrome profile bound yet (validity starts on first activation).'))}</p>` : `
              <div class="acc-device-list">
                ${o.devices.map((d, idx) => `
                  <div class="acc-device-row">
                    <div>
                      <strong>${esc(t(`Chrome 配置 #${idx + 1}`, `Chrome Profile #${idx + 1}`))}</strong>
                      <small>${esc(t('绑定于', 'Bound'))} ${esc(fmtDateTime(d.created))}</small>
                    </div>
                    <button type="button" class="btn ghost acc-release" data-license="${o.licenseId}" data-device="${d.id}">${esc(t('解绑设备', 'Unbind'))}</button>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        `;
      }).join('')}
    `;
  }

  function renderWorkspace() {
    const u = state.user;
    const isPro = !!state.data?.summary?.isPro;
    const initial = (u.email || 'X').slice(0, 1).toUpperCase();
    const pane = state.tab === 'orders'
      ? renderOrdersPane()
      : state.tab === 'devices'
        ? renderDevicesPane()
        : renderOverviewPane();

    root.innerHTML = `
      <div class="acc-shell">
        <aside class="acc-side">
          <div class="acc-profile">
            <div class="acc-avatar">${esc(initial)}</div>
            <div class="acc-profile-info">
              <div class="acc-profile-top">
                <strong>${esc(t('我的账号', 'My account'))}</strong>
                <span class="auth-badge ${isPro ? 'is-ok' : ''}">${esc(isPro ? 'Pro' : t('免费版', 'Free'))}</span>
              </div>
              <small>${esc(u.email)}</small>
            </div>
          </div>
          <div class="acc-nav">
            <button type="button" class="${state.tab === 'overview' ? 'is-active' : ''}" data-tab="overview">${esc(t('会员概览', 'Overview'))}</button>
            <button type="button" class="${state.tab === 'orders' ? 'is-active' : ''}" data-tab="orders">${esc(t('购买记录', 'Orders'))}</button>
            <button type="button" class="${state.tab === 'devices' ? 'is-active' : ''}" data-tab="devices">${esc(t('设备与激活', 'Devices & activation'))}</button>
            ${u.isAdmin ? `<a class="acc-nav-admin" href="/admin/">${esc(t('管理员后台', 'Admin dashboard'))} ↗</a>` : ''}
          </div>
          <div class="acc-side-foot">
            <button type="button" class="acc-logout" id="acc-logout">${esc(t('退出登录', 'Sign out'))}</button>
          </div>
        </aside>
        <section class="acc-content">
          ${pane}
          <p class="auth-msg acc-msg" hidden></p>
        </section>
      </div>
    `;

    root.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.tab;
        renderWorkspace();
      });
    });

    root.querySelectorAll('.acc-buy').forEach(btn => {
      btn.addEventListener('click', () => {
        window.XPilotAuth.startCheckout(btn.dataset.plan, '/pricing/', btn);
      });
    });

    root.querySelectorAll('.acc-release').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          await api()('/account/release-device', {
            method: 'POST',
            body: JSON.stringify({ licenseId: Number(btn.dataset.license), deviceId: Number(btn.dataset.device) }),
          });
          await loadAccountData();
          setMsg(t('已成功解绑该 Chrome 配置。', 'Chrome profile unbound successfully.'));
        } catch (e) {
          btn.disabled = false;
          setMsg(errText(e.code), true);
        }
      });
    });

    root.querySelector('#acc-logout')?.addEventListener('click', async () => {
      try { await api()('/auth/logout', { method: 'POST', body: '{}' }); } catch {}
      state.user = null;
      state.data = null;
      window.XPilotAuth.setUser(null);
      renderSignedOut();
    });
  }

  async function loadAccountData() {
    try {
      state.data = await api()('/account/orders', { method: 'GET' });
      renderWorkspace();
    } catch (e) {
      if (e.code === 'unauthorized') {
        state.user = null;
        renderSignedOut();
      } else {
        root.innerHTML = `<div class="acc-empty"><p>${esc(errText(e.code))}</p></div>`;
      }
    }
  }

  async function init() {
    const authState = await window.XPilotAuth.ready;
    state.user = authState.user;
    state.googleClientId = authState.googleClientId;
    if (state.user) await loadAccountData();
    else renderSignedOut();
  }

  document.querySelectorAll('[name="site-lang"]').forEach(el => {
    el.addEventListener('change', () => {
      if (state.user && state.data) renderWorkspace();
      else if (!state.user) renderSignedOut();
    });
  });

  init();
})();
