'use strict';

/*
 * Creator Top Posts Finder & Live Cross-Board Matcher (/creator-lookup.js)
 * Runs 100% locally in the browser; exports pure helpers for Node unit tests.
 */
(function (root) {
  const BOARD_KEYS = ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators'];
  const BOARD_LABELS = {
    speed: ['24h 飙升榜', 'Trending 24h'],
    views: ['24h 曝光榜', 'Most viewed 24h'],
    small: ['低粉爆款榜', 'Breakouts'],
    rising: ['短时上升榜', 'Rising posts'],
    overseas: ['海外热榜', 'Global radar'],
    articles: ['热门长文榜', 'Top X Articles'],
    creators: ['涨粉博主榜', 'Top creators'],
  };

  function normalizeHandle(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    const urlMatch = clean.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/i);
    if (urlMatch && !['home', 'explore', 'search', 'i', 'intent', 'settings', 'notifications', 'messages'].includes(urlMatch[1].toLowerCase())) {
      return urlMatch[1];
    }
    const bare = clean.replace(/^@+/, '').trim();
    if (/^[A-Za-z0-9_]{1,15}$/.test(bare)) return bare;
    return '';
  }

  function utcDateOffset(daysAgo, baseMs = Date.now()) {
    const d = new Date(baseMs - daysAgo * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function buildCreatorQuery({ handle, windowDays = 7, minFaves = 0, mediaOnly = false, noLinks = false, baseMs = Date.now() }) {
    const user = normalizeHandle(handle);
    if (!user) return { valid: false, handle: '', query: '', topUrl: '', latestUrl: '' };
    const parts = [`from:${user}`];
    if (Number.isFinite(windowDays) && windowDays > 0) {
      parts.push(`since:${utcDateOffset(windowDays - 1, baseMs)}`);
    }
    if (Number.isFinite(minFaves) && minFaves > 0) {
      parts.push(`min_faves:${Math.floor(minFaves)}`);
    }
    if (mediaOnly) parts.push('filter:media');
    if (noLinks) parts.push('-filter:links');
    parts.push('-filter:replies', '-filter:retweets');
    const query = parts.join(' ');
    const encoded = encodeURIComponent(query);
    return {
      valid: true,
      handle: user,
      query,
      topUrl: `https://x.com/search?q=${encoded}&src=typed_query`,
      latestUrl: `https://x.com/search?q=${encoded}&src=typed_query&f=live`,
      profileUrl: `https://x.com/${user}`,
    };
  }

  function extractRowHandle(row) {
    for (const candidate of [row?.handle, row?.author]) {
      const h = normalizeHandle(candidate);
      if (h) return h;
    }
    if (row?.url) {
      const h = normalizeHandle(row.url);
      if (h) return h;
    }
    return '';
  }

  function matchCreatorInSnapshot(rawHandle, snapshot, isZh = true, enTopics = null) {
    const user = normalizeHandle(rawHandle);
    if (!user || !snapshot || !snapshot.lists) return { handle: user, posts: [], creatorRank: null };
    const lower = user.toLowerCase();
    const byUrl = new Map();
    let creatorRank = null;

    for (const key of BOARD_KEYS) {
      const rows = Array.isArray(snapshot.lists[key]) ? snapshot.lists[key] : [];
      rows.forEach((row, idx) => {
        const rowUser = extractRowHandle(row);
        if (!rowUser || rowUser.toLowerCase() !== lower) return;
        const boardName = BOARD_LABELS[key][isZh ? 0 : 1];
        if (key === 'creators') {
          creatorRank = {
            rank: idx + 1,
            boardName,
            gain: String(row.metric ?? '').replace(/^\++/, ''),
            followers: row.followers,
            url: `https://x.com/${rowUser}`,
          };
          return;
        }
        let cleanUrl = '';
        let statusId = '';
        try {
          const u = new URL(row.url);
          if (u.origin === 'https://x.com') {
            cleanUrl = 'https://x.com' + u.pathname;
            statusId = u.pathname.match(/\/status\/(\d{1,22})/)?.[1] || '';
          }
        } catch {}
        if (!cleanUrl) return;
        const existing = byUrl.get(cleanUrl);
        if (existing) {
          existing.boards.push({ key, boardName, rank: idx + 1 });
          return;
        }
        let displayTitle = String(row.title || '');
        if (!isZh && statusId && enTopics && enTopics['post-' + statusId]) {
          displayTitle = enTopics['post-' + statusId];
        }
        byUrl.set(cleanUrl, {
          url: cleanUrl,
          title: displayTitle,
          views: Number.isFinite(Number(row.views)) ? Number(row.views) : null,
          viewsPerHour: Number.isFinite(Number(row.viewsPerHour)) ? Number(row.viewsPerHour) : null,
          bookmarks: Number.isFinite(Number(row.bookmarks)) ? Number(row.bookmarks) : null,
          bookmarkRate: row.views > 0 && Number.isFinite(row.bookmarks)
            ? ((row.bookmarks / row.views) * 100).toFixed(2) + '%'
            : row.bookmarkRate || '',
          mediaType: row.mediaType || 'text',
          boards: [{ key, boardName, rank: idx + 1 }],
        });
      });
    }

    return {
      handle: user,
      posts: [...byUrl.values()],
      creatorRank,
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      normalizeHandle,
      utcDateOffset,
      buildCreatorQuery,
      matchCreatorInSnapshot,
    };
  }

  if (typeof document === 'undefined') return;

  const shell = document.getElementById('xp-creator-lookup');
  if (!shell) return;

  const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');
  const t = (zh, en) => (isZh ? zh : en);
  const input = document.getElementById('cl-handle');
  const winBtns = Array.from(shell.querySelectorAll('[data-cl-window]'));
  const favesSelect = document.getElementById('cl-min-faves');
  const mediaCheck = document.getElementById('cl-media-only');
  const noLinksCheck = document.getElementById('cl-no-links');
  const queryOut = document.getElementById('cl-query-out');
  const openTop = document.getElementById('cl-open-top');
  const openLatest = document.getElementById('cl-open-latest');
  const copyBtn = document.getElementById('cl-copy');
  const toast = document.getElementById('cl-toast');
  const matchesBox = document.getElementById('cl-live-matches');
  const matchesTitle = document.getElementById('cl-matches-title');
  const matchesList = document.getElementById('cl-matches-list');

  let windowDays = 7;
  let snapshotCache = null;
  let loadingSnap = null;
  let enTopicsMap = null;
  const enTopicsNode = document.getElementById('cl-en-topics');
  if (enTopicsNode && enTopicsNode.textContent) {
    try { enTopicsMap = JSON.parse(enTopicsNode.textContent); } catch {}
  }

  function loadSnapshot() {
    if (snapshotCache) return Promise.resolve(snapshotCache);
    if (window.__xpBoardsData) return Promise.resolve((snapshotCache = window.__xpBoardsData));
    if (location.protocol === 'file:') return Promise.resolve(null);
    if (!loadingSnap) {
      loadingSnap = fetch('/data/boards.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (j && j.lists) snapshotCache = j;
          return snapshotCache;
        })
        .catch(() => null)
        .finally(() => { loadingSnap = null; });
    }
    return loadingSnap;
  }

  function fmtNum(n) {
    if (!Number.isFinite(n)) return '';
    if (isZh) {
      if (n >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
      return Math.round(n).toLocaleString('en-US');
    }
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return Math.round(n).toLocaleString('en-US');
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  async function renderMatches(handle) {
    if (!matchesBox || !matchesList || !matchesTitle) return;
    if (!handle) {
      matchesBox.hidden = true;
      matchesList.replaceChildren();
      return;
    }
    const snap = await loadSnapshot();
    // The same fetch serves every keystroke. Ignore superseded lookups,
    // including a handle the user cleared while the request was pending.
    if (handle !== normalizeHandle(input.value)) return;
    if (!snap) {
      matchesBox.hidden = true;
      return;
    }
    const res = matchCreatorInSnapshot(handle, snap, isZh, enTopicsMap);
    matchesList.replaceChildren();
    if (!res.posts.length && !res.creatorRank) {
      matchesBox.hidden = false;
      matchesTitle.textContent = t(
        `@${res.handle} 暂未出现在当前 24h 热榜样本中`,
        `@${res.handle} is not in the current 24h board sample`
      );
      const hint = el(
        'p',
        'cl-match-empty',
        t(
          '可直接点击上方「在 X 看热门」检索其近期原创，或安装 XPilot 插件在该博主主页一键点开「7天榜」（按真实总浏览量排序）。',
          'Use “Top on X” above to search their recent originals, or install XPilot to click “7d top” on their profile for exact view rankings.'
        )
      );
      matchesList.appendChild(hint);
      return;
    }

    matchesBox.hidden = false;
    const countLabel = res.posts.length
      ? t(`发现 @${res.handle} 当前在榜爆款 ${res.posts.length} 篇`, `Found ${res.posts.length} live ranked post${res.posts.length > 1 ? 's' : ''} by @${res.handle}`)
      : t(`@${res.handle} 已进入昨日涨粉博主榜`, `@${res.handle} is ranked on Top Creators`);
    matchesTitle.textContent = countLabel;

    if (res.creatorRank) {
      const badgeRow = el('div', 'cl-creator-hit');
      badgeRow.append(
        el('strong', '', `${res.creatorRank.boardName} #${res.creatorRank.rank}`),
        el('span', '', t(`单日涨粉 +${res.creatorRank.gain}`, `Daily gain +${res.creatorRank.gain}`))
      );
      matchesList.appendChild(badgeRow);
    }

    for (const post of res.posts) {
      const card = el('article', 'cl-hit-card');
      const top = el('div', 'cl-hit-badges');
      for (const b of post.boards) {
        const a = el('a', 'cl-hit-pill', `${b.boardName} #${b.rank}`);
        a.href = `${isZh ? '' : '/en'}/boards/${b.key}/`;
        top.appendChild(a);
      }
      const titleLink = el('a', 'cl-hit-title', (isZh || !/[\u4e00-\u9fff]/.test(post.title)) ? post.title : `Ranked ${post.mediaType} by @${res.handle}`);
      titleLink.href = post.url;
      titleLink.target = '_blank';
      titleLink.rel = 'noopener noreferrer';

      const meta = el('div', 'cl-hit-meta');
      if (post.viewsPerHour) meta.appendChild(el('span', '', `${fmtNum(post.viewsPerHour)}${t('/时', '/h')}`));
      if (post.views) meta.appendChild(el('span', '', `${fmtNum(post.views)}${t(' 曝光', ' views')}`));
      if (post.bookmarkRate) meta.appendChild(el('span', '', `${t('收藏率 ', 'Save rate ')}${post.bookmarkRate}`));
      const statusMatch = post.url.match(/\/status\/(\d{1,22})/);
      if (statusMatch) {
        const draftLink = el('a', 'cl-hit-draft', t('去创作台参考写稿 →', 'Draft in Studio →'));
        draftLink.href = `${isZh ? '' : '/en'}/studio/#write?post=${statusMatch[1]}`;
        meta.appendChild(draftLink);
      }
      card.append(top, titleLink, meta);
      matchesList.appendChild(card);
    }
  }

  function update(msg = '') {
    const built = buildCreatorQuery({
      handle: input.value,
      windowDays,
      minFaves: Number(favesSelect?.value || 0),
      mediaOnly: Boolean(mediaCheck?.checked),
      noLinks: Boolean(noLinksCheck?.checked),
    });
    toast.textContent = msg;
    if (!built.valid) {
      queryOut.textContent = t(
        'from:用户名 since:YYYY-MM-DD -filter:replies -filter:retweets',
        'from:handle since:YYYY-MM-DD -filter:replies -filter:retweets'
      );
      queryOut.classList.add('is-placeholder');
      openTop.disabled = true;
      openLatest.disabled = true;
      copyBtn.disabled = true;
      renderMatches('');
      return;
    }
    queryOut.textContent = built.query;
    queryOut.classList.remove('is-placeholder');
    openTop.disabled = false;
    openLatest.disabled = false;
    copyBtn.disabled = false;
    openTop.dataset.href = built.topUrl;
    openLatest.dataset.href = built.latestUrl;
    renderMatches(built.handle);
  }

  winBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      windowDays = Number(btn.dataset.clWindow);
      winBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      update();
    });
  });

  shell.querySelectorAll('[data-cl-sample]').forEach((chip) => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.clSample;
      update();
    });
  });

  input.addEventListener('input', () => update());
  favesSelect?.addEventListener('change', () => update());
  mediaCheck?.addEventListener('change', () => update());
  noLinksCheck?.addEventListener('change', () => update());

  openTop?.addEventListener('click', () => {
    if (openTop.dataset.href) window.open(openTop.dataset.href, '_blank', 'noopener,noreferrer');
  });
  openLatest?.addEventListener('click', () => {
    if (openLatest.dataset.href) window.open(openLatest.dataset.href, '_blank', 'noopener,noreferrer');
  });
  copyBtn?.addEventListener('click', async () => {
    if (copyBtn.disabled) return;
    try {
      await navigator.clipboard.writeText(queryOut.textContent);
      toast.textContent = t('已复制搜索指令。', 'Search query copied.');
    } catch {
      toast.textContent = t('请直接选中上方指令复制。', 'Select the query box above to copy.');
    }
  });

  update();
})(typeof globalThis !== 'undefined' ? globalThis : this);
