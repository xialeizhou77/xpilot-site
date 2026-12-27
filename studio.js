'use strict';
(() => {
  const zh = /^zh/i.test(document.documentElement.lang);
  const t = (cn,en) => zh ? cn : en;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => '&#' + ch.charCodeAt(0) + ';');
  const status = document.querySelector('#st-toast');
  let timer;
  function toast(message) {
    clearTimeout(timer);
    status.hidden = false;
    status.textContent = message;
    timer = setTimeout(() => status.hidden = true, 3600);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const prior = document.activeElement;
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    (document.querySelector('dialog[open]') || document.body).append(box);
    box.select();
    try { return document.execCommand('copy'); }
    catch { return false; }
    finally { box.remove(); prior?.focus({preventScroll:true}); }
  }

  let loading;
  function boards() {
    if (!loading) loading = window.XPilotSource.load({
      apiUrl:'https://api.xpilot.one/boards', snapshotUrl:'/data/boards.json', timeoutMs:4500,
    }).then(({data,source}) => {
      if (!data) {
        loading = null;
        throw Error('boards unavailable');
      }
      return {...data,source};
    });
    return loading;
  }

  const views = { discover:window.XPilotDiscover, write:window.XPilotWriter, insights:window.XPilotInsights };
  const modules = new Map();
  const links = [...document.querySelectorAll('[data-st-view]')];
  function openWith(id,source) {
    navigation++;
    if (location.hash !== '#'+id) history.pushState(null,'','#'+id);
    show(id,source);
  }
  const ctx = {zh,esc,toast,copy,boards,write:source => openWith('write',source),
    analyze:sample => openWith('insights',sample)};
  function show(id, source) {
    if (!Object.hasOwn(views,id)) id = 'discover';
    links.forEach(link => {
      const key = link.dataset.stView;
      document.getElementById(key).hidden = key !== id;
      if (key === id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    if (!modules.has(id)) modules.set(id,views[id].mount(document.getElementById(id),ctx));
    modules.get(id).open(source);
    window.scrollTo(0,0);
  }

  let navigation = 0;
  async function navigate() {
    const seq = ++navigation;
    const [id,params] = location.hash.slice(1).split('?');
    if (id !== 'write' || !params) {
      show(id);
      return;
    }
    history.replaceState(null,'','#write');
    const ref = new URLSearchParams(params);
    const post = ref.get('post');
    let source;
    if (ref.has('saved')) {
      const saved = window.XPilotLibrary.get(ref.get('saved'));
      if (['post','article'].includes(saved?.kind)) source = saved;
    } else if (/^\d{1,22}$/.test(post)) {
      const match = row => row?.url?.match(/^https:\/\/x\.com\/(?:\w+|i\/web)\/status\/(\d+)(?:[/?#]|$)/)?.[1] === post;
      try {
        const cached = JSON.parse(sessionStorage.getItem('xp_studio_ref'));
        sessionStorage.removeItem('xp_studio_ref');
        if (match(cached)) source = cached;
      } catch {}
      if (!source) {
        try { source = Object.values((await boards()).lists).flat().find(match); } catch {}
      }
    }
    if (seq !== navigation) return;
    if (!source) toast(t('未找到参考帖子，请从选题库或收藏里重新选择。','Reference unavailable. Choose a post from Discover or Saved.'));
    show('write',source);
  }
  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    navigate();
  }));
  window.addEventListener('hashchange',navigate);
  navigate();
})();
