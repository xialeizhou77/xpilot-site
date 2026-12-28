'use strict';
(() => {
  const API = 'https://api.xpilot.one';
  const state = {
    user: null,
    discount: null,
    googleClientId: '',
    googleLoaded: false,
    sessionChecked: false,
    pendingCheckout: null,
    checkoutBusy: false,
    otpEmail: '',
    authMode: 'login',
    draftEmail: '',
    cooldownUntil: 0,
    timer: null,
  };

  function scrubUrlPii() {
    try {
      const u = new URL(location.href);
      let changed = false;
      for (const key of ['email', 'buyer_email', 'account_email', 'code', 'token']) {
        if (u.searchParams.has(key)) {
          u.searchParams.delete(key);
          changed = true;
        }
      }
      if (changed && typeof history?.replaceState === 'function') {
        history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      }
    } catch {}
  }
  scrubUrlPii();

  const EYE_OPEN_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

  const PLAN_BASE_CENTS = {
    month: { CNY: 2990, USD: 449 },
    quarter: { CNY: 8450, USD: 1249 },
    year: { CNY: 29900, USD: 4490 },
  };
  const productLinks = new Map(Array.from(document.querySelectorAll('.tier-btn[data-plan]'), link => [link, link.href]));
  function hasOffer(plan) {
    return state.user && state.discount?.usable && Array.isArray(state.discount.plans) && state.discount.plans.includes(plan);
  }

  function calcDiscountedCents(baseCents, percentOff) {
    const bp = Math.round(Number(percentOff) * 100);
    return Math.max(0, Math.round((baseCents * (10000 - bp)) / 10000));
  }

  function formatMoney(currency, cents) {
    const v = (cents / 100).toFixed(2);
    return currency === 'CNY' ? `¥${v}` : `$${v}`;
  }

  function formatDiscountLabel(d, isZh) {
    if (!d) return '';
    if (d.percentOff === 100) return isZh ? '限时免单' : '100% OFF';
    return isZh ? `${d.fold} 折` : `${d.percentOff}% OFF`;
  }

  function renderPricingDiscounts() {
    const d = state.discount && state.discount.usable ? state.discount : null;
    const isZh = lang() === 'zh';
    const cur = isZh ? 'CNY' : 'USD';
    const ratesEl = document.querySelector('.rates');
    const tiersEl = document.querySelector('.tiers');
    let banner = document.getElementById('xpilot-discount-banner');
    if (d && ratesEl && tiersEl) {
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'xpilot-discount-banner';
        banner.className = 'disc-banner';
        ratesEl.insertBefore(banner, tiersEl);
      }
      const badge = formatDiscountLabel(d, isZh);
      const expText = d.expiresAt
        ? (isZh ? ` · 有效期至 ${new Date(d.expiresAt).toLocaleDateString('zh-CN')}` : ` · Valid until ${new Date(d.expiresAt).toISOString().slice(0, 10)}`)
        : '';
      const usesText = d.maxUses === 0
        ? ''
        : (isZh ? ` · 剩余 ${d.remainingUses} 次` : ` · ${d.remainingUses} use(s) left`);
      banner.hidden = false;
      banner.innerHTML = `<span class="cost-badge">${escapeHtml(isZh ? `专属 ${badge}` : `EXCLUSIVE ${badge}`)}</span><span>${escapeHtml(isZh ? `已为 ${state.user?.email || '当前账号'} 自动锁定专属折扣，结账页直接生效` : `Applied automatically for ${state.user?.email || 'your account'} at checkout`)}${escapeHtml(usesText + expText)}</span>`;
    } else if (banner) {
      banner.hidden = true;
      banner.textContent = '';
    }

    // Opening a link via the browser menu bypasses click handlers. Return to
    // localized pricing for account offers, never the full-price guest store.
    for (const [link, guestUrl] of productLinks) {
      link.href = hasOffer(link.dataset.plan) ? (isZh ? '/pricing/#pricing' : '/en/pricing/#pricing') : guestUrl;
    }
    document.querySelectorAll('.tiers article').forEach(card => {
      const btn = card.querySelector('.tier-btn[data-plan]');
      const cost = card.querySelector('.cost');
      if (!btn || !cost) return;
      const plan = btn.dataset.plan;
      const oldDisc = cost.querySelector('.cost-disc-wrap');
      if (oldDisc) oldDisc.remove();
      if (hasOffer(plan) && PLAN_BASE_CENTS[plan]) {
        const discounted = calcDiscountedCents(PLAN_BASE_CENTS[plan][cur], d.percentOff);
        cost.classList.add('has-discount');
        const wrap = document.createElement('span');
        wrap.className = 'cost-disc-wrap';
        wrap.innerHTML = `<span class="cost-disc">${escapeHtml(formatMoney(cur, discounted))}</span><span class="cost-badge">${escapeHtml(formatDiscountLabel(d, isZh))}</span>`;
        cost.append(wrap);
      } else {
        cost.classList.remove('has-discount');
      }
    });
  }

  const lang = () => (document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
  const t = (zh, en) => (lang() === 'zh' ? zh : en);

  const PLAN_NAMES = {
    month: { zh: 'Pro 月卡', en: 'Pro Monthly' },
    quarter: { zh: 'Pro 季卡', en: 'Pro Quarterly' },
    year: { zh: 'Pro 年卡', en: 'Pro Yearly' },
  };

  const STATUS_MAP = {
    active: { zh: '生效中', en: 'Active', cls: 'is-ok' },
    unused: { zh: '待激活', en: 'Ready to activate', cls: 'is-warn' },
    expired: { zh: '已到期', en: 'Expired', cls: '' },
    revoked: { zh: '已撤权', en: 'Revoked', cls: 'is-bad' },
  };

  const ERROR_TEXT = {
    invalid_email: ['请输入有效的邮箱地址。', 'Please enter a valid email address.'],
    invalid_credentials: ['邮箱或密码不正确。', 'Incorrect email or password.'],
    password_not_set: ['该邮箱尚未设置密码（此前通过 Google 或验证码登录）。', 'No password is set for this email yet.'],
    email_already_registered: ['该邮箱已注册，请直接切换到「登录」。', 'This email is already registered. Please sign in.'],
    weak_password: ['密码长度需在 6–128 位之间。', 'Password must be 6–128 characters.'],
    wrong_current_password: ['当前密码不正确。', 'Current password is incorrect.'],
    login_locked: ['密码错误次数过多，请 15 分钟后再试或重置密码。', 'Too many failed attempts. Try again in 15 min or reset password.'],
    rate_limited: ['发送太频繁，请 45 秒后再试。', 'Please wait 45 seconds before requesting another code.'],
    invalid_code: ['验证码不正确，请核对后重试。', 'Incorrect verification code. Please try again.'],
    code_expired: ['验证码已过期，请重新发送。', 'This code has expired. Please request a new one.'],
    too_many_attempts: ['错误次数过多，请重新获取验证码。', 'Too many wrong attempts. Please request a new code.'],
    google_not_configured: ['Google 登录暂未启用，请先使用邮箱验证码登录。', 'Google sign-in is not enabled yet. Please sign in with email.'],
    email_unverified: ['该 Google 账号邮箱未验证。', 'Your Google email address is not verified.'],
    checkout_unavailable: ['收银台创建失败，请重试或使用免登录结账。', 'Could not start checkout. Please retry or use guest checkout.'],
    discount_checkout_unconfigured: ['专属折扣收银台暂未配置完成，请联系管理员。', 'Discounted checkout is not configured yet. Please contact support.'],
    discount_coupon_failed: ['专属折扣券创建失败，请稍后重试。', 'Failed to prepare your discount. Please try again shortly.'],
    unauthorized: ['登录已失效，请重新登录。', 'Your session expired. Please sign in again.'],
    logout_unconfirmed: ['未能确认退出，请检查网络后重试。', 'Could not confirm sign-out. Check your connection and try again.'],
  };

  function errText(code) {
    const pair = ERROR_TEXT[code];
    return pair ? t(pair[0], pair[1]) : t('网络请求失败，请稍后重试。', 'Request failed. Please try again.');
  }

  async function api(path, options = {}) {
    const res = await fetch(API + path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const json = await res.json().catch(() => ({ ok: false, code: 'unavailable' }));
    if (!res.ok || !json.ok) {
      throw Object.assign(new Error(json.code || 'unavailable'), { code: json.code || 'unavailable', status: res.status });
    }
    return json.data;
  }

  // Keep the session visible until the server confirms logout or expiry.
  let logoutRequest;
  function signOut() {
    if (logoutRequest) return logoutRequest;
    logoutRequest = api('/auth/logout', {
      method: 'POST', body: '{}', signal: globalThis.AbortSignal?.timeout?.(10000),
    }).catch(err => {
      if (err.code !== 'unauthorized') throw err;
    }).then(() => {
      state.draftEmail = '';
      state.authMode = 'login';
      window.XPilotAuth.setUser(null);
      document.dispatchEvent(new Event('xpilot:signout'));
    }).finally(() => { logoutRequest = null; });
    return logoutRequest;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function shortEmail(email) {
    const [name] = String(email || '').split('@');
    return name.length > 14 ? name.slice(0, 12) + '…' : name;
  }

  function formatDate(ms) {
    if (!ms) return t('首次激活起计时', 'Starts on activation');
    return new Date(ms).toLocaleDateString(lang() === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  // Mount header button + dialog
  const bar = document.querySelector('header .bar');
  const authBtn = document.createElement('button');
  authBtn.type = 'button';
  authBtn.className = 'auth-trigger';
  authBtn.id = 'auth-trigger';
  if (bar) {
    const chromeBtn = bar.querySelector('a.btn');
    if (chromeBtn) bar.insertBefore(authBtn, chromeBtn);
    else bar.append(authBtn);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'auth-dialog';
  dialog.id = 'auth-dialog';
  dialog.innerHTML = '<div class="auth-card"><button type="button" class="auth-close" aria-label="Close">×</button><div class="auth-body"></div></div>';
  document.body.append(dialog);
  const bodyEl = dialog.querySelector('.auth-body');

  function checkoutEvent(name, plan, flow, extra) {
    const currency = lang() === 'zh' ? 'CNY' : 'USD';
    const entry = window.xpCheckoutContext?.entry || 'other';
    window.xpTrack?.(name, { plan, currency, entry, flow, ...extra });
  }

  function cancelPendingCheckout() {
    if (!state.pendingCheckout) return;
    checkoutEvent('checkout_cancel', state.pendingCheckout.plan, 'login_prompt');
    state.pendingCheckout = null;
  }

  dialog.addEventListener('cancel', cancelPendingCheckout);
  dialog.querySelector('.auth-close').addEventListener('click', () => {
    cancelPendingCheckout();
    dialog.close();
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      cancelPendingCheckout();
      dialog.close();
    }
  });

  function updateTrigger() {
    if (!authBtn) return;
    if (state.user) {
      authBtn.classList.add('is-signed-in');
      authBtn.innerHTML = `<span class="auth-dot"></span><span>${escapeHtml(shortEmail(state.user.email))}</span>`;
      authBtn.title = state.user.email;
    } else {
      authBtn.classList.remove('is-signed-in');
      authBtn.textContent = t('登录', 'Sign in');
      authBtn.title = t('登录 XPilot 账号', 'Sign in to XPilot');
    }
  }

  function ensureGoogleScript(cb) {
    if (!state.googleClientId) return;
    if (window.google?.accounts?.id) { cb(); return; }
    if (state.googleLoaded) {
      const wait = setInterval(() => {
        if (window.google?.accounts?.id) { clearInterval(wait); cb(); }
      }, 100);
      setTimeout(() => clearInterval(wait), 5000);
      return;
    }
    state.googleLoaded = true;
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => cb();
    document.head.append(s);
  }

  function mountGoogleButton(container, onSuccess, onError) {
    if (!container || !state.googleClientId) return;
    ensureGoogleScript(() => {
      if (!window.google?.accounts?.id) return;
      container.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: state.googleClientId,
        callback: async resp => {
          if (!resp?.credential) return;
          if (!onError) setMsg(t('正在验证 Google 账号…', 'Verifying Google account…'));
          try {
            const data = await api('/auth/google', {
              method: 'POST',
              body: JSON.stringify({ credential: resp.credential }),
            });
            state.user = data.user;
            state.discount = data.discount || null;
            updateTrigger();
            updateSuccessBanner();
            renderPricingDiscounts();
            if (onSuccess) onSuccess(data.user, data.discount || null);
            else onSignedIn(data.user, data.discount || null);
          } catch (e) {
            if (onError) onError(errText(e.code));
            else setMsg(errText(e.code), true);
          }
        },
      });
      window.google.accounts.id.renderButton(container, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 320,
        locale: lang() === 'zh' ? 'zh_CN' : 'en',
      });
    });
  }

  function setMsg(text, isError = false) {
    const el = bodyEl.querySelector('.auth-msg');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-bad', !!isError);
    el.classList.toggle('is-ok', !!text && !isError);
    el.hidden = !text;
  }

  // One customer action, including a login continuation, creates at most one
  // in-flight checkout per tab. A failed session or popup can always be retried.
  async function startCheckout(plan, fallbackHref, triggerBtn, resuming = false, guest = false) {
    if (state.checkoutBusy || !Object.hasOwn(PLAN_NAMES, plan)) return;
    state.checkoutBusy = true;
    const prevHtml = triggerBtn?.innerHTML || '';
    const previousDisabled = triggerBtn?.disabled;
    let tab = null;
    try {
      if (triggerBtn) {
        triggerBtn.classList.add('is-busy');
        if ('disabled' in triggerBtn) triggerBtn.disabled = true;
        triggerBtn.textContent = t('正在打开收银台…', 'Opening checkout…');
      }
      if (!state.sessionChecked) await ready;
      if (!resuming) checkoutEvent('checkout_intent', plan, state.user ? 'signed_in' : 'login_prompt');
      if (!state.user && !guest) {
        state.pendingCheckout = { plan, fallbackHref };
        openModal();
        return;
      }

      // Try a single synchronous popup. With noopener a successful open can
      // return null, so never call open() again when we must fall back.
      if (!triggerBtn && !guest) setMsg(t('正在打开收银台…', 'Opening checkout…'));
      try {
        tab = window.open('', '_blank');
        if (tab) {
          tab.opener = null;
          tab.document.title = t('正在前往 XPilot 收银台…', 'Opening XPilot checkout…');
          tab.document.body.textContent = tab.document.title;
        }
      } catch {
        try { tab?.close(); } catch {}
        tab = null;
      }
      const currency = lang() === 'zh' ? 'CNY' : 'USD';
      const { entry, attribution } = window.xpCheckoutContext || {};
      const requestReceipt = typeof window.xpWatchCheckout === 'function' && ['home','pricing'].includes(entry);
      const data = await api(guest ? '/checkout/guest' : '/checkout/create', {
        method: 'POST',
        ...(guest ? { credentials: 'omit' } : {}),
        signal: globalThis.AbortSignal?.timeout?.(guest ? 6500 : 15000),
        body: JSON.stringify({ plan, currency, lang: lang(), entry, attribution, requestReceipt }),
      });
      const url = new URL(data?.checkoutUrl);
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid checkout destination');
      if (requestReceipt && data.receiptProof) {
        try { window.xpWatchCheckout(data.receiptProof); } catch {}
      }
      if (tab && !tab.closed) tab.location.href = url.href;
      else window.location.href = url.href;
      checkoutEvent('begin_checkout', plan, guest ? 'guest' : 'signed_in', { currency });
      if (dialog.open) dialog.close();
    } catch (e) {
      if (guest && fallbackHref) {
        // Preserve the original hosted product link if signed sessions fail.
        const fallback = new URL(fallbackHref, location.origin);
        if (fallback.origin === 'https://pancake.waffo.ai' && !fallback.username && !fallback.password) {
          if (tab && !tab.closed) tab.location.href = fallback.href;
          else window.location.href = fallback.href;
          checkoutEvent('checkout_click', plan, 'guest_fallback');
          if (dialog.open) dialog.close();
          return;
        }
      }
      try { tab?.close(); } catch {}
      const reason = ['unauthorized', 'checkout_unavailable', 'discount_checkout_unconfigured', 'discount_coupon_failed']
        .includes(e.code) ? e.code : 'unavailable';
      checkoutEvent('checkout_error', plan, 'signed_in', { reason });
      if (reason === 'unauthorized') {
        state.user = null;
        state.discount = null;
        updateTrigger();
        renderPricingDiscounts();
        state.pendingCheckout = { plan, fallbackHref };
        openModal();
      } else {
        state.pendingCheckout = null;
        if (!dialog.open) openModal();
        else if (resuming) renderAccountView();
      }
      setMsg(errText(reason), true);
    } finally {
      state.checkoutBusy = false;
      if (triggerBtn) {
        triggerBtn.classList.remove('is-busy');
        if ('disabled' in triggerBtn) triggerBtn.disabled = previousDisabled;
        triggerBtn.innerHTML = prevHtml;
      }
    }
  }

  function onSignedIn(user, discount = undefined) {
    state.user = user;
    if (discount !== undefined) state.discount = discount || null;
    state.otpEmail = '';
    updateTrigger();
    updateSuccessBanner();
    renderPricingDiscounts();
    if (state.pendingCheckout) {
      const next = state.pendingCheckout;
      state.pendingCheckout = null;
      startCheckout(next.plan, next.fallbackHref, null, true);
      return;
    }
    renderAccountView();
  }

  function renderSignInView() {
    clearInterval(state.timer);
    const pending = state.pendingCheckout;
    const mode = state.authMode || 'login';
    const planLabel = pending && PLAN_NAMES[pending.plan] ? t(PLAN_NAMES[pending.plan].zh, PLAN_NAMES[pending.plan].en) : '';
    const title = pending && mode === 'login'
      ? t(`登录并购买 ${planLabel}`, `Sign in to buy ${planLabel}`)
      : mode === 'register'
        ? t('注册 XPilot', 'Create account')
        : mode === 'reset'
          ? t('重置密码', 'Reset password')
          : t('登录 XPilot', 'Sign in to XPilot');
    const sub = t(
      '登录后付款自动跳过填邮箱，激活码直接发到你的登录邮箱。',
      'Skip typing your email at checkout. Activation codes go directly to your account email.'
    );

    const pwdInput = (id, ph, ac, min = 0) => `<div class="auth-pwd-wrap">
      <input id="${id}" class="auth-input" type="password" required autocomplete="${ac}" ${min ? `minlength="${min}"` : ''} placeholder="${escapeHtml(ph)}">
      <button type="button" class="auth-eye" data-toggle-pwd="${id}" aria-label="${escapeHtml(t('显示密码', 'Show password'))}">${EYE_OPEN_SVG}</button>
    </div>`;

    const tabsHtml = mode === 'reset' ? '' : `
      <div class="auth-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${mode === 'login'}" class="auth-tab ${mode === 'login' ? 'is-active' : ''}" data-m-mode="login">${escapeHtml(t('登录', 'Sign in'))}</button>
        <button type="button" role="tab" aria-selected="${mode === 'register'}" class="auth-tab ${mode === 'register' ? 'is-active' : ''}" data-m-mode="register">${escapeHtml(t('注册', 'Sign up'))}</button>
      </div>
    `;

    const formHtml = mode === 'login' ? `
      <form class="auth-form" id="auth-modal-form">
        <label class="auth-label" for="auth-email">${escapeHtml(t('邮箱', 'Email'))}</label>
        <input id="auth-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${escapeHtml(state.draftEmail)}">
        <label class="auth-label" for="auth-password">${escapeHtml(t('密码', 'Password'))}</label>
        ${pwdInput('auth-password', t('请输入密码', 'Enter password'), 'current-password')}
        <button type="submit" class="btn primary auth-submit auth-pill-btn">${escapeHtml(t('登录', 'Sign in'))}</button>
      </form>
      <div class="auth-footer-links">
        <button type="button" class="auth-link" data-m-mode="reset">${escapeHtml(t('忘记密码?', 'Forgot password?'))}</button>
      </div>
    ` : `
      <form class="auth-form" id="auth-modal-form">
        <label class="auth-label" for="auth-email">${escapeHtml(t('邮箱', 'Email'))}</label>
        <input id="auth-email" class="auth-input" type="email" required autocomplete="email" placeholder="you@example.com" value="${escapeHtml(state.draftEmail)}">
        <label class="auth-label" for="auth-code">${escapeHtml(t('邮箱验证码', 'Email code'))}</label>
        <div class="auth-code-row">
          <input id="auth-code" class="auth-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="${escapeHtml(t('6 位验证码', '6-digit code'))}" required>
          <button type="button" class="btn ghost auth-send-btn" id="auth-resend">${escapeHtml(t('发送验证码', 'Send code'))}</button>
        </div>
        <label class="auth-label" for="auth-password">${escapeHtml(mode === 'reset' ? t('新密码（至少 6 位）', 'New password (min 6)') : t('设置密码（至少 6 位）', 'Create password (min 6)'))}</label>
        ${pwdInput('auth-password', t('至少 6 位字符', 'At least 6 characters'), 'new-password', 6)}
        <button type="submit" class="btn primary auth-submit auth-pill-btn">${escapeHtml(mode === 'reset' ? t('重置密码并登录', 'Reset & sign in') : t('注册并继续', 'Create account'))}</button>
      </form>
      ${mode === 'reset' ? `<div class="auth-footer-links"><button type="button" class="auth-link" data-m-mode="login">${escapeHtml(t('← 返回密码登录', '← Back to sign in'))}</button></div>` : ''}
    `;

    bodyEl.innerHTML = `
      <div class="auth-kicker">XPILOT ACCOUNT</div>
      <h2>${escapeHtml(title)}</h2>
      <p class="auth-sub">${escapeHtml(sub)}</p>
      ${tabsHtml}
      ${formHtml}
      <p class="auth-msg" hidden></p>
      ${state.googleClientId && mode !== 'reset' ? `<div class="auth-divider"><span>${escapeHtml(t('或使用 Google 一键登录', 'or continue with Google'))}</span></div><div class="auth-google" id="auth-google-slot"></div>` : ''}
      ${pending?.fallbackHref ? `<div class="auth-guest"><a href="${escapeHtml(pending.fallbackHref)}" data-guest-checkout="1" target="_blank" rel="noopener noreferrer">${escapeHtml(t('免登录直接结账 ↗', 'Continue without signing in ↗'))}</a></div>` : ''}
    `;

    bodyEl.querySelector('.auth-guest a')?.addEventListener('click', e => {
      if (!pending?.plan || state.pendingCheckout !== pending || state.checkoutBusy) {
        e.preventDefault();
        return;
      }
      state.pendingCheckout = null;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        checkoutEvent('checkout_click', pending.plan, 'guest');
        dialog.close();
        return;
      }
      e.preventDefault();
      startCheckout(pending.plan, pending.fallbackHref, e.target, true, true);
    });

    bodyEl.querySelectorAll('[data-toggle-pwd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = bodyEl.querySelector('#' + btn.dataset.togglePwd);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
      });
    });

    if (state.googleClientId && mode !== 'reset') {
      mountGoogleButton(bodyEl.querySelector('#auth-google-slot'));
    }

    const emailInput = bodyEl.querySelector('#auth-email');
    emailInput?.addEventListener('input', () => { state.draftEmail = emailInput.value.trim().toLowerCase(); });

    bodyEl.querySelectorAll('[data-m-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (emailInput) state.draftEmail = emailInput.value.trim().toLowerCase();
        state.authMode = btn.dataset.mMode;
        renderSignInView();
      });
    });

    if (state.cooldownUntil > Date.now() && bodyEl.querySelector('#auth-resend')) {
      startCooldownTick();
    }

    bodyEl.querySelector('#auth-resend')?.addEventListener('click', async () => {
      const email = (emailInput?.value || '').trim().toLowerCase();
      if (!email) { setMsg(errText('invalid_email'), true); return; }
      if (Date.now() < state.cooldownUntil) return;
      state.draftEmail = email;
      setMsg(t('正在发送验证码…', 'Sending code…'));
      try {
        const data = await api('/auth/email/start', {
          method: 'POST',
          body: JSON.stringify({ email, purpose: mode === 'reset' ? 'reset' : 'register', lang: lang() }),
        });
        state.cooldownUntil = Date.now() + (data.cooldownSeconds || 45) * 1000;
        startCooldownTick();
        setMsg(t(`6 位验证码已发送至 ${data.email}`, `6-digit code sent to ${data.email}`));
      } catch (e) {
        setMsg(errText(e.code), true);
      }
    });

    bodyEl.querySelector('#auth-modal-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = (emailInput?.value || '').trim().toLowerCase();
      const password = bodyEl.querySelector('#auth-password')?.value || '';
      const submitBtn = bodyEl.querySelector('.auth-submit');
      if (!email) { setMsg(errText('invalid_email'), true); return; }
      state.draftEmail = email;

      if (mode === 'login') {
        submitBtn.disabled = true;
        setMsg(t('正在登录…', 'Signing in…'));
        try {
          const data = await api('/auth/password/login', { method: 'POST', body: JSON.stringify({ email, password }) });
          onSignedIn(data.user, data.discount || null);
        } catch (err) {
          submitBtn.disabled = false;
          if (err.code === 'password_not_set') {
            const el = bodyEl.querySelector('.auth-msg');
            if (el) {
              el.hidden = false;
              el.classList.add('is-bad');
              el.classList.remove('is-ok');
              el.innerHTML = `${escapeHtml(errText('password_not_set'))} <button type="button" class="auth-link" id="auth-go-set-pwd">${escapeHtml(t('设置密码 →', 'Set password →'))}</button>`;
              el.querySelector('#auth-go-set-pwd')?.addEventListener('click', () => {
                state.authMode = 'reset';
                renderSignInView();
              });
            }
          } else {
            setMsg(errText(err.code), true);
          }
        }
        return;
      }

      const code = (bodyEl.querySelector('#auth-code')?.value || '').replace(/\D/g, '').slice(0, 6);
      if (code.length !== 6) { setMsg(errText('invalid_code'), true); return; }
      if (password.length < 6) { setMsg(errText('weak_password'), true); return; }
      submitBtn.disabled = true;
      setMsg(mode === 'reset' ? t('正在重置密码…', 'Resetting…') : t('正在注册…', 'Creating account…'));
      try {
        const ep = mode === 'reset' ? '/auth/password/reset' : '/auth/password/register';
        const body = mode === 'reset' ? { email, code, newPassword: password } : { email, code, password };
        const data = await api(ep, { method: 'POST', body: JSON.stringify(body) });
        state.authMode = 'login';
        onSignedIn(data.user, data.discount || null);
      } catch (err) {
        submitBtn.disabled = false;
        setMsg(errText(err.code), true);
      }
    });
  }

  function startCooldownTick() {
    clearInterval(state.timer);
    const update = () => {
      const btn = bodyEl.querySelector('#auth-resend');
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
    update();
    state.timer = setInterval(update, 500);
  }

  async function renderAccountView() {
    const u = state.user;
    if (!u) { renderSignInView(); return; }
    bodyEl.innerHTML = `
      <div class="auth-kicker">XPILOT ACCOUNT</div>
      <h2>${escapeHtml(t('我的会员与订单', 'My account & orders'))}</h2>
      <div class="auth-user-card">
        <div>
          <div class="auth-user-email">${escapeHtml(u.email)}</div>
          <small>${escapeHtml(u.provider === 'google' ? 'Google' : t('邮箱验证码登录', 'Email sign-in'))} · ${escapeHtml(t('当前登录账号', 'Current account'))}</small>
        </div>
        <button type="button" class="auth-link" id="auth-logout">${escapeHtml(t('退出', 'Sign out'))}</button>
      </div>
      <div class="auth-orders" id="auth-orders"><p class="auth-loading">${escapeHtml(t('正在加载订单…', 'Loading orders…'))}</p></div>
      <p class="auth-hint">${escapeHtml(t('收到 noreply@xpilot.one 的激活码邮件后，打开 Chrome 中 XPilot 侧栏「设置 → 会员与额度」粘贴激活。', 'Open your code email from noreply@xpilot.one, then paste it in XPilot Settings → Plan & usage in Chrome.'))}</p>
      <p class="auth-msg" hidden></p>
    `;

    const logout = bodyEl.querySelector('#auth-logout');
    logout.addEventListener('click', async () => {
      logout.disabled = true;
      try {
        await signOut();
        dialog.close();
        bodyEl.textContent = '';
      } catch {
        logout.disabled = false;
        setMsg(errText('logout_unconfirmed'), true);
      }
    });

    try {
      const data = await api('/account/orders', { method: 'GET' });
      const box = bodyEl.querySelector('#auth-orders');
      if (!box || state.user !== u) return;
      if (!data.orders?.length) {
        box.innerHTML = `
          <div class="auth-empty">
            <p>${escapeHtml(t('当前邮箱下暂无 Pro 订单。', 'No Pro passes found under this email yet.'))}</p>
            <a class="btn primary auth-cta" href="/pricing/">${escapeHtml(t('查看 Pro 套餐', 'View Pro plans'))}</a>
          </div>
        `;
        return;
      }
      box.innerHTML = data.orders.map(o => {
        const plan = PLAN_NAMES[o.plan] ? t(PLAN_NAMES[o.plan].zh, PLAN_NAMES[o.plan].en) : o.plan;
        const st = STATUS_MAP[o.status] || { zh: o.status, en: o.status, cls: '' };
        return `
          <div class="auth-order">
            <div class="auth-order-top">
              <strong>${escapeHtml(plan)}</strong>
              <span class="auth-badge ${st.cls}">${escapeHtml(t(st.zh, st.en))}</span>
            </div>
            <div class="auth-order-meta">
              <span>${escapeHtml(t('订单', 'Order'))}: ${escapeHtml(o.orderId || '—')}</span>
              <span>${escapeHtml(t('有效期', 'Valid until'))}: ${escapeHtml(formatDate(o.expires))}</span>
              <span>${escapeHtml(t('设备', 'Profiles'))}: ${o.deviceCount}/${o.seats}</span>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      if (state.user === u) setMsg(errText(e.code), true);
    }
  }

  function openModal() {
    if (state.user) renderAccountView();
    else renderSignInView();
    if (!dialog.open) dialog.showModal();
  }

  authBtn.addEventListener('click', async () => {
    if (!state.sessionChecked) await ready;
    cancelPendingCheckout();
    if (state.user) {
      location.href = '/account/?lang=' + lang();
      return;
    }
    if (location.pathname.startsWith('/account')) return;
    openModal();
  });

  // Intercept tier buy buttons so logged-in users get pre-filled Waffo checkout sessions
  productLinks.forEach((guestUrl, link) => {
    const plan = link.dataset.plan;
    link.addEventListener('auxclick', e => {
      if (e.button !== 1 || !hasOffer(plan)) return;
      e.preventDefault();
      startCheckout(plan, guestUrl, link);
    });
    link.addEventListener('click', e => {
      if (!hasOffer(plan) && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
        checkoutEvent('checkout_intent', plan, 'direct_link');
        return;
      }
      e.preventDefault();
      startCheckout(plan, guestUrl, link);
    });
  });

  // The active session may differ from the purchaser. Only a verified order
  // can identify a recipient or confirm payment, never a return URL or cookie.
  function updateSuccessBanner() {
    const slot = document.getElementById('order-account-banner');
    if (!slot || !state.sessionChecked) return;
    const planKey = new URLSearchParams(location.search).get('plan');
    const planLabel = Object.hasOwn(PLAN_NAMES, planKey) ? t(PLAN_NAMES[planKey].zh, PLAN_NAMES[planKey].en) : 'XPilot Pro';
    const button = state.user ? t('查看当前账号的订单', 'View orders for this account') : t('登录查看订单', 'Sign in to check orders');
    slot.hidden = false;
    slot.innerHTML = `
      <p><strong>${escapeHtml(t(`已返回 ${planLabel} 订单状态页`, `Returned from ${planLabel} checkout`))}</strong></p>
      <p>${escapeHtml(t('请使用下单时的邮箱查询订单。如果当前登录了其他账号，请先切换账号。', 'Use the email associated with your order. Switch accounts if you signed in with another email.'))}</p>
      <button type="button" class="btn ghost" id="check-my-orders">${escapeHtml(button)}</button>
    `;
    slot.querySelector('#check-my-orders')?.addEventListener('click', openModal);
  }

  // Re-render language-sensitive labels when user toggles EN / 中文
  document.querySelectorAll('[name="site-lang"]').forEach(el => {
    el.addEventListener('change', () => {
      updateTrigger();
      updateSuccessBanner();
      renderPricingDiscounts();
      if (dialog.open) {
        if (state.user) renderAccountView();
        else renderSignInView();
      }
    });
  });

  // Bootstrap session state on load & expose shared helper for /account/ and /admin/
  updateTrigger();
  updateSuccessBanner();
  const ready = api('/auth/me', { method: 'GET', signal: globalThis.AbortSignal?.timeout?.(10000) })
    .then(data => {
      state.user = data.user || null;
      state.discount = data.discount || null;
      state.googleClientId = data.googleClientId || '';
      state.sessionChecked = true;
      updateTrigger();
      updateSuccessBanner();
      renderPricingDiscounts();
      return { user: state.user, discount: state.discount, googleClientId: state.googleClientId };
    })
    .catch(() => {
      state.sessionChecked = true;
      updateTrigger();
      updateSuccessBanner();
      return { user: null, discount: null, googleClientId: '' };
    });

  window.XPilotAuth = {
    api,
    errText,
    ready,
    signOut,
    startCheckout,
    mountGoogleButton,
    getDiscount: () => state.discount,
    setUser(user, discount = undefined) {
      state.user = user || null;
      state.sessionChecked = true;
      if (!user) state.discount = null;
      else if (discount !== undefined) state.discount = discount || null;
      updateTrigger();
      updateSuccessBanner();
      renderPricingDiscounts();
    },
  };

  // Lightweight privacy-friendly daily visit counter (skip utility/sensitive pages)
  if (location.protocol === 'https:' && ['xpilot.one','www.xpilot.one'].includes(location.hostname) &&
      !navigator.globalPrivacyControl && navigator.doNotTrack !== '1' && !/^\/(?:admin|account|success\.html)(?:\/|$)/.test(location.pathname)) {
    fetch(API + '/track/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: location.pathname }),
      keepalive: true,
    }).catch(() => {});
  }
})();
