'use strict';
(() => {
  const hub = document.getElementById('boards');
  if (!hub) return;

  const API_URL = 'https://api.xpilot.one/boards';
  const SNAPSHOT_URL = '/data/boards.json';
  const CWS_INSTALL = hub.dataset.cwsUrl || 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn';
  const isZh = /^zh/i.test(document.documentElement.lang || '');

  const BOARD_META = {
    speed: {
      zhTitle: '24h 飙升最快',
      enTitle: 'Trending 24h',
      zhNote: '近 24 小时 · 按每小时曝光增速排序',
      enNote: 'Last 24h · Ranked by views per hour',
      zhCol: '每小时曝光',
      enCol: 'Views / hr',
    },
    views: {
      zhTitle: '24h 曝光最高',
      enTitle: 'Most Viewed 24h',
      zhNote: '近 24 小时 · 按总曝光排序',
      enNote: 'Last 24h · Ranked by total views',
      zhCol: '24h 总曝光',
      enCol: 'Total views',
    },
    rising: {
      zhTitle: '6h 上升最快',
      enTitle: 'Rising 6h',
      zhNote: '近 6 小时 · 按新增讨论帖数排序',
      enNote: 'Last 6h · New posts discussing topic',
      zhCol: '6h 新增帖',
      enCol: 'New posts',
    },
    small: {
      zhTitle: '低粉爆款榜',
      enTitle: 'Small-Account Breakouts',
      zhNote: '万粉以内 · 单帖破 2 万曝光 · 附破圈倍数',
      enNote: 'Under 10K followers · 20K+ views · Breakout ratio',
      zhCol: '总曝光',
      enCol: 'Views',
    },
    overseas: {
      zhTitle: '海外在火',
      enTitle: 'Global Radar',
      zhNote: '海外热议话题 · 中文区蓝海选题',
      enNote: 'Trending globally · Early topic opportunities',
      zhCol: '海外曝光',
      enCol: 'Global views',
    },
    articles: {
      zhTitle: '热门长文榜',
      enTitle: 'Top Articles',
      zhNote: '近 7 天 · 高收藏 X Articles 长文',
      enNote: 'Last 7 days · Most bookmarked X Articles',
      zhCol: '收藏数',
      enCol: 'Bookmarks',
    },
    creators: {
      zhTitle: '涨粉博主榜',
      enTitle: 'Top Creators',
      zhNote: '昨日涨粉最快 · 活跃创作者',
      enNote: 'Fastest-growing creators yesterday',
      zhCol: '昨日涨粉',
      enCol: '1d growth',
    },
  };

  function parseCount(raw) {
    const s = String(raw || '').replace(/[+,，\s]/g, '');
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

  function fmtCompact(n) {
    if (!Number.isFinite(n)) return '';
    if (isZh) {
      if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '亿';
      if (n >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
      return Math.round(n).toLocaleString('en-US');
    }
    if (n >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtMetric(key, raw) {
    const num = parseCount(raw);
    if (key === 'speed') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? '/时' : '/h');
    if (key === 'rising') return '+' + (Number.isFinite(num) ? Math.round(num).toLocaleString('en-US') : String(raw).replace(/^\+/, '')) + (isZh ? ' 帖' : ' posts');
    if (key === 'creators') return '+' + (Number.isFinite(num) ? Math.round(num).toLocaleString('en-US') : String(raw).replace(/^\+/, '')) + (isZh ? ' 粉' : '');
    if (key === 'articles') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? ' 收藏' : ' saves');
    return Number.isFinite(num) ? fmtCompact(num) : String(raw || '');
  }

  function fmtFollowers(raw) {
    const num = parseCount(raw);
    return Number.isFinite(num) ? fmtCompact(num) : String(raw || '');
  }

  function breakoutRatio(row) {
    const views = parseCount(row.metric);
    const fol = parseCount(row.followers);
    if (!Number.isFinite(views) || !Number.isFinite(fol) || fol <= 0) return '';
    const r = views / fol;
    return (r >= 100 ? r.toFixed(0) : r.toFixed(1)) + '×';
  }

  function formatStamp(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return isZh ? `${mm}/${dd} ${hh}:${mi} 更新` : `Updated ${mm}/${dd} ${hh}:${mi}`;
  }

  function safeXUrl(raw) {
    try {
      const u = new URL(String(raw || ''));
      if (u.origin === 'https://x.com') return u.href;
    } catch {}
    return 'https://x.com/';
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  let state = {
    active: 'speed',
    query: '',
    data: null,
    loading: false,
  };

  // Seed initial state from SSR script block if present
  const seedNode = document.getElementById('xb-seed-data');
  if (seedNode && seedNode.textContent) {
    try {
      const parsed = JSON.parse(seedNode.textContent);
      if (parsed && parsed.lists) state.data = parsed;
    } catch {}
  }

  const tablist = hub.querySelector('[role="tablist"]');
  const tabs = Array.from(hub.querySelectorAll('[role="tab"]'));
  const titleEl = document.getElementById('xb-board-title');
  const noteEl = document.getElementById('xb-board-note');
  const stampEl = document.getElementById('xb-board-stamp');
  const searchInput = document.getElementById('xb-search');
  const refreshBtn = document.getElementById('xb-refresh');
  const tableHead = document.getElementById('xb-thead');
  const tableBody = document.getElementById('xb-tbody');
  const creatorsAside = document.getElementById('xb-creators-rail');

  function updateTabCounts() {
    if (!state.data?.lists) return;
    for (const tab of tabs) {
      const key = tab.dataset.board;
      const countEl = tab.querySelector('.xb-tab-count');
      const len = (state.data.lists[key] || []).length;
      if (countEl && len > 0) countEl.textContent = String(len);
    }
  }

  function renderMainTable() {
    if (!tableHead || !tableBody) return;
    const key = state.active;
    const meta = BOARD_META[key] || BOARD_META.speed;
    if (titleEl) titleEl.textContent = isZh ? meta.zhTitle : meta.enTitle;
    if (noteEl) noteEl.textContent = isZh ? meta.zhNote : meta.enNote;
    if (stampEl && state.data?.at) stampEl.textContent = formatStamp(state.data.at);

    const isSmall = key === 'small';
    tableHead.textContent = '';
    const trHead = document.createElement('tr');
    const cols = isSmall
      ? [
        [isZh ? '排名' : '#', ''],
        [isZh ? '原帖与作者' : 'Post & creator', ''],
        [isZh ? '粉丝数' : 'Followers', 'is-num'],
        [isZh ? '曝光' : 'Views', 'is-num'],
        [isZh ? '破圈倍数' : 'Ratio', 'is-num'],
      ]
      : [
        [isZh ? '排名' : '#', ''],
        [key === 'creators' ? (isZh ? '博主与账号' : 'Creator') : (isZh ? '原帖与话题' : 'Post / Topic'), ''],
        [isZh ? meta.zhCol : meta.enCol, 'is-num'],
        [isZh ? '操作' : 'Action', 'is-num'],
      ];
    for (const [label, cls] of cols) {
      const th = el('th', cls, label);
      th.scope = 'col';
      trHead.appendChild(th);
    }
    tableHead.appendChild(trHead);

    const rawRows = (state.data?.lists?.[key] || []);
    const q = state.query.trim().toLowerCase();
    const rows = q
      ? rawRows.filter(r => `${r.title || ''} ${r.author || ''}`.toLowerCase().includes(q))
      : rawRows;

    tableBody.textContent = '';
    if (!rows.length) {
      const tr = document.createElement('tr');
      const td = el('td', 'xb-empty', q
        ? (isZh ? '没有匹配的榜单条目，换个关键词试试。' : 'No matching items. Try another filter.')
        : (isZh ? '正在同步实时榜单数据…' : 'Loading live X board rankings…'));
      td.colSpan = cols.length;
      tr.appendChild(td);
      tableBody.appendChild(tr);
      return;
    }

    rows.forEach((row, idx) => {
      const tr = document.createElement('tr');
      const rank = idx + 1;
      const thRank = el('th', 'xb-rank' + (rank <= 3 ? ' is-top' : ''), String(rank));
      thRank.scope = 'row';
      tr.appendChild(thRank);

      const tdPost = el('td', 'xb-post-cell');
      const a = el('a', 'xb-post-link', row.title);
      a.href = safeXUrl(row.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      tdPost.appendChild(a);
      if (row.author || row.search) {
        const sub = el('div', 'xb-post-sub');
        if (row.author) sub.appendChild(el('span', '', row.author));
        if (row.search) sub.appendChild(el('span', '', isZh ? 'X 实时搜索直达' : 'Live X search'));
        tdPost.appendChild(sub);
      }
      tr.appendChild(tdPost);

      if (isSmall) {
        const tdFol = el('td', 'is-num', fmtFollowers(row.followers));
        tdFol.dataset.label = isZh ? '粉丝数' : 'Followers';
        const tdViews = el('td', 'is-num xb-metric-strong', fmtMetric('small', row.metric));
        tdViews.dataset.label = isZh ? '曝光' : 'Views';
        const tdRatio = el('td', 'is-num xb-metric-hot', breakoutRatio(row) || '—');
        tdRatio.dataset.label = isZh ? '破圈倍数' : 'Ratio';
        tr.append(tdFol, tdViews, tdRatio);
      } else {
        const tdMetric = el('td', 'is-num ' + (rank <= 3 ? 'xb-metric-hot' : 'xb-metric-strong'), fmtMetric(key, row.metric));
        tdMetric.dataset.label = isZh ? meta.zhCol : meta.enCol;
        const tdAct = el('td', 'is-num');
        const link = el('a', 'xb-row-act', key === 'creators'
          ? (isZh ? '主页 ↗' : 'Profile ↗')
          : row.search
            ? (isZh ? 'X 搜索 ↗' : 'Search ↗')
            : (isZh ? '原帖 ↗' : 'Post ↗'));
        link.href = safeXUrl(row.url);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        tdAct.appendChild(link);
        tr.append(tdMetric, tdAct);
      }
      tableBody.appendChild(tr);
    });
  }

  function renderCreatorsRail() {
    if (!creatorsAside || !state.data?.lists?.creators) return;
    const rows = state.data.lists.creators.slice(0, 9);
    if (!rows.length) return;
    creatorsAside.textContent = '';
    rows.forEach((row, idx) => {
      const li = document.createElement('li');
      const a = el('a', 'xb-creator-row');
      a.href = safeXUrl(row.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.appendChild(el('span', 'xb-creator-rank' + (idx < 3 ? ' is-top' : ''), String(idx + 1)));
      const info = el('span', 'xb-creator-info');
      info.appendChild(el('span', 'xb-creator-name', row.title));
      if (row.author) info.appendChild(el('span', 'xb-creator-handle', row.author));
      a.appendChild(info);
      a.appendChild(el('span', 'xb-creator-gain', fmtMetric('creators', row.metric)));
      li.appendChild(a);
      creatorsAside.appendChild(li);
    });
  }

  function renderMiniBoards() {
    if (!state.data?.lists) return;
    const map = [
      ['xb-mini-small', 'small', 4],
      ['xb-mini-articles', 'articles', 5],
      ['xb-mini-overseas', 'overseas', 4],
    ];
    for (const [id, key, limit] of map) {
      const ul = document.getElementById(id);
      if (!ul) continue;
      const items = (state.data.lists[key] || []).slice(0, limit);
      if (!items.length) continue;
      ul.textContent = '';
      items.forEach((row) => {
        const li = document.createElement('li');
        const a = el('a', 'xb-mini-row');
        a.href = safeXUrl(row.url);
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        const left = el('div');
        left.appendChild(el('span', 'xb-mini-title', row.title));
        const subParts = [];
        if (row.author) subParts.push(row.author);
        if (key === 'small' && row.followers) subParts.push((isZh ? '粉丝 ' : '') + fmtFollowers(row.followers) + (isZh ? '' : ' followers'));
        if (subParts.length) left.appendChild(el('span', 'xb-mini-meta', subParts.join(' · ')));
        const valText = key === 'small' ? (breakoutRatio(row) || fmtMetric(key, row.metric)) : fmtMetric(key, row.metric);
        const val = el('span', 'xb-mini-val' + (key === 'small' ? ' is-hot' : ''), valText);
        a.append(left, val);
        li.appendChild(a);
        ul.appendChild(li);
      });
    }
  }

  function selectBoard(key, { focusTab = false, scrollToHub = false } = {}) {
    if (!Object.hasOwn(BOARD_META, key)) return;
    state.active = key;
    tabs.forEach((tab) => {
      const active = tab.dataset.board === key;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.toggleAttribute('focusgroupstart', active);
      if (active) {
        if (focusTab) tab.focus();
        if (typeof tab.scrollIntoView === 'function') {
          try { tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' }); }
          catch { tab.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        }
      }
    });
    renderMainTable();
    if (scrollToHub) {
      hub.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  // Tablist clicks & keyboard support (roving tabindex fallback for Safari/Firefox)
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectBoard(tab.dataset.board));
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        selectBoard(tabs[next].dataset.board, { focusTab: true });
      }
    });
  });

  // External triggers (quick strip, mini-board "view all" buttons, creators rail)
  document.querySelectorAll('[data-jump-board]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const key = btn.dataset.jumpBoard;
      if (key && Object.hasOwn(BOARD_META, key)) {
        e.preventDefault();
        selectBoard(key, { scrollToHub: true });
      }
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      renderMainTable();
    });
  }

  async function fetchLiveBoards() {
    if (state.loading) return;
    state.loading = true;
    if (refreshBtn) refreshBtn.disabled = true;
    try {
      let payload = null;
      try {
        const res = await fetch(API_URL, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.ok && json.data && json.data.lists) payload = json.data;
        }
      } catch {}
      if (!payload) {
        const res = await fetch(SNAPSHOT_URL, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json && json.lists) payload = json;
        }
      }
      if (payload && payload.lists) {
        state.data = payload;
        updateTabCounts();
        renderMainTable();
        renderCreatorsRail();
        renderMiniBoards();
      }
    } finally {
      state.loading = false;
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => { fetchLiveBoards(); });
  }

  // Render immediately if seeded, then hydrate freshest data from api.xpilot.one
  if (state.data) {
    updateTabCounts();
    renderMainTable();
    renderCreatorsRail();
    renderMiniBoards();
  }
  fetchLiveBoards();
})();
