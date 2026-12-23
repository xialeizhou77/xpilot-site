// Inlined in the public <head> before paint. Utility pages defer this until
// their language controls exist, ahead of app.js and auth.js.
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;

  const language = tag => /^(zh|en)(?:[-_]|$)/i.exec(tag || '')?.[1].toLowerCase();
  function preferredLanguage() {
    try {
      const saved = localStorage.getItem('xpilot_site_lang_manual');
      if (saved === 'zh' || saved === 'en') return saved;
    } catch {}
    const tags = [...(navigator.languages || []), navigator.language].filter(Boolean);
    if (!tags.length) {
      try { tags.push(Intl.DateTimeFormat().resolvedOptions().locale); } catch {}
    }
    return tags.map(language).find(Boolean) || 'en';
  }

  const requested = language(new URLSearchParams(location.search).get('lang'));
  const noindex = document.querySelector('meta[name="robots"][content*="noindex"]');
  if (noindex) {
    if (document.querySelector('[name="site-lang"]')) {
      document.documentElement.lang = (requested || preferredLanguage()) === 'zh' ? 'zh-CN' : 'en';
    }
    return;
  }

  // Preserve both static editions for search, AI crawlers, Google inspection tools, social previews and explicit /en/ links.
  if (/bot\b|crawl|spider|slurp|google-inspectiontool|googleother|google-extended|google-read-aloud|google-safety|apis-google|mediapartners-google|feedfetcher-google|chrome-lighthouse|headlesschrome|facebookexternalhit|bingpreview|whatsapp|yandex|ChatGPT-User|Claude-User|Perplexity-User/i.test(navigator.userAgent)) return;
  const current = language(document.documentElement.lang);
  const target = requested || (current === 'en' ? 'en' : preferredLanguage());
  if (target === current) return;
  const hreflang = target === 'zh' ? 'zh-CN' : 'en';
  const alternate = document.querySelector('link[rel="alternate"][hreflang="' + hreflang + '"]');
  if (!alternate) return;
  const path = new URL(alternate.href).pathname;
  if (path !== location.pathname && !path.startsWith('//')) {
    location.replace(path + location.search + location.hash);
  }
})();
