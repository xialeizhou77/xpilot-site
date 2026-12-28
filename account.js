'use strict';
(() => {
  const root = document.getElementById('account-root');
  if (!root) return;

  const state = {
    tab: new URLSearchParams(location.search).get('tab') || 'overview',
    user: null,
    googleClientId: '',
    data: null,
    authMode: 'login',
    proBindHint: false,
    toast: '',
    draftEmail: '',
    cooldownUntil: 0,
    timer: null,
  };

  const EYE_OPEN_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

  function pwdFieldHtml({ id, name = '', placeholder = '', autocomplete = 'current-password', minlength = 0 }) {
    return `<div class="auth-pwd-wrap">
      <input id="${id}" ${name ? `name="${name}"` : ''} class="auth-input" type="password" required autocomplete="${autocomplete}" ${minlength ? `minlength="${minlength}"` : ''} placeholder="${esc(placeholder)}">
      <button type="button" class="auth-eye" data-toggle-pwd="${id}" aria-label="${esc(t('显示密码', 'Show password'))}">${EYE_OPEN_SVG}</button>
    </div>`;
  }

  function wirePasswordToggles(container) {
    container.querySelectorAll('[data-toggle-pwd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = container.querySelector('#' + btn.dataset.togglePwd);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
        btn.setAttribute('aria-label', show ? t('隐藏密码', 'Hide password') : t('显示密码', 'Show password'));
      });
    });
  }

  const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
  const t = (zh, en) => (lang() === 'zh' ? zh : en);

  const stamps = {
    overview: ['lime', '<rect x="5" y="10" width="38" height="30" rx="5"/><circle cx="17" cy="22" r="5" fill="white"/><path d="M10 33q7-12 14 0M28 21h9m-9 7h6" fill="none"/><path d="M16 7h16" />'],
    orders: ['plum', '<path d="M10 6h28v36l-7-4-7 4-7-4-7 4Z"/><path d="M17 15h14m-14 7h14m-14 7h7" />'],
    devices: ['orange', '<rect x="4" y="7" width="40" height="27" rx="4"/><path d="M14 41h20M24 34v7M12 18l4-4m-1 11 10-10" fill="none"/>'],
    password: ['sky', '<rect x="9" y="19" width="30" height="23" rx="4"/><path d="M15 19v-5a9 9 0 0 1 18 0v5" fill="none"/><circle cx="24" cy="29" r="2"/><path d="M24 31v4"/>'],
    text: ['plum', '<rect x="7" y="9" width="31" height="33" rx="6"/><path d="M14 33h12M14 26h4M14 19h6"/><path d="m23 28 1-7 14-15q2-2 4 0l2 2q2 2 0 4L30 27Z" fill="white"/><path d="m35 10 6 6m-17 5 6 6-7 1Z" fill="currentColor"/>'],
    images: ['orange', '<rect x="5" y="7" width="38" height="33" rx="5"/><circle cx="32" cy="17" r="4" fill="white"/><path d="m6 33 11-12 10 11 5-5 10 10" fill="white"/>'],
    profiles: ['sky', '<rect x="6" y="7" width="36" height="34" rx="5"/><path d="M6 16h36M12 12h1m5 0h1"/><path d="m16 28 5 5 11-11" fill="none"/>'],
    month: ['sky', '<rect x="6" y="9" width="36" height="32" rx="5"/><path d="M6 18h36M15 6v7m18-7v7m-12 13 4-3v12" fill="none"/>'],
    quarter: ['orange', '<path d="M9 36h30l4-23-11 8-8-14-8 14-11-8ZM11 41h26"/><circle cx="24" cy="28" r="2"/>'],
    year: ['plum', '<path d="M24 3l6 14 15 1-12 10 4 15-13-8-13 8 4-15L3 18l15-1Z"/><path d="m20 24 3 3 6-6" fill="none"/>'],
  };
  function stamp(key) {
    const [tone, shape] = stamps[key];
    return `<svg class="console-stamp" data-tone="${tone}" viewBox="0 0 48 48" aria-hidden="true">${shape}</svg>`;
  }
  const plane = `<div class="console-art" aria-hidden="true">
    <svg class="console-trail" viewBox="0 0 180 90" fill="none"><path d="M2 72q68 2 74-41C82-13 29 19 52 46S120 74 171 33" stroke="currentColor" stroke-width="2" stroke-dasharray="6 7" stroke-linecap="round"/></svg>
    <img src="/assets/pilot-cat.webp" alt="" width="1659" height="948">
  </div>`;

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

  function startCooldown(btnId = '#acc-send-code') {
    clearInterval(state.timer);
    const tick = () => {
      const btn = root.querySelector(btnId);
      if (!btn) { clearInterval(state.timer); return; }
      const left = Math.ceil((state.cooldownUntil - Date.now()) / 1000);
      if (left > 0) {
        btn.disabled = true;
        btn.textContent = t(`${left} 秒后重发`, `Resend ${left}s`);
      } else {
        btn.disabled = false;
        btn.textContent = t('发送验证码', 'Send code');
        clearInterval(state.timer);
      }
    };
    tick();
    state.timer = setInterval(tick, 500);
  }

  function renderSignedOut() {
    clearInterval(state.timer);
    const mode = state.authMode || 'login';
    const nextUrl = new URLSearchParams(location.search).get('next') === '/admin/' ? '/admin/?lang=' + lang() : '';
    const title = mode === 'register'
      ? t('注册 XPilot', 'Create account')
      : mode === 'reset'
        ? t('重置密码', 'Reset password')
        : t('登录 XPilot', 'Sign in to XPilot');
    const sub = mode === 'reset'
      ? t('验证邮箱后设置新密码，之后直接用邮箱+密码登录', 'Verify your email to set a new password for instant sign-in')
      : t('查看会员期限和 AI 额度，管理订单和设备。', 'Check your pass, AI usage, orders and devices.');

    const toastHtml = state.toast
      ? `<div class="auth-toast" role="status"><span class="auth-toast-icon">✓</span><span>${escapeHtmlSafe(state.toast)}</span></div>`
      : '';

    const tabsHtml = mode === 'reset' ? '' : `
      <div class="auth-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${mode === 'login'}" class="auth-tab ${mode === 'login' ? 'is-active' : ''}" data-auth-mode="login">${esc(t('登录', 'Sign in'))}</button>
        <button type="button" role="tab" aria-selected="${mode === 'register'}" class="auth-tab ${mode === 'register' ? 'is-active' : ''}" data-auth-mode="register">${esc(t('注册', 'Sign up'))}</button>
      </div>
    `;

    const formHtml = mode === 'login' ? `
      <form class="auth-form" id="acc-auth-form">
        <label class="auth-label" for="acc-email">${esc(t('邮箱', 'Email'))}</label>
        <input id="acc-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(state.draftEmail)}">
        <label class="auth-label" for="acc-password">${esc(t('密码', 'Password'))}</label>
        ${pwdFieldHtml({ id: 'acc-password', placeholder: t('请输入密码', 'Enter your password'), autocomplete: 'current-password' })}
        <button type="submit" class="btn primary auth-submit auth-pill-btn">${esc(t('登录', 'Sign in'))}</button>
      </form>
      <div class="auth-footer-links">
        <button type="button" class="auth-link" data-auth-mode="reset">${esc(t('忘记密码?', 'Forgot password?'))}</button>
        <button type="button" class="auth-link" id="acc-bind-pro">${esc(t('已开通 Pro? 用原付款邮箱绑定会员 →', 'Already bought Pro? Bind with checkout email →'))}</button>
      </div>
    ` : mode === 'register' ? `
      ${state.proBindHint ? `<div class="auth-bind-hint">${esc(t('使用原付款邮箱完成注册并设置密码，系统将自动关联你名下的全部 Pro 订单。', 'Register with your checkout email to automatically sync all your Pro orders.'))}</div>` : ''}
      <form class="auth-form" id="acc-auth-form">
        <label class="auth-label" for="acc-email">${esc(t('邮箱', 'Email'))}</label>
        <input id="acc-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(state.draftEmail)}">
        <label class="auth-label" for="acc-code">${esc(t('邮箱验证码（仅注册时验证一次）', 'Email code (one-time verification)'))}</label>
        <div class="auth-code-row">
          <input id="acc-code" class="auth-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="${esc(t('6 位验证码', '6-digit code'))}" required>
          <button type="button" class="btn ghost auth-send-btn" id="acc-send-code">${esc(t('发送验证码', 'Send code'))}</button>
        </div>
        <label class="auth-label" for="acc-password">${esc(t('设置密码（至少 6 位）', 'Create password (min 6 chars)'))}</label>
        ${pwdFieldHtml({ id: 'acc-password', placeholder: t('设置你的专属密码', 'At least 6 characters'), autocomplete: 'new-password', minlength: 6 })}
        <label class="auth-label" for="acc-password-confirm">${esc(t('确认密码', 'Confirm password'))}</label>
        ${pwdFieldHtml({ id: 'acc-password-confirm', placeholder: t('再次输入密码', 'Re-enter your password'), autocomplete: 'new-password', minlength: 6 })}
        <button type="submit" class="btn primary auth-submit auth-pill-btn">${esc(t('注册', 'Create account'))}</button>
      </form>
    ` : `
      <form class="auth-form" id="acc-auth-form">
        <label class="auth-label" for="acc-email">${esc(t('邮箱', 'Email'))}</label>
        <input id="acc-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(state.draftEmail)}">
        <label class="auth-label" for="acc-code">${esc(t('邮箱验证码', 'Verification code'))}</label>
        <div class="auth-code-row">
          <input id="acc-code" class="auth-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="${esc(t('6 位验证码', '6-digit code'))}" required>
          <button type="button" class="btn ghost auth-send-btn" id="acc-send-code">${esc(t('发送验证码', 'Send code'))}</button>
        </div>
        <label class="auth-label" for="acc-password">${esc(t('新密码（至少 6 位）', 'New password (min 6 chars)'))}</label>
        ${pwdFieldHtml({ id: 'acc-password', placeholder: t('输入新密码', 'At least 6 characters'), autocomplete: 'new-password', minlength: 6 })}
        <label class="auth-label" for="acc-password-confirm">${esc(t('确认新密码', 'Confirm new password'))}</label>
        ${pwdFieldHtml({ id: 'acc-password-confirm', placeholder: t('再次输入新密码', 'Re-enter new password'), autocomplete: 'new-password', minlength: 6 })}
        <button type="submit" class="btn primary auth-submit auth-pill-btn">${esc(t('重置密码并登录', 'Reset password & sign in'))}</button>
      </form>
      <div class="auth-footer-links">
        <button type="button" class="auth-link" data-auth-mode="login">${esc(t('← 返回密码登录', '← Back to sign in'))}</button>
      </div>
    `;

    root.innerHTML = `
      <div class="acc-login-wrap">
        <div class="acc-welcome">
          <div>
            <strong class="console-title">${nextUrl ? t('管理员登录', 'Admin sign-in') : t('会员中心', 'My account')}</strong>
            <p class="acc-login-sub">${esc(nextUrl ? t('请使用管理员邮箱登录，验证后返回运营后台。', 'Use your admin email to return to the dashboard.') : sub)}</p>
          </div>
          ${plane}
        </div>
        <div class="acc-login-card">
          ${toastHtml}
          <h2>${stamp(mode === 'reset' ? 'password' : 'overview')}${esc(title)}</h2>
          ${tabsHtml}
          ${formHtml}
          <p class="auth-msg acc-msg" role="status" hidden></p>
          ${state.googleClientId && mode !== 'reset' ? `<div class="auth-divider"><span>${esc(t('或使用 Google 一键登录', 'or continue with Google'))}</span></div><div class="auth-google" id="acc-google-slot"></div>` : ''}
        </div>
      </div>
    `;

    wirePasswordToggles(root);
    if (state.cooldownUntil > Date.now() && root.querySelector('#acc-send-code')) {
      startCooldown('#acc-send-code');
    }

    const emailEl = root.querySelector('#acc-email');
    emailEl?.addEventListener('input', () => { state.draftEmail = emailEl.value.trim().toLowerCase(); });

    root.querySelectorAll('[data-auth-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (emailEl) state.draftEmail = emailEl.value.trim().toLowerCase();
        state.authMode = btn.dataset.authMode;
        state.proBindHint = false;
        state.toast = '';
        renderSignedOut();
      });
    });

    root.querySelector('#acc-bind-pro')?.addEventListener('click', () => {
      if (emailEl) state.draftEmail = emailEl.value.trim().toLowerCase();
      state.authMode = 'register';
      state.proBindHint = true;
      state.toast = '';
      renderSignedOut();
    });

    if (state.googleClientId && mode !== 'reset') {
      window.XPilotAuth.mountGoogleButton(root.querySelector('#acc-google-slot'), async (user, discount) => {
        state.user = user;
        state.toast = '';
        window.XPilotAuth.setUser(user, discount);
        if (nextUrl && nextUrl.startsWith('/')) { location.href = nextUrl; return; }
        await loadAccountData();
      }, msg => setMsg(msg, true));
    }

    root.querySelector('#acc-send-code')?.addEventListener('click', async () => {
      const email = (emailEl?.value || '').trim().toLowerCase();
      if (!email) { setMsg(errText('invalid_email'), true); emailEl?.focus(); return; }
      if (Date.now() < state.cooldownUntil) return;
      state.draftEmail = email;
      const sendBtn = root.querySelector('#acc-send-code');
      sendBtn.disabled = true;
      setMsg(t('正在发送验证码…', 'Sending verification code…'));
      try {
        const d = await api()('/auth/email/start', {
          method: 'POST',
          body: JSON.stringify({ email, purpose: mode === 'reset' ? 'reset' : 'register', lang: lang() }),
        });
        state.cooldownUntil = Date.now() + (d.cooldownSeconds || 45) * 1000;
        startCooldown('#acc-send-code');
        setMsg(t(`6 位验证码已发送至 ${d.email}（10 分钟内有效）`, `6-digit code sent to ${d.email} (valid 10 min)`));
        root.querySelector('#acc-code')?.focus();
      } catch (e) {
        sendBtn.disabled = false;
        setMsg(errText(e.code), true);
      }
    });

    root.querySelector('#acc-auth-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      state.toast = '';
      const email = (emailEl?.value || '').trim().toLowerCase();
      const password = root.querySelector('#acc-password')?.value || '';
      const submitBtn = root.querySelector('.auth-submit');
      if (!email) { setMsg(errText('invalid_email'), true); return; }
      state.draftEmail = email;

      if (mode === 'login') {
        submitBtn.disabled = true;
        setMsg(t('正在登录…', 'Signing in…'));
        try {
          const d = await api()('/auth/password/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          });
          state.user = d.user;
          window.XPilotAuth.setUser(d.user, d.discount || null);
          if (nextUrl && nextUrl.startsWith('/')) { location.href = nextUrl; return; }
          await loadAccountData();
        } catch (err) {
          submitBtn.disabled = false;
          if (err.code === 'password_not_set') {
            const msgEl = root.querySelector('.acc-msg');
            if (msgEl) {
              msgEl.hidden = false;
              msgEl.classList.add('is-bad');
              msgEl.classList.remove('is-ok');
              msgEl.innerHTML = `${esc(errText('password_not_set'))} <button type="button" class="auth-link" id="acc-go-set-pwd">${esc(t('立即设置密码 →', 'Set a password →'))}</button>`;
              msgEl.querySelector('#acc-go-set-pwd')?.addEventListener('click', () => {
                state.authMode = 'reset';
                renderSignedOut();
              });
            }
          } else {
            setMsg(errText(err.code), true);
          }
        }
        return;
      }

      const code = (root.querySelector('#acc-code')?.value || '').replace(/\D/g, '').slice(0, 6);
      const confirmPwd = root.querySelector('#acc-password-confirm')?.value || '';
      if (code.length !== 6) { setMsg(errText('invalid_code'), true); return; }
      if (password.length < 6) { setMsg(errText('weak_password'), true); return; }
      if (password !== confirmPwd) { setMsg(t('两次输入的密码不一致。', 'Passwords do not match.'), true); return; }

      submitBtn.disabled = true;
      setMsg(mode === 'reset' ? t('正在重置密码…', 'Resetting password…') : t('正在创建账号…', 'Creating account…'));
      try {
        const endpoint = mode === 'reset' ? '/auth/password/reset' : '/auth/password/register';
        const payload = mode === 'reset' ? { email, code, newPassword: password } : { email, code, password };
        const d = await api()(endpoint, { method: 'POST', body: JSON.stringify(payload) });
        state.user = d.user;
        state.authMode = 'login';
        state.proBindHint = false;
        window.XPilotAuth.setUser(d.user, d.discount || null);
        if (nextUrl && nextUrl.startsWith('/')) { location.href = nextUrl; return; }
        await loadAccountData();
      } catch (err) {
        submitBtn.disabled = false;
        setMsg(errText(err.code), true);
      }
    });
  }

  function escapeHtmlSafe(s) {
    return esc(s);
  }

  function quota(key, label, value, limit) {
    const used = Number(value) || 0;
    const pct = Math.max(0, Math.min(100, Math.round(used / limit * 100)));
    return `<div class="acc-quota-box">
      <span>${stamp(key)}${esc(label)}</span>
      <strong>${used} <small>/ ${esc(String(limit))}</small></strong>
      <div class="acc-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
    </div>`;
  }

  function renderOverviewPane() {
    const s = state.data?.summary || {};
    if (s.isPro) {
      const planLabel = PLAN_NAMES[s.activePlan] ? t(PLAN_NAMES[s.activePlan].zh, PLAN_NAMES[s.activePlan].en) : 'XPilot Pro';
      const st = STATUS_MAP[s.status] || { zh: '生效中', en: 'Active', cls: 'is-ok' };
      return `
        <h2 class="console-title">${esc(t('会员概览', 'Membership overview'))}</h2>
        ${renderDiscountBanner()}
        <div class="acc-hero is-pro">
          <div class="acc-hero-head">
            <div>
              <div class="acc-kicker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l4.5 5L12 3l4.5 7L21 5l-2 12H5L3 5Zm3 16h12"/></svg>XPILOT PRO</div>
              <h3>${esc(planLabel)} <span class="auth-badge ${st.cls}">${esc(t(st.zh, st.en))}</span></h3>
              <p>${esc(t(`有效期至 ${fmtDate(s.expires)}，到期不自动续费`, `Valid until ${fmtDate(s.expires)} · No auto-renewal`))}</p>
              <a class="btn primary" href="/pricing/">${esc(t('续购 / 升级', 'Extend pass'))} →</a>
            </div>
            ${plane}
          </div>
          <div class="acc-quota-grid">
            ${quota('text', t('今日 AI 文本额度', 'Daily AI text'), s.usedToday, s.limitText || 100)}
            ${quota('images', t('本月 Grok 配图额度', 'Monthly Grok images'), s.photosMonth, s.limitImages || 20)}
            ${quota('profiles', t('已绑定 Chrome 配置', 'Bound Chrome profiles'), s.deviceCount, s.seats || 3)}
          </div>
        </div>
      `;
    }

    return `
      <h2 class="console-title">${esc(t('会员概览', 'Membership overview'))}</h2>
      ${renderDiscountBanner()}
      <div class="acc-hero">
        <div class="acc-hero-head">
          <div>
            <div class="acc-kicker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l4.5 5L12 3l4.5 7L21 5l-2 12H5L3 5Zm3 16h12"/></svg>XPILOT PRO</div>
            <h3>${esc(t('升级 XPilot Pro', 'Upgrade to XPilot Pro'))}</h3>
            <p>${esc(t('解锁自动巡检、批量回复、评论一键点赞、写作分身与批量排期。每天 100 次 AI 请求，3 个 Chrome 配置共享。', 'Unlock automatic scans, batch replies, batch likes on your posts, writing styles and batch scheduling. Share 100 daily AI requests across 3 Chrome profiles.'))}</p>
            <a class="btn primary" href="/pricing/">${esc(t('查看 Pro 方案', 'View Pro plans'))} →</a>
          </div>
          ${plane}
        </div>
      </div>
      <div class="acc-quick-plans">
        <article>
          <h4>${stamp('month')}${esc(t('月度 Pro', 'Pro Monthly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('month')}</div>
          <small>${esc(t('1 个自然月 · 不自动续费', '1 month · One-time'))}</small>
          <button type="button" class="btn ghost acc-buy" data-plan="month">${esc(t('立即购买', 'Buy Monthly'))} ↗</button>
        </article>
        <article class="is-featured">
          <h4>${stamp('quarter')}${esc(t('季度 Pro', 'Pro Quarterly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('quarter')}</div>
          <small>${esc(t('3 个自然月 · 省 6%', '3 months · Save 7%'))}</small>
          <button type="button" class="btn primary acc-buy" data-plan="quarter">${esc(t('立即购买', 'Buy Quarterly'))} ↗</button>
        </article>
        <article>
          <h4>${stamp('year')}${esc(t('年度 Pro', 'Pro Yearly'))}</h4>
          <div class="acc-price">${fmtDiscPrice('year')}</div>
          <small>${esc(t('12 个自然月 · 省 17%', '12 months · Save 17%'))}</small>
          <button type="button" class="btn ghost acc-buy" data-plan="year">${esc(t('立即购买', 'Buy Yearly'))} ↗</button>
        </article>
      </div>
      <p class="acc-note"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg><span>${t('购买后，激活码将发送至','After checkout, your activation code will be sent to')} <bdi>${esc(state.user.email)}</bdi></span></p>
    `;
  }

  function renderOrdersPane() {
    const orders = state.data?.orders || [];
    if (!orders.length) {
      return `
        <h2 class="console-title">${esc(t('购买记录', 'Order history'))}</h2>
        <div class="acc-empty">
          ${stamp('orders')}
          <p>${esc(t('当前邮箱下暂无购买记录。', 'No orders found under this email yet.'))}</p>
          <a class="btn primary" href="/pricing/">${esc(t('选购 Pro 套餐', 'Browse Pro plans'))}</a>
        </div>
      `;
    }
    const columns = [
      t('套餐', 'Plan'), t('订单号', 'Order ID'), t('金额', 'Amount'),
      t('状态', 'Status'), t('有效期', 'Valid until'), t('设备', 'Profiles'),
    ];
    return `
      <h2 class="console-title">${esc(t('购买记录', 'Order history'))}</h2>
      <div class="acc-table-wrap">
        <table class="acc-table">
          <thead>
            <tr>
              ${columns.map(name => `<th scope="col">${esc(name)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${orders.map(o => {
              const plan = PLAN_NAMES[o.plan] ? t(PLAN_NAMES[o.plan].zh, PLAN_NAMES[o.plan].en) : o.plan;
              const st = STATUS_MAP[o.status] || { zh: o.status, en: o.status, cls: '' };
              return `
                <tr>
                  <td data-label="${esc(columns[0])}"><strong>${esc(plan)}</strong></td>
                  <td data-label="${esc(columns[1])}"><code>${esc(o.orderId || '—')}</code></td>
                  <td data-label="${esc(columns[2])}">${esc(fmtMoney(o.currency, o.amountCents))}</td>
                  <td data-label="${esc(columns[3])}"><span class="auth-badge ${st.cls}">${esc(t(st.zh, st.en))}</span></td>
                  <td data-label="${esc(columns[4])}">${esc(fmtDate(o.expires))}</td>
                  <td data-label="${esc(columns[5])}">${o.deviceCount} / ${o.seats}</td>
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
      <h2 class="console-title">${esc(t('设备与激活', 'Devices & activation'))}</h2>
      <div class="acc-guide">
        <h4>${stamp('profiles')}${esc(t('3 步在 Chrome 激活 XPilot Pro', 'Activate XPilot Pro in 3 steps'))}</h4>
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
              ${stamp('devices')}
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

  function renderPasswordPane() {
    const hasPwd = !!state.user?.hasPassword;
    return `
      <h2 class="console-title">${esc(hasPwd ? t('修改密码', 'Change password') : t('设置登录密码', 'Set password'))}</h2>
      <div class="acc-pwd-card">
        <p class="acc-muted">${stamp('password')}${esc(hasPwd
          ? t('修改密码后，其他设备上的登录状态将自动退出。', 'Changing your password signs out other active devices.')
          : t('当前账号尚未设置密码（此前使用 Google 或邮箱验证码登录）。设置后即可直接用邮箱+密码秒登，无需每次收验证码。', 'You have not set a password yet. Set one now to sign in instantly with email & password next time.'))}</p>
        <form class="auth-form" id="acc-pwd-form">
          ${hasPwd ? `
            <label class="auth-label" for="acc-cur-pwd">${esc(t('当前密码', 'Current password'))}</label>
            ${pwdFieldHtml({ id: 'acc-cur-pwd', placeholder: t('请输入当前密码', 'Enter current password'), autocomplete: 'current-password' })}
          ` : ''}
          <label class="auth-label" for="acc-new-pwd">${esc(t('新密码（至少 6 位）', 'New password (min 6 chars)'))}</label>
          ${pwdFieldHtml({ id: 'acc-new-pwd', placeholder: t('请输入新密码', 'At least 6 characters'), autocomplete: 'new-password', minlength: 6 })}
          <label class="auth-label" for="acc-new-pwd2">${esc(t('确认新密码', 'Confirm new password'))}</label>
          ${pwdFieldHtml({ id: 'acc-new-pwd2', placeholder: t('再次输入新密码', 'Re-enter new password'), autocomplete: 'new-password', minlength: 6 })}
          <button type="submit" class="btn primary auth-submit auth-pill-btn">${esc(hasPwd ? t('保存新密码', 'Save password') : t('设置密码', 'Set password'))}</button>
        </form>
      </div>
    `;
  }

  function memberTabs() {
    const tabs = [
      ['overview', t('会员概览', 'Overview')],
      ['orders', t('购买记录', 'Orders')],
      ['devices', t('设备与激活', 'Devices & activation')],
      ['password', t('修改密码', 'Password')],
    ];
    return tabs.map(([id, label]) => `<button type="button" data-tab="${id}"${state.tab === id ? ' aria-current="page"' : ''}>
      ${stamp(id)}${esc(label)}
    </button>`).join('');
  }

  function renderWorkspace() {
    const u = state.user;
    const isPro = !!state.data?.summary?.isPro;
    const initial = (u.email || 'X').slice(0, 1).toUpperCase();
    const pane = state.tab === 'orders'
      ? renderOrdersPane()
      : state.tab === 'devices'
        ? renderDevicesPane()
        : state.tab === 'password'
          ? renderPasswordPane()
          : renderOverviewPane();

    root.innerHTML = `
      <div class="acc-shell">
        <aside class="acc-side">
          <div class="acc-pass-head" aria-hidden="true">XPILOT <span>MEMBER</span></div>
          <div class="acc-profile">
            <div class="acc-avatar" aria-hidden="true">${esc(initial)}</div>
            <div class="acc-profile-info">
              <div class="acc-profile-top">
                <strong>${esc(t('我的账号', 'My account'))}</strong>
                <span class="auth-badge ${isPro ? 'is-ok' : ''}">${esc(isPro ? 'Pro' : t('免费版', 'Free'))}</span>
              </div>
              <small>${esc(u.email)}</small>
            </div>
          </div>
          <nav class="acc-nav" aria-label="${t('账号设置','Account settings')}">
            ${memberTabs()}
            ${u.isAdmin ? `<a class="acc-nav-admin" href="/admin/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6L12 2Zm-4 10 3 3 5-6"/></svg>${esc(t('管理员后台', 'Admin dashboard'))} ↗</a>` : ''}
          </nav>
          <div class="acc-side-foot">
            <button type="button" class="acc-logout" id="acc-logout"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/></svg>${esc(t('退出登录', 'Sign out'))}</button>
          </div>
        </aside>
        <section class="acc-content">
          ${pane}
          <p class="auth-msg acc-msg" role="status" hidden></p>
        </section>
      </div>
    `;

    wirePasswordToggles(root);

    root.querySelector('#acc-pwd-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const currentPassword = root.querySelector('#acc-cur-pwd')?.value || '';
      const newPassword = root.querySelector('#acc-new-pwd')?.value || '';
      const confirmPwd = root.querySelector('#acc-new-pwd2')?.value || '';
      if (newPassword.length < 6) { setMsg(errText('weak_password'), true); return; }
      if (newPassword !== confirmPwd) { setMsg(t('两次输入的密码不一致。', 'Passwords do not match.'), true); return; }
      const btn = e.target.querySelector('.auth-submit');
      btn.disabled = true;
      setMsg(t('正在保存密码…', 'Saving password…'));
      try {
        await api()('/auth/password/change', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        state.user.hasPassword = true;
        window.XPilotAuth.setUser(state.user);
        renderWorkspace();
        setMsg(t('密码已更新，下次可直接使用邮箱+密码登录。', 'Password updated successfully.'));
      } catch (err) {
        btn.disabled = false;
        setMsg(errText(err.code), true);
      }
    });

    root.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.tab;
        renderWorkspace();
        root.querySelector('.acc-nav [aria-current]')?.focus({preventScroll:true});
      });
    });

    root.querySelectorAll('.acc-buy').forEach(btn => {
      btn.addEventListener('click', () => {
        window.XPilotAuth.startCheckout(btn.dataset.plan, null, btn);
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

    root.querySelector('#acc-logout')?.addEventListener('click', async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try {
        await window.XPilotAuth.signOut();
      } catch {
        btn.disabled = false;
        setMsg(errText('logout_unconfirmed'), true);
      }
    });
  }

  // A checkout error may also offer sign-out from the shared account dialog.
  document.addEventListener('xpilot:signout', () => {
    state.user = null;
    state.data = null;
    state.authMode = 'login';
    state.draftEmail = '';
    state.toast = t('已退出登录', 'Signed out');
    renderSignedOut();
  });

  async function loadAccountData() {
    const user = state.user;
    if (!user) return;
    try {
      const data = await api()('/account/orders', { method: 'GET' });
      if (user !== state.user) return;
      state.data = data;
      renderWorkspace();
    } catch (e) {
      if (user !== state.user) return;
      if (e.code === 'unauthorized') {
        state.user = null;
        state.data = null;
        window.XPilotAuth.setUser(null);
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
