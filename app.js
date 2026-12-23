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

  // Record explicit user language clicks on <a class="lang-link"> without mutating current URL DOM
  document.querySelectorAll('a.lang-link').forEach((link) => {
    link.addEventListener('click', () => {
      try {
        const hl = (link.getAttribute('hreflang') || '').toLowerCase();
        localStorage.setItem('xpilot_site_lang_manual', hl.startsWith('zh') ? 'zh' : 'en');
      } catch {}
    });
  });

  // Gentle top prompt bar ONLY on public Chinese pages visited by an English browser (never mutates page text)
  const isNoindexUtility = Boolean(document.querySelector('meta[name="robots"][content*="noindex"]'));
  if (!isNoindexUtility && isZh()) {
    const ua = navigator.userAgent || '';
    const isBot = /bot|crawl|spider|slurp|Perplexity|Claude|GPT|OAI-Search|HeadlessChrome/i.test(ua);
    const navLang = (navigator.language || '').toLowerCase();
    const enAlt = document.querySelector('link[rel="alternate"][hreflang="en"]');
    let dismissed = false;
    let manualLang = '';
    try {
      dismissed = localStorage.getItem('xpilot_lang_banner_dismissed') === '1';
      manualLang = localStorage.getItem('xpilot_site_lang_manual') || '';
    } catch {}
    if (!isBot && navLang && !navLang.startsWith('zh') && enAlt && !dismissed && manualLang !== 'zh') {
      let targetHref = '/en/';
      try {
        const u = new URL(enAlt.href, location.origin);
        targetHref = u.pathname + location.search + location.hash;
      } catch {}
      const bar = document.createElement('div');
      bar.className = 'lang-suggest-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Language suggestion');
      bar.innerHTML = `<span>Viewing Chinese edition · Prefer English?</span><a href="${targetHref}">Switch to English ↗</a><button type="button" aria-label="Dismiss">✕</button>`;
      bar.querySelector('a')?.addEventListener('click', () => {
        try { localStorage.setItem('xpilot_site_lang_manual', 'en'); } catch {}
      });
      bar.querySelector('button')?.addEventListener('click', () => {
        try { localStorage.setItem('xpilot_lang_banner_dismissed', '1'); } catch {}
        bar.remove();
      });
      document.body.prepend(bar);
    }
  }

  // Keep in-page radio language toggle strictly for noindex utility pages (/account/, /admin/, /success.html)
  const radios = document.querySelectorAll('[name="site-lang"]');
  if (isNoindexUtility && radios.length) {
    const applyUtilityLang = (lang) => {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
      const radio = document.querySelector('#lang-' + lang);
      if (radio) radio.checked = true;
      document.querySelectorAll('[data-en][data-zh]').forEach((el) => {
        el.textContent = el.dataset[lang];
      });
      try { localStorage.setItem('xpilot_site_lang', lang); } catch {}
    };
    radios.forEach((el) => el.addEventListener('change', () => applyUtilityLang(el.value)));
    let pref = new URLSearchParams(location.search).get('lang');
    try { pref ||= localStorage.getItem('xpilot_site_lang_manual') || localStorage.getItem('xpilot_site_lang'); } catch {}
    applyUtilityLang(['en', 'zh'].includes(pref) ? pref : (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');
  }
})();
