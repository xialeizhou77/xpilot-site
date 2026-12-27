'use strict';
(() => {
  const fields = { q:'', exclude:'', author:'', type:'', days:'', views:'', likes:'', bookmarks:'', maxFans:'', multiple:'', sort:'viewsPerHour' };
  const media = ['text','photo','video','article'];
  const metrics = ['viewsPerHour','views','likes','bookmarks','rate','multiple','createdAt'];
  const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase();
  const terms = value => normalize(value).split(/\s+/).filter(Boolean);
  function count(value) {
    const found = /^([0-9]+(?:\.\d+)?)(万|亿|k|m)?$/.exec(normalize(value).replace(/[,\s]/g,''));
    if (!found) return NaN;
    return Number(found[1]) * ({'万':1e4,'亿':1e8,k:1e3,m:1e6}[found[2]] || 1);
  }

  function collect(lists) {
    const found = new Map();
    for (const [board,rows] of Object.entries(lists)) {
      if (board === 'creators') continue;
      for (const row of rows) {
        const id = row.url.match(/^https:\/\/x\.com\/(?:\w+|i\/web)\/status\/(\d{1,22})(?:[/?#]|$)/)?.[1];
        if (!id) continue;
        // The same status can be enriched differently on two boards.
        const prior = found.get(id);
        const item = !prior || row.views > (prior.views ?? -1)
          ? { ...prior,...row,id } : { ...row,...prior,id };
        if (board === 'articles' || prior?.mediaType === 'article') item.mediaType = 'article';
        found.set(id,item);
      }
    }
    return [...found.values()].map(row => {
      const followers = count(row.followers);
      const multiple = followers > 0 ? row.views / followers : NaN;
      const rate = row.views > 0 && Number.isFinite(row.bookmarks) ? row.bookmarks / row.views * 100 : NaN;
      const text = normalize([row.title,row.excerpt,row.author,row.handle].join(' '));
      return {...row,followers,multiple,rate,text};
    });
  }
  function clean(filters) {
    const values = {...fields};
    for (const key of Object.keys(fields)) {
      const value = filters?.[key];
      if (typeof value !== 'string') continue;
      if (key === 'sort') { if (metrics.includes(value)) values[key] = value; }
      else if (key === 'type') { if (media.includes(value)) values[key] = value; }
      else if (key === 'days') { if (['1','3','7','30'].includes(value)) values[key] = value; }
      else if (['q','exclude','author'].includes(key)) values[key] = value.trim().slice(0,120);
      else if (/^\d{1,12}$/.test(value)) values[key] = value;
    }
    return values;
  }

  function select(rows, filters, at) {
    const f = clean(filters);
    const words = terms(f.q), excluded = terms(f.exclude);
    const from = normalize(f.author).replace(/^@/,'');
    const valid = rows.filter(row => {
      if (f.type && f.type !== row.mediaType) return false;
      if (from && normalize(row.handle).replace(/^@/,'') !== from) return false;
      if (f.days && !(row.createdAt >= at - (+f.days)*86400000 && row.createdAt <= at)) return false;
      if (f.maxFans && !(row.followers <= +f.maxFans)) return false;
      for (const key of ['likes','views','bookmarks','multiple']) {
        if (f[key] && !(row[key] >= +f[key])) return false;
      }
      return words.every(w => row.text.includes(w)) && !excluded.some(w => row.text.includes(w));
    });
    const score = row => Number.isFinite(row[f.sort]) ? row[f.sort] : -1;
    return valid.sort((a,b) => score(b) - score(a));
  }

  function query(filters, now = Date.now()) {
    const f = clean(filters);
    const literal = w => '"' + w.replace(/"/g,'') + '"';
    const words = terms(f.q).map(literal);
    const author = normalize(f.author).replace(/^@/,'');
    if (/^\w{1,15}$/.test(author)) words.push('from:' + author);
    const hasKeyword = words.length > 0;
    for (const w of terms(f.exclude)) words.push('-'+literal(w));
    if (+f.likes) words.push('min_faves:'+Number(f.likes));
    if (f.type === 'photo') words.push('filter:images');
    if (f.type === 'video') words.push('filter:videos');
    if (f.days) words.push('since:' + new Date(now - Number(f.days)*86400000).toISOString().slice(0,10));
    return hasKeyword ? words.join(' ') : '';
  }

  function csv(rows) {
    const cell = value => {
      let text = String(value ?? '');
      if (/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g,'""') + '"';
    };
    return '\uFEFF' + [
      ['Post text','Post link','Author','Time','Impressions','Likes','Bookmarks','Views per hour','Followers','Media type'],
      ...rows.map(r => [r.title,r.url,r.handle,r.createdAt ? new Date(r.createdAt).toISOString() : '',r.views,r.likes,r.bookmarks,r.viewsPerHour,Number.isFinite(r.followers) ? r.followers : '',r.mediaType]),
    ].map(columns => columns.map(cell).join(',')).join('\r\n');
  }

  const searchKey = 'xp_studio_search_v1';
  function readSearches(raw) {
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(s => typeof s?.name === 'string' && s.name.trim() && s.filters && Array.isArray(s.seen))
      .slice(0,30).map(s => ({
        name:s.name.slice(0,36), filters:clean(s.filters),
        seen:s.seen.filter(id => typeof id === 'string' && /^\d{1,22}$/.test(id)),
      }));
  }
  function unseen(rows, saved, at) {
    const seen = new Set(saved.seen);
    return select(rows,saved.filters,at).filter(r => !seen.has(r.id));
  }

  const paths = {
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    compare:'M9 4H4v16h5M15 4h5v16h-5M12 2v20',
    sliders:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM16 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    plus:'M4 12h16M12 4v16', close:'M6 6l12 12M6 18 18 6',
    write:'M4 15 15 4a3.5 3.5 0 0 1 5 5L9 20l-6 1Zm10-10 5 5',
    export:'M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
    open:'M5 19 19 5M7 5h12v12', arrow:'M7 10l5 5 5-5',
    spark:'M2 17 9 10l4 4 8-9M14 5h7v7',
    check:'m4 12 5 5L20 6',
  };
  const icon = name => `<svg viewBox="0 0 24 24" class="xp-glyph" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  function mount(root, {zh,esc,boards,write,toast,copy,analyze}) {
    const t = (cn,en) => zh ? cn : en;
    const $ = selector => root.querySelector(selector);
    const all = selector => [...root.querySelectorAll(selector)];
    const names = {
      viewsPerHour:t('每小时曝光','Views / h'), views:t('总曝光','Views'), likes:t('点赞','Likes'),
      bookmarks:t('收藏','Saves'), rate:t('收藏率','Save rate'), multiple:t('曝光倍数','Views / follower'),
      createdAt:t('发布时间','Newest'), followers:t('粉丝数','Followers'),
    };
    const types = {video:t('视频','Video'),photo:t('图片','Image'),text:t('文字','Text'),article:t('长文','Article')};
    const presets = [
      [t('全部热帖','All posts'),{}],
      [t('千次收藏','1K+ saves'),{bookmarks:'1000',sort:'rate'}],
      [t('小号破圈','Breakouts'),{maxFans:'10000',multiple:'10',sort:'multiple'}],
      [t('24h 飙升','Fast in 24h'),{days:'1',views:'10000'}],
      [t('热门长文','Top articles'),{type:'article',sort:'bookmarks'}],
    ];
    const numeric = [
      ['views',t('最低曝光','Min views')],['likes',t('最低点赞','Min likes')],
      ['bookmarks',t('最低收藏','Min saves')],['maxFans',t('粉丝上限','Max followers')],
      ['multiple',t('最低曝光倍数','Min views / follower')],
    ];
    const label = t('跨榜搜索','Search all boards');
    const reset = t('重置','Reset');
    const save = t('保存搜索','Save search');
    const compare = t('对比','Compare');
    const draft = t('写草稿','Draft');
    const dismiss = t('关闭','Close');
    const clear = t('清空','Clear');
    const filterLabel = t('筛选条件','Filters');
    const closeBtn = `<button type="button" class="sd-close" aria-label="${dismiss}">${icon('close')}</button>`;
    const field = (key,name,placeholder) => `<label>${name}<input data-filter="${key}" placeholder="${placeholder}" maxlength="120" autocomplete="off"></label>`;
    const when = t('时间范围','Posted within');
    root.innerHTML = `
      <div class="sd-search">
        <label>${icon('search')}<input id="sd-query" data-filter="q" type="search" autocomplete="off" maxlength="120" aria-label="${label}" placeholder="${matchMedia('(max-width:420px)').matches ? t('关键词、博主','Search') : t('搜索关键词、博主或 @账号','Search topics or @handles')}"></label>
        <button class="sd-mobile sd-btn" aria-expanded="false" aria-controls="sd-options">${icon('sliders')}${t('筛选','Filter')}<b id="sd-fresh" hidden>${t('新','New')}</b></button>
        <button class="sd-primary" id="sd-save">${icon('plus')}${save}</button>
      </div>
      <div class="sd-body">
        <aside id="sd-options">
          <div class="sd-card sd-saved" hidden>
            <h2>${t('我的搜索','Saved searches')}</h2><div id="sd-pins"></div>
            <small>${t('数字表示上次查看后新增的帖子。','Counts show new matches since your last visit.')}</small>
          </div>
          <div class="sd-card sd-fields">
            <div class="sd-heading"><h2>${icon('sliders')}${filterLabel}</h2><button id="sd-reset">${reset}</button></div>
            <div class="sd-grid">
              <label>${t('形式','Format')}<select data-filter="type"><option value="">${t('全部形式','Any')}</option>${media.map(k => `<option value="${k}">${types[k]}</option>`).join('')}</select></label>
              <label>${when}<select data-filter="days"><option value="">${t('不限','Any time')}</option>${[1,3,7,30].map(n => `<option value="${n}">${n === 1 ? '24h' : n + t(' 天',' days')}</option>`).join('')}</select></label>
              ${numeric.map(([k,name]) => `<label>${name}<input data-filter="${k}" inputmode="numeric" maxlength="12" placeholder="${t('不限','Any')}"></label>`).join('')}
              ${field('author',t('指定作者','Author'),'@handle')}
            </div>
            ${field('exclude',t('排除关键词','Exclude words'),t('多个词用空格隔开','Space-separated words'))}
            <small>${t('曝光倍数 = 总曝光 ÷ 作者粉丝数。时间范围以榜单更新时间为准。','Views per follower uses the author’s follower count. Time windows end at the board update.')}</small>
            <button class="sd-x-link">${t('在 X 上继续搜索','Search on X')}${icon('open')}</button>
          </div>
        </aside>
        <div class="sd-card sd-results">
          <div class="sd-presets" role="group" aria-label="${t('快捷选题','Shortcuts')}">${presets.map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('')}</div>
          <div class="sd-tools">
            <div class="sd-label"><h2 id="sd-total" role="status"></h2><small id="sd-date"></small></div>
            <div><select data-filter="sort" aria-label="${t('从高到低排序','Sort descending')}">${metrics.map(k=>`<option value="${k}">${names[k]} ↓</option>`).join('')}</select>
            <button id="sd-analyze" disabled>${icon('spark')}${t('复盘这组','Analyze')}</button>
            <button id="sd-export" title="${t('导出筛选结果','Export matches')}" disabled>${icon('export')}CSV</button></div>
          </div>
          <div id="sd-active" hidden></div>
          <div id="sd-rows"></div>
          <button id="sd-more" hidden></button>
          <small class="sd-credits"></small>
        </div>
      </div>
      <div id="sd-tray" hidden><span></span><button id="sd-clear">${clear}</button><button id="sd-compare">${compare}</button></div>
      <dialog id="sd-name" aria-labelledby="sd-name-title"><form>
        <div class="sd-heading"><h2 id="sd-name-title">${save}</h2>${closeBtn}</div>
        <label>${t('搜索名称','Search name')}<input id="sd-label" maxlength="36" required autofocus></label>
        <small>${t('在本机保留当前筛选和排序。再次打开选题库时，查看新增匹配。','Keep these filters and sort order here. Check for new matches when you return.')}</small>
        <button type="submit" class="sd-primary">${save}</button>
      </form></dialog>
      <dialog id="sd-comparison" aria-labelledby="sd-compare-title">
        <div class="sd-heading"><h2 id="sd-compare-title">${t('帖子对比','Compare posts')}</h2>${closeBtn}</div>
        <div id="sd-matrix"></div>
        <small>${t('蓝色标出每项最高值。收藏率 = 收藏数 ÷ 总曝光。缺失值以短横线显示。','Blue highlights column leaders by metric. Save rate is saves divided by views. A dash means unavailable.')}</small>
      </dialog>
      <dialog id="sd-query-dialog" aria-labelledby="sd-x-title">
        <div class="sd-heading"><h2 id="sd-x-title">${t('在 X 上搜索','Search on X')}</h2>${closeBtn}</div>
        <label>${t('可编辑检索式','Edit your query')}<textarea id="sd-expression" rows="4" maxlength="480"></textarea></label>
        <small>${t('带入关键词、作者、排除词、图片或视频、点赞下限和日期。日期从今天回推，X 可能要求登录。曝光、收藏、粉丝数等仅用于本站。','Includes keywords, author, exclusions, images or video, minimum likes and dates relative to today. Views, saves and follower limits stay here. X may require sign-in.')}</small>
        <div class="sd-out"><button class="sd-btn" id="sd-copy">${t('复制','Copy')}</button><a id="sd-x" class="sd-primary" target="_blank" rel="noopener noreferrer">${t('前往 X 搜索','Open X search')}${icon('open')}</a></div>
      </dialog>`;

    const inputs = all('[data-filter]');
    const comparison = $('#sd-comparison');
    const matches = $('#sd-rows');
    const filterPanel = $('#sd-options');
    const selected = new Map();
    const num = n => Number.isFinite(n) ? n.toLocaleString(zh?'zh-CN':'en-US',{maximumFractionDigits:0}) : '—';
    const fmt = (r,key) => !Number.isFinite(r[key]) ? '—' : key === 'multiple' ? num1(r[key]) + '×' : key === 'rate' ? r[key].toFixed(2) + '%' : num(r[key]);
    const num1 = n => n.toLocaleString(zh?'zh-CN':'en-US',{maximumFractionDigits:1});
    const stamp = ms => new Date(ms).toLocaleString(zh?'zh-CN':'en-GB',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
    const values = () => clean(Object.fromEntries(inputs.map(el => [el.dataset.filter,el.value])));
    const title = (r,length) => {
      const display = r.title.replace(/https?:\/\/[^\s]+/g, link => {
        try { return '↗ ' + new URL(link).hostname.replace(/^www\./,''); } catch { return link; }
      });
      const text = Array.from(display);
      return esc(text.length > length ? text.slice(0,length).join('') + '…' : display);
    };
    let rows = [], filtered = [], filters = {...fields}, data, limit = 12;
    let saved = [], fresh = new Set(), loading = false;
    try { saved = readSearches(localStorage.getItem(searchKey)); } catch {}
    function store() {
      try { localStorage.setItem(searchKey, JSON.stringify(saved)); return true; }
      catch { toast(t('无法保存到浏览器，本次修改仅在此页有效。','Storage unavailable. Changes only last on this page.')); return false; }
    }
    function pins() {
      $('.sd-saved').hidden = saved.length === 0;
      let hasFresh = false;
      $('#sd-pins').innerHTML = saved.map((item,i) => {
        const n = unseen(rows,item,data.at).length;
        if (n > 0) hasFresh = true;
        return `<div><button data-find="${i}"><span>${esc(item.name)}</span>${n ? '<b>+'+n+'</b>' : ''}</button>
          <button data-delete="${i}" aria-label="${t('删除搜索','Remove search')} ${esc(item.name)}">${icon('close')}</button></div>`;
      }).join('');
      $('#sd-fresh').hidden = !hasFresh;
    }
    function apply(options, ids = []) {
      const next = clean(options);
      inputs.forEach(el => el.value = next[el.dataset.filter]);
      fresh = new Set(ids);
      update();
    }
    function mobile(open) {
      $('.sd-mobile').setAttribute('aria-expanded',String(open));
      filterPanel.classList.toggle('is-open',open);
    }
    function finishMobile() {
      if (matchMedia('(max-width:800px)').matches) {
        mobile(false);
        $('.sd-search').scrollIntoView({block:'start'});
      }
    }

    function card(r) {
      const tag = types[r.mediaType] || 'X';
      const media = r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" width="100" height="86">` : '';
      const adding = selected.has(r.id);
      const saveBtn = window.XPilotLibrary.button({url:r.url,title:r.title,author:r.handle || r.author,kind:r.mediaType === 'article' ? 'article':'post'});
      const el = document.createElement('article');
      el.className = 'sd-row';
      el.dataset.status = r.id;
      const lead = filters.sort === 'createdAt' ? 'viewsPerHour' : filters.sort;
      const keys = [...new Set([lead,'viewsPerHour','views','rate','multiple'])].slice(0,4);
      el.innerHTML = `
        <div class="sd-by"><span>${esc(r.author || r.handle)}</span><span>${esc(r.handle)}</span>
        ${r.createdAt ? '<time>'+stamp(r.createdAt)+'</time>' : ''}${fresh.has(r.id) ? '<b>'+t('新','New')+'</b>':''}</div>
        <a class="sd-post" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
          <span class="sd-art">${icon('spark')}${media}<em>${tag}</em></span>
          <span class="sd-title">${title(r,280)}</span>
        </a>
        <div class="sd-stats">${keys.map(key => `<span>${names[key]}<b>${fmt(r,key)}</b></span>`).join('')}</div>
        <div class="sd-actions">
          <button type="button" data-compare aria-pressed="${adding}">${icon(adding ? 'check':'compare')}${compare}</button>
          <button type="button" data-write>${icon('write')}${draft}</button>
        </div>`;
      if (saveBtn) el.append(saveBtn);
      const image = el.querySelector('img');
      if (image) image.onerror = () => image.remove();
      return el;
    }

    function renderRows(start=0) {
      if (!start) matches.replaceChildren();
      if (!filtered.length) {
        matches.innerHTML = `<div class="sd-blank"><b>${t('暂无匹配的帖子','No matching posts')}</b>
          <p>${t('减少筛选条件，或把关键词带到 X 搜索。','Try fewer filters or take your keywords to X.')}</p>
          <button data-clear class="sd-btn">${reset}</button><button class="sd-btn sd-x-link">${t('去 X 搜索','Search X')}${icon('open')}</button></div>`;
      }
      matches.append(...filtered.slice(start,limit).map(card));
      $('#sd-more').hidden = filtered.length <= limit;
      $('#sd-more').textContent = t('继续查看 · 剩余 ','Load more · ') + Math.max(filtered.length-limit,0) + t(' 条',' remaining');
    }

    function update() {
      if (!data) return;
      limit = 12;
      filters = values();
      filtered = select(rows,filters,data.at);
      if (fresh.size) filtered.sort((a,b)=>Number(fresh.has(b.id))-Number(fresh.has(a.id)));
      $('#sd-total').textContent = t('找到 '+filtered.length+' 条热帖',filtered.length+' posts');
      $('#sd-export').disabled = !filtered.length;
      $('#sd-analyze').disabled = !filtered.some(r=>Number.isSafeInteger(r.views));
      const info = $('#sd-active');
      const active = Object.entries(filters).filter(([k,v]) => v && k !== 'q' && k !== 'sort');
      const labels = {type:'',days:'',author:t('作者','From'),exclude:t('排除','Exclude'),...Object.fromEntries(numeric)};
      info.hidden = !active.length;
      info.innerHTML = active.map(([key,value]) => {
        const label = key === 'type' ? types[value] : key === 'days' ? value+t(' 天内','d') : labels[key]+' '+value;
        return `<button data-remove="${key}">${esc(label)}${icon('close')}</button>`;
      }).join('');
      all('[data-preset]').forEach((btn,i) => {
        const target = clean(presets[i][1]);
        btn.setAttribute('aria-pressed',String(Object.keys(fields).every(k => k === 'q' || filters[k] === target[k])));
      });
      renderRows();
    }

    function tray() {
      const n = selected.size;
      $('#sd-tray').hidden = !n;
      $('#sd-tray span').textContent = t('已选 '+n+'/3 条帖子',n+'/3 posts selected');
      $('#sd-compare').disabled = n < 2;
      $('#sd-compare').textContent = n < 2 ? t('再选一条','Pick another') : t('查看对比','Compare');
    }

    function matrix() {
      const group = [...selected.values()];
      const top = group.map((r,i) => `<th scope="col"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
        <b>${esc(r.handle || r.author)}</b><span>${title(r,36)}</span></a><button data-ref="${i}">${draft}</button></th>`).join('');
      const body = ['viewsPerHour','views','followers','multiple','likes','bookmarks','rate'].map(key => {
        const values = group.map(r=>r[key]).filter(Number.isFinite);
        const high = Math.max(...values);
        const cells = group.map(r => `<td class="${r[key] === high && high !== Math.min(...values) ? 'sd-high':''}">${fmt(r,key)}</td>`).join('');
        return `<tr><th scope="row">${names[key]}</th>${cells}</tr>`;
      }).join('');
      $('#sd-matrix').innerHTML = `<table><thead><tr><th scope="col">${t('指标','Metric')}</th>${top}</tr></thead><tbody>${body}</tbody></table>`;
      comparison.showModal();
    }

    inputs.forEach(el => el.addEventListener('input', () => {
      if (el.inputMode === 'numeric') el.value = el.value.normalize('NFKC').replace(/\D/g,'');
      fresh.clear();
      update();
    }));

    const expression = $('#sd-expression');
    function outputLink() {
      const target = $('#sd-x');
      const text = expression.value.trim();
      target.setAttribute('aria-disabled',String(!text));
      if (text) target.href = 'https://x.com/search?' + new URLSearchParams({q:text,src:'typed_query'});
      else target.removeAttribute('href');
      $('#sd-copy').disabled = !text;
    }
    expression.addEventListener('input',outputLink);
    $('#sd-copy').onclick = async event => {
      event.target.textContent = await copy(expression.value) ? t('已复制','Copied') : t('请手动复制','Copy manually');
      expression.select();
    };
    $('#sd-name form').onsubmit = e => {
      e.preventDefault();
      const name = $('#sd-label').value.trim();
      if (!name) { $('#sd-label').focus(); return; }
      const exists = saved.find(s => s.name === name);
      if (exists && !confirm(t('同名搜索已存在，替换它吗？','Replace the existing search with this name?'))) return;
      saved = [ {name,filters,seen:filtered.map(r=>r.id)}, ...saved.filter(s => s !== exists) ];
      $('#sd-name').close();
      if (store()) toast(t('搜索已保存','Search saved'));
      pins();
      mobile(true);
    };
    root.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const d = btn.dataset;
      if (btn.matches('.sd-close')) btn.closest('dialog').close();
      if (btn.matches('.sd-mobile')) mobile(!filterPanel.classList.contains('is-open'));
      if (btn.matches('.sd-x-link')) {
        expression.value = query(values());
        expression.placeholder = t('输入检索词或 @账号','Enter keywords or @handle');
        outputLink();
        $('#sd-copy').textContent = t('复制','Copy');
        $('#sd-query-dialog').showModal();
        expression.focus();
      }
      if (btn.matches('#sd-retry')) { load(); return; }
      if (!data) return;
      if (d.preset != null) { apply({...presets[+d.preset][1],q:filters.q}); finishMobile(); }
      if (d.remove) apply({...filters,[d.remove]:''});
      if (btn.matches('#sd-reset,[data-clear]')) apply({});
      if (btn.id === 'sd-more') { limit += 12; renderRows(limit - 12); }
      if (btn.id === 'sd-save') {
        if (saved.length >= 30) { toast(t('已保存 30 个搜索，请先移除一个。','Remove an old search to save more than 30.')); return; }
        const preset = $('.sd-presets [aria-pressed="true"]');
        $('#sd-label').value = (filters.q || filters.author || preset?.textContent || t('搜索 ','Search ') + (saved.length+1)).slice(0,36);
        $('#sd-name').showModal();
        $('#sd-label').select();
      }
      if (d.find != null) {
        const item = saved[+d.find];
        apply(item.filters,unseen(rows,item,data.at).map(r=>r.id));
        item.seen = filtered.map(r=>r.id);
        store(); pins(); finishMobile();
      }
      if (d.delete != null && confirm(t('移除这个搜索？','Remove this saved search?'))) {
        saved.splice(+d.delete,1); store(); pins();
      }
      if (btn.id === 'sd-clear') {
        selected.clear();
        tray();
        all('[data-compare][aria-pressed="true"]').forEach(button => {
          button.setAttribute('aria-pressed','false');
          button.innerHTML = icon('compare') + compare;
        });
      }
      if (btn.id === 'sd-compare') matrix();
      if (d.ref != null) { comparison.close(); write([...selected.values()][+d.ref]); }
      if (d.compare != null || d.write != null) {
        const id = btn.closest('[data-status]').dataset.status;
        const row = filtered.find(r=>r.id === id);
        if (d.write != null) { write(row); return; }
        if (selected.has(id)) selected.delete(id);
        else if (selected.size < 3) selected.set(id,row);
        else { toast(t('最多对比 3 条帖子。','Compare up to 3 posts.')); return; }
        btn.setAttribute('aria-pressed',String(selected.has(id)));
        btn.innerHTML = icon(selected.has(id)?'check':'compare') + compare;
        tray();
      }
      if (btn.id === 'sd-analyze') analyze({at:data.at,source:data.source,lists:{speed:filtered},filtered:true});
      if (btn.id === 'sd-export') {
        const url = URL.createObjectURL(new Blob([csv(filtered)],{type:'text/csv;charset=utf-8'}));
        const a = document.createElement('a');
        a.download = 'XPilot-posts-'+new Date(data.at).toISOString().slice(0,10)+'.csv';
        a.href = url; a.click();
        setTimeout(() => URL.revokeObjectURL(url),1000);
      }
    });

    async function load() {
      if (data || loading) return;
      loading = true;
      $('#sd-save').disabled = true;
      $('#sd-total').textContent = t('正在读取榜单…','Loading boards…');
      matches.innerHTML = '<div class="sd-loading"></div>';
      try { data = await boards(); }
      catch {
        $('#sd-total').textContent = t('榜单暂时不可用','Boards unavailable');
        matches.innerHTML = `<div class="sd-blank"><button id="sd-retry" class="sd-btn">${t('重新加载','Try again')}</button></div>`;
        return;
      } finally { loading = false; }
      rows = collect(data.lists);
      $('#sd-date').textContent = (data.source === 'live' ? t('榜单更新','Boards updated') : t('榜单快照','Board snapshot')) +
        ' · ' + stamp(data.at);
      $('.sd-credits').textContent = t('6 个内容榜去重后共 '+rows.length+' 条，有些帖子只有摘要。',rows.length+' unique posts from 6 boards. Some texts are excerpts.');
      $('#sd-save').disabled = false;
      pins();
      update();
    }
    window.addEventListener('storage',event => {
      if (event.key !== searchKey || !data) return;
      saved = readSearches(event.newValue); pins();
    });
    return { open:load };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {collect,clean,select,query,csv,readSearches,unseen};
  else window.XPilotDiscover = {mount};
})();
