'use strict';
(() => {
  for (const group of document.querySelectorAll('[data-switch]')) {
    const controls = group.querySelectorAll('button[aria-controls]');
    for (const button of controls) {
      const summary = button.querySelector('.summary');
      if (summary) {
        const caption = document.createElement('p');
        caption.append(summary.firstElementChild.cloneNode(true));
        document.getElementById(button.getAttribute('aria-controls')).prepend(caption);
      }
      button.addEventListener('click', () => {
        for (const control of controls) {
          const selected = control === button;
          control.setAttribute('aria-pressed', String(selected));
          document.getElementById(control.getAttribute('aria-controls')).hidden = !selected;
        }
      });
    }
  }

  const zoom = document.querySelector('#zoom');
  const shots = document.querySelectorAll('[data-shot]');
  for (const image of shots) {
    image.parentElement.addEventListener('click', () => {
      const enlarged = zoom.querySelector('img');
      enlarged.src = image.src;
      enlarged.alt = image.alt;
      zoom.showModal();
      enlarged.parentElement.scrollLeft = 0;
    });
  }
  zoom?.addEventListener('click', event => {
    if (event.target === zoom) zoom.close();
  });

  const menu = document.querySelector('#menu');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    document.querySelector('#nav').classList.toggle('open', open);
  }
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.querySelector('nav').addEventListener('click', () => toggleMenu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });

  const englishTitle = document.title;
  function setLanguage(lang) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelector('#lang-' + lang).checked = true;
    document.querySelectorAll('[data-en][data-zh]').forEach(el => {
      el.textContent = el.dataset[lang];
    });
    document.querySelectorAll('[data-href-en][data-href-zh]').forEach(el => {
      el.href = lang === 'zh' ? el.dataset.hrefZh : el.dataset.hrefEn;
    });
    for (const image of shots) {
      image.src = '/assets/' + image.dataset.shot + '-' + lang + '.webp';
      image.alt = lang === 'zh' ? image.dataset.cn : image.dataset.us;
    }
    const h1 = document.querySelector('h1');
    document.title = lang === 'zh' ? 'XPilot · ' + (document.querySelector('.hero') ? 'X 评论点赞、批量回复与写作分身' : (h1 ? h1.textContent : 'XPilot')) : englishTitle;
    try { localStorage.setItem('xpilot_site_lang', lang); } catch {}
  }
  document.querySelectorAll('[name="site-lang"]').forEach(el => el.addEventListener('change', () => {
    setLanguage(el.value);
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', el.value);
      history.replaceState(null, '', url);
    }
  }));
  let preference = new URLSearchParams(location.search).get('lang');
  try { preference ||= localStorage.getItem('xpilot_site_lang'); } catch {}
  setLanguage(['en', 'zh'].includes(preference) ? preference : navigator.language.startsWith('zh') ? 'zh' : 'en');
})();
