'use strict';
(() => {
  const pageSize = 10;
  const initialFilters = { page: 1, query: '', mediaFilter: 'all', sortBy: 'default' };

  // Share page size with the static renderer and expose ranking logic to node:test.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pageSize, initialFilters, boardRows, pageRange };
    return;
  }

  const hub = document.getElementById('boards');
  if (!hub) return;

  const API_URL = 'https://api.xpilot.one/boards';
  const SNAPSHOT_URL = '/data/boards.json';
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
    small: {
      zhTitle: '低粉爆款榜',
      enTitle: 'Small-Account Breakouts',
      zhNote: '万粉以内 · 单帖破 2 万曝光 · 附破圈倍数与收藏率',
      enNote: 'Under 10K followers · 20K+ views · Breakout ratio & save rate',
      zhCol: '曝光倍数',
      enCol: 'Ratio',
    },
    rising: {
      zhTitle: '6h 上升最快',
      enTitle: 'Rising 6h',
      zhNote: '近 6–8 小时新帖 · 按每小时曝光增速排序',
      enNote: 'Fresh posts (last 6–8h) · Ranked by views per hour',
      zhCol: '每小时曝光',
      enCol: 'Views / hr',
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
    if (key === 'speed' || key === 'rising') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? '/时' : '/h');
    if (key === 'creators') return '+' + (Number.isFinite(num) ? Math.round(num).toLocaleString('en-US') : String(raw).replace(/^\+/, ''));
    if (key === 'articles') return (Number.isFinite(num) ? fmtCompact(num) : raw) + (isZh ? ' 收藏' : ' saves');
    return Number.isFinite(num) ? fmtCompact(num) : String(raw || '');
  }

  function rowViewsNum(row) {
    if (Number.isFinite(Number(row.views)) && Number(row.views) > 0) return Number(row.views);
    return parseCount(row.metric);
  }

  function rowRatioNum(row) {
    const v = rowViewsNum(row);
    const f = parseCount(row.followers);
    if (!Number.isFinite(v) || !Number.isFinite(f) || f <= 0) return 0;
    return v / f;
  }

  function rowBookmarkRateNum(row) {
    const m = String(row.bookmarkRate || '').match(/^([\d.]+)%$/);
    if (m) return Number(m[1]);
    if (row.views > 0 && row.bookmarks > 0) return (row.bookmarks / row.views) * 100;
    return 0;
  }

  function fmtRatio(r) {
    if (!r || !Number.isFinite(r)) return '—';
    return (r >= 100 ? r.toFixed(0) : r.toFixed(1)) + '×';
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

  function safeTwimg(raw) {
    try {
      const u = new URL(String(raw || ''));
      if (u.origin === 'https://pbs.twimg.com') return u.href;
    } catch {}
    return '';
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildThumb(row, key) {
    const isCreator = key === 'creators';
    const wrap = el('span', 'xb-thumb' + (isCreator ? ' is-avatar' : ''));
    const imgSrc = isCreator ? safeTwimg(row.avatar) : (safeTwimg(row.thumb) || safeTwimg(row.avatar));
    const fallbackText = isCreator
      ? ([...(row.title || 'X')][0] || 'X')
      : row.mediaType === 'video' ? '▶' : row.mediaType === 'article' ? (isZh ? '长文' : 'Art') : (isZh ? '推文' : 'X');
    if (imgSrc) {
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => {
        wrap.textContent = '';
        wrap.appendChild(el('span', 'xb-thumb-ph', fallbackText));
      };
      wrap.appendChild(img);
    } else {
      wrap.appendChild(el('span', 'xb-thumb-ph', fallbackText));
    }
    if (!isCreator && row.mediaType === 'video') {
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
    fill.style.width = `${Math.max(8, Math.min(100, Math.round(pct)))}%`;
    meter.appendChild(fill);
    box.appendChild(meter);
    td.appendChild(box);
    return td;
  }

  const state = {
    active: 'speed',
    ...initialFilters,
    artRegion: 'all',
    artQuery: '',
    artExpanded: false,
    data: null,
    loading: false,
  };

  const seedNode = document.getElementById('xb-seed-data');
  if (seedNode && seedNode.textContent) {
    try {
      const parsed = JSON.parse(seedNode.textContent);
      if (parsed && parsed.lists) state.data = parsed;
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
  const pages = document.getElementById('xb-pages');
  const filterMenu = document.getElementById('xb-filter-menu');
  const filterCount = document.getElementById('xb-filter-count');

  function updateFilters() {
    const list = state.data?.lists?.[state.active] || [];
    filterMenu.hidden = state.active === 'creators';
    mediaBtns[0].parentElement.hidden = state.active === 'articles';
    mediaBtns.forEach(btn => {
      const type = btn.dataset.mediaFilter;
      btn.setAttribute('aria-pressed', String(type === state.mediaFilter));
      btn.hidden = type !== 'all' && !list.some(row => (row.mediaType || 'text') === type);
    });
    sortBtns.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.sortBy === state.sortBy)));
    const count = Number(state.mediaFilter !== 'all') + Number(state.sortBy !== 'default');
    filterCount.hidden = !count;
    filterCount.textContent = String(count);
  }

  function changeFilters({ mediaFilter = 'all', sortBy = 'default' } = {}) {
    state.mediaFilter = mediaFilter;
    state.sortBy = sortBy;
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

  function boardRows({ data, active, query, mediaFilter, sortBy }) {
    let rows = (data?.lists?.[active] || []).slice();
    const q = query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(r => `${r.title || ''} ${r.author || ''} ${r.handle || ''}`.toLowerCase().includes(q));
    }
    if (mediaFilter !== 'all' && active !== 'creators') {
      rows = rows.filter(r => (r.mediaType || 'text') === mediaFilter);
    }
    if (sortBy === 'views') {
      rows.sort((a, b) => (rowViewsNum(b) || 0) - (rowViewsNum(a) || 0));
    } else if (sortBy === 'ratio') {
      rows.sort((a, b) => rowRatioNum(b) - rowRatioNum(a));
    } else if (sortBy === 'bookmark') {
      rows.sort((a, b) => rowBookmarkRateNum(b) - rowBookmarkRateNum(a));
    }
    return rows;
  }

  function renderMainTable() {
    if (!tableHead || !tableBody) return;
    const key = state.active;
    const meta = BOARD_META[key] || BOARD_META.speed;
    panel.setAttribute('aria-labelledby', 'xb-tab-' + key);
    updateFilters();
    if (titleEl) titleEl.textContent = isZh ? meta.zhTitle : meta.enTitle;
    if (noteEl) noteEl.textContent = isZh ? meta.zhNote : meta.enNote;
    if (stampEl && state.data?.at) stampEl.textContent = formatStamp(state.data.at);

    const isSmall = key === 'small';
    tableHead.parentElement.classList.toggle('is-small', isSmall);
    const isRichMetrics = key === 'speed' || key === 'views' || key === 'rising' || key === 'overseas';
    const isVelocityPrimary = key === 'speed' || key === 'rising';
    tableHead.textContent = '';
    const trHead = document.createElement('tr');
    const cols = isSmall
      ? [
        [isZh ? '排名' : '#', ''],
        [isZh ? '推文内容' : 'Post & creator', ''],
        [isZh ? '粉丝' : 'Followers', 'is-num'],
        [isZh ? '曝光' : 'Views', 'is-num'],
        [isZh ? '曝光倍数' : 'Ratio', 'is-num'],
        [isZh ? '每小时曝光' : 'Views / h', 'is-num'],
        [isZh ? '收藏率' : 'Save rate', 'is-num'],
      ]
      : isRichMetrics
        ? [
          [isZh ? '排名' : '#', ''],
          [isZh ? '推文内容' : 'Post & creator', ''],
          [isZh ? meta.zhCol : meta.enCol, 'is-num'],
          [isZh ? (isVelocityPrimary ? '总曝光' : '增速 / 时') : (isVelocityPrimary ? 'Total views' : 'Views / h'), 'is-num'],
          [isZh ? '收藏率' : 'Save rate', 'is-num'],
        ]
        : [
          [isZh ? '排名' : '#', ''],
          [key === 'creators' ? (isZh ? '博主与账号' : 'Creator') : (isZh ? '原帖与话题' : 'Post / Topic'), ''],
          [isZh ? meta.zhCol : meta.enCol, 'is-num'],
          [isZh ? '操作' : 'Action', 'is-num'],
        ];

    const sortColumn = {
      default: isSmall ? -1 : 2,
      views: isSmall || isVelocityPrimary ? 3 : isRichMetrics ? 2 : -1,
      ratio: isSmall ? 4 : -1,
      bookmark: isSmall ? 6 : isRichMetrics ? 4 : -1,
    }[state.sortBy];
    cols.forEach(([label, cls], index) => {
      const th = el('th', cls, label);
      th.scope = 'col';
      if (index === sortColumn) th.setAttribute('aria-sort', 'descending');
      trHead.appendChild(th);
    });
    tableHead.appendChild(trHead);

    const rows = boardRows(state);
    tableBody.textContent = '';
    const visibleRows = paginate(rows);
    if (!rows.length) {
      const tr = document.createElement('tr');
      const filtered = state.query.trim() || state.mediaFilter !== 'all';
      const td = el('td', 'xb-empty', filtered
        ? (isZh ? '没有符合条件的内容。' : 'No matching posts.')
        : state.data
          ? (isZh ? '暂无上榜内容。' : 'No posts on this board yet.')
          : (isZh ? '正在同步实时榜单数据…' : 'Loading live X board rankings…'));
      if (filtered) {
        const clear = el('button', '', isZh ? '清除筛选' : 'Clear filters');
        clear.type = 'button';
        clear.addEventListener('click', () => {
          state.query = searchInput.value = '';
          changeFilters();
          searchInput.focus();
        });
        td.appendChild(clear);
      }
      td.colSpan = cols.length;
      tr.appendChild(td);
      tableBody.appendChild(tr);
      return;
    }

    const maxPrimary = Math.max(1, ...rows.map(r => isSmall ? rowRatioNum(r) : (parseCount(r.metric) || 0)));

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
      flex.appendChild(buildThumb(row, key));

      const info = el('div', 'xb-post-info');
      const a = el('a', 'xb-post-link', row.title);
      a.href = safeXUrl(row.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      info.appendChild(a);

      const sub = el('div', 'xb-post-sub');
      const avatar = safeTwimg(row.avatar);
      if (key !== 'creators' && row.thumb && avatar) {
        const img = el('img', 'xb-byline-av');
        img.alt = '';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => img.remove();
        img.src = avatar;
        sub.appendChild(img);
      }
      const who = row.handle || row.author || '';
      if (who) sub.appendChild(el('span', '', who));
      if (row.createdAt) sub.appendChild(el('span', '', fmtRelativeTime(row.createdAt)));
      if (row.search) sub.appendChild(el('span', '', isZh ? 'X 搜索直达' : 'X search'));
      if (sub.childNodes.length) info.appendChild(sub);

      flex.appendChild(info);
      tdPost.appendChild(flex);
      tr.appendChild(tdPost);

      if (isSmall) {
        const folNum = parseCount(row.followers);
        const tdFol = el('td', 'is-num', Number.isFinite(folNum) ? fmtCompact(folNum) : (row.followers || '—'));
        tdFol.dataset.label = isZh ? '粉丝' : 'Followers';

        const vNum = rowViewsNum(row);
        const tdViews = el('td', 'is-num', Number.isFinite(vNum) ? fmtCompact(vNum) : fmtMetric('small', row.metric));
        tdViews.dataset.label = isZh ? '曝光' : 'Views';

        const ratio = rowRatioNum(row);
        const tdRatio = buildMeterCell(fmtRatio(ratio), (ratio / maxPrimary) * 100, isZh ? '曝光倍数' : 'Ratio');

        const vph = Number(row.viewsPerHour) || 0;
        const tdVph = el('td', 'is-num', vph > 0 ? '+' + fmtCompact(vph) : '—');
        tdVph.dataset.label = isZh ? '每小时曝光' : 'Views / h';

        const tdBr = el('td', 'is-num', row.bookmarkRate || '—');
        tdBr.dataset.label = isZh ? '收藏率' : 'Save rate';

        tr.append(tdFol, tdViews, tdRatio, tdVph, tdBr);
      } else if (isRichMetrics) {
        const valNum = parseCount(row.metric) || 0;
        const tdPrimary = buildMeterCell(valNum ? fmtCompact(valNum) : '—', (valNum / maxPrimary) * 100, isZh ? meta.zhCol : meta.enCol);
        const secVal = isVelocityPrimary
          ? (Number(row.views) > 0 ? fmtCompact(row.views) : '—')
          : (Number(row.viewsPerHour) > 0 ? '+' + fmtCompact(row.viewsPerHour) : '—');
        const tdSec = el('td', 'is-num', secVal);
        tdSec.dataset.label = isZh ? (isVelocityPrimary ? '总曝光' : '增速 / 时') : (isVelocityPrimary ? 'Total views' : 'Views / h');

        const tdBr = el('td', 'is-num', row.bookmarkRate || '—');
        tdBr.dataset.label = isZh ? '收藏率' : 'Save rate';
        tr.append(tdPrimary, tdSec, tdBr);
      } else {
        const valNum = parseCount(row.metric) || 0;
        const display = key === 'articles' && valNum ? fmtCompact(valNum) : fmtMetric(key, row.metric);
        const tdPrimary = buildMeterCell(display, (valNum / maxPrimary) * 100, isZh ? meta.zhCol : meta.enCol);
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
        tr.append(tdPrimary, tdAct);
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
      const rank = el('span', 'xb-creator-rank', String(idx + 1));
      rank.dataset.rank = idx + 1;
      a.appendChild(rank);

      const av = el('span', 'xb-creator-av');
      const avUrl = safeTwimg(row.avatar);
      const initial = [...(row.title || 'X')][0] || 'X';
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
      a.appendChild(av);

      const info = el('span', 'xb-creator-info');
      info.appendChild(el('span', 'xb-creator-name', row.title));
      if (row.author) info.appendChild(el('span', 'xb-creator-handle', row.author));
      a.appendChild(info);
      a.appendChild(el('span', 'xb-creator-gain', fmtMetric('creators', row.metric)));
      li.appendChild(a);
      creatorsAside.appendChild(li);
    });
  }

  function renderArticlesGallery() {
    if (!artGrid || !state.data?.lists?.articles) return;
    let items = state.data.lists.articles.slice();
    if (state.artRegion !== 'all') {
      items = items.filter(a => (a.region || 'cn') === state.artRegion);
    }
    const q = state.artQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(a => `${a.title || ''} ${a.author || ''} ${a.handle || ''} ${a.excerpt || ''}`.toLowerCase().includes(q));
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
            const ph = el('div', 'xb-art-cover-ph');
            ph.appendChild(el('span', '', row.title.slice(0, 32)));
            cover.prepend(ph);
          };
          cover.appendChild(img);
        } else {
          const ph = el('div', 'xb-art-cover-ph');
          ph.appendChild(el('span', '', row.title.slice(0, 32)));
          cover.appendChild(ph);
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
        left.appendChild(el('strong', '', fmtMetric('articles', row.metric)));
        metrics.append(left, el('span', '', '↗'));
        body.appendChild(metrics);

        card.append(cover, body);
        artGrid.appendChild(card);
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
      Object.assign(state, initialFilters);
      searchInput.value = '';
    }
    state.active = key;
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
      changeFilters({ mediaFilter:btn.dataset.mediaFilter, sortBy:state.sortBy });
    });
  });

  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      changeFilters({ mediaFilter:state.mediaFilter, sortBy:btn.dataset.sortBy });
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
      if (!payload) throw new Error('No board data');
      state.data = payload;
      stampEl.classList.remove('is-offline');
      renderMainTable();
      renderCreatorsRail();
      renderArticlesGallery();
      renderMiniBoards();
    } catch {
      stampEl.classList.add('is-offline');
      stampEl.textContent = state.data?.at ? formatStamp(state.data.at) : (isZh ? '刷新失败' : 'Sync failed');
      if (!state.data) {
        const message = isZh ? '榜单加载失败，请刷新重试。' : 'Could not load boards. Please try refreshing.';
        hub.querySelectorAll('.xb-empty').forEach(node => { node.textContent = message; });
        document.querySelectorAll('.xb-articles .xb-empty,.xb-overview .xb-empty').forEach(node => { node.textContent = message; });
        artMoreBtn.hidden = true;
      }
    } finally {
      state.loading = false;
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  if (refreshBtn) refreshBtn.addEventListener('click', () => { fetchLiveBoards(); });

  if (state.data) {
    renderMainTable();
    renderCreatorsRail();
    renderArticlesGallery();
    renderMiniBoards();
  }
  // Local previews embed a full snapshot. Avoid a network request until refresh.
  if (!state.data || location.protocol !== 'file:') fetchLiveBoards();

  // Keep the sticky navigation aligned with the section in view.
  const sections = [...document.querySelectorAll('#nav a[href^="#"]')].map(link =>
    [link, document.querySelector(link.hash)]).filter(([,section]) => section && section.id !== 'visibility');
  let activeSection;
  function updateLocation() {
    const current = sections.filter(([,section]) => section.getBoundingClientRect().top <= 130).at(-1) || sections[0];
    if (current === activeSection) return;
    activeSection = current;
    for (const item of sections) {
      if (item === current) item[0].setAttribute('aria-current', 'location');
      else item[0].removeAttribute('aria-current');
    }
  }
  updateLocation();
  window.addEventListener('scroll', updateLocation, { passive:true });
})();
