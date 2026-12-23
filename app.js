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
  // Keep an explicit locale across local navigation even if storage is blocked.
  // Read the link at click time so this also covers dynamically rendered plan links.
  if (radios.length || new URLSearchParams(location.search).has('lang')) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="/"]:not(.lang-link)');
      if (event.defaultPrevented || !link || link.origin !== location.origin) return;
      const url = new URL(link.href);
      url.searchParams.set('lang', isZh() ? 'zh' : 'en');
      link.setAttribute('href', url.pathname + url.search + url.hash);
    });
  }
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
