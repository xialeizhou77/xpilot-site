'use strict';
(() => {
  const header = document.getElementById('site-header') || document.querySelector('header');
  const isZh = () => document.documentElement.lang.toLowerCase().startsWith('zh');

  function syncScrolledHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  syncScrolledHeader();
  window.addEventListener('scroll', syncScrolledHeader, { passive: true });

  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#nav');
  function toggleMenu(open) {
    if (!menu || !nav) return;
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    if (open) nav.querySelector('a')?.focus({ preventScroll: true });
  }
  if (menu && nav) {
    menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', () => toggleMenu(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        toggleMenu(false);
        menu.focus();
      }
    });
    for (const event of ['click', 'focusin']) document.addEventListener(event, e => {
      if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(e.target) && !nav.contains(e.target)) toggleMenu(false);
    });
  }

  const isNoindexUtility = Boolean(document.querySelector('meta[name="robots"][content*="noindex"]'));
  const accountPage = /^[/]account[/](?:index[.]html)?$/.test(location.pathname);
  const page = window.xpAnalyticsPage;
  const entry = accountPage ? 'account' : /^[/](en[/])?pricing[/]$/.test(location.pathname)
    ? 'pricing' : /^[/](en[/])?$/.test(location.pathname) ? 'home' : 'other';

  // Keep only the first identifiable source in this tab. No account identifiers,
  // raw query strings, click IDs or free text enter storage or order metadata.
  const recognizedSources = new Set('v2ex reddit linuxdo github juejin zhihu sspai sideprojectors peerpush uneed launchingnext alternative_me alternativeto saashub ezindie neewp extpose crxsoso ruanyf openlaunch awesomeindie soloxin startupbase x google bing chatgpt perplexity claude gemini copilot producthunt hackernews indiehackers extension direct other'.split(' '));
  function readSource() {
    const media = ['organic', 'referral', 'social', 'community', 'extension', 'email', 'ai', 'direct', 'other'];
    const campaigns = ['launch_202612', 'create_launch', 'pinned_202612', 'repo_site', 'xpilot_site', 'xpilot_site_zh', 'backlinks', 'backlinks_202612', 'backlinks_202701', 'awesome_list', 'directory'];
    const validLanding = path => typeof path === 'string' && /^[/]((en[/])?(pricing[/]|studio[/]|extension[/]|changelog[/]|boards[/](speed|views|small|rising|overseas|articles|creators)[/]|features[/](x-trend-finder|top-tweets-by-user)[/]|tools[/]((x-search-builder|x-post-checker|x-payout-calculator|x-viral-hooks)[/])?|vs[/](twemex|typefully-tweethunter)[/]|(terms|privacy|refund)[.]html)?|account[/])$/.test(path);
    const storeKey = 'xp_entry_v1';
    let prior;
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey));
      if (saved && typeof saved.source === 'string' && recognizedSources.has(saved.source)
          && media.includes(saved.medium) && validLanding(saved.landing)) {
        prior = { source: saved.source, medium: saved.medium, landing: saved.landing,
          campaign: campaigns.includes(saved.campaign) ? saved.campaign : '' };
        if (!['direct', 'other'].includes(prior.source)) return prior;
      }
    } catch {}
    const landing = accountPage ? '/account/' : page?.page_path;
    if (!validLanding(landing)) return prior;
    const params = new URLSearchParams(location.search);
    const utm = key => (params.get('utm_' + key) || '').trim().toLowerCase();
    const source = recognizedSources.has(window.xpRefSource) ? window.xpRefSource : 'direct';
    if (prior && ['direct', 'other'].includes(source)) return prior;
    let medium = utm('medium');
    if (medium === 'organic_social') medium = 'social';
    if (!media.includes(medium)) {
      if (['gemini', 'chatgpt', 'perplexity', 'claude', 'copilot'].includes(source)) medium = 'ai';
      else if (!utm('source') && !medium && ['google', 'bing'].includes(source)
          && /^https?:\/\/(?:www\.)?(?:google\.(?:com|cn|co\.uk|co\.jp)|bing\.com)\/$/i.test(page?.page_referrer)) medium = 'organic';
      else if (['direct', 'extension'].includes(source)) medium = source;
      else medium = 'referral';
    }
    const campaign = campaigns.includes(utm('campaign')) ? utm('campaign') : '';
    const result = { source, medium, campaign, landing };
    try { sessionStorage.setItem(storeKey, JSON.stringify(result)); } catch {}
    return result;
  }
  const attribution = (!isNoindexUtility || accountPage) ? readSource() : undefined;
  try { sessionStorage.removeItem('xp_redirect_source'); } catch {}
  window.xpCheckoutContext = Object.freeze({ entry, attribution });

  function track(eventName, params) {
    if (!page || typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', eventName, Object.assign({
        ...page,
        page_lang: isZh() ? 'zh' : 'en',
      }, params || {}));
    } catch {}
  }
  window.xpTrack = track;

  // Only the public site can report a verified purchase. Keep proofs out of
  // URLs, the data layer, return pages and any contact with third parties.
  const canReport = () => Boolean(page && !isNoindexUtility && !accountPage &&
    location.protocol === 'https:' && ['xpilot.one', 'www.xpilot.one'].includes(location.hostname) &&
    typeof window.gtag === 'function' && !window.navigator?.globalPrivacyControl &&
    window.navigator?.doNotTrack !== '1' && !window['ga-disable-G-EDMQGGLN3V']);
  if (canReport()) {
    const key = 'xp_pending_receipts_v1';
    const ttl = 2 * 60 * 60 * 1000;
    const valid = proof => typeof proof === 'string' && /^[a-f0-9]{64}$/.test(proof);
    const pending = new Map();
    const save = () => {
      try {
        if (pending.size) sessionStorage.setItem(key, JSON.stringify([...pending]));
        else sessionStorage.removeItem(key);
      } catch {}
    };
    let busy = false, timer, attempts = 0;
    function retry(delay) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(checkReceipts, delay);
    }
    async function checkReceipts() {
      if (busy || !canReport()) return;
      busy = true;
      try {
        for (const [proof, expires] of [...pending]) {
          if (expires <= Date.now()) { pending.delete(proof); continue; }
          try {
            const response = await fetch('https://api.xpilot.one/checkout/receipt', {
              method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ proof }), signal: globalThis.AbortSignal?.timeout?.(8000),
            });
            if (!response.ok) continue;
            const reply = await response.json();
            const p = reply?.data?.purchase;
            if (!reply.ok || !p || !/^xp_[a-f0-9]{32}$/.test(p.transaction_id) ||
                !Number.isSafeInteger(p.cents) || p.cents <= 0 ||
                !['USD','CNY'].includes(p.currency) || !['month','quarter','year'].includes(p.plan)) continue;
            pending.delete(proof);
            if (!canReport()) continue;
            const value = p.cents / 100;
            track('purchase', {
              transaction_id: p.transaction_id, currency: p.currency, value,
              xp_channel: recognizedSources.has(p.channel) ? p.channel : 'unknown',
              entry: ['home','pricing'].includes(p.entry) ? p.entry : 'other',
              items: [{ item_id: 'xpilot_pro_' + p.plan, item_name: 'XPilot Pro', item_variant: p.plan, price: value, quantity: 1 }],
            });
          } catch { /* A network outage never affects payment. Retry while the tab is open. */ }
        }
      } finally {
        busy = false;
        save();
        if (pending.size && ++attempts < 20) retry(Math.min(60000, 3000 * 2 ** attempts));
      }
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || '[]');
      for (const [proof, expires] of saved.slice(-4)) {
        if (valid(proof) && Number.isSafeInteger(expires) && expires > Date.now() &&
            expires <= Date.now() + ttl) pending.set(proof, expires);
      }
      save();
    } catch {}
    const wake = () => { if (pending.size) { attempts = 0; retry(500); } };
    window.addEventListener('focus', wake);
    window.addEventListener('pageshow', wake);
    window.xpWatchCheckout = proof => {
      if (!valid(proof) || !canReport()) return;
      pending.set(proof, Date.now() + ttl);
      if (pending.size > 4) pending.delete(pending.keys().next().value);
      save();
      attempts = 0;
      retry(3000);
    };
    wake();
  }

  function rememberLanguage(lang) {
    try {
      localStorage.setItem('xpilot_site_lang_manual', lang);
      return true;
    } catch { return false; }
  }

  // Keep the current demo, campaign and section on the corresponding page.
  document.querySelectorAll('a.lang-link').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || location.protocol === 'file:') return;
      const lang = link.hreflang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
      track('language_switch', { from_lang: isZh() ? 'zh' : 'en', to_lang: lang });
      const url = new URL(link.href);
      if (!isNoindexUtility) {
        url.search = location.search;
        url.hash = location.hash;
      }
      if (!rememberLanguage(lang) || url.searchParams.has('lang')) url.searchParams.set('lang', lang);
      link.href = url.href;
    });
  });

  // Carry the current edition into the shared account page, including direct /en/ visits.
  if (!isNoindexUtility) {
    document.querySelectorAll('a[href="/account/"]').forEach(link => {
      link.href = '/account/?lang=' + (isZh() ? 'zh' : 'en');
    });
  }

  // Keep in-page radio language toggle strictly for noindex utility pages (/account/, /admin/, /success.html)
  const radios = document.querySelectorAll('[name="site-lang"]');
  const keepExplicitLang = Boolean(radios.length || new URLSearchParams(location.search).has('lang'));
  const PLAN_BY_PRODUCT = {
    PROD_3JnJV7jCsgu0lqmbT9KGLU: 'month',
    PROD_115iBCSaBBFYwtcCREZuI0: 'quarter',
    PROD_1VxiWZ2TgQpRJmV4cbcGrb: 'year',
  };

  const STORE_ID = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
  function isXPilotListing(href) {
    try {
      const u = new URL(href, location.origin);
      return u.origin === 'https://chromewebstore.google.com'
        && u.pathname.startsWith('/detail/')
        && u.pathname.split('/').filter(Boolean).at(-1) === STORE_ID;
    } catch {
      return false;
    }
  }

  // Single delegated click listener handles both explicit-locale link propagation and GA4 conversion tracking.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || !event.target || typeof event.target.closest !== 'function') return;
    if (keepExplicitLang) {
      const localLink = event.target.closest('a[href^="/"]:not(.lang-link)');
      if (localLink && localLink.origin === location.origin) {
        const url = new URL(localLink.href);
        url.searchParams.set('lang', isZh() ? 'zh' : 'en');
        localLink.setAttribute('href', url.pathname + url.search + url.hash);
      }
    }
    const anyLink = event.target.closest('a[href]');
    if (!anyLink || typeof anyLink.href !== 'string') return;
    if (isXPilotListing(anyLink.href)) {
      let campaign = '';
      try { campaign = new URL(anyLink.href, location.origin).searchParams.get('utm_campaign') || ''; } catch {}
      track('cws_install_click', {
        utm_campaign: /^[a-z0-9_-]{1,60}$/i.test(campaign) ? campaign : 'unknown',
        ...(attribution && { first_landing: attribution.landing, first_channel: attribution.source, first_medium: attribution.medium }),
      });
    } else if (anyLink.origin === 'https://pancake.waffo.ai' && !anyLink.hasAttribute('data-guest-checkout')) {
      let plan = 'unknown';
      let currency = '';
      try {
        const u = new URL(anyLink.href);
        currency = ['USD', 'CNY'].includes(u.searchParams.get('currency')) ? u.searchParams.get('currency') : '';
        const pid = (u.pathname.match(/PROD_[A-Za-z0-9]+/) || [])[0];
        if (pid && PLAN_BY_PRODUCT[pid]) plan = PLAN_BY_PRODUCT[pid];
      } catch {}
      track('checkout_click', { plan, currency, flow: 'direct_link', entry });
    }
  });
  if (isNoindexUtility && radios.length) {
    const applyUtilityLang = (lang) => {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
      const radio = document.querySelector('#lang-' + lang);
      if (radio) radio.checked = true;
      document.querySelectorAll('[data-en][data-zh]').forEach((el) => {
        el.textContent = el.dataset[lang];
      });
    };
    radios.forEach(el => el.addEventListener('change', () => {
      applyUtilityLang(el.value);
      const url = new URL(location.href);
      if (!rememberLanguage(el.value) || url.searchParams.has('lang')) {
        url.searchParams.set('lang', el.value);
        history.replaceState(history.state, '', url.href);
      }
    }));
    applyUtilityLang(isZh() ? 'zh' : 'en');
  }

  // Fallback for browsers without declarative <dialog closedby="any"> support (e.g. Safari).
  if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    document.addEventListener('click', event => {
      const dialog = event.target;
      if (!(dialog instanceof HTMLDialogElement) || !dialog.open) return;
      if (dialog.getAttribute('closedby') !== 'any') return;
      const rect = dialog.getBoundingClientRect();
      const inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
})();
