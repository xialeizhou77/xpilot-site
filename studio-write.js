'use strict';

(() => {
  const LIMIT = 280;
  const limits = [LIMIT, 240, 200, 140];
  const postLimit = value => limits.includes(value) ? value : LIMIT;
  const segments = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('en', { granularity: 'grapheme' });
  // X's v3 character weights. URL and emoji matching are estimates, not a publish check.
  // https://docs.x.com/fundamentals/counting-characters
  function weight(cluster) {
    if (/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(cluster)) return 2;
    let total = 0;
    for (const char of cluster.normalize('NFC')) {
      const n = char.codePointAt(0);
      total += n <= 0x10ff || n >= 0x2000 && n <= 0x200d ||
        n >= 0x2010 && n <= 0x201f || n >= 0x2032 && n <= 0x2037 ? 1 : 2;
    }
    return total;
  }

  function tokenize(text) {
    const units = [];
    const add = piece => {
      for (const item of segments ? segments.segment(piece) : piece) {
        const char = item.segment || item;
        units.push({ text: char, size: weight(char) });
      }
    };
    // Keep links in one post. Leave surrounding punctuation in the sentence.
    const links = /https?:\/\/[^\s<>"“”，。！？、；：（）【】]+|(?<![\w@.])(?:[\w-]{1,63}\.)+(?:com|org|net|edu|gov|io|me|co|ai|app|dev|tech|one|xyz|cn|uk|de|jp|us|so)\b(?:[/?#][^\s<>"“”，。！？、；：（）【】]*)?/gi;
    let pos = 0;
    for (const match of text.matchAll(links)) {
      let raw = match[0].replace(/[.,:;!?'\]}…]+$/u, '');
      if (raw.endsWith(')') && !raw.includes('(')) raw = raw.replace(/\)+$/, '');
      try {
        const url = new URL(/^https?:/i.test(raw) ? raw : 'https://' + raw);
        if (!url.hostname.includes('.')) continue;
      } catch { continue; }
      add(text.slice(pos, match.index));
      units.push({ text: raw, size: 23 });
      pos = match.index + raw.length;
    }
    add(text.slice(pos));
    return units;
  }

  const count = text => tokenize(text).reduce((sum, item) => sum + item.size, 0);

  function wrap(units, limit) {
    const lines = [];
    let start = 0;
    while (start < units.length) {
      let end = start, used = 0, preferred = 0, boundary = 0;
      while (end < units.length) {
        const { size, text } = units[end];
        if (used + size > limit && end > start) break;
        used += size;
        end++;
        if (used < limit * 0.5) continue;
        const quality = text === '\n' ? 4 : /^[。！？.!?…]$/.test(text) ? 3 :
          /^[，、；,:;：]$/.test(text) ? 2 : /^\s$/.test(text) ? 1 : 0;
        if (quality && quality >= preferred) {
          preferred = quality;
          boundary = end;
        }
      }
      if (end < units.length && boundary) end = boundary;
      const text = units.slice(start, end).map(unit => unit.text).join('').trim();
      if (text) lines.push(text);
      start = end;
      while (start < units.length && /^\s$/.test(units[start].text)) start++;
    }
    return lines;
  }

  function splitThread(text, numbered = false, maxLength = LIMIT) {
    const sections = text.replace(/\r\n?/g, '\n').split(/^[ \t]*---[ \t]*$/m)
      .map(section => section.trim()).filter(Boolean).map(tokenize);
    const split = limit => sections.flatMap(section => wrap(section, limit));
    const limit = postLimit(maxLength);
    let parts = split(limit);
    if (numbered && parts.length > 1) {
      // Reserve enough space for "12/12 " even if numbering creates extra posts.
      let digits;
      do {
        digits = String(parts.length).length;
        parts = split(limit - (2 * digits + 2));
      } while (String(parts.length).length > digits);
      parts = parts.map((part, i) => (i + 1) + '/' + parts.length + ' ' + part);
    }
    return parts;
  }

  function reference(value) {
    if (!value || typeof value !== 'object') return null;
    const clean = v => typeof v === 'string' ? v.trim().slice(0, 3000) : '';
    const title = clean(value.title), note = clean(value.note), handle = clean(value.handle || value.author);
    let url = '';
    try {
      const link = new URL(value.url);
      if (['https://x.com', 'https://twitter.com'].includes(link.origin) &&
          /^\/(?:\w{1,15}|i\/web)(?:\/status\/\d+)?\/?$/.test(link.pathname)) {
        url = link.origin + link.pathname;
      }
    } catch { /* Text-only references are fine. */ }
    return title || note || handle || url ? { title, handle, note, url } : null;
  }

  function localMinute(date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  function calendar(draft, zh, now = new Date()) {
    const start = new Date(draft.time);
    if (!draft.text.trim() || !Number.isFinite(start.getTime()) || start <= now ||
        localMinute(start) !== draft.time || !/^[a-z0-9-]+$/i.test(draft.id)) return null;
    const stamp = date => date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const summary = zh ? '发布 X 草稿' : 'Publish X draft';
    // Only a short title is included. Do not embed the reference, notes or full thread.
    const excerpt = Array.from(draft.text.trim().replace(/[\s\x00-\x1F]+/g, ' ')).slice(0, 40).join('')
      .replace(/[\\,;]/g, '\\$&');
    const encode = new TextEncoder();
    function fold(line) {
      let bytes = 0, out = '';
      for (const char of line) {
        const length = encode.encode(char).length;
        if (bytes + length > 75) { out += '\r\n '; bytes = 1; }
        bytes += length;
        out += char;
      }
      return out;
    }
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//XPilot//Studio//EN', 'BEGIN:VEVENT',
      'UID:' + draft.id + '@xpilot.one', 'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(start),
      'DURATION:PT10M', 'SUMMARY:' + summary + ' · ' + excerpt,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:' + summary, 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', '',
    ].map(fold).join('\r\n');
  }

  const prefix = 'xp_draft_v1:';
  const activeKey = 'xp_draft_active';
  function blank(source) {
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    return { id, text: '', numbered: false, limit: LIMIT, time: '', source: reference(source), updated: Date.now() };
  }

  // Keep drafts under individual keys. A stale tab may only change its own version.
  function drafts(storage) {
    const records = new Map(), previous = new Map();
    let active, unavailable = !storage;
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key.startsWith(prefix)) continue;
        const raw = storage.getItem(key);
        let row;
        try { row = JSON.parse(raw); } catch { continue; }
        if (!row || typeof row.text !== 'string' || typeof row.id !== 'string' ||
            !/^[a-z0-9-]+$/i.test(row.id) || key !== prefix + row.id) continue;
        records.set(row.id, { id: row.id, text: row.text, numbered: !!row.numbered, limit: postLimit(row.limit),
          source: reference(row.source), time: typeof row.time === 'string' ? row.time : '',
          updated: Number(row.updated) || 0 });
        previous.set(row.id, raw);
      }
      active = records.get(storage.getItem(activeKey));
    } catch { unavailable = true; }
    const sorted = () => [...records.values()].sort((a, b) => b.updated - a.updated);
    active ||= sorted()[0] || blank();
    function remember() {
      try {
        if (records.has(active.id)) storage.setItem(activeKey, active.id);
      } catch { unavailable = true; }
    }
    function save() {
      let conflict = false;
      try {
        if (previous.has(active.id) && previous.get(active.id) !== storage.getItem(prefix + active.id)) {
          records.delete(active.id);
          active = { ...active, id: blank().id };
          conflict = true;
        }
        active.updated = Date.now();
        const raw = JSON.stringify(active);
        storage.setItem(prefix + active.id, raw);
        previous.set(active.id, raw);
      } catch { unavailable = true; }
      records.set(active.id, active);
      remember();
      return conflict;
    }
    function remove() {
      if (previous.has(active.id)) {
        try {
          if (previous.get(active.id) !== storage.getItem(prefix + active.id)) return false;
          storage.removeItem(prefix + active.id);
        } catch { unavailable = true; return false; }
      }
      records.delete(active.id);
      previous.delete(active.id);
      active = sorted()[0] || blank();
      remember();
      return true;
    }
    return {
      get active() { return active; },
      get unavailable() { return unavailable; },
      list() { return records.has(active.id) ? sorted() : [active, ...sorted()]; },
      select(id) { active = records.get(id) || active; remember(); },
      create(source) { active = blank(source); if (active.source) save(); },
      save, remove,
    };
  }

  const icons = {
    bookmark: 'M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5Z',
    write: 'm4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1ZM14 6l4 4',
    plus: 'M5 12h14M12 5v14',
    trash: 'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3M10 10v7m4-7v7',
    copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
    split: 'M3 12h3m4 0h4m4 0h3M12 3v5m-3-3 3 3 3-3m-3 16v-5m-3 3 3-3 3 3',
    eye: 'M2 12q10-16 20 0-10 16-20 0Zm7 0a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4m-4 7v2l2 1',
    down: 'm6 9 6 6 6-6',
    close: 'm6 6 12 12M6 18 18 6',
    arrow: 'M5 19 19 5M7 5h12v12',
    user: 'M7 8a5 5 0 1 1 10 0A5 5 0 1 1 7 8M3 21q0-6 9-6t9 6',
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';

  function mount(root, { zh, esc, copy, toast }) {
    const t = (cn, en) => zh ? cn : en;
    const q = selector => root.querySelector(selector);
    let storage;
    try { storage = window.localStorage; } catch { /* unavailable in some private sessions */ }
    const store = drafts(storage);
    const templates = [
      [t('经验复盘', 'Lessons'), t('做完这件事，我改变了一个看法。\n\n---\n\n当时的难题是…\n\n---\n\n真正有效的做法是…\n\n---\n\n如果再来一次，我会…', 'One thing I changed my mind about after…\n\n---\n\nThe hard part was…\n\n---\n\nWhat actually worked…\n\n---\n\nNext time I would…')],
      [t('步骤清单', 'How-to'), t('想要…，可以从这三步开始。\n\n---\n\n第一步，…\n\n---\n\n第二步，…\n\n---\n\n第三步，…', 'How to… in three steps.\n\n---\n\nStep 1. …\n\n---\n\nStep 2. …\n\n---\n\nStep 3. …')],
      [t('分享观点', 'Opinion'), t('关于…，我有一个不同的看法。\n\n---\n\n一个常被忽略的事实是…\n\n---\n\n举个例子，…\n\n---\n\n你遇到过类似的情况吗？', 'I see… differently.\n\n---\n\nAn overlooked detail is…\n\n---\n\nFor example…\n\n---\n\nWhat has your experience been?')],
    ];
    const del = t('删除草稿', 'Delete draft');
    root.innerHTML = `
      <div class="xw-layout">
        <div class="xw-card">
          <div class="xw-top">
            <h2>${icon('write')}${t('写草稿', 'Draft')}</h2>
            <button id="xw-saved" type="button" aria-haspopup="dialog">${icon('bookmark')}${t('从收藏取材', 'Use saved')}</button>
            <button id="xw-new" type="button">${icon('plus')}${t('新建', 'New draft')}</button>
          </div>
          <div class="xw-list">
            <select id="xw-drafts" aria-label="${t('切换草稿', 'Switch drafts')}"></select>
            <button id="xw-delete" type="button" title="${del}" aria-label="${del}">${icon('trash')}</button>
          </div>
          <div id="xw-reference" hidden></div>
          <div class="xw-body">
            <textarea id="xw-editor" aria-label="${t('草稿正文', 'Draft text')}" aria-describedby="xw-info" rows="9" autocomplete="off" spellcheck="false" placeholder="${t('写下你的想法，或粘贴一篇长文。超过设定长度后会自动分帖。', 'Start writing or paste an article. Your draft will split into posts at the length you choose.')}"></textarea>
            <div class="xw-actions">
              <button type="button" id="xw-split">${icon('split')}${t('手动分帖', 'Split here')}</button>
              <label><input type="checkbox" id="xw-number">${t('自动编号', 'Number')}</label>
              <select id="xw-limit" aria-label="${t('单帖加权字符上限', 'Weighted character limit per post')}">
                ${limits.map(n => `<option value="${n}">${t(n + ' / 条', n + ' max')}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="xw-save"><span id="xw-info">${t('单独一行输入 --- 可手动分帖。', 'Use --- on its own line to split posts.')}</span><span id="xw-state" role="status"></span></div>
          <details class="xw-calendar">
            <summary>${icon('calendar')}${t('发布提醒', 'Posting reminder')}<span id="xw-when"></span>${icon('down')}</summary>
            <p>${t('按本地时间设置。下载并导入日历后手动发布，日历标题会包含草稿开头。', 'Choose a local time, then import the file into your calendar. The title includes the opening words. You publish manually.')}</p>
            <div>
              <input type="datetime-local" id="xw-time" aria-label="${t('本地提醒时间', 'Local reminder time')}">
              <button type="button" id="xw-ics">${t('下载日历提醒', 'Download .ics')}</button>
            </div>
          </details>
        </div>
        <div class="xw-card xw-right">
          <div class="xw-top">
            <h2>${icon('eye')}${t('长帖预览', 'Preview')}<span id="xw-size"></span></h2>
            <button type="button" id="xw-copy">${icon('copy')}${t('复制全部', 'Copy all')}</button>
          </div>
          <div id="xw-empty">
            <div class="xw-mark">${icon('write')}</div>
            <strong>${t('从一个提纲开始', 'Start with an outline')}</strong>
            <p>${t('选一个提纲填入编辑器，或直接输入正文查看预览。', 'Choose a starting point or write your own draft to see a live preview.')}</p>
            <div class="xw-templates">${templates.map(([label], i) => `<button type="button" data-outline="${i}">${label}</button>`).join('')}</div>
          </div>
          <div id="xw-preview" hidden></div>
          <p class="xw-notes">${t('按 X 规则估算每条长度。中文和表情通常计 2，英文计 1，链接计 23。发布前请在 X 确认。', 'Estimated X length. Most Latin letters count as 1, CJK characters and emoji as 2, and links as 23. Check in X before publishing.')}</p>
        </div>
      </div>`;
    const editor = q('#xw-editor'), numbered = q('#xw-number'), time = q('#xw-time'), limit = q('#xw-limit');
    const picker = q('#xw-drafts'), panel = q('#xw-preview'), ref = q('#xw-reference');
    let parts = [];
    function list() {
      const items = store.list();
      picker.innerHTML = items.map((draft, i) => {
        const text = draft.text.trim() || draft.source?.title || t('无标题草稿', 'Untitled draft');
        const label = Array.from(text).slice(0, 42).join('').replace(/\s+/g, ' ');
        const date = draft.time ? draft.time.replace('T', ' ') + ' · ' : '';
        return `<option value="${draft.id}">${i + 1}/${items.length}　${esc(date + label)}</option>`;
      }).join('');
      picker.value = store.active.id;
      q('#xw-delete').disabled = !store.active.source && !store.active.time && !store.active.text && items.length === 1;
      const status = q('#xw-state');
      status.classList.toggle('xw-warning', store.unavailable);
      const message = store.unavailable ? t('无法保存，请离开前复制草稿。', 'Storage unavailable. Copy before leaving.') :
        t('仅保存在此浏览器', 'Saved in this browser');
      if (status.textContent !== message) status.textContent = message;
      q('#xw-when').textContent = time.value.replace('T', ' ');
    }
    function preview() {
      parts = splitThread(editor.value, numbered.checked, Number(limit.value));
      const n = parts.length;
      panel.hidden = n === 0;
      q('#xw-empty').hidden = n > 0;
      q('#xw-copy').disabled = !n;
      q('#xw-size').textContent = n ? t(n + ' 条', n + (n === 1 ? ' post' : ' posts')) : '';
      panel.innerHTML = parts.map((part, i) => {
        const length = count(part);
        const label = t('复制第 ' + (i + 1) + ' 条', 'Copy post ' + (i + 1));
        return `<article class="xw-post">
          <div class="xw-avatar">${icon('user')}</div>
          <div class="xw-row"><b>${t('你', 'You')}</b><span>· ${i + 1}/${n}</span>
            <span class="xw-length${length > Number(limit.value) ? ' xw-warning' : ''}">${length} / ${limit.value}</span>
            <button type="button" data-copy="${i}" aria-label="${label}" title="${label}">${icon('copy')}</button>
          </div>
          <div class="xw-text" dir="auto">${esc(part)}</div>
        </article>`;
      }).join('');
    }
    function load() {
      const draft = store.active, source = draft.source;
      editor.value = draft.text;
      numbered.checked = draft.numbered;
      limit.value = draft.limit;
      time.value = draft.time;
      ref.hidden = !source;
      ref.innerHTML = source ? `
        <div><b>${t('创作参考', 'Reference')} ${esc(source.handle)}</b>
        ${source.url ? `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${t('查看原文', 'View on X')}${icon('arrow')}</a>` : ''}
        <button id="xw-detach" type="button" aria-label="${t('移除参考', 'Remove reference')}">${icon('close')}</button></div>
        <p>${esc(source.title)}</p>
        ${source.note ? `<p><b>${t('我的笔记', 'Note')}</b>　${esc(source.note)}</p>` : ''}` : '';
      list();
      preview();
    }
    function edit() {
      Object.assign(store.active, { text: editor.value, numbered: numbered.checked, time: time.value, limit: Number(limit.value) });
      if (store.save()) toast(t('原稿已在其他标签页更改，已另存一份。', 'Another tab changed the original. Saved a new copy.'));
      list();
      preview();
    }
    function create(source) {
      store.create(source);
      load();
      editor.focus({ preventScroll: true });
    }
    async function copyText(text) {
      let copied = false;
      try { copied = await copy(text); } catch { /* Manual copy remains available. */ }
      toast(copied ? t('已复制', 'Copied') : t('无法访问剪贴板，请手动复制。', 'Clipboard unavailable. Copy the preview manually.'));
    }
    editor.addEventListener('input', edit);
    time.addEventListener('change', edit);
    numbered.addEventListener('change', edit);
    limit.addEventListener('change', edit);
    picker.addEventListener('change', () => { store.select(picker.value); load(); });
    q('#xw-saved').addEventListener('click', () => window.XPilotLibrary.open());
    q('#xw-new').addEventListener('click', () => create());
    q('#xw-delete').addEventListener('click', () => {
      if (!window.confirm(t('要永久删除当前草稿吗？', 'Permanently delete this draft?'))) return;
      if (store.remove()) load();
      else toast(t('无法删除，请刷新后检查草稿。', 'Could not delete this draft. Refresh to check the latest version.'));
    });
    ref.addEventListener('click', e => {
      if (!e.target.closest('#xw-detach')) return;
      store.active.source = null;
      edit();
      ref.hidden = true;
      ref.replaceChildren();
    });
    q('#xw-split').addEventListener('click', () => {
      editor.setRangeText('\n\n---\n\n', editor.selectionStart, editor.selectionStart, 'end');
      editor.focus();
      edit();
    });
    q('#xw-empty').addEventListener('click', e => {
      const button = e.target.closest('[data-outline]');
      if (!button) return;
      editor.value = templates[Number(button.dataset.outline)][1];
      editor.focus();
      editor.setSelectionRange(0, 0);
      edit();
    });
    q('#xw-copy').addEventListener('click', () => copyText(parts.join('\n\n---\n\n')));
    panel.addEventListener('click', e => {
      const button = e.target.closest('[data-copy]');
      if (button) copyText(parts[Number(button.dataset.copy)]);
    });
    q('#xw-ics').addEventListener('click', () => {
      if (!parts.length) { toast(t('先写下草稿。', 'Write your draft first.')); editor.focus(); return; }
      const data = calendar(store.active, zh);
      if (!data) { toast(t('请选择未来的本地时间。', 'Choose a future local time.')); time.focus(); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar;charset=utf-8' }));
      a.download = 'xpilot-' + time.value.slice(0, 10) + '.ics';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    load();
    return { open(source) { if (source) create(source); } };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { count, splitThread, reference, localMinute, calendar, drafts };
  } else window.XPilotWriter = { mount };
})();
