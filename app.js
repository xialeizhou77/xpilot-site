'use strict';
(() => {
  const decks = [...document.querySelectorAll('[data-deck]')];
  const zoom = document.querySelector('#zoom');
  const header = document.getElementById('site-header') || document.querySelector('header');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const isZh = () => document.documentElement.lang.startsWith('zh');
  const WIDE_SHOTS = new Set(['keyword', 'inbox', 'outreach', 'viral']);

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

  function mediaPath(name, playing) {
    const lang = isZh() ? 'zh' : 'en';
    return playing
      ? '/assets/demos/' + name + '-' + lang + '.gif'
      : '/assets/' + name + '-' + lang + '.webp';
  }

  function labelMotion(motion, playing) {
    if (!motion) return;
    motion.dataset.playing = String(playing);
    motion.textContent = isZh() ? (playing ? '暂停动图' : '播放动图') : (playing ? 'Pause GIF' : 'Play GIF');
    motion.setAttribute('aria-label', motion.textContent);
    motion.title = motion.textContent;
  }

  function refresh(deck) {
    const panel = deck.querySelector('[data-panel]:not([hidden])');
    if (!panel) return;
    const activeName = panel.dataset.panel;
    const still = activeName === 'dashboard';
    if (deck.id === 'hero-deck') {
      deck.dataset.layout = WIDE_SHOTS.has(activeName) ? 'wide' : 'sidebar';
    }
    const motion = deck.querySelector('.film-switch');
    const playing = deck.dataset.animate === 'true';
    if (motion) {
      motion.disabled = still;
      labelMotion(motion, playing);
    }
    for (const image of deck.querySelectorAll('[data-shot]')) {
      const name = image.dataset.shot;
      const animate = playing && !still && panel.contains(image) && visible.has(deck) && !document.hidden;
      const src = mediaPath(name, animate);
      if (image.getAttribute('src') !== src) image.src = src;
      image.alt = isZh() ? image.dataset.cn : image.dataset.us;
      image.parentElement.setAttribute('aria-label', (isZh() ? '放大查看 · ' : 'Enlarge · ') + image.alt);
    }
  }

  function select(deck, name) {
    deck.querySelectorAll('[data-select]').forEach((b) => {
      const active = b.dataset.select === name;
      b.setAttribute('aria-pressed', String(active));
      if (b.getAttribute('role') === 'tab') {
        b.setAttribute('aria-selected', String(active));
      }
      if (active && b.scrollIntoView) {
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
        button.addEventListener('click', () => select(deck, name));
        if (initial === name) select(deck, name);
      }
      const motionBtn = deck.querySelector('.film-switch');
      if (motionBtn) {
        motionBtn.addEventListener('click', () => {
          deck.dataset.animate = String(deck.dataset.animate !== 'true');
          refresh(deck);
        });
      }
      for (const image of deck.querySelectorAll('[data-shot]')) {
        image.parentElement.addEventListener('click', () => {
          if (!zoom) return;
          const enlarged = zoom.querySelector('img');
          enlarged.toggleAttribute('data-wide', WIDE_SHOTS.has(image.dataset.shot));
          enlarged.src = image.src;
          enlarged.alt = image.alt;
          zoom.showModal();
          enlarged.parentElement.scrollTo(0, 0);
        });
      }
    }

    if (zoom) {
      enableLightDismissFallback(zoom);
      zoom.addEventListener('close', () => zoom.querySelector('img')?.removeAttribute('src'));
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
      const player = reel.querySelector('img');
      const motion = reel.querySelector('.film-switch');
      const scale = reel.querySelector('.reel-scale');
      const view = player.parentElement;

      function setScale(large) {
        if (!scale) return;
        scale.setAttribute('aria-pressed', String(large));
        view.classList.toggle('expanded', large);
        view.scrollTo(0, 0);
      }
      if (scale) {
        scale.addEventListener('click', () => setScale(!view.classList.contains('expanded')));
        player.addEventListener('click', () => {
          if (scale.offsetWidth > 0) scale.click();
        });
      }

      let current = 0;
      let playing = true;
      function showClip(index) {
        current = (index + clips.length) % clips.length;
        clips.forEach((button, i) => button.setAttribute('aria-pressed', String(current === i)));
        const name = clips[current].dataset.scene;
        player.src = mediaPath(name, playing) + '?reel=1';
        player.alt = clips[current].querySelector('span').textContent;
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
      reel.addEventListener('close', () => player.removeAttribute('src'));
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

  const META_DESC = {
    zh: 'XPilot 原生嵌入 X 网页：自动抓取上升热帖、克隆头部博主文风批量生成原创推文并定时排期，全天候自动巡检关键词与评论区拟好互动回复。',
    en: 'XPilot lives natively inside X: spot rising trends, clone top creator voices to batch-generate and schedule posts, and auto-draft replies across keywords and comments.',
  };

  function setLanguage(lang) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    const radio = document.querySelector('#lang-' + lang);
    if (radio) radio.checked = true;
    document.querySelectorAll('[data-en][data-zh]').forEach((el) => {
      el.textContent = el.dataset[lang];
    });
    document.querySelectorAll('[data-href-en][data-href-zh]').forEach((el) => {
      el.href = lang === 'zh' ? el.dataset.hrefZh : el.dataset.hrefEn;
    });
    decks.forEach(refresh);
    const h1 = document.querySelector('h1');
    if (decks.length) {
      document.title = lang === 'zh'
        ? 'XPilot · AI 全自动 X 内容生成与增长运营引擎'
        : 'XPilot · AI Content Generation & Growth Autopilot for X';
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', META_DESC[lang] || META_DESC.en);
    } else if (h1) {
      document.title = 'XPilot · ' + h1.textContent;
    }
    try {
      localStorage.setItem('xpilot_site_lang', lang);
    } catch {}
  }

  document.querySelectorAll('[name="site-lang"]').forEach((el) =>
    el.addEventListener('change', () => {
      setLanguage(el.value);
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', el.value);
        history.replaceState(null, '', url);
      }
    })
  );

  let preference = new URLSearchParams(location.search).get('lang');
  try {
    preference ||= localStorage.getItem('xpilot_site_lang');
  } catch {}
  setLanguage(['en', 'zh'].includes(preference) ? preference : navigator.language.startsWith('zh') ? 'zh' : 'en');
})();
