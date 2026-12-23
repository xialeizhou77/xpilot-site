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
  }
  if (menu && nav) {
    menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', () => toggleMenu(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') toggleMenu(false);
    });
  }

  const isNoindexUtility = Boolean(document.querySelector('meta[name="robots"][content*="noindex"]'));
  function track(eventName, params) {
    if (typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', eventName, Object.assign({
        page_path: location.pathname,
        page_lang: isZh() ? 'zh' : 'en',
      }, params || {}));
    } catch {}
  }
  window.xpTrack = track;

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
    if (anyLink.href.includes('chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn')) {
      let campaign = '';
      try { campaign = new URL(anyLink.href).searchParams.get('utm_campaign') || ''; } catch {}
      track('cws_install_click', {
        utm_campaign: campaign,
        cta_label: (anyLink.textContent || '').trim().slice(0, 80),
        link_url: anyLink.href,
      });
    } else if (anyLink.href.includes('pancake.waffo.ai/')) {
      let plan = 'unknown';
      let currency = '';
      try {
        const u = new URL(anyLink.href);
        currency = u.searchParams.get('currency') || '';
        const pid = (u.pathname.match(/PROD_[A-Za-z0-9]+/) || [])[0];
        if (pid && PLAN_BY_PRODUCT[pid]) plan = PLAN_BY_PRODUCT[pid];
      } catch {}
      track('checkout_click', { plan, currency, link_url: anyLink.href });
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
})();
