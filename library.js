'use strict';

// The same collection is available to both languages and the tools directory.
(() => {
  const key = 'xp_library_v1';
  const site = 'https://xpilot.one';
  const noteLimit = 2000;
  const clean = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  const tagKey = name => name.normalize('NFKC').toLowerCase();

  function tagsFor(values) {
    const tags = new Map();
    for (const raw of Array.isArray(values) ? values : []) {
      const name = clean(raw).replace(/^[#＃]+\s*/, '');
      if (!name || name.length > 36 || /[,，]/.test(name)) continue;
      if (!tags.has(tagKey(name))) tags.set(tagKey(name), name);
    }
    return [...tags.values()];
  }

  function tagCounts(items) {
    const groups = new Map();
    for (const item of items) {
      for (const name of item.tags) {
        const id = tagKey(name);
        if (!groups.has(id)) groups.set(id, { id, name, count:0 });
        groups.get(id).count++;
      }
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  }

  function normalize(value) {
    const title = clean(value?.title);
    if (!title || typeof value.url !== 'string') return null;
    const { kind } = value;
    let url;
    try { url = new URL(value.url, site); } catch { return null; }
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    let id;
    if (kind === 'tool') {
      if (!/^(https:\/\/|\/(?![\/\\]))/i.test(value.url)) return null;
      const path = url.pathname.replace(/^\/en\//, '/');
      id = 'tool:' + (url.origin === site ? path + url.hash : url.href);
    } else {
      if (url.origin !== 'https://x.com') return null;
      if (kind === 'post' || kind === 'article') {
        // Preserve the entire status ID. It can be larger than MAX_SAFE_INTEGER.
        const match = url.pathname.match(/^\/(?:\w+|i\/web)\/status\/(\d+)(?:\/|$)/);
        if (!match) return null;
        id = 'status:' + match[1];
      } else if (kind === 'creator' && /^\/\w{1,15}\/?$/.test(url.pathname)) {
        id = 'creator:' + url.pathname.slice(1).replace(/\/$/, '').toLowerCase();
      } else return null;
      url.search = url.hash = '';
    }
    const author = clean(value.author);
    const username = url.pathname.match(/^\/(\w{1,15})(?:\/status\/|\/?$)/)?.[1];
    const handle = kind === 'tool' ? '' : /^@\w{1,15}$/.test(author) ? author : username ? '@' + username : '';
    return {
      id, title, kind, url: url.href, author, handle, tags:tagsFor(value.tags),
      note: typeof value.note === 'string' ? value.note.slice(0, noteLimit) : '',
    };
  }

  function readItems(raw) {
    const items = new Map();
    const entries = JSON.parse(raw || '[]');
    if (!Array.isArray(entries)) return items;
    for (const entry of entries) {
      const item = normalize(entry);
      if (item && !items.has(item.id)) items.set(item.id, item);
    }
    return items;
  }

  // null selects all items, an empty string selects the untagged group.
  function matches(item, query, group = null) {
    if (group === '' && item.tags.length) return false;
    if (group && !item.tags.some(tag => tagKey(tag) === group)) return false;
    const text = [item.title, item.author, item.note, item.url, ...item.tags.map(tag => '#' + tag)].join(' ');
    const normalized = text.normalize('NFKC').toLowerCase();
    return query.trim().normalize('NFKC').toLowerCase().split(/\s+/).every(word => normalized.includes(word));
  }

  // Feed text must not introduce images, HTML or additional Markdown blocks.
  const escapeMarkdown = value => value.replace(/[\\[\]<>`*_#!|~]/g, '\\$&');
  const markdownInline = value => escapeMarkdown(clean(value));

  function markdown(items, heading) {
    return '# ' + markdownInline(heading) + '\n\n' + items.map(item => {
      const author = item.author ? ' · ' + markdownInline(item.author) : '';
      const tags = item.tags.length ? '\n\n' + item.tags.map(name => '#' + markdownInline(name)).join('  ') : '';
      const note = item.note.trim() ? '\n\n> ' + escapeMarkdown(item.note).replace(/\r\n?|\n/g, '\n> ') : '';
      return '## [' + markdownInline(item.title) + '](<' + item.url + '>)' + author + tags + note + '\n';
    }).join('\n');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { normalize, readItems, matches, markdown, markdownInline, tagsFor, tagCounts };
    return;
  }

  const zh = /^zh/i.test(document.documentElement.lang);
  const t = (cn, en) => zh ? cn : en;
  const heading = t('我的收藏', 'Saved');
  const kinds = {
    post: t('推文', 'Post'), article: t('长文', 'Article'),
    creator: t('博主', 'Creator'), tool: t('工具', 'Tool'),
  };
  const icons = {
    bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.7L5 21V4a1 1 0 0 1 1-1Z',
    close: 'm6 6 12 12M18 6 6 18',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    export: 'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
    note: 'm4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1ZM14 6l4 4',
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" class="xp-glyph"><path d="' + icons[name] + '"/></svg>';
  const undo = t('撤销', 'Undo');
  const removed = t('已移除收藏', 'Removed from saved');
  const temporary = t('浏览器无法保存更改，请在离开前导出。', 'Storage unavailable. Export before leaving this page.');
  const searchLabel = t('搜索收藏、作者、标签和笔记', 'Search items, authors, tags or notes');
  const dialog = document.createElement('dialog');
  dialog.className = 'xp-library';
  dialog.setAttribute('aria-labelledby', 'xp-library-title');
  dialog.innerHTML = `
    <div class="xp-drawer">
      <div class="xp-top">
        <h2 id="xp-library-title">${icon('bookmark')}${heading}<span data-library-count hidden></span></h2>
        <button type="button" class="xp-close" aria-label="${t('关闭收藏', 'Close saved items')}" autofocus>${icon('close')}</button>
      </div>
      <label class="xp-find">${icon('search')}
        <input type="search" autocomplete="off" aria-label="${searchLabel}" placeholder="${searchLabel}">
      </label>
      <div class="xp-groups" role="group" aria-label="${t('按标签筛选', 'Filter by tag')}" hidden></div>
      <div class="xp-items"></div>
      <div class="xp-empty" hidden>${icon('bookmark')}<strong></strong><p></p></div>
      <div class="xp-undo" hidden><span role="status">${removed}</span><button type="button">${undo}</button></div>
      <div class="xp-bottom">
        <p role="status"></p>
        <button type="button" class="xp-export">${icon('export')}${t('全部导出为 Markdown', 'Export all as Markdown')}</button>
      </div>
    </div>`;
  const toast = document.createElement('div');
  toast.className = 'xp-toast';
  toast.hidden = true;
  toast.innerHTML = '<span role="status"></span><button type="button"></button>';
  document.body.append(dialog, toast);
  const get = selector => dialog.querySelector(selector);
  const list = get('.xp-items');
  const empty = get('.xp-empty');
  const search = get('input');
  const exportButton = get('.xp-export');
  const notice = get('.xp-bottom p');
  const actions = get('.xp-undo');
  const groups = get('.xp-groups');
  let selected = null, editorId = null, tags = [];
  let items = new Map(), inMemory = false, deleted, timer;

  function load() {
    if (inMemory) return;
    try { items = readItems(localStorage.getItem(key)); }
    catch { inMemory = true; }
  }

  function store() {
    if (inMemory) return;
    try { localStorage.setItem(key, JSON.stringify([...items.values()])); }
    catch {
      inMemory = true;
      updateNotice();
    }
  }

  function updateNotice() {
    notice.classList.toggle('xp-warning', inMemory);
    notice.textContent = inMemory ? temporary : t('收藏和笔记自动保存在当前浏览器。', 'Items and notes are saved only in this browser.');
  }

  function updateButton(btn) {
    const saved = items.has(btn.dataset.xpId);
    btn.setAttribute('aria-pressed', String(saved));
    btn.title = saved ? t('取消收藏', 'Remove from saved') : t('收藏', 'Save');
  }

  function sync() {
    document.querySelectorAll('[data-library-count]').forEach(el => {
      el.textContent = String(items.size);
      el.hidden = !items.size;
    });
    document.querySelectorAll('.xp-save[data-xp-id]').forEach(updateButton);
    updateNotice();
    if (dialog.open) render();
  }

  function button(entry) {
    const item = normalize(entry);
    const btn = document.createElement('button');
    btn.className = 'xp-save';
    btn.type = 'button';
    btn.innerHTML = icon('bookmark');
    if (!item) {
      btn.hidden = true;
      return btn;
    }
    btn.dataset.xpId = item.id;
    btn.setAttribute('aria-label', t('收藏 ', 'Save ') + item.title);
    updateButton(btn);
    btn.addEventListener('click', () => {
      load();
      if (items.has(item.id)) remove(item.id);
      else {
        // A second tap should restore an accidentally removed note.
        const saved = deleted?.id === item.id ? deleted : { ...item };
        items = new Map([[item.id, saved], ...items]);
        deleted = null;
        store();
        sync();
        showToast();
      }
    });
    return btn;
  }

  function showToast() {
    clearTimeout(timer);
    toast.querySelector('span').textContent = inMemory ? temporary : deleted ? removed : t('已加入收藏', 'Saved');
    const btn = toast.querySelector('button');
    btn.textContent = deleted ? undo : t('查看收藏', 'View saved');
    btn.onclick = deleted ? restore : open;
    toast.hidden = false;
    timer = setTimeout(() => { toast.hidden = true; }, 6000);
  }

  function remove(id) {
    load();
    deleted = items.get(id);
    if (!deleted) return sync();
    items.delete(id);
    store();
    sync();
    if (dialog.open) actions.querySelector('button').focus({ preventScroll:true });
    else showToast();
  }

  function restore() {
    load();
    if (deleted) items = new Map([[deleted.id, deleted], ...items]);
    deleted = null;
    toast.hidden = true;
    store();
    sync();
    if (dialog.open) search.focus();
  }

  function action(className, title, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = title;
    button.addEventListener('click', onClick);
    return button;
  }

  function renderGroups() {
    tags = tagCounts(items.values());
    const untagged = [...items.values()].filter(item => !item.tags.length).length;
    const options = [
      { id:null, name:t('全部', 'All'), count:items.size },
      { id:'', name:t('未分类', 'Untagged'), count:untagged },
      ...tags,
    ];
    if (!tags.length || !options.some(option => option.id === selected)) selected = null;
    groups.hidden = !tags.length;
    groups.replaceChildren(...options.map(({ id, name, count }) => {
      const btn = action('xp-group', (id ? '#' : '') + name, () => {
        selected = id;
        editorId = null;
        render();
        list.scrollTop = 0;
        const active = groups.querySelector('[aria-pressed=true]');
        active.focus({ preventScroll:true });
        active.scrollIntoView({ inline:'nearest', block:'nearest' });
      });
      btn.setAttribute('aria-pressed', String(id === selected));
      const badge = document.createElement('span');
      badge.textContent = String(count);
      btn.append(badge);
      return btn;
    }));
  }

  function tagControls(row, item) {
    const editing = editorId === item.id;
    const bar = row.querySelector('.xp-tags');
    function redraw(open) {
      editorId = open ? item.id : null;
      render();
      const target = open ? get('.xp-tag-edit input')
        : [...list.querySelectorAll('.xp-tag-toggle')].find(btn => btn.dataset.xpId === item.id);
      if (!target) editorId = null;
      (target || search).focus({ preventScroll:true });
      target?.scrollIntoView({ block:'nearest' });
    }
    function update(values) {
      item.tags = tagsFor(values);
      store();
      redraw(editing);
    }
    for (const name of item.tags) {
      const chip = action('xp-tag', '#' + name, () => update(item.tags.filter(tag => tag !== name)));
      chip.setAttribute('aria-label', t('移除标签 ', 'Remove tag ') + name);
      chip.insertAdjacentHTML('beforeend', icon('close'));
      bar.append(chip);
    }
    const toggle = action('xp-tag-toggle', editing ? t('完成', 'Done') : t('＋ 标签', '+ Tag'), () => redraw(!editing));
    toggle.setAttribute('aria-expanded', String(editing));
    toggle.dataset.xpId = item.id;
    bar.append(toggle);
    if (!inMemory && (item.kind === 'post' || item.kind === 'article')) {
      const write = document.createElement('a');
      write.className = 'xp-write';
      write.href = (zh ? '/studio/' : '/en/studio/') + '#write?saved=' + encodeURIComponent(item.id);
      write.innerHTML = icon('note') + t('写草稿', 'Write draft');
      write.addEventListener('click', e => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) dialog.close();
      });
      bar.append(write);
    }
    if (!editing) return;
    const editor = document.createElement('div');
    editor.className = 'xp-tag-edit';
    editor.innerHTML = `<div><input aria-label="${t('新标签', 'New tag')}" autocomplete="off"
        maxlength="36" placeholder="${t('输入标签，多个用逗号分隔', 'Enter tags, separated by commas')}">
      <button type="button" disabled>${t('添加', 'Add')}</button></div><div class="xp-suggestions"></div>`;
    bar.after(editor);
    const input = editor.querySelector('input');
    const add = editor.querySelector('button');
    const suggestions = editor.querySelector('.xp-suggestions');
    const has = name => item.tags.some(tag => tagKey(tag) === tagKey(name));
    function candidates() {
      return tagsFor(input.value.split(/[,，]/)).filter(name => !has(name))
        .map(name => tags.find(tag => tag.id === tagKey(name))?.name || name);
    }
    function suggest() {
      add.disabled = !candidates().length;
      const query = tagKey(input.value.trim()).replace(/^#/, '');
      const choices = tags.filter(tag => !has(tag.name) && tag.id.includes(query)).slice(0, 6);
      suggestions.replaceChildren(...choices.map(({ name }) =>
        action('xp-suggest', '#' + name, () => update([...item.tags, name]))));
    }
    add.addEventListener('click', () => update([...item.tags, ...candidates()]));
    input.addEventListener('input', suggest);
    editor.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'Enter' && e.target === input) add.click();
      if (e.key === 'Escape') {
        e.preventDefault();
        redraw(false);
      }
    });
    suggest();
  }

  function card(item) {
    const row = document.createElement('article');
    row.className = 'xp-entry';
    row.innerHTML = `<div class="xp-meta"><b>${kinds[item.kind]}</b><span></span>
        <button type="button">${t('移除', 'Remove')}</button></div>
      <a target="_blank" rel="noopener noreferrer"></a>
      <label>${icon('note')}<textarea rows="1" maxlength="${noteLimit}" placeholder="${t('添加笔记…', 'Add a note…')}"></textarea></label>
      <div class="xp-tags"></div>`;
    row.querySelector('.xp-meta span').textContent = item.author;
    const link = row.querySelector('a');
    const local = item.url.startsWith(site + '/') && !item.url.startsWith(site + '//');
    link.href = local && location.protocol !== 'file:' ? item.url.slice(site.length) : item.url;
    link.textContent = item.title;
    const removeBtn = row.querySelector('button');
    removeBtn.setAttribute('aria-label', t('移除 ', 'Remove ') + item.title);
    removeBtn.addEventListener('click', () => remove(item.id));
    const note = row.querySelector('textarea');
    note.dataset.xpId = item.id;
    note.setAttribute('aria-label', t('笔记 · ', 'Note · ') + item.title);
    note.value = item.note;
    note.addEventListener('input', () => {
      const current = items.get(item.id);
      if (!current) return;
      current.note = note.value;
      store();
    });
    tagControls(row, item);
    return row;
  }

  function render() {
    renderGroups();
    const visible = [...items.values()].filter(item => matches(item, search.value, selected));
    list.replaceChildren(...visible.map(card));
    list.hidden = !visible.length;
    empty.hidden = !!visible.length;
    if (!visible.length) {
      empty.querySelector('strong').textContent = items.size ? t('没找到相关收藏', 'No matches') : t('还没有收藏', 'Nothing saved yet');
      empty.querySelector('p').textContent = items.size
        ? t('试试其他关键词或标签。', 'Try another search or tag.')
        : t('点击热榜或工具旁的书签，就能在这里记下灵感。', 'Select a bookmark on a board or tool to save it and take notes here.');
    }
    actions.hidden = !deleted;
    exportButton.disabled = !items.size;
  }

  function open() {
    toast.hidden = true;
    search.value = '';
    selected = editorId = null;
    load();
    dialog.showModal();
    sync();
    list.scrollTop = 0;
  }

  exportButton.addEventListener('click', () => {
    const text = markdown([...items.values()], 'XPilot · ' + heading);
    const file = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = file;
    link.download = 'XPilot-' + new Date().toISOString().slice(0, 10) + '.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(file), 10000);
  });
  search.addEventListener('input', render);
  actions.querySelector('button').addEventListener('click', restore);
  get('.xp-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  document.querySelectorAll('[data-library-open]').forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', open);
  });
  function refresh() {
    if (inMemory) return;
    load();
    // Avoid dropping an active editor's focus or interrupting IME composition.
    const editor = get('textarea:focus');
    if (editor && items.has(editor.dataset.xpId)) {
      editor.addEventListener('blur', sync, { once:true });
      return;
    }
    sync();
  }
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) refresh();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  load();
  sync();
  const copy = item => item ? { ...item, tags:[...item.tags] } : null;
  window.XPilotLibrary = {
    button, open, markdownInline,
    get: id => copy(items.get(id)),
    list: () => [...items.values()].map(copy),
  };
})();
