'use strict';
(() => {
  const decks = [...document.querySelectorAll('[data-deck]')];
  const zoom = document.querySelector('#zoom');
  const header = document.getElementById('site-header') || document.querySelector('header');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const isZh = () => document.documentElement.lang.toLowerCase().startsWith('zh');
  const WIDE_SHOTS = new Set(['keyword', 'inbox', 'outreach', 'viral']);
  const STILL_ONLY = new Set(['dashboard', 'boards']);
  let mediaBooted = false;

  function syncScrolledHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }
  syncScrolledHeader();
  window.addEventListener('scroll', syncScrolledHeader, { passive: true });

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  function enableLightDismissFallback(dlg) {
    if (!dlg || ('closedBy' in HTMLDialogElement.prototype)) return;
    dlg.addEventListener('click', (event) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    });
  }

  function posterPath(name) {
    return '/assets/' + name + '-' + (isZh() ? 'zh' : 'en') + '.webp';
  }

  function videoPath(name) {
    return '/assets/demos/' + name + '-' + (isZh() ? 'zh' : 'en') + '.mp4';
  }

  function labelMotion(motion, playing) {
    if (!motion) return;
    motion.dataset.playing = String(playing);
    motion.textContent = isZh()
      ? (playing ? '暂停演示' : '播放演示')
      : (playing ? 'Pause demo' : 'Play demo');
    motion.setAttribute('aria-label', motion.textContent);
    motion.title = motion.textContent;
  }

  function unmountVideo(shotBtn) {
    const vid = shotBtn.querySelector('video');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      vid.remove();
    }
    const img = shotBtn.querySelector('img[data-shot]');
    if (img) img.hidden = false;
  }

  function mountVideo(shotBtn, img, name) {
    let vid = shotBtn.querySelector('video');
    const src = img.dataset.video || videoPath(name);
    if (!vid) {
      vid = document.createElement('video');
      vid.muted = true;
      vid.defaultMuted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.autoplay = true;
      vid.preload = 'metadata';
      vid.setAttribute('muted', '');
      vid.setAttribute('loop', '');
      vid.setAttribute('playsinline', '');
      vid.width = Number(img.dataset.vw || img.getAttribute('width')) || 840;
      vid.height = Number(img.dataset.vh || img.getAttribute('height')) || 1023;
      vid.poster = img.getAttribute('src') || posterPath(name);
      vid.setAttribute('aria-label', img.alt || '');
      shotBtn.append(vid);
    }
    if (vid.getAttribute('src') !== src) {
      vid.src = src;
    }
    img.hidden = true;
    const p = vid.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function refresh(deck) {
    const panel = deck.querySelector('[data-panel]:not([hidden])');
    if (!panel) return;
    const activeName = panel.dataset.panel;
    const still = STILL_ONLY.has(activeName);
    if (deck.id === 'hero-deck') {
      deck.dataset.layout = WIDE_SHOTS.has(activeName) ? 'wide' : 'sidebar';
    }
    const motion = deck.querySelector('.film-switch');
    const playing = deck.dataset.animate === 'true' && !reduced.matches;
    if (motion) {
      motion.disabled = still;
      labelMotion(motion, playing && !still);
    }
    for (const image of deck.querySelectorAll('img[data-shot]')) {
      const name = image.dataset.shot;
      const shotBtn = image.parentElement;
      const shouldPlay = mediaBooted && playing && !STILL_ONLY.has(name) && panel.contains(image) && visible.has(deck) && !document.hidden;
      if (shouldPlay) {
        mountVideo(shotBtn, image, name);
      } else {
        unmountVideo(shotBtn);
      }
      if (shotBtn) {
        shotBtn.setAttribute('aria-label', (isZh() ? '放大查看 · ' : 'Enlarge · ') + (image.alt || ''));
      }
    }
  }

  function select(deck, name, userTriggered = false) {
    deck.querySelectorAll('[data-select]').forEach((b) => {
      const active = b.dataset.select === name;
      b.setAttribute('aria-pressed', String(active));
      if (b.getAttribute('role') === 'tab') {
        b.setAttribute('aria-selected', String(active));
      }
      // Only scroll tab strip into view on explicit user clicks, never hijacking initial viewport on ?demo=
      if (userTriggered && active && b.scrollIntoView) {
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
    deck.querySelectorAll('[data-panel]').forEach((p) => {
      p.hidden = p.dataset.panel !== name;
    });
    deck.querySelectorAll('[data-description]').forEach((p) => {
      p.hidden = p.dataset.description !== name;
    });
    refresh(deck);
  }

  if (decks.length) {
    const demo = new URLSearchParams(location.search).get('demo');
    const initial = demo === 'voice' || demo === 'plan' ? 'batch' : demo;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
        refresh(target);
      }
    });

    for (const deck of decks) {
      deck.dataset.animate = String(!reduced.matches);
      observer.observe(deck);
      for (const button of deck.querySelectorAll('[data-select]')) {
        const name = button.dataset.select;
        button.addEventListener('click', () => {
          mediaBooted = true;
          select(deck, name, true);
        });
        if (initial === name) select(deck, name, false);
      }
      const motionBtn = deck.querySelector('.film-switch');
      if (motionBtn) {
        motionBtn.addEventListener('click', () => {
          mediaBooted = true;
          deck.dataset.animate = String(deck.dataset.animate !== 'true');
          refresh(deck);
        });
      }
      for (const image of deck.querySelectorAll('img[data-shot]')) {
        image.parentElement.addEventListener('click', () => {
          if (!zoom) return;
          const slot = zoom.querySelector('div');
          if (!slot) return;
          const name = image.dataset.shot;
          const wide = WIDE_SHOTS.has(name);
          slot.innerHTML = '';
          if (!STILL_ONLY.has(name) && !reduced.matches) {
            const vid = document.createElement('video');
            vid.src = image.dataset.video || videoPath(name);
            vid.poster = image.getAttribute('src') || posterPath(name);
            vid.muted = true;
            vid.defaultMuted = true;
            vid.loop = true;
            vid.playsInline = true;
            vid.autoplay = true;
            vid.controls = true;
            vid.width = Number(image.dataset.vw || image.getAttribute('width')) || 840;
            vid.height = Number(image.dataset.vh || image.getAttribute('height')) || 1023;
            vid.toggleAttribute('data-wide', wide);
            slot.append(vid);
          } else {
            const enlarged = document.createElement('img');
            enlarged.toggleAttribute('data-wide', wide);
            enlarged.src = image.getAttribute('src') || posterPath(name);
            enlarged.alt = image.alt || '';
            enlarged.width = Number(image.getAttribute('width')) || 840;
            enlarged.height = Number(image.getAttribute('height')) || 1023;
            slot.append(enlarged);
          }
          zoom.showModal();
          slot.scrollTo(0, 0);
        });
      }
    }

    // Boot lightweight MP4 loops after initial LCP paint completes
    const bootVideos = () => {
      if (mediaBooted) return;
      mediaBooted = true;
      decks.forEach(refresh);
    };
    if (document.readyState === 'complete') {
      setTimeout(bootVideos, 350);
    } else {
      window.addEventListener('load', () => setTimeout(bootVideos, 350), { once: true });
    }

    if (zoom) {
      enableLightDismissFallback(zoom);
      zoom.addEventListener('close', () => {
        const slot = zoom.querySelector('div');
        if (slot) slot.innerHTML = '';
      });
    }

    reduced.addEventListener('change', () => {
      for (const deck of decks) {
        deck.dataset.animate = String(!reduced.matches);
        refresh(deck);
      }
    });
    document.addEventListener('visibilitychange', () => decks.forEach(refresh));

    const reel = document.getElementById('reel');
    const playAll = document.getElementById('play-all');
    if (reel && playAll) {
      enableLightDismissFallback(reel);
      const clips = [...reel.querySelectorAll('[data-scene]')];
      const view = reel.querySelector('.reel-view');
      const motion = reel.querySelector('.film-switch');
      const scale = reel.querySelector('.reel-scale');

      function setScale(large) {
        if (!scale || !view) return;
        scale.setAttribute('aria-pressed', String(large));
        view.classList.toggle('expanded', large);
        view.scrollTo(0, 0);
      }
      if (scale && view) {
        scale.addEventListener('click', () => setScale(!view.classList.contains('expanded')));
        view.addEventListener('click', () => {
          if (scale.offsetWidth > 0) scale.click();
        });
      }

      let current = 0;
      let playing = true;
      function showClip(index) {
        if (!view || !clips.length) return;
        current = (index + clips.length) % clips.length;
        clips.forEach((button, i) => button.setAttribute('aria-pressed', String(current === i)));
        const name = clips[current].dataset.scene;
        const label = clips[current].querySelector('span')?.textContent || name;
        view.innerHTML = '';
        if (playing && !STILL_ONLY.has(name) && !reduced.matches) {
          const vid = document.createElement('video');
          vid.src = videoPath(name);
          vid.poster = posterPath(name);
          vid.muted = true;
          vid.defaultMuted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.autoplay = true;
          vid.setAttribute('aria-label', label);
          view.append(vid);
        } else {
          const img = document.createElement('img');
          img.src = posterPath(name);
          img.alt = label;
          view.append(img);
        }
        view.classList.toggle('wide', WIDE_SHOTS.has(name));
        setScale(false);
        labelMotion(motion, playing);
      }

      playAll.addEventListener('click', () => {
        playing = !reduced.matches;
        showClip(0);
        reel.showModal();
      });
      clips.forEach((button, i) => button.addEventListener('click', () => showClip(i)));
      reel.querySelectorAll('[data-move]').forEach((button) => {
        button.addEventListener('click', () => showClip(current + Number(button.dataset.move)));
      });
      if (motion) {
        motion.addEventListener('click', () => {
          playing = !playing;
          showClip(current);
        });
      }
      reel.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') showClip(current + 1);
        if (event.key === 'ArrowLeft') showClip(current - 1);
      });
      reel.addEventListener('close', () => {
        if (view) view.innerHTML = '';
      });
    }
  }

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
