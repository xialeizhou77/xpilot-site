'use strict';

/* Instant Viral Post & Article Inspector Drawer (/inspector.js). */
(function (root) {
  const BOARD_KEYS = ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators'];
  const BOARD_LABELS = {
    speed: ['24h 飙升榜', 'Trending 24h', 'viewsPerHour'],
    views: ['24h 曝光榜', 'Most viewed 24h', 'views'],
    small: ['低粉爆款榜', 'Breakouts', 'ratio'],
    rising: ['短时上升榜', 'Rising posts', 'viewsPerHour'],
    overseas: ['海外热榜', 'Global radar', 'views'],
    articles: ['热门长文榜', 'Top Articles', 'saves'],
    creators: ['涨粉博主榜', 'Top Creators', 'growth'],
  };

  function safeUrl(raw, expectedOrigin) {
    try {
      const u = new URL(String(raw ?? ''));
      if (u.origin === expectedOrigin && !u.username && !u.password) return u.href;
    } catch {}
    return '';
  }

  function parseCount(raw) {
    const s = String(raw ?? '').replace(/[+,，\s]/g, '');
    if (!s) return NaN;
    const m = s.match(/^([\d.]+)\s*(亿|万|M|K)?$/i);
    if (!m) return NaN;
    const n = Number(m[1]);
    if (!Number.isFinite(n)) return NaN;
    const unit = (m[2] || '').toLowerCase();
    if (unit === '亿') return n * 1e8;
    if (unit === '万') return n * 1e4;
    if (unit === 'm') return n * 1e6;
    if (unit === 'k') return n * 1e3;
    return n;
  }

  function fmtCompact(n, isZh) {
    if (!Number.isFinite(n)) return '—';
    if (isZh) {
      if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '亿';
      if (n >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
      return Math.round(n).toLocaleString('en-US');
    }
    if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return Math.round(n).toLocaleString('en-US');
  }

  function primaryMetricNum(row, metricKey) {
    switch (metricKey) {
      case 'viewsPerHour': return Number.isFinite(Number(row.viewsPerHour)) ? Number(row.viewsPerHour) : parseCount(row.metric);
      case 'views': return Number.isFinite(Number(row.views)) ? Number(row.views) : parseCount(row.metric);
      case 'ratio': {
        const f = parseCount(row.followers);
        return f > 0 && row.views != null && Number.isFinite(Number(row.views)) ? Number(row.views) / f : NaN;
      }
      case 'saves': return Number.isFinite(Number(row.bookmarks)) ? Number(row.bookmarks) : parseCount(row.metric);
      case 'growth': return parseCount(row.metric);
    }
    return NaN;
  }

  function median(values) {
    const nums = values.filter(Number.isFinite).sort((a, b) => a - b);
    if (!nums.length) return NaN;
    return (nums[Math.floor((nums.length - 1) / 2)] + nums[Math.floor(nums.length / 2)]) / 2;
  }

  function entryIdentity(url) {
    const clean = safeUrl(url, 'https://x.com');
    if (!clean) return { url: 'https://x.com/', id: '', statusId: '', handleFromUrl: '' };
    const pathname = new URL(clean).pathname;
    const statusMatch = pathname.match(/^\/(?:([A-Za-z0-9_]{1,15})|i(?:\/web)?)\/status\/(\d{1,22})\/?$/);
    if (statusMatch) {
      return {
        url: 'https://x.com' + pathname,
        id: 'post-' + statusMatch[2],
        statusId: statusMatch[2],
        handleFromUrl: statusMatch[1] ? '@' + statusMatch[1] : '',
      };
    }
    const creatorMatch = pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/);
    if (creatorMatch) {
      return {
        url: 'https://x.com' + pathname,
        id: 'creator-' + creatorMatch[1].toLowerCase(),
        statusId: '',
        handleFromUrl: '@' + creatorMatch[1],
      };
    }
    return { url: clean, id: '', statusId: '', handleFromUrl: '' };
  }

  function analyzeBoardEntry(row, boardKey = 'speed', allData = null, isZh = true) {
    const key = Object.hasOwn(BOARD_LABELS, boardKey) ? boardKey : 'speed';
    const spec = BOARD_LABELS[key];
    const ident = entryIdentity(row?.url);
    const handle = /^@[A-Za-z0-9_]{1,15}$/.test(row?.handle || '')
      ? row.handle
      : /^@[A-Za-z0-9_]{1,15}$/.test(row?.author || '')
        ? row.author
        : ident.handleFromUrl;

    const views = row?.views != null && Number.isFinite(Number(row.views)) ? Number(row.views) : NaN;
    const viewsPerHour = Number.isFinite(Number(row?.viewsPerHour))
      ? Number(row.viewsPerHour)
      : (key === 'speed' || key === 'rising' ? parseCount(row?.metric) : NaN);
    const bookmarks = row?.bookmarks != null && Number.isFinite(Number(row.bookmarks))
      ? Number(row.bookmarks)
      : (key === 'articles' ? parseCount(row?.metric) : NaN);
    const followers = parseCount(row?.followers);
    const breakoutRatio = followers > 0 && Number.isFinite(views) ? views / followers : NaN;
    const saveRateMatch = String(row?.bookmarkRate || '').match(/^(\d+(?:\.\d+)?)%$/);
    const saveRate = views > 0 && Number.isFinite(bookmarks)
      ? (bookmarks / views) * 100
      : saveRateMatch ? Number(saveRateMatch[1]) : NaN;

    const crossBoards = [];
    if (allData?.lists && ident.id) {
      for (const bKey of BOARD_KEYS) {
        const list = Array.isArray(allData.lists[bKey]) ? allData.lists[bKey] : [];
        const idx = list.findIndex((item) => entryIdentity(item?.url).id === ident.id);
        if (idx >= 0) {
          crossBoards.push({
            key: bKey,
            label: BOARD_LABELS[bKey][isZh ? 0 : 1],
            rank: idx + 1,
          });
        }
      }
    }

    const boardList = Array.isArray(allData?.lists?.[key]) ? allData.lists[key] : [];
    const boardMedian = median(boardList.map((r) => primaryMetricNum(r, spec[2])));
    const selfPrimary = primaryMetricNum(row || {}, spec[2]);
    const vsMedianMultiple = boardMedian > 0 && Number.isFinite(selfPrimary) ? selfPrimary / boardMedian : NaN;

    return {
      boardKey: key,
      boardLabel: spec[isZh ? 0 : 1],
      primaryMetricKey: spec[2],
      id: ident.id,
      statusId: ident.statusId,
      url: ident.url,
      title: String(row?.title || ''),
      excerpt: String(row?.excerpt || ''),
      author: String(row?.author || ''),
      handle,
      thumb: safeUrl(row?.thumb, 'https://pbs.twimg.com'),
      avatar: safeUrl(row?.avatar, 'https://pbs.twimg.com'),
      mediaType: ['video', 'photo', 'article', 'text'].includes(row?.mediaType) ? row.mediaType : '',
      duration: /^\d{1,3}:\d{2}(?::\d{2})?$/.test(row?.duration || '') ? row.duration : '',
      createdAt: Number.isFinite(Number(row?.createdAt)) ? Number(row.createdAt) : null,
      views,
      viewsPerHour,
      bookmarks,
      followers,
      breakoutRatio,
      saveRate,
      growth: key === 'creators' ? parseCount(row?.metric) : NaN,
      boardMedian,
      vsMedianMultiple,
      crossBoards,
    };
  }

  function breakoutOrBookmarks(info, isZh) {
    const ratio = info.breakoutRatio;
    if (info.boardKey === 'articles' || !Number.isFinite(ratio)) {
      return [isZh ? '收藏总数' : 'Bookmarks', fmtCompact(info.bookmarks, isZh)];
    }
    return [isZh ? '破圈倍数' : 'Breakout ratio', (ratio >= 100 ? Math.round(ratio) : ratio.toFixed(1)) + '×'];
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { analyzeBoardEntry, breakoutOrBookmarks, fmtCompact, parseCount };
    if (typeof document === 'undefined') return;
  }

  if (typeof document === 'undefined') return;

  const isZh = /^zh/i.test(document.documentElement.lang || '');
  const t = (zh, en) => (isZh ? zh : en);
  const pfx = isZh ? '' : '/en';

  const dialog = document.createElement('dialog');
  dialog.id = 'xp-inspector';
  dialog.className = 'xp-inspector';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'xp-insp-title');
  dialog.innerHTML = `
    <div class="xp-insp-sheet">
      <div class="xp-insp-top">
        <div class="xp-insp-badge-wrap">
          <span id="xp-insp-board" class="xp-insp-board"></span>
          <span id="xp-insp-rank" class="xp-insp-rank"></span>
        </div>
        <div class="xp-insp-nav">
          <button type="button" id="xp-insp-prev" aria-label="${t('上一条 (←)', 'Previous (←)')}" title="${t('上一条 (←)', 'Previous (←)')}">‹</button>
          <span id="xp-insp-pos" aria-live="polite"></span>
          <button type="button" id="xp-insp-next" aria-label="${t('下一条 (→)', 'Next (→)')}" title="${t('下一条 (→)', 'Next (→)')}">›</button>
          <button type="button" id="xp-insp-close" aria-label="${t('关闭速览', 'Close inspector')}" autofocus>×</button>
        </div>
      </div>

      <div class="xp-insp-body">
        <div class="xp-insp-author">
          <span id="xp-insp-av" class="xp-insp-av"></span>
          <div class="xp-insp-who">
            <strong id="xp-insp-name"></strong>
            <span id="xp-insp-meta"></span>
          </div>
          <span id="xp-insp-save-slot"></span>
        </div>

        <figure id="xp-insp-media" class="xp-insp-media" hidden>
          <img id="xp-insp-img" alt="" loading="eager" referrerpolicy="no-referrer">
          <figcaption id="xp-insp-dur" hidden></figcaption>
        </figure>

        <div class="xp-insp-copy">
          <h2 id="xp-insp-title" dir="auto"></h2>
          <p id="xp-insp-excerpt" dir="auto" hidden></p>
          <div class="xp-insp-copy-bar">
            <button type="button" id="xp-insp-copy-text">${t('复制文案', 'Copy text')}</button>
            <span id="xp-insp-toast" role="status"></span>
          </div>
        </div>

        <section class="xp-insp-anatomy" aria-label="${t('爆款数据拆解', 'Viral metrics breakdown')}">
          <div id="xp-insp-benchmark" class="xp-insp-benchmark" hidden></div>
          <div id="xp-insp-kpis" class="xp-insp-kpis"></div>
          <div id="xp-insp-cross" class="xp-insp-cross" hidden></div>
        </section>
      </div>

      <div class="xp-insp-foot">
        <a id="xp-insp-draft" class="xp-insp-primary" href="${pfx}/studio/#write">${t('参考此帖写草稿 →', 'Draft in Studio →')}</a>
        <a id="xp-insp-search" class="xp-insp-secondary" href="${pfx}/tools/x-search-builder/">${t('查该博主高赞帖', 'Author’s top posts')}</a>
        <a id="xp-insp-x" class="xp-insp-secondary" href="https://x.com/" target="_blank" rel="noopener noreferrer">${t('打开 X 原帖 ↗', 'Open on X ↗')}</a>
      </div>
    </div>`;

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  }

  let mounted = false;
  function ensureMounted() {
    if (mounted) return;
    mounted = true;
    document.body.appendChild(dialog);
  }

  const q = (id) => dialog.querySelector('#xp-insp-' + id);
  let state = { rows: [], index: 0, boardKey: 'speed', data: null };

  function fmtDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  }

  function renderCurrent() {
    const row = state.rows[state.index];
    if (!row) return;
    const info = analyzeBoardEntry(row, state.boardKey, state.data, isZh);

    q('board').textContent = info.boardLabel;
    const rankNum = (state.data?.lists?.[state.boardKey]?.findIndex((r) => r.url === row.url) ?? -1) + 1 || (state.index + 1);
    q('rank').textContent = '#' + rankNum;
    q('pos').textContent = `${state.index + 1} / ${state.rows.length}`;
    q('prev').disabled = state.index <= 0;
    q('next').disabled = state.index >= state.rows.length - 1;

    const avBox = q('av');
    avBox.textContent = '';
    const fallbackChar = [...(info.author || info.handle.replace(/^@/, '') || 'X')][0] || 'X';
    const avSpan = document.createElement('span');
    avSpan.textContent = fallbackChar;
    avBox.appendChild(avSpan);
    if (info.avatar) {
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      const show = () => {
        img.classList.add('is-loaded');
        avSpan.hidden = true;
      };
      img.onload = show;
      img.onerror = () => {
        img.remove();
        avSpan.hidden = false;
      };
      img.src = info.avatar;
      if (img.complete && img.naturalWidth > 0) show();
      avBox.appendChild(img);
    }

    q('name').textContent = info.author || info.handle || 'X';
    const metaParts = [
      info.handle && info.handle !== info.author ? info.handle : '',
      Number.isFinite(info.followers) ? `${fmtCompact(info.followers, isZh)} ${t('粉丝', 'followers')}` : '',
      fmtDate(info.createdAt),
    ].filter(Boolean);
    q('meta').textContent = metaParts.join(' · ');

    const saveSlot = q('save-slot');
    saveSlot.textContent = '';
    if (root.XPilotLibrary?.button) {
      const kind = info.boardKey === 'creators' ? 'creator' : info.boardKey === 'articles' || info.mediaType === 'article' ? 'article' : 'post';
      saveSlot.appendChild(root.XPilotLibrary.button({
        url: info.url,
        title: info.title,
        author: info.handle || info.author,
        kind,
      }));
    }

    const mediaBox = q('media');
    const mediaImg = q('img');
    const durEl = q('dur');
    if (info.thumb) {
      mediaBox.hidden = false;
      mediaImg.src = info.thumb;
      mediaImg.alt = info.title.slice(0, 80);
      mediaImg.onerror = () => { mediaBox.hidden = true; };
      if (info.mediaType === 'video' && info.duration) {
        durEl.hidden = false;
        durEl.textContent = '▶ ' + info.duration;
      } else {
        durEl.hidden = true;
      }
    } else {
      mediaBox.hidden = true;
      mediaImg.removeAttribute('src');
      durEl.hidden = true;
    }

    q('title').textContent = info.title;
    const excerptEl = q('excerpt');
    if (info.excerpt && info.excerpt !== info.title) {
      excerptEl.hidden = false;
      excerptEl.textContent = info.excerpt;
    } else {
      excerptEl.hidden = true;
      excerptEl.textContent = '';
    }
    q('toast').textContent = '';

    const benchEl = q('benchmark');
    if (Number.isFinite(info.vsMedianMultiple) && info.vsMedianMultiple >= 1.2) {
      benchEl.hidden = false;
      const mult = info.vsMedianMultiple >= 10 ? Math.round(info.vsMedianMultiple) : info.vsMedianMultiple.toFixed(1);
      benchEl.textContent = isZh
        ? `⚡ 该条核心指标约为当前榜单中位数的 ${mult} 倍`
        : `⚡ ${mult}× this board’s median benchmark`;
    } else {
      benchEl.hidden = true;
    }

    const kpisEl = q('kpis');
    kpisEl.textContent = '';
    const metrics = info.boardKey === 'creators'
      ? [
        [t('昨日净涨粉', '1d follower gain'), Number.isFinite(info.growth) ? '+' + fmtCompact(info.growth, isZh) : '—'],
        [t('当前总粉丝', 'Total followers'), fmtCompact(info.followers, isZh)],
      ]
      : [
        [t('每小时曝光', 'Views / hr'), fmtCompact(info.viewsPerHour, isZh)],
        [t('累计总曝光', 'Total views'), fmtCompact(info.views, isZh)],
        [t('收藏率', 'Save rate'), Number.isFinite(info.saveRate) ? info.saveRate.toFixed(2) + '%' : '—'],
        breakoutOrBookmarks(info, isZh),
      ];

    for (const [lbl, val] of metrics) {
      const card = document.createElement('div');
      card.className = 'xp-insp-kpi';
      const span = document.createElement('span');
      span.textContent = lbl;
      const strong = document.createElement('strong');
      strong.textContent = val;
      card.append(span, strong);
      kpisEl.appendChild(card);
    }

    const crossEl = q('cross');
    crossEl.textContent = '';
    if (info.crossBoards.length) {
      crossEl.hidden = false;
      const label = document.createElement('span');
      label.className = 'xp-insp-cross-lbl';
      label.textContent = t('上榜位置：', 'Ranked on:');
      crossEl.appendChild(label);
      for (const b of info.crossBoards) {
        const a = document.createElement('a');
        a.className = 'xp-insp-chip';
        a.href = `${pfx}/boards/${b.key}/#${info.id}`;
        a.textContent = `${b.label} #${b.rank}`;
        crossEl.appendChild(a);
      }
    } else {
      crossEl.hidden = true;
    }

    const draftBtn = q('draft');
    if (info.statusId) {
      draftBtn.hidden = false;
      draftBtn.href = `${pfx}/studio/#write?post=${info.statusId}`;
      draftBtn.onclick = () => {
        try {
          sessionStorage.setItem('xp_studio_ref', JSON.stringify({
            title: info.title,
            url: info.url,
            handle: info.handle || info.author,
          }));
        } catch {}
      };
    } else {
      draftBtn.hidden = true;
    }

    const searchBtn = q('search');
    if (info.handle) {
      searchBtn.hidden = false;
      searchBtn.href = `${pfx}/tools/x-search-builder/`;
      searchBtn.onclick = () => {
        try {
          sessionStorage.setItem('xp_sb_prefill', JSON.stringify({ from: info.handle }));
        } catch {}
      };
    } else {
      searchBtn.hidden = true;
    }

    q('x').href = info.url;
    q('x').textContent = info.boardKey === 'creators'
      ? t('打开博主主页 ↗', 'View profile on X ↗')
      : t('打开 X 原帖 ↗', 'Open on X ↗');
  }

  function step(delta) {
    const next = state.index + delta;
    if (next < 0 || next >= state.rows.length) return;
    state.index = next;
    renderCurrent();
  }

  function open({ rows = [], index = 0, boardKey = 'speed', data = null } = {}) {
    if (!Array.isArray(rows) || !rows.length) return;
    ensureMounted();
    state = {
      rows,
      index: Math.max(0, Math.min(rows.length - 1, index)),
      boardKey,
      data: data || root.__xpBoardsData || null,
    };
    renderCurrent();
    if (!dialog.open) dialog.showModal();
  }

  q('prev').addEventListener('click', () => step(-1));
  q('next').addEventListener('click', () => step(1));
  q('close').addEventListener('click', () => dialog.close());
  q('cross').addEventListener('click', event => {
    // A same-page fragment jump leaves a modal open unless we dismiss it.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('a')?.pathname === location.pathname) dialog.close();
  });
  q('copy-text').addEventListener('click', async () => {
    const row = state.rows[state.index];
    if (!row) return;
    const content = [row.title, row.excerpt && row.excerpt !== row.title ? row.excerpt : ''].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      q('toast').textContent = t('✓ 已复制文案', '✓ Copied text');
    } catch {
      q('toast').textContent = t('无法访问剪贴板', 'Clipboard unavailable');
    }
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft' || e.key === 'k' || e.key === 'K') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'j' || e.key === 'J') {
      e.preventDefault();
      step(1);
    }
  });

  root.XPilotInspector = { open, analyzeBoardEntry };
})(typeof globalThis !== 'undefined' ? globalThis : this);
