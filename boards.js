'use strict';
(() => {
  const pageSize = 10;
  const initialFilters = { page: 1, query: '', mediaFilter: 'all', sortBy: 'default', ascending: false, multiOnly: false };
  const isZh = typeof document !== 'undefined' && /^zh/i.test(document.documentElement.lang || '');

  // The static renderer and the interactive board use the same metrics.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pageSize, initialFilters, boardRows, sortFilters, pageRange, distribution, metricValue, parseCount, fmtCompact, fmtRatio };
    return;
  }

  const hub = document.getElementById('boards');
  // Leave the server-rendered snapshot intact if the data loader did not load.
  if (!hub || !window.XPilotSource?.cleanPayload) return;

  const API_URL = 'https://api.xpilot.one/boards';
  const SNAPSHOT_URL = '/data/boards.json';

  const t = (zh, en) => isZh ? zh : en;
  const BOARD_META = {
    speed: {
      zhTitle: '24h 飙升最快',
      enTitle: 'Trending 24h',
      zhNote: '近 24 小时 · 按每小时曝光排序',
      enNote: 'Last 24h · Ranked by views per hour',
    },
    views: {
      zhTitle: '24h 曝光最高',
      enTitle: 'Most Viewed 24h',
      zhNote: '近 24 小时 · 按总曝光排序',
      enNote: 'Last 24h · Ranked by total views',
    },
    small: {
      zhTitle: '低粉爆款榜',
      enTitle: 'Small-Account Breakouts',
      zhNote: '按单帖曝光量与博主粉丝数的比值排序',
      enNote: 'Post views relative to the author’s follower count',
    },
    rising: {
      zhTitle: '短时上升榜',
      enTitle: 'Rising posts',
      zhNote: '近期新帖 · 按每小时曝光排序',
      enNote: 'Recent posts · Ranked by views per hour',
    },
    overseas: {
      zhTitle: '海外在火',
      enTitle: 'Global Radar',
      zhNote: '海外热议话题 · 中文区蓝海选题',
      enNote: 'Trending globally · Early topic opportunities',
    },
    articles: {
      zhTitle: '热门长文榜',
      enTitle: 'Top Articles',
      zhNote: '近 7 天 · 高收藏 X Articles 长文',
      enNote: 'Last 7 days · Most bookmarked X Articles',
    },
    creators: {
      zhTitle: '涨粉博主榜',
      enTitle: 'Top Creators',
      zhNote: '昨日涨粉最快 · 活跃创作者',
      enNote: 'Fastest-growing creators yesterday',
    },
  };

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

  function fmtCompact(n, zh = isZh) {
    if (!Number.isFinite(n)) return '';
    if (zh) {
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
    if (key === 'speed' || key === 'rising') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? '/时' : '/h');
    if (key === 'creators') return '+' + (Number.isFinite(num) ? Math.round(num).toLocaleString('en-US') : String(raw).replace(/^\+/, ''));
    if (key === 'articles') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? ' 收藏' : ' saves');
    return Number.isFinite(num) ? fmtCompact(num) : String(raw ?? '');
  }

  function rowRatioNum(row) {
    const f = parseCount(row.followers);
    return f > 0 && Number.isFinite(row.views) ? row.views / f : NaN;
  }

  function rowBookmarkRateNum(row) {
    // A cached percentage can predate the counts on this row.
    if (row.views > 0 && Number.isFinite(row.bookmarks)) return (row.bookmarks / row.views) * 100;
    const m = String(row.bookmarkRate || '').match(/^(\d+(?:\.\d+)?)%$/);
    return m ? Number(m[1]) : NaN;
  }

  function fmtRatio(r) {
    if (!Number.isFinite(r)) return '—';
    return (r >= 100 ? Math.round(r).toLocaleString('en-US') : r.toFixed(1)) + '×';
  }

  function fmtRelativeTime(ms) {
    if (!ms) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    const hrs = Math.floor(diffSec / 3600);
    if (hrs < 1) return isZh ? '刚刚' : 'just now';
    if (hrs < 24) return isZh ? `${hrs} 小时前` : `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 14) return isZh ? `${days} 天前` : `${days}d ago`;
    const d = new Date(ms);
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  }

  function fmtShortDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatStamp(ms, prefix = true) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    if (!prefix) return `${mm}/${dd} ${hh}:${mi}`;
    return isZh ? `${mm}/${dd} ${hh}:${mi} 更新` : `Updated ${mm}/${dd} ${hh}:${mi}`;
  }

  function safeXUrl(raw) {
    try {
      const u = new URL(String(raw ?? ''));
      if (u.origin === 'https://x.com') return u.href;
    } catch {}
    return 'https://x.com/';
  }

  function safeTwimg(raw) {
    try {
      const u = new URL(String(raw ?? ''));
      if (u.origin === 'https://pbs.twimg.com') return u.href;
    } catch {}
    return '';
  }

  function safeTwimgThumb(raw) {
    try {
      const u = new URL(String(raw ?? ''));
      if (u.origin !== 'https://pbs.twimg.com') return '';
      if (u.pathname.startsWith('/media/')) {
        const name = u.searchParams.get('name');
        if (!name || name === 'orig' || name === 'large' || name === 'medium') {
          u.searchParams.set('name', 'small');
        }
      }
      return u.href;
    } catch {}
    return '';
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function authorInitial(row) {
    const raw = String(row?.author || row?.handle || row?.title || 'X').replace(/^@/, '').trim();
    return ([...raw][0] || 'X').toUpperCase();
  }

  function buildTextCard(row) {
    const card = el('span', 'xb-text-card');
    const sheet = el('span', 'xb-tc-sheet');
    const top = el('span', 'xb-tc-top');
    const who = el('span', 'xb-tc-who');

    const av = el('span', 'xb-tc-av');
    const init = el('span', '', authorInitial(row));
    av.appendChild(init);
    const avSrc = safeTwimg(row.avatar);
    if (avSrc) {
      const avImg = document.createElement('img');
      avImg.alt = '';
      avImg.decoding = 'async';
      avImg.referrerPolicy = 'no-referrer';
      const showAv = () => {
        avImg.classList.add('is-loaded');
        init.hidden = true;
      };
      avImg.onload = showAv;
      avImg.onerror = () => {
        avImg.remove();
        init.hidden = false;
      };
      avImg.src = avSrc;
      if (avImg.complete && avImg.naturalWidth > 0) showAv();
      av.appendChild(avImg);
    }
    who.append(av, el('span', 'xb-tc-bar'));
    const mark = el('span', 'xb-tc-mark', '“');
    mark.setAttribute('aria-hidden', 'true');
    top.append(who, mark);

    const lines = el('span', 'xb-tc-lines');
    lines.append(document.createElement('i'), document.createElement('i'));
    sheet.append(top, lines);
    card.appendChild(sheet);
    return card;
  }

  function buildThumb(row, key, onInspect) {
    const isCreator = key === 'creators';
    const wrap = el(onInspect ? 'button' : 'span', 'xb-thumb' + (isCreator ? ' is-avatar' : ''));
    if (onInspect) {
      wrap.type = 'button';
      wrap.setAttribute('aria-label', isZh ? '速览原帖图文与数据拆解' : 'Inspect post preview & metrics');
      wrap.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onInspect();
      });
    }
    if (isCreator) {
      const imgSrc = safeTwimg(row.avatar);
      const ph = el('span', 'xb-thumb-ph', authorInitial(row));
      wrap.appendChild(ph);
      if (imgSrc) {
        const img = el('img', 'xb-thumb-img');
        img.alt = '';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        const show = () => {
          img.classList.add('is-loaded');
          ph.hidden = true;
        };
        img.onload = show;
        img.onerror = () => {
          img.remove();
          ph.hidden = false;
        };
        img.src = imgSrc;
        if (img.complete && img.naturalWidth > 0) show();
        wrap.appendChild(img);
      }
      return wrap;
    }

    const mediaSrc = safeTwimgThumb(row.thumb);
    let ph;
    if (row.mediaType === 'video') {
      ph = el('span', 'xb-video-ph');
      const playIcon = el('span', '', '▶');
      playIcon.setAttribute('aria-hidden', 'true');
      ph.appendChild(playIcon);
    } else {
      ph = buildTextCard(row);
    }
    wrap.appendChild(ph);
    if (mediaSrc) {
      const img = el('img', 'xb-thumb-img');
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      const show = () => {
        const ratio = img.naturalWidth / (img.naturalHeight || 1);
        if (ratio >= 2.1) img.classList.add('is-wide-shot');
        else if (ratio <= 0.62) img.classList.add('is-tall-shot');
        img.classList.add('is-loaded');
        ph.hidden = true;
      };
      img.onload = show;
      img.onerror = () => {
        img.remove();
        ph.hidden = false;
      };
      img.src = mediaSrc;
      if (img.complete && img.naturalWidth > 0) show();
      wrap.appendChild(img);
    }
    if (row.mediaType === 'video') {
      wrap.appendChild(el('span', 'xb-thumb-play', row.duration || ''));
    }
    return wrap;
  }

  function buildMeterCell(text, pct, label) {
    const td = el('td', 'is-num');
    td.dataset.label = label;
    const box = el('div', 'xb-bar-metric');
    box.appendChild(el('span', '', text));
    const meter = el('span', 'xb-meter');
    const fill = document.createElement('i');
    fill.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    meter.appendChild(fill);
    box.appendChild(meter);
    td.appendChild(box);
    return td;
  }

  const state = {
    active: 'speed',
    measure: 'count',
    ...initialFilters,
    artRegion: 'all',
    artQuery: '',
    artExpanded: false,
    data: null,
    loading: false,
  };

  let seedTopics = null;
  const seedNode = document.getElementById('xb-seed-data');
  if (seedNode && seedNode.textContent) {
    try {
      const parsedSeed = JSON.parse(seedNode.textContent);
      if (parsedSeed && typeof parsedSeed.topics === 'object') seedTopics = parsedSeed.topics;
      state.data = window.XPilotSource.cleanPayload(parsedSeed);
    } catch {}
  }

  const tabs = Array.from(hub.querySelectorAll('[role="tab"]'));
  const mediaBtns = Array.from(hub.querySelectorAll('[data-media-filter]'));
  const sortBtns = Array.from(hub.querySelectorAll('[data-sort-by]'));
  const titleEl = document.getElementById('xb-board-title');
  const noteEl = document.getElementById('xb-board-note');
  const stampEl = document.getElementById('xb-board-stamp');
  const searchInput = document.getElementById('xb-search');
  const refreshBtn = document.getElementById('xb-refresh');
  const tableHead = document.getElementById('xb-thead');
  const tableBody = document.getElementById('xb-tbody');
  const creatorsAside = document.getElementById('xb-creators-rail');

  const artGrid = document.getElementById('xb-art-grid');
  const artTabs = Array.from(document.querySelectorAll('[data-art-region]'));
  const artSearch = document.getElementById('xb-art-search');
  const artCount = document.getElementById('xb-art-count');
  const artMoreBtn = document.getElementById('xb-art-more');

  const panel = document.getElementById('xb-panel');
  const fullBoard = document.getElementById('xb-full-board');
  const pages = document.getElementById('xb-pages');
  const filterMenu = document.getElementById('xb-filter-menu');
  const filterCount = document.getElementById('xb-filter-count');

  // Keep presets with the other filters instead of adding a third navigation row.
  const signalBar = el('div', 'xb-signal-bar');
  signalBar.hidden = true;
  const signalGroup = el('div', 'xb-signal-pills');
  signalGroup.setAttribute('role', 'group');
  signalGroup.setAttribute('aria-label', t('快捷信号筛选', 'Quick signal filters'));
  const signalDefs = [
    ['all', t('全部', 'All')],
    ['saves', t('高收藏率', 'High saves')],
    ['ratio', t('以小博大', 'High ratio')],
    ['multi', t('跨榜热帖', 'Multi-board')],
    ['video', t('视频', 'Video')],
  ];
  const signalBtns = signalDefs.map(([id, label]) => {
    const b = el('button', 'xb-signal-pill', label);
    b.type = 'button';
    b.dataset.signal = id;
    b.setAttribute('aria-pressed', String(id === 'all'));
    b.addEventListener('click', () => {
      if (id === 'all') changeFilters({ mediaFilter: 'all', sortBy: 'default', ascending: false, multiOnly: false });
      else if (id === 'saves') changeFilters({ mediaFilter: 'all', sortBy: 'bookmark', ascending: false, multiOnly: false });
      else if (id === 'ratio') changeFilters({ mediaFilter: 'all', sortBy: 'ratio', ascending: false, multiOnly: false });
      else if (id === 'multi') changeFilters({ mediaFilter: 'all', sortBy: 'default', ascending: false, multiOnly: !state.multiOnly });
      else if (id === 'video') changeFilters({ mediaFilter: state.mediaFilter === 'video' ? 'all' : 'video', sortBy: 'default', ascending: false, multiOnly: false });
    });
    signalGroup.appendChild(b);
    return b;
  });
  const pulseMeta = el('div', 'xb-pulse-meta');
  signalBar.append(el('strong', '', t('快捷筛选','Presets')), signalGroup, pulseMeta);
  filterMenu.querySelector('.xb-filters').prepend(signalBar);

  function boardIdentity(row) {
    try {
      const path = new URL(row.url).pathname;
      // The same post can have a handle, /i/ or /i/web/ permalink.
      const status = /^\/(?:\w+|i\/web)\/status\/(\d{1,22})\/?$/.exec(path);
      return status ? 'post-' + status[1] : path;
    } catch { return ''; }
  }

  function crossBoardMap(data) {
    const map = new Map();
    if (!data?.lists) return map;
    for (const key of ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators']) {
      for (const id of new Set((data.lists[key] || []).map(boardIdentity))) {
        if (id) map.set(id, (map.get(id) || 0) + 1);
      }
    }
    return map;
  }

  function updateFilters() {
    const list = state.data?.lists?.[state.active] || [];
    filterMenu.hidden = state.active === 'creators';
    mediaBtns[0].parentElement.hidden = state.active === 'articles';
    mediaBtns.forEach(btn => {
      const type = btn.dataset.mediaFilter;
      btn.setAttribute('aria-pressed', String(type === state.mediaFilter));
      btn.hidden = type !== 'all' && !list.some(row => mediaOf(row) === type);
    });
    sortBtns.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.sortBy === state.sortBy)));
    const count = Number(state.mediaFilter !== 'all') + Number(state.sortBy !== 'default') + Number(Boolean(state.multiOnly));
    filterCount.hidden = !count;
    filterCount.textContent = String(count);

    const activeSignal = state.multiOnly ? 'multi'
      : state.mediaFilter === 'video' ? 'video'
      : state.sortBy === 'bookmark' ? 'saves'
      : state.sortBy === 'ratio' ? 'ratio'
      : (state.mediaFilter === 'all' && state.sortBy === 'default') ? 'all' : '';
    signalBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.signal === activeSignal));
      if (btn.dataset.signal === 'video') btn.hidden = !list.some(r => mediaOf(r) === 'video');
      if (btn.dataset.signal === 'ratio') btn.hidden = state.active === 'articles';
    });
  }

  function sortFilters({ mediaFilter, multiOnly }, sortBy, ascending = false) {
    return { mediaFilter, multiOnly, sortBy, ascending };
  }

  function changeFilters({ mediaFilter = 'all', sortBy = 'default', ascending = false, multiOnly = false } = {}) {
    state.ascending = ascending;
    state.mediaFilter = mediaFilter;
    state.sortBy = sortBy;
    state.multiOnly = Boolean(multiOnly);
    state.page = 1;
    renderMainTable();
  }

  function closeFilters() {
    filterMenu.open = false;
    filterMenu.querySelector('summary').focus({ preventScroll:true });
  }

  document.getElementById('xb-reset').addEventListener('click', () => changeFilters());
  document.getElementById('xb-done').addEventListener('click', closeFilters);
  document.addEventListener('click', e => {
    if (!filterMenu.contains(e.target)) filterMenu.open = false;
  });
  filterMenu.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeFilters();
  });
  filterMenu.addEventListener('focusout', e => {
    if (e.relatedTarget && !filterMenu.contains(e.relatedTarget)) filterMenu.open = false;
  });

  function pageRange(total, requested) {
    const last = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(last, Math.max(1, requested));
    const start = (page - 1) * pageSize;
    return { page, last, start, end: Math.min(total, start + pageSize) };
  }

  function paginate(rows) {
    const total = rows.length;
    const { page, last, start, end } = pageRange(total, state.page);
    state.page = page;
    pages.parentElement.hidden = last === 1;
    if (last === 1) return rows;
    document.getElementById('xb-range').textContent = isZh
      ? `第 ${start + 1}–${end} 条，共 ${total} 条`
      : `${start + 1}–${end} of ${total}`;
    pages.textContent = '';
    const addPage = (page, label, name) => {
      const button = el('button', '', label);
      button.type = 'button';
      button.disabled = page < 1 || page > last;
      button.setAttribute('aria-label', name);
      if (page === state.page) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => {
        state.page = page;
        renderMainTable();
        panel.focus({ preventScroll:true });
        hub.scrollIntoView({ block:'start' });
      });
      pages.appendChild(button);
    };
    addPage(state.page - 1, '‹', isZh ? '上一页' : 'Previous page');
    for (let n = 1; n <= last; n++) {
      addPage(n, String(n), isZh ? `第 ${n} 页` : `Page ${n}`);
    }
    addPage(state.page + 1, '›', isZh ? '下一页' : 'Next page');
    return rows.slice(start, end);
  }

  function mediaOf(row) {
    return ['video', 'photo', 'text', 'article'].includes(row.mediaType) ? row.mediaType : 'unknown';
  }

  function distribution(rows, measure) {
    const totals = new Map();
    for (const row of rows) {
      const kind = mediaOf(row);
      const value = measure === 'views' ? Math.max(0, Number(row.views) || 0) : 1;
      totals.set(kind, (totals.get(kind) || 0) + value);
    }
    const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
    const parts = ['photo', 'video', 'text', 'article', 'unknown']
      .filter(type => totals.has(type))
      .map(type => ({ type, value: totals.get(type), share: total ? totals.get(type) / total : 0 }));
    return { total, parts };
  }

  function metricValue(row, by) {
    switch (by) {
      case 'speed': return Number(row.viewsPerHour);
      case 'views': return Number(row.views);
      case 'ratio': return rowRatioNum(row);
      case 'bookmark': return rowBookmarkRateNum(row);
      case 'followers': return parseCount(row.followers);
      case 'saves': return Number(row.bookmarks ?? parseCount(row.metric));
      case 'growth': return parseCount(row.metric);
    }
    return NaN;
  }

  function boardRows({ data, active, query, mediaFilter, sortBy, ascending, multiOnly, crossCounts }) {
    let rows = (data?.lists?.[active] || []).slice();
    const q = query.normalize('NFKC').trim().toLowerCase();
    if (q) {
      const words = q.split(/\s+/);
      rows = rows.filter(row => {
        const text = [row.title, row.originalTitle, row.author, row.handle].join(' ').normalize('NFKC').toLowerCase();
        return words.every(word => text.includes(word));
      });
    }
    if (mediaFilter !== 'all' && active !== 'creators') {
      rows = rows.filter(r => mediaOf(r) === mediaFilter);
    }
    if (multiOnly) {
      const map = crossCounts || crossBoardMap(data);
      rows = rows.filter(r => map.get(boardIdentity(r)) >= 2);
    }
    if (sortBy !== 'default') {
      rows.sort((a, b) => {
        const first = metricValue(a, sortBy), second = metricValue(b, sortBy);
        // Unavailable metrics always follow known values, including known zeroes.
        if (!Number.isFinite(first) || !Number.isFinite(second)) return Number.isFinite(second) - Number.isFinite(first);
        return ascending ? first - second : second - first;
      });
    }
    return rows;
  }

  const mediaLabels = {
    video: t('视频', 'Video'), photo: t('图片', 'Photo'), text: t('文字', 'Text'),
    article: t('长文', 'Article'), unknown: t('未分类', 'Other'),
  };
  const labels = {
    speed: t('每小时曝光', 'Views / hr'), views: t('总曝光', 'Views'), ratio: t('曝光倍数', 'Ratio'),
    bookmark: t('收藏率', 'Save rate'), followers: t('粉丝数', 'Followers'),
    saves: t('收藏数', 'Saves'), growth: t('昨日涨粉', '1d growth'),
  };
  const columns = {
    speed: ['speed', 'views', 'bookmark'],
    rising: ['speed', 'views', 'bookmark'],
    views: ['views', 'speed', 'bookmark'],
    overseas: ['views', 'speed', 'bookmark'],
    small: ['ratio', 'views', 'followers', 'speed', 'bookmark'],
    articles: ['saves', 'views', 'bookmark'],
    creators: ['growth', 'followers'],
  };

  const insight = document.getElementById('xb-insights');
  const legend = insight.querySelector('.xb-legend');
  const donut = insight.querySelector('.xb-donut');
  const modes = [...insight.querySelectorAll('[data-measure]')];
  const mobile = matchMedia('(max-width:960px)');
  const mixToggle = document.getElementById('xb-mix-toggle');
  const rail = document.querySelector('.xb-aside');

  // Move one interactive figure between the rail and the mobile toolbar.
  function placeInsight() {
    if (mobile.matches) hub.querySelector('.xb-tabs-bar').after(insight);
    else rail.prepend(insight);
    renderInsights();
  }
  mobile.addEventListener('change', placeInsight);
  mixToggle.addEventListener('click', () => {
    mixToggle.setAttribute('aria-expanded', String(mixToggle.getAttribute('aria-expanded') !== 'true'));
    renderInsights();
  });
  placeInsight();
  const results = document.getElementById('xb-results');
  const clearBtn = document.getElementById('xb-clear');

  function clearResults() {
    state.query = searchInput.value = '';
    changeFilters();
    searchInput.focus({ preventScroll:true });
  }
  clearBtn.addEventListener('click', clearResults);

  function renderInsights() {
    // Keep all formats as the denominator when one is selected.
    const rows = boardRows({ ...state, mediaFilter:'all', sortBy:'default' });
    const unavailable = ['articles','creators'].includes(state.active) || !rows.length;
    mixToggle.hidden = !mobile.matches || unavailable;
    insight.hidden = unavailable || (mobile.matches && mixToggle.getAttribute('aria-expanded') !== 'true');
    if (insight.hidden) return;
    const canMeasure = rows.every(r => Number.isFinite(r.views)) && rows.some(r => r.views > 0);
    if (!canMeasure) state.measure = 'count';
    modes.forEach(btn => {
      btn.disabled = btn.dataset.measure === 'views' && !canMeasure;
      btn.setAttribute('aria-pressed', String(btn.dataset.measure === state.measure));
    });
    const { total, parts } = distribution(rows, state.measure);
    donut.querySelector('strong').textContent = fmtCompact(total);
    donut.querySelector('span').textContent = state.measure === 'count' ? t('上榜推文', 'Posts') : labels.views;
    const focus = legend.contains(document.activeElement) ? document.activeElement.dataset.type : '';
    legend.replaceChildren();
    let offset = 0;
    const plot = donut.querySelector('svg');
    plot.replaceChildren();
    for (const {type, value, share} of parts) {
      const btn = el('button');
      if (share) {
        const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const gap = share === 1 ? 0 : Math.min(.7, share * 25);
        for (const [attr, setting] of Object.entries({
          cx:50, cy:50, r:43.5, pathLength:100, stroke:'var(--' + type + ')',
          'stroke-dasharray':(share * 100 - gap) + ' 100', 'stroke-dashoffset':-offset,
        })) arc.setAttribute(attr, setting);
        arc.classList.toggle('selected', type === state.mediaFilter);
        arc.addEventListener('click', () => btn.click());
        arc.addEventListener('pointerenter', () => btn.classList.add('hover'));
        arc.addEventListener('pointerleave', () => btn.classList.remove('hover'));
        plot.append(arc);
        offset += share * 100;
      }
      btn.type = 'button';
      btn.dataset.type = type;
      btn.style.setProperty('--tone', 'var(--' + type + ')');
      btn.setAttribute('aria-pressed', String(state.mediaFilter === type));
      btn.title = t('筛选', 'Filter') + ' · ' + mediaLabels[type] + ' · ' + value.toLocaleString();
      btn.append(el('span', '', mediaLabels[type]), el('b', '', fmtCompact(value)), el('span', '', (share * 100).toFixed(1) + '%'));
      btn.addEventListener('click', () => {
        changeFilters({ ...state, mediaFilter:state.mediaFilter === type ? 'all' : type });
      });
      legend.append(btn);
      if (focus === type) btn.focus({ preventScroll:true });
    }
  }

  modes.forEach(btn => btn.addEventListener('click', () => {
    state.measure = btn.dataset.measure;
    renderInsights();
  }));

  function renderResults(length) {
    const query = state.query.trim();
    const count = Math.min(pageSize, Math.max(0, length - (state.page - 1) * pageSize));
    rail.classList.toggle('is-short', count <= 7);
    rail.classList.toggle('is-compact', count <= 4 || state.active === 'creators');
    const summary = [];
    if (state.multiOnly) summary.push(t('跨榜热帖', 'Multi-board'));
    if (state.mediaFilter !== 'all') summary.push(mediaLabels[state.mediaFilter]);
    if (state.sortBy !== 'default') summary.push(labels[state.sortBy] + (state.ascending ? ' ↑' : ' ↓'));
    results.parentElement.hidden = !(query || summary.length);
    summary.push(isZh ? `共 ${length} 条` : `${length} results`);
    results.textContent = summary.join(' · ');
    for (const tab of tabs) {
      const badge = tab.querySelector('span');
      badge.hidden = !query;
      badge.textContent = query ? boardRows({ ...state, active:tab.dataset.board, mediaFilter:'all', sortBy:'default', multiOnly:false }).length : '';
    }
    syncTabEdges();
  }

  function saveButton(row, key) {
    const kind = key === 'creators' ? 'creator' : key === 'articles' || row.mediaType === 'article' ? 'article' : 'post';
    return window.XPilotLibrary?.button({ url:row.url, title:row.title, author:row.handle || row.author, kind });
  }

  function renderMainTable() {
    if (!tableHead || !tableBody) return;
    const key = state.active;
    const meta = BOARD_META[key];
    panel.setAttribute('aria-labelledby', 'xb-tab-' + key);
    updateFilters();
    titleEl.textContent = isZh ? meta.zhTitle : meta.enTitle;
    noteEl.textContent = state.sortBy === 'default' ? t(meta.zhNote, meta.enNote) :
      labels[state.sortBy] + ' · ' + (state.ascending ? t('升序','Ascending') : t('降序','Descending'));
    const crossCounts = crossBoardMap(state.data);
    const rows = boardRows({ ...state, crossCounts });
    const visibleRows = paginate(rows);
    renderResults(rows.length);
    renderInsights();
    const metrics = columns[key].slice();
    if (state.sortBy !== 'default' && !metrics.includes(state.sortBy)) metrics.splice(0, 1, state.sortBy);
    const primary = state.sortBy === 'default' ? metrics[0] : state.sortBy;

    // Update telemetry bar with board median and peak
    // Keep the active filter and its reset available even with no matches.
    signalBar.hidden = key === 'creators' || !state.data;
    if (!signalBar.hidden) {
      const vals = rows.map(r => metricValue(r, primary)).filter(Number.isFinite).sort((a, b) => a - b);
      if (vals.length) {
        const med = (vals[Math.floor((vals.length - 1) / 2)] + vals[Math.floor(vals.length / 2)]) / 2;
        const peak = vals[vals.length - 1];
        const fmtPulse = (v) => primary === 'ratio' ? fmtRatio(v) : primary === 'bookmark' ? v.toFixed(2) + '%' : fmtCompact(v);
        pulseMeta.textContent = isZh
          ? `${labels[primary]} · 中位 ${fmtPulse(med)} · 最高 ${fmtPulse(peak)}`
          : `${labels[primary]} · Median ${fmtPulse(med)} · Peak ${fmtPulse(peak)}`;
      } else {
        pulseMeta.textContent = '';
      }
    }
    const sorted = state.sortBy !== 'default' || rows.every((row, i) => !i ||
      metricValue(rows[i - 1], primary) >= metricValue(row, primary));
    if (!sorted && key === 'views') {
      noteEl.textContent = t('近 24 小时 · 采集顺序', 'Last 24h · Snapshot order');
    }
    tableHead.parentElement.classList.toggle('is-small', key === 'small');
    const trHead = document.createElement('tr');
    function heading(label, cls) {
      const th = el('th', cls, label);
      th.scope = 'col';
      trHead.appendChild(th);
      return th;
    }
    heading(t('排名', '#'));
    heading(key === 'creators' ? t('博主与账号', 'Creator') : t('推文内容', 'Post & creator'));
    for (const metric of metrics) {
      const th = heading('', 'is-num');
      const selected = primary === metric && sorted;
      if (selected) th.setAttribute('aria-sort', state.ascending ? 'ascending' : 'descending');
      const btn = el('button', 'xb-sort', labels[metric]);
      btn.type = 'button';
      btn.dataset.sort = metric;
      const arrow = el('span', '', selected ? state.ascending ? '↑' : '↓' : '↕');
      arrow.setAttribute('aria-hidden','true');
      btn.append(arrow);
      btn.addEventListener('click', () => {
        changeFilters(sortFilters(state, metric, selected && !state.ascending));
        tableHead.querySelector('[data-sort="' + metric + '"]').focus({ preventScroll:true });
      });
      th.append(btn);
    }
    heading('', 'xb-action').append(el('span', 'sr-only', t('收藏', 'Save')));
    tableHead.replaceChildren(trHead);
    tableBody.textContent = '';
    if (!rows.length) {
      const tr = document.createElement('tr');
      const filtered = state.query.trim() || state.mediaFilter !== 'all' || state.multiOnly;
      const td = el('td', 'xb-empty', filtered
        ? t('本榜没有匹配结果，可以切换到其他榜单。', 'No matches here. Try another board.')
        : state.data ? t('暂无上榜内容。', 'No posts yet.')
          : state.failed ? t('加载失败，请刷新重试。', 'Loading failed. Retry with refresh.') : t('正在同步榜单…', 'Loading boards…'));
      td.colSpan = metrics.length + 3;
      tr.appendChild(td);
      tableBody.appendChild(tr);
      return;
    }

    const maxPrimary = Math.max(1, ...rows.map(r => metricValue(r, primary) || 0));

    visibleRows.forEach((row, idx) => {
      const tr = document.createElement('tr');
      const rank = (state.page - 1) * pageSize + idx + 1;
      const thRank = el('th', 'xb-rank');
      const badge = el('span', '', String(rank));
      badge.dataset.rank = rank;
      thRank.appendChild(badge);
      thRank.scope = 'row';
      tr.appendChild(thRank);

      const tdPost = el('td', 'xb-post-cell');
      const flex = el('div', 'xb-row-flex');
      const openInspect = () => {
        if (window.XPilotInspector?.open) {
          window.XPilotInspector.open({
            rows: visibleRows,
            index: idx,
            boardKey: key,
            data: state.data,
          });
        }
      };
      flex.appendChild(buildThumb(row, key, openInspect));

      const info = el('div', 'xb-post-info');
      const a = el('a', 'xb-post-link', row.title);
      a.title = row.title;
      a.href = safeXUrl(row.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      info.appendChild(a);

      const sub = el('div', 'xb-post-sub');
      const avatar = safeTwimg(row.avatar);
      if (key !== 'creators') {
        if (avatar) {
          const img = el('img', 'xb-byline-av');
          img.alt = '';
          img.loading = 'lazy';
          img.referrerPolicy = 'no-referrer';
          img.onerror = () => {
            const fallback = el('i', 'xb-byline-av is-init', authorInitial(row));
            fallback.setAttribute('aria-hidden', 'true');
            img.replaceWith(fallback);
          };
          img.src = avatar;
          sub.appendChild(img);
        } else if (row.handle || row.author) {
          const fallback = el('i', 'xb-byline-av is-init', authorInitial(row));
          fallback.setAttribute('aria-hidden', 'true');
          sub.appendChild(fallback);
        }
      }
      const who = row.handle || row.author || '';
      if (who) sub.appendChild(el('span', '', who));
      if (row.createdAt) sub.appendChild(el('span', 'xb-post-time', fmtRelativeTime(row.createdAt)));
      const cc = crossCounts.get(boardIdentity(row)) || 0;
      if (cc >= 2) sub.appendChild(el('span', 'xb-cross-pill', isZh ? `跨 ${cc} 榜` : `${cc} boards`));
      if (row.search) sub.appendChild(el('span', '', isZh ? 'X 搜索直达' : 'X search'));
      const peek = el('button', 'xb-peek', t('速览', 'Peek'));
      peek.type = 'button';
      peek.setAttribute('aria-label', t('速览原帖与数据拆解 · ', 'Inspect post & metrics · ') + row.title.slice(0, 40));
      peek.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openInspect();
      });
      sub.append(peek);
      const status = row.url.match(/\/status\/(\d{1,22})(?:[/?#]|$)/);
      if (status && key !== 'creators') {
        const write = el('a', 'xb-draft', t('写草稿','Draft'));
        write.href = (isZh ? '' : '/en') + '/studio/#write?post=' + status[1];
        write.setAttribute('aria-label', t('参考本帖写草稿','Draft from this post'));
        write.addEventListener('click', () => {
          // Pass the displayed reference even if the live board rotates during navigation.
          try { sessionStorage.setItem('xp_studio_ref', JSON.stringify({title:row.title, url:a.href, handle:who})); } catch {}
        });
        sub.append(write);
      }
      if (sub.childNodes.length) info.appendChild(sub);

      flex.appendChild(info);
      tdPost.appendChild(flex);
      tr.appendChild(tdPost);

      for (const metric of metrics) {
        const value = metricValue(row, metric);
        const text = !Number.isFinite(value) ? '—'
          : metric === 'ratio' ? fmtRatio(value)
          : metric === 'bookmark' ? value.toFixed(2) + '%'
          : metric === 'growth' ? '+' + fmtCompact(value)
          : fmtCompact(value);
        const td = metric === primary && Number.isFinite(value)
          ? buildMeterCell(text, value / maxPrimary * 100, labels[metric])
          : el('td', 'is-num', text);
        td.dataset.label = labels[metric];
        if (Number.isFinite(value) && metric !== 'bookmark') td.title = value.toLocaleString() + (metric === 'ratio' ? '×' : '');
        tr.append(td);
      }
      const action = el('td', 'xb-action');
      const save = saveButton(row, key);
      if (save) action.append(save);
      tr.append(action);
      tableBody.appendChild(tr);
    });
  }

  function renderCreatorsRail() {
    if (!creatorsAside || !state.data?.lists?.creators) return;
    const rows = state.data.lists.creators.slice(0, 6);
    if (!rows.length) return;
    creatorsAside.textContent = '';
    rows.forEach((row, idx) => {
      const li = document.createElement('li');
      const a = el('a', 'xb-creator-row');
      a.href = safeXUrl(row.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const rank = el('span', 'xb-creator-rank', String(idx + 1));
      rank.dataset.rank = idx + 1;
      a.appendChild(rank);

      const av = el('span', 'xb-creator-av');
      const avUrl = safeTwimg(row.avatar);
      const initial = [...(row.title.replace(/^@/, '') || 'X')][0] || 'X';
      const initSpan = el('span', '', initial);
      av.appendChild(initSpan);
      if (avUrl) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        const show = () => {
          img.classList.add('is-loaded');
          initSpan.hidden = true;
        };
        img.onload = show;
        img.onerror = () => {
          img.remove();
          initSpan.hidden = false;
        };
        img.src = avUrl;
        if (img.complete && img.naturalWidth > 0) show();
        av.appendChild(img);
      }
      a.appendChild(av);

      const info = el('span', 'xb-creator-info');
      info.appendChild(el('span', 'xb-creator-name', row.title));
      if (row.author) info.appendChild(el('span', 'xb-creator-handle', row.author));
      a.appendChild(info);
      a.appendChild(el('span', 'xb-creator-gain', fmtMetric('creators', row.metric)));
      li.appendChild(a);
      const save = saveButton(row, 'creators');
      if (save) li.append(save);
      creatorsAside.appendChild(li);
    });
  }

  const regionNames = {
    cn: t('中文原创', 'Chinese Original'),
    trans: t('海外精译', 'Translated'),
    gl: t('全球长文', 'Global Essay'),
  };

  function buildArticleCoverPh(row) {
    const ph = el('div', 'xb-art-cover-ph');
    const meta = el('span', 'xb-art-ph-meta');
    meta.appendChild(el('b', '', regionNames[row.region] || t('X 深度长文', 'X Longform')));
    if (row.createdAt) {
      const dt = fmtShortDate(row.createdAt);
      if (dt) meta.appendChild(el('i', '', dt));
    }
    ph.append(
      meta,
      el('span', 'xb-art-ph-quote', (row.title || '').slice(0, 64)),
      el('span', 'xb-art-ph-foot', row.handle || row.author || 'X Article')
    );
    return ph;
  }

  function renderArticlesGallery() {
    if (!artGrid || !state.data?.lists?.articles) return;
    let items = state.data.lists.articles.slice();
    if (state.artRegion !== 'all') {
      items = items.filter(a => (a.region || 'cn') === state.artRegion);
    }
    const q = state.artQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(a => [a.title, a.originalTitle, a.author, a.handle, a.excerpt, a.originalExcerpt]
        .join(' ').toLowerCase().includes(q));
    }
    if (artCount) {
      artCount.textContent = isZh ? `${items.length} 篇` : `${items.length} articles`;
    }

    const visible = state.artExpanded ? items : items.slice(0, 6);
    artGrid.textContent = '';
    if (!visible.length) {
      artGrid.appendChild(el('div', 'xb-empty', isZh ? '没有匹配的热门文章，换个关键词试试。' : 'No matching articles.'));
    } else {
      visible.forEach((row, idx) => {
        const rank = idx + 1;
        const card = el('a', 'xb-art-card');
        card.href = safeXUrl(row.url);
        card.target = '_blank';
        card.rel = 'noopener noreferrer';

        const cover = el('div', 'xb-art-cover');
        const covUrl = safeTwimg(row.thumb);
        if (covUrl) {
          const img = document.createElement('img');
          img.src = covUrl;
          img.alt = row.title;
          img.loading = 'lazy';
          img.referrerPolicy = 'no-referrer';
          img.onerror = () => {
            img.remove();
            cover.prepend(buildArticleCoverPh(row));
          };
          cover.appendChild(img);
        } else {
          cover.appendChild(buildArticleCoverPh(row));
        }

        const badge = el('span', 'xb-art-rank', String(rank));
        badge.dataset.rank = rank;
        cover.appendChild(badge);

        const body = el('div', 'xb-art-body');
        body.appendChild(el('h3', '', row.title));
        if (row.excerpt) body.appendChild(el('p', 'xb-art-excerpt', row.excerpt));

        const authorRow = el('div', 'xb-art-author');
        const who = el('span', 'xb-art-who');
        const av = el('span', 'xb-art-av');
        const avUrl = safeTwimg(row.avatar);
        const initial = [...(row.author || 'X')][0] || 'X';
        if (avUrl) {
          const img = document.createElement('img');
          img.src = avUrl;
          img.alt = '';
          img.loading = 'lazy';
          img.referrerPolicy = 'no-referrer';
          img.onerror = () => { av.textContent = initial; };
          av.appendChild(img);
        } else {
          av.textContent = initial;
        }
        who.append(av, el('span', '', row.author || row.handle || ''));
        authorRow.appendChild(who);
        if (row.createdAt) authorRow.appendChild(el('span', 'xb-art-date', fmtShortDate(row.createdAt)));
        body.appendChild(authorRow);

        const metrics = el('div', 'xb-art-metrics');
        const left = el('span', 'xb-art-metrics-left');
        if (Number(row.views) > 0) {
          left.appendChild(el('span', '', fmtCompact(row.views) + (isZh ? ' 曝光' : ' views')));
        }
        left.appendChild(el('strong', '', fmtMetric('articles', row.bookmarks ?? row.metric)));
        metrics.append(left, el('span', '', '↗'));
        body.appendChild(metrics);

        card.append(cover, body);
        const article = el('article','xb-article');
        article.append(card);
        const artPeek = el('button', 'xb-art-peek', t('速览', 'Peek'));
        artPeek.type = 'button';
        artPeek.setAttribute('aria-label', t('速览长文摘要与数据 · ', 'Inspect article & metrics · ') + row.title.slice(0, 40));
        artPeek.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (window.XPilotInspector?.open) {
            window.XPilotInspector.open({
              rows: items,
              index: idx,
              boardKey: 'articles',
              data: state.data,
            });
          }
        });
        article.append(artPeek);
        const save = saveButton(row, 'articles');
        if (save) article.append(save);
        artGrid.appendChild(article);
      });
    }

    if (artMoreBtn) {
      const hasMore = items.length > 6;
      artMoreBtn.hidden = !hasMore;
      artMoreBtn.textContent = state.artExpanded
        ? (isZh ? '收起文章列表' : 'Show fewer articles')
        : (isZh ? `展开全部 ${items.length} 篇热门文章` : `Show all ${items.length} articles`);
    }
  }

  function renderMiniBoards() {
    if (!state.data?.lists) return;
    const map = [
      ['xb-mini-small', 'small', 4],
      ['xb-mini-rising', 'rising', 4],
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
        if (row.handle || row.author) subParts.push(row.handle || row.author);
        if (key === 'small' && row.followers) subParts.push((isZh ? '粉丝 ' : '') + fmtCompact(parseCount(row.followers)) + (isZh ? '' : ' followers'));
        if (subParts.length) left.appendChild(el('span', 'xb-mini-meta', subParts.join(' · ')));
        const valText = key === 'small' ? fmtRatio(rowRatioNum(row)) : fmtMetric(key, row.metric);
        const val = el('span', 'xb-mini-val', valText);
        a.append(left, val);
        li.appendChild(a);
        ul.appendChild(li);
      });
    }
  }

  // Reveal overflow controls only on the side with more tabs.
  const tabList = hub.querySelector('.xb-tablist');
  const prev = document.getElementById('xb-prev');
  const next = document.getElementById('xb-next');
  function syncTabEdges() {
    prev.hidden = tabList.scrollLeft <= 1;
    next.hidden = tabList.scrollLeft + tabList.clientWidth >= tabList.scrollWidth - 1;
  }
  function scrollTabs(direction) {
    const distance = Math.max(100, tabList.clientWidth - 100);
    tabList.scrollBy({ left:direction * distance, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  prev.addEventListener('click', () => scrollTabs(-1));
  next.addEventListener('click', () => scrollTabs(1));
  tabList.addEventListener('scroll', syncTabEdges, { passive:true });
  window.addEventListener('resize', syncTabEdges);
  syncTabEdges();

  function selectBoard(key, { scrollToHub = false } = {}) {
    if (!Object.hasOwn(BOARD_META, key)) return;
    if (key !== state.active || scrollToHub) {
      Object.assign(state, initialFilters, { query: scrollToHub ? '' : state.query });
      searchInput.value = state.query;
    }
    state.active = key;
    if (fullBoard) fullBoard.href = (isZh ? '' : '/en') + '/boards/' + key + '/';
    tabs.forEach((tab) => {
      const active = tab.dataset.board === key;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) {
        if (scrollToHub) tab.focus({ preventScroll:true });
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

  function bindTabs(group, select) {
    group.forEach((tab, idx) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        const keys = {
          ArrowRight: (idx + 1) % group.length,
          ArrowLeft: (idx + group.length - 1) % group.length,
          Home: 0,
          End: group.length - 1,
        };
        if (!Object.hasOwn(keys, e.key)) return;
        e.preventDefault();
        const next = group[keys[e.key]];
        next.focus();
        select(next);
      });
    });
  }

  bindTabs(tabs, tab => selectBoard(tab.dataset.board));

  mediaBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      changeFilters({ ...state, mediaFilter:btn.dataset.mediaFilter });
    });
  });

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      changeFilters(sortFilters(state, btn.dataset.sortBy));
    });
  });

  bindTabs(artTabs, tab => {
    state.artRegion = tab.dataset.artRegion;
    state.artExpanded = false;
    artTabs.forEach(t => {
      t.setAttribute('aria-selected', String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
    });
    artGrid.setAttribute('aria-labelledby', tab.id);
    renderArticlesGallery();
  });
  if (artSearch) {
    artSearch.addEventListener('input', () => {
      state.artQuery = artSearch.value;
      renderArticlesGallery();
    });
  }
  if (artMoreBtn) {
    artMoreBtn.addEventListener('click', () => {
      state.artExpanded = !state.artExpanded;
      renderArticlesGallery();
      if (!state.artExpanded) document.getElementById('articles-gallery').scrollIntoView({ block: 'start' });
    });
  }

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
      state.page = 1;
      renderMainTable();
    });
  }

  function paint(data) {
    if (!isZh && seedTopics && data !== seed) {
      for (const [boardKey, list] of Object.entries(data.lists)) {
        for (const row of list) {
          const path = new URL(row.url).pathname;
          if (Object.hasOwn(seedTopics, path) && !row.originalTitle) {
            row.originalTitle = row.title;
            row.originalExcerpt = row.excerpt;
            row.title = seedTopics[path];
            delete row.excerpt;
          } else if (!row.originalTitle && boardKey !== 'creators' && /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(row.title || '')) {
            row.originalTitle = row.title;
            row.originalExcerpt = row.excerpt;
            const who = row.handle || row.author || '';
            const kind = { video: 'Video', photo: 'Photo', article: 'Article', text: 'Post' }[row.mediaType] || 'Post';
            row.titleIsFallback = true;
            row.title = kind + (who ? ' by ' + who : '');
            delete row.excerpt;
          }
        }
      }
    }
    state.data = data;
    window.__xpBoardsData = data;
    window.dispatchEvent(new Event('xp-boards-ready'));
    renderMainTable();
    renderCreatorsRail();
    renderArticlesGallery();
    renderMiniBoards();
  }

  const exportCsvBtn = document.getElementById('xb-export-csv');
  if (exportCsvBtn) {
    exportCsvBtn.hidden = false;
    exportCsvBtn.addEventListener('click', () => {
      const rows = boardRows({ ...state, crossCounts: crossBoardMap(state.data) });
      if (!rows.length) return;
      const csvCell = (val) => {
        const str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
        const safe = /^[=+\-@]/.test(str) ? "'" + str : str;
        return /[",]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
      };
      const header = ['Rank', 'Board', 'Author', 'Title', 'ViewsPerHour', 'TotalViews', 'Bookmarks', 'SaveRate', 'Followers', 'URL'];
      const lines = [header.join(',')];
      rows.forEach((r, idx) => {
        const rate = metricValue(r, 'bookmark');
        lines.push([
          idx + 1,
          state.active,
          csvCell(r.handle || r.author || ''),
          csvCell(r.title || ''),
          Number.isFinite(Number(r.viewsPerHour)) ? Math.round(Number(r.viewsPerHour)) : '',
          Number.isFinite(Number(r.views)) ? Math.round(Number(r.views)) : '',
          Number.isFinite(Number(r.bookmarks)) ? Math.round(Number(r.bookmarks)) : '',
          Number.isFinite(rate) ? rate.toFixed(2) + '%' : '',
          Number.isFinite(parseCount(r.followers)) ? Math.round(parseCount(r.followers)) : '',
          csvCell(safeXUrl(r.url)),
        ].join(','));
      });
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const dl = document.createElement('a');
      dl.href = URL.createObjectURL(blob);
      dl.download = `xpilot-${state.active}-${new Date().toISOString().slice(0, 10)}.csv`;
      dl.click();
      setTimeout(() => URL.revokeObjectURL(dl.href), 1500);
    });
  }

  function stamp(source) {
    const ms = state.data?.at;
    const partial = state.data === seed && location.protocol !== 'file:';
    const label = !ms ? t('刷新失败', 'Sync failed')
      : source === 'live' ? formatStamp(ms)
      : (partial ? t('部分数据', 'Preview') : source === 'cached' ? t('上次同步', 'Cached') : t('快照', 'Snapshot')) + ' · ' + formatStamp(ms, false);
    stampEl.textContent = label;
    stampEl.classList.toggle('is-offline', source !== 'live' || Date.now() - ms > 3600 * 1000);
    stampEl.title = ms ? new Date(ms).toLocaleString() + ' · ' + t('数据采集时间（本地时区）', 'Data collection time (local)') : label;
  }

  const seed = state.data;
  async function fetchLiveBoards(refresh = false) {
    if (state.loading) return;
    state.loading = true;
    refreshBtn.disabled = true;
    if (!state.data) stampEl.textContent = t('正在刷新…', 'Refreshing…');
    try {
      const { data, source } = await window.XPilotSource.load({
        apiUrl:API_URL, snapshotUrl:SNAPSHOT_URL, current:state.data,
        refresh:refresh && state.data !== seed,
        onSnapshot(snapshot) { paint(snapshot); stamp('snapshot'); },
      });
      state.failed = !data;
      if (data && data !== state.data) paint(data);
      stamp(source);
      if (!data) {
        const message = t('榜单加载失败，请刷新重试。', 'Could not load boards. Try refreshing.');
        document.querySelectorAll('.xb-empty').forEach(node => { node.textContent = message; });
        artMoreBtn.hidden = true;
      }
    } finally {
      state.loading = false;
      refreshBtn.disabled = false;
    }
  }

  refreshBtn.addEventListener('click', () => fetchLiveBoards(true));
  if (seed) { paint(seed); stamp('snapshot'); }
  if (!seed || location.protocol !== 'file:') fetchLiveBoards();

  // Chrome extensions install on desktop. Give phone visitors a portable store link.
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    const copy = document.getElementById('xb-copy-install');
    const hint = document.getElementById('xb-install-hint');
    const link = document.querySelector('a.xb-banner-cta');
    copy.hidden = false;
    link.hidden = true;
    copy.addEventListener('click', async () => {
      hint.hidden = false;
      try {
        await navigator.clipboard.writeText(link.href);
        hint.textContent = t('已复制，请在电脑的 Chrome 中打开链接安装。', 'Copied. Open in Chrome on your computer to install.');
      } catch {
        hint.textContent = t('复制此链接，在电脑的 Chrome 中打开。', 'Copy this link and open it in Chrome on your computer.');
        const field = el('input');
        field.readOnly = true;
        field.value = link.href;
        field.setAttribute('aria-label', t('安装链接', 'Install link'));
        hint.append(field);
        field.focus();
        field.select();
      }
    });
  }

  // Keep the sticky navigation aligned with the section in view.
  const sections = [...document.querySelectorAll('#nav a[href^="#"]')].map(link =>
    [link, document.querySelector(link.hash)]).filter(([,section]) => section && section.id !== 'visibility');
  const banner = document.querySelector('.xb-banner');
  const header = document.getElementById('site-header');
  let activeSection;
  function updateLocation() {
    header.classList.toggle('past-hero', banner.getBoundingClientRect().bottom < header.offsetHeight);
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atEnd ? sections.at(-1) : sections.filter(([,section]) => section.getBoundingClientRect().top <= 130).at(-1) || sections[0];
    if (current === activeSection) return;
    activeSection = current;
    for (const item of sections) {
      if (item === current) item[0].setAttribute('aria-current', 'location');
      else item[0].removeAttribute('aria-current');
    }
  }
  updateLocation();
  window.addEventListener('scroll', updateLocation, { passive:true });
  window.addEventListener('resize', updateLocation);
})();
