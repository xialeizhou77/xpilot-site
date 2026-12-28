'use strict';

/* Global ⌘K / Ctrl+K Command Palette across all public XPilot pages. */
(function (root) {
  const BOARD_KEYS = ['speed', 'views', 'small', 'rising', 'overseas', 'articles', 'creators'];
  const BOARD_NAMES = {
    speed: ['24h 飙升榜', 'Trending 24h'],
    views: ['24h 曝光榜', 'Most viewed 24h'],
    small: ['低粉爆款榜', 'Small-account breakouts'],
    rising: ['短时上升榜', 'Rising posts'],
    overseas: ['海外热榜', 'Global radar'],
    articles: ['热门长文榜', 'Top X Articles'],
    creators: ['涨粉博主榜', 'Top creators'],
  };

  function defaultCatalog(isZh) {
    const pfx = isZh ? '' : '/en';
    const t = (zh, en) => (isZh ? zh : en);
    return [
      { id: 'home-boards', group: t('实时热榜与创作台', 'Workspaces & Boards'), title: t('实时热榜控制台 (7 大榜单)', 'Live X Boards Hub (7 rankings)'), sub: t('按小时曝光、收藏率、低粉倍数实时筛选', 'Filter by hourly views, save rate & breakout ratio'), href: pfx + '/#boards', keywords: 'boards speed views viral trends 热榜 飙升' },
      { id: 'articles', group: t('实时热榜与创作台', 'Workspaces & Boards'), title: t('30 篇高收藏 X 热门长文画廊', '30 Featured X Articles Gallery'), sub: t('中文原创、海外精译与全球长文', 'Originals, translations & global essays'), href: pfx + '/#articles-gallery', keywords: 'articles longform essays 长文 收藏' },
      { id: 'studio-discover', group: t('实时热榜与创作台', 'Workspaces & Boards'), title: t('X 创作台 · 跨榜选题库', 'Creator Studio · Topic Discover'), sub: t('跨 6 榜检索、对比爆款指标与导出 CSV', 'Search across 6 boards, compare metrics & export CSV'), href: pfx + '/studio/#discover', keywords: 'studio discover topics compare csv 选题 创作台' },
      { id: 'studio-write', group: t('实时热榜与创作台', 'Workspaces & Boards'), title: t('X 创作台 · 长帖与串推编辑器', 'Creator Studio · Thread Writer'), sub: t('自动按 280 加权字符拆分串推并导出日历提醒', 'Auto-split threads by 280 weighted chars & .ics reminder'), href: pfx + '/studio/#write', keywords: 'studio write thread split draft 写作 长帖 串推' },
      { id: 'studio-insights', group: t('实时热榜与创作台', 'Workspaces & Boards'), title: t('X 创作台 · 账号与帖子数据复盘', 'Creator Studio · Account & Post Analytics'), sub: t('连接扩展复盘发帖热力图、高转化帖与分析任意博主', 'Heatmaps, follower converters & handle analysis'), href: pfx + '/studio/#insights', keywords: 'studio insights analytics heatmap 复盘 数据 分析' },
      { id: 'tool-visibility', group: t('免费在线工具', 'Free Online Tools'), title: t('X 账号限流检测 (Shadowban Check)', 'X Account Visibility / Shadowban Check'), sub: t('免登录检测公开主页、帖子直链与回复可见性', 'Check profile, post permalinks & reply visibility without sign-in'), href: pfx + '/tools/#visibility', keywords: 'shadowban visibility check 限流 检测 屏蔽' },
      { id: 'tool-search', group: t('免费在线工具', 'Free Online Tools'), title: t('推特高级搜索生成器', 'X Advanced Search Builder'), sub: t('按作者、日期、最小点赞与无外链条件一键生成查询', 'Build exact-date, author, min_faves & no-link X queries'), href: pfx + '/tools/x-search-builder/', keywords: 'search builder query from since until min_faves 高级搜索 旧推文' },
      { id: 'tool-counter', group: t('免费在线工具', 'Free Online Tools'), title: t('推文字数计算器 (280 加权字符)', 'X (Twitter) 280 Character Counter'), sub: t('中英文加权计数、t.co 链接计算、去 AI 味诊断与去外链', 'Weighted CJK/emoji counter, t.co links, strip external URLs'), href: pfx + '/tools/x-post-checker/', keywords: 'character counter 280 weighted length post checker 字数 检查 外链' },
      { id: 'tool-payout', group: t('免费在线工具', 'Free Online Tools'), title: t('X 原创内容奖励与收益计算器', 'X Original Content Rewards Calculator'), sub: t('90 天 50 万首页认证曝光滚动达标预测与双周收益模拟', 'Forecast 90-day 500k verified Home impressions & 14-day payouts'), href: pfx + '/tools/x-payout-calculator/', keywords: 'payout calculator 500k revenue earnings 收益 计算器 创作者奖励' },
      { id: 'tool-hooks', group: t('免费在线工具', 'Free Online Tools'), title: t('X 爆款开头钩子与写作分身库', 'X Viral Hook Templates & Persona Lab'), sub: t('24 套去 AI 味开头填空工作台与 3 行写作分身提示词生成', '24 opening hook templates & 3-line anti-AI persona builder'), href: pfx + '/tools/x-viral-hooks/', keywords: 'viral hooks templates persona prompt voice 爆款 开头 钩子 写作分身 模板' },
      { id: 'tool-creator-top', group: t('免费在线工具', 'Free Online Tools'), title: t('查任意 X 博主热门原创推文 (7d / 30d)', 'Find Most Popular Tweets by User (7d / 30d)'), sub: t('输入 @用户名匹配跨榜爆款与排除回复的原创搜索指令', 'Match live ranked posts & build 7d/30d zero-reply queries'), href: pfx + '/features/top-tweets-by-user/', keywords: 'creator top posts popular tweets by user handle 7d 30d 博主 热门推文 代表作' },
      { id: 'tools-dir', group: t('免费在线工具', 'Free Online Tools'), title: t('43 款推特工具与 Chrome 插件目录', '43 X Tools & Extensions Directory'), sub: t('按浏览器插件、写作、分析、配图与阅读分类检索', 'Browse extensions, writing, analytics, design & reading tools'), href: pfx + '/tools/', keywords: 'tools directory extensions 43 工具 导航 插件' },
      { id: 'action-saved', group: t('快捷操作', 'Quick Actions'), title: t('打开「我的收藏」抽屉', 'Open Saved Bookmarks & Notes'), sub: t('查看本机保存的推文、长文、博主与导出 Markdown', 'Review saved posts, tags, notes & export Markdown'), action: 'saved', keywords: 'saved bookmarks library markdown export 收藏 书签 笔记' },
      { id: 'action-lang', group: t('快捷操作', 'Quick Actions'), title: t('切换为英文版 (English)', 'Switch to Chinese (中文)'), sub: t('跳转到对应的双语镜像页面', 'Open the matching localized page'), action: 'lang', keywords: 'language english chinese 英文 中文 语言' },
      { id: 'page-extension', group: t('指南与方案', 'Guides & Plans'), title: t('XPilot Chrome 插件安装与使用指南', 'Install XPilot Chrome Extension'), sub: t('在 X 侧栏直接看流速、7 天榜、AI 拟稿与原生排期', 'Hourly views, 7d creator top, AI drafts & native scheduling in X'), href: pfx + '/extension/', keywords: 'extension chrome install setup 插件 安装' },
      { id: 'page-changelog', group: t('指南与方案', 'Guides & Plans'), title: t('XPilot 更新日志与本地安全架构', 'XPilot Changelog & Security Architecture'), sub: t('查阅 v1.3.29 版本记录与 Chrome 扩展权限透明清单', 'Release milestones through v1.3.29 & permission transparency'), href: pfx + '/changelog/', keywords: 'changelog release notes security permissions 更新日志 版本 安全 权限' },
      { id: 'page-trend', group: t('指南与方案', 'Guides & Plans'), title: t('怎么在 X 上找热点 (流速对比器)', 'How to Find Trends on X (Velocity Guide)'), sub: t('理解每小时浏览量与 6 分钟保底算法，附双帖对比器', 'Interactive two-post views/h comparator & 7d/30d workflow'), href: pfx + '/features/x-trend-finder/', keywords: 'trend finder views per hour vph 热点 每小时浏览量' },
      { id: 'page-pricing', group: t('指南与方案', 'Guides & Plans'), title: t('XPilot Pro 价格与 7 天免费试用', 'Pricing & 7-Day Free Trial'), sub: t('买断制月/季/年卡，到期不自动续费，支持 7 天全额退款', 'One-time passes without auto-renewal, 7-day refund policy'), href: pfx + '/pricing/', keywords: 'pricing pro trial pass refund 价格 试用 会员' },
      { id: 'vs-twemex', group: t('指南与方案', 'Guides & Plans'), title: t('XPilot vs. Twemex 对比', 'XPilot vs. Twemex Comparison'), sub: t('侧栏找热门推文、时间窗口与免费能力对比', 'Sidebar top posts, time windows & free tier comparison'), href: pfx + '/vs/twemex/', keywords: 'twemex comparison alternative 对比' },
      { id: 'vs-th', group: t('指南与方案', 'Guides & Plans'), title: t('Tweet Hunter 关停迁移与 Typefully 对比', 'Tweet Hunter Migration & Typefully Comparison'), sub: t('2027-01-31 停服前数据备份清单与平替对比', 'Backup checklist before Jan 31, 2027 shutdown'), href: pfx + '/vs/typefully-tweethunter/', keywords: 'tweet hunter typefully migration 迁移 对比' },
      ...BOARD_KEYS.map((key) => ({
        id: 'board-' + key,
        group: t('7 大独立榜单报告', 'Board Reports'),
        title: BOARD_NAMES[key][isZh ? 0 : 1],
        sub: t('完整 30 项静态快照、中位数指标与跨榜联动', 'Full 30-item snapshot, board median & cross-board ranks'),
        href: pfx + '/boards/' + key + '/',
        keywords: `board ${key} ${BOARD_NAMES[key].join(' ')} 榜单`,
      })),
    ];
  }

  function boardEntries(boardsData, isZh) {
    if (!boardsData || !boardsData.lists) return [];
    const byUrl = new Map();
    for (const key of BOARD_KEYS) {
      const rows = Array.isArray(boardsData.lists[key]) ? boardsData.lists[key] : [];
      rows.forEach((row, idx) => {
        if (!row || !row.url || !row.title) return;
        const existing = byUrl.get(row.url);
        if (existing) {
          existing.ranks.push({ key, rank: idx + 1 });
          return;
        }
        byUrl.set(row.url, {
          row,
          boardKey: key,
          rank: idx + 1,
          ranks: [{ key, rank: idx + 1 }],
        });
      });
    }
    const items = [];
    for (const entry of byUrl.values()) {
      const { row, boardKey, rank, ranks } = entry;
      const bLabel = BOARD_NAMES[boardKey][isZh ? 0 : 1];
      const who = row.handle || row.author || '';
      const subParts = [who, `${bLabel} #${rank}`];
      if (ranks.length > 1) {
        subParts.push(isZh ? `跨 ${ranks.length} 榜` : `${ranks.length} boards`);
      }
      items.push({
        id: 'live:' + row.url,
        group: isZh ? '实时上榜推文 / 长文 / 博主' : 'Live Ranked Posts & Creators',
        title: row.title,
        sub: subParts.filter(Boolean).join(' · '),
        boardKey,
        row,
        ranks,
        keywords: [row.title, row.originalTitle, row.author, row.handle, row.excerpt, bLabel].filter(Boolean).join(' '),
      });
    }
    return items;
  }

  function rankCommands(query, catalog, boardsData, isZh) {
    const clean = String(query || '').normalize('NFKC').trim().toLowerCase();
    const base = Array.isArray(catalog) ? catalog : defaultCatalog(isZh);
    if (!clean) {
      return base.slice(0, 10);
    }
    const words = clean.split(/\s+/).filter(Boolean);
    const live = boardEntries(boardsData, isZh);
    const scored = [];

    const check = (item, priorityBoost) => {
      const titleLow = String(item.title || '').normalize('NFKC').toLowerCase();
      const subLow = String(item.sub || '').normalize('NFKC').toLowerCase();
      const keyLow = String(item.keywords || '').normalize('NFKC').toLowerCase();
      const hay = `${titleLow} ${subLow} ${keyLow}`;
      if (!words.every((w) => hay.includes(w))) return;
      let score = priorityBoost;
      if (titleLow.startsWith(clean)) score += 40;
      else if (titleLow.includes(clean)) score += 25;
      if (words.every((w) => titleLow.includes(w))) score += 15;
      if (item.ranks && item.ranks.length > 1) score += item.ranks.length * 4;
      scored.push({ item, score });
    };

    for (const item of base) check(item, 20);
    for (const item of live) check(item, 10);

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 16).map((s) => s.item);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { defaultCatalog, boardEntries, rankCommands };
    if (typeof document === 'undefined') return;
  }

  if (typeof document === 'undefined') return;

  const isZh = /^zh/i.test(document.documentElement.lang || '');
  const t = (zh, en) => (isZh ? zh : en);
  const catalog = defaultCatalog(isZh);

  const dialog = document.createElement('dialog');
  dialog.id = 'xp-cmdk';
  dialog.className = 'xp-cmdk';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'xp-cmdk-title');
  dialog.innerHTML = `
    <div class="xp-cmdk-box">
      <h2 id="xp-cmdk-title" class="sr-only">${t('全局搜索与快速导航', 'Global search & quick commands')}</h2>
      <div class="xp-cmdk-head">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
        <input id="xp-cmdk-input" type="search" autocomplete="off" spellcheck="false" maxlength="120"
          placeholder="${t('搜索工具、7 大榜单、热门推文或 @博主…', 'Search tools, 7 boards, viral posts or @creators…')}"
          aria-label="${t('搜索工具或榜单内容', 'Search tools or ranked content')}" autofocus>
        <button type="button" class="xp-cmdk-esc" aria-label="${t('关闭', 'Close')}">Esc</button>
      </div>
      <div id="xp-cmdk-list" class="xp-cmdk-list" role="listbox" aria-label="${t('搜索结果', 'Results')}"></div>
      <div class="xp-cmdk-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> ${t('选择', 'Navigate')}</span>
        <span><kbd>↵</kbd> ${t('打开', 'Open')}</span>
        <span><kbd>Esc</kbd> ${t('关闭', 'Close')}</span>
        <span class="xp-cmdk-note">${t('本机检索 · 不上传搜索词', 'Local search · Private')}</span>
      </div>
    </div>`;

  // Light-dismiss fallback for browsers lacking <dialog closedby="any">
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

  const input = dialog.querySelector('#xp-cmdk-input');
  const listEl = dialog.querySelector('#xp-cmdk-list');
  const escBtn = dialog.querySelector('.xp-cmdk-esc');

  let boardsData = null;
  let fetchStarted = false;
  let activeIdx = 0;
  let currentItems = [];

  async function ensureBoardsLoaded() {
    if (root.__xpBoardsData) {
      boardsData = root.__xpBoardsData;
      render();
      return;
    }
    if (fetchStarted || location.protocol === 'file:') return;
    fetchStarted = true;
    try {
      const res = await fetch('/data/boards.json', { cache: 'no-cache' });
      if (res.ok) {
        boardsData = await res.json();
        render();
      }
    } catch {
      // Offline / blocked fallback keeps static catalog working
    }
  }

  function activate(item) {
    if (!item) return;
    dialog.close();
    if (item.action === 'saved') {
      root.XPilotLibrary?.open();
      return;
    }
    if (item.action === 'lang') {
      const langLink = document.querySelector('a.lang-link');
      if (langLink) langLink.click();
      return;
    }
    if (item.row && root.XPilotInspector?.open) {
      const data = boardsData || root.__xpBoardsData;
      const list = data?.lists?.[item.boardKey] || [item.row];
      const idx = Math.max(0, list.findIndex((r) => r.url === item.row.url));
      root.XPilotInspector.open({
        rows: list,
        index: idx,
        boardKey: item.boardKey,
        data,
      });
      return;
    }
    if (item.row) {
      const pfx = isZh ? '' : '/en';
      const match = item.row.url.match(/\/status\/(\d+)/);
      const userMatch = item.row.url.match(/^https:\/\/x\.com\/([A-Za-z0-9_]+)\/?$/);
      const hash = match ? `#post-${match[1]}` : userMatch ? `#creator-${userMatch[1].toLowerCase()}` : '';
      location.href = `${pfx}/boards/${item.boardKey}/${hash}`;
      return;
    }
    if (item.href) {
      location.href = item.href;
    }
  }

  function render() {
    currentItems = rankCommands(input.value, catalog, boardsData || root.__xpBoardsData, isZh);
    if (activeIdx >= currentItems.length) activeIdx = 0;
    listEl.textContent = '';

    if (!currentItems.length) {
      const empty = document.createElement('div');
      empty.className = 'xp-cmdk-empty';
      empty.textContent = t('没有匹配的工具或上榜内容，试试其他关键词。', 'No matching tools or ranked posts. Try another keyword.');
      listEl.appendChild(empty);
      return;
    }

    let lastGroup = '';
    currentItems.forEach((item, idx) => {
      if (item.group && item.group !== lastGroup) {
        lastGroup = item.group;
        const grp = document.createElement('div');
        grp.className = 'xp-cmdk-group';
        grp.textContent = item.group;
        listEl.appendChild(grp);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xp-cmdk-item';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(idx === activeIdx));
      if (idx === activeIdx) btn.classList.add('is-active');

      const titleSpan = document.createElement('strong');
      titleSpan.textContent = item.title;
      const subSpan = document.createElement('small');
      subSpan.textContent = item.sub || '';
      const meta = document.createElement('div');
      meta.className = 'xp-cmdk-meta';
      meta.append(titleSpan, subSpan);

      const go = document.createElement('span');
      go.className = 'xp-cmdk-go';
      go.setAttribute('aria-hidden', 'true');
      go.textContent = item.row ? t('速览', 'Inspect') : '↵';

      btn.append(meta, go);
      btn.addEventListener('pointerenter', () => {
        if (activeIdx === idx) return;
        activeIdx = idx;
        syncActive();
      });
      btn.addEventListener('click', () => activate(item));
      listEl.appendChild(btn);
    });
  }

  function syncActive() {
    const opts = listEl.querySelectorAll('.xp-cmdk-item');
    opts.forEach((el, idx) => {
      const active = idx === activeIdx;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function open() {
    ensureMounted();
    if (dialog.open) return;
    input.value = '';
    activeIdx = 0;
    render();
    dialog.showModal();
    input.focus();
    ensureBoardsLoaded();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  input.addEventListener('input', () => {
    activeIdx = 0;
    render();
  });

  dialog.addEventListener('keydown', (e) => {
    // IME candidate navigation and confirmation belong to the text editor.
    // Some browsers end composition just before sending key code 229.
    if (e.isComposing || e.keyCode === 229 || !currentItems.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % currentItems.length;
      syncActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
      syncActive();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      activate(currentItems[activeIdx]);
    }
  });

  escBtn.addEventListener('click', close);

  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-cmdk-open]')) {
      e.preventDefault();
      open();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) close();
      else open();
    }
  });

  root.XPilotCommandPalette = { open, close, rankCommands };
})(typeof globalThis !== 'undefined' ? globalThis : this);
