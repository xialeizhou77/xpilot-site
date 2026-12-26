'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { esc, cwsUrl } = require('./seo-shared');

const DATA_PATH = path.join(__dirname, '../data/boards.json');

const icons = {
  chrome: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 3.8 6M15.5 14l-4.6 7.8',
  play: 'M9 7.5 16 12 9 16.5Z',
  arrow: 'M5 19 19 5M6 5H19V18',
  trend: 'M2 18 10 10 14 14 22 5M15 5H22V12',
  spark: 'M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13ZM8 7h8M8 11h8M8 15h5',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0ZM16 16l5 5',
  check: 'M20 6 9 17l-5-5',
  payout: 'M4 4v16h17M8 16v-5m5 5V6m5 10V9',
  clean: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  card: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 10h8M8 14h5',
  refresh: 'M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
};

function ico(name) {
  return `<svg class="n-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}

function loadBoardsData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  } catch {
    return { at: Date.now(), lists: { speed: [], views: [], rising: [], small: [], overseas: [], articles: [], creators: [] } };
  }
}

function parseCount(raw) {
  const s = String(raw || '').replace(/[+,，\s]/g, '');
  const m = s.match(/^([\d.]+)\s*(亿|万|M|K)?$/i);
  if (!m) return NaN;
  const n = Number(m[1]);
  const u = (m[2] || '').toLowerCase();
  if (u === '亿') return n * 1e8;
  if (u === '万') return n * 1e4;
  if (u === 'm') return n * 1e6;
  if (u === 'k') return n * 1e3;
  return n;
}

function breakoutRatio(row) {
  const v = Number(row.views) || parseCount(row.metric);
  const f = parseCount(row.followers);
  if (!Number.isFinite(v) || !Number.isFinite(f) || f <= 0) return '';
  const r = v / f;
  return (r >= 100 ? r.toFixed(0) : r.toFixed(1)) + '×';
}

function formatStampZh(ms) {
  const d = new Date(ms || Date.now());
  const bj = new Date(d.getTime() + 8 * 3600 * 1000);
  const mm = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(bj.getUTCDate()).padStart(2, '0');
  const hh = String(bj.getUTCHours()).padStart(2, '0');
  const mi = String(bj.getUTCMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${mi} 更新`;
}

function renderBoardsHub(lang) {
  const zh = lang === 'zh';
  const t = (a, b) => (zh ? a : b);
  const pfx = zh ? '' : '/en';
  const data = loadBoardsData();
  const lists = data.lists || {};
  const installHero = esc(cwsUrl('home_spotlight_' + lang));
  const installRail = esc(cwsUrl('home_rail_plugin_' + lang));
  const installFoot = esc(cwsUrl('home_board_footer_' + lang));

  const tabsDef = [
    ['speed', t('24h 飙升榜', 'Trending 24h')],
    ['views', t('24h 曝光榜', 'Most Viewed')],
    ['small', t('低粉爆款榜', 'Breakouts')],
    ['rising', t('6h 上升榜', 'Rising 6h')],
    ['overseas', t('海外在火', 'Global Radar')],
    ['articles', t('热门长文榜', 'Top Articles')],
    ['creators', t('涨粉博主榜', 'Top Creators')],
  ];

  const tabsHtml = tabsDef.map(([key, label], i) => {
    const count = (lists[key] || []).length;
    return `<button type="button" class="xb-tab" role="tab" id="xb-tab-${key}" data-board="${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"${i === 0 ? ' focusgroupstart' : ''}><span>${esc(label)}</span>${count ? `<span class="xb-tab-count">${count}</span>` : ''}</button>`;
  }).join('');

  // SSR Chinese table rows with clean thumbnail placeholders (boards.js immediately mounts real X thumbnails)
  const initialSpeedRows = zh
    ? (lists.speed || []).map((row, idx) => {
      const rank = idx + 1;
      return `<tr>
        <th scope="row" class="xb-rank${rank <= 3 ? ' is-top' : ''}">${rank}</th>
        <td class="xb-post-cell">
          <div class="xb-row-flex">
            <span class="xb-thumb"><span class="xb-thumb-ph">${row.mediaType === 'video' ? '▶' : row.mediaType === 'photo' ? '图' : '文'}</span></span>
            <div class="xb-post-info">
              <a class="xb-post-link" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.title)}</a>
              <div class="xb-post-sub"><span>${esc(row.handle || row.author || '')}</span></div>
            </div>
          </div>
        </td>
        <td class="is-num ${rank <= 3 ? 'xb-metric-hot' : 'xb-metric-strong'}" data-label="每小时曝光">${esc(row.metric)}/时</td>
        <td class="is-num" data-label="收藏率">${esc(row.bookmarkRate || '—')}</td>
        <td class="is-num"><a class="xb-row-act" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">原帖 ↗</a></td>
      </tr>`;
    }).join('')
    : `<tr><td class="xb-empty" colspan="5">Loading live X board rankings…</td></tr>`;

  const initialCreatorsRail = zh
    ? (lists.creators || []).slice(0, 9).map((row, idx) => `<li>
        <a class="xb-creator-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <span class="xb-creator-rank${idx < 3 ? ' is-top' : ''}">${idx + 1}</span>
          <span class="xb-creator-av">${esc([...(row.title || 'X')][0])}</span>
          <span class="xb-creator-info">
            <span class="xb-creator-name">${esc(row.title)}</span>
            <span class="xb-creator-handle">${esc(row.author || '')}</span>
          </span>
          <span class="xb-creator-gain">+${esc(String(row.metric || '').replace(/^\+/, ''))} 粉</span>
        </a>
      </li>`).join('')
    : `<li><div class="xb-empty">Loading top creators…</div></li>`;

  // SSR Chinese featured articles gallery (6 cards initial, 27 total via expand)
  const articlesCount = (lists.articles || []).length;
  const initialArticlesHtml = zh
    ? (lists.articles || []).slice(0, 6).map((row, idx) => {
      const rank = idx + 1;
      const rCls = rank === 1 ? ' is-r1' : rank === 2 ? ' is-r2' : rank === 3 ? ' is-r3' : '';
      return `<a class="xb-art-card" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
        <div class="xb-art-cover">
          <div class="xb-art-cover-ph"><span>${esc(row.title.slice(0, 26))}</span></div>
          <span class="xb-art-rank${rCls}">${rank}</span>
          <span class="xb-art-badge">${esc(row.metric)} 收藏</span>
        </div>
        <div class="xb-art-body">
          <h3>${esc(row.title)}</h3>
          ${row.excerpt ? `<p class="xb-art-excerpt">${esc(row.excerpt)}</p>` : ''}
          <div class="xb-art-author">
            <span class="xb-art-who"><span class="xb-art-av">${esc([...(row.author || 'X')][0])}</span><span>${esc(row.author || row.handle || '')}</span></span>
          </div>
          <div class="xb-art-metrics">
            <span class="xb-art-metrics-left"><strong>${esc(row.metric)} 收藏</strong></span>
            <span>↗</span>
          </div>
        </div>
      </a>`;
    }).join('')
    : `<div class="xb-empty">Loading featured X articles…</div>`;

  const miniListHtml = (key, limit) => {
    if (!zh) return `<li><div class="xb-empty">Loading live rankings…</div></li>`;
    return (lists[key] || []).slice(0, limit).map((row) => {
      const val = key === 'small'
        ? (breakoutRatio(row) || `${row.metric} 曝光`)
        : key === 'rising'
          ? `+${row.metric} 帖`
          : `${row.metric} 曝光`;
      const meta = [row.handle || row.author, key === 'small' && row.followers ? `粉丝 ${row.followers}` : ''].filter(Boolean).join(' · ');
      return `<li>
        <a class="xb-mini-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <div>
            <span class="xb-mini-title">${esc(row.title)}</span>
            ${meta ? `<span class="xb-mini-meta">${esc(meta)}</span>` : ''}
          </div>
          <span class="xb-mini-val${key === 'small' ? ' is-hot' : ''}">${esc(val)}</span>
        </a>
      </li>`;
    }).join('');
  };

  // Safe JSON seed ONLY on Chinese edition so English static HTML keeps 0 CJK chars.
  const seedScript = zh
    ? `<script id="xb-seed-data" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    : '';

  return `
    <section class="xb-top" aria-labelledby="xb-headline">
      <div class="xb-wrap">
        <div class="xb-masthead">
          <div class="xb-mast-copy">
            <h1 id="xb-headline">${t('X 实时爆款榜与全自动运营插件', 'Live X Viral Boards & AI Growth Extension')}</h1>
            <p>${t('免登直刷 7 张实时爆款榜、27 篇高收藏热门长文与 6 款免费工具；装上 XPilot Chrome 插件，在 X 侧栏直接盯大V小铃铛、看流速、分身写稿排期。', 'Browse all 7 live X rankings, 27 top bookmarked articles and 6 free creator tools here without signing in. Install XPilot for Chrome to bring VIP bells, velocity badges and AI scheduling inside X.')}</p>
          </div>
          <div class="xb-ext-spot" aria-label="${t('XPilot Chrome 插件入口', 'XPilot Chrome Extension')}">
            <div class="xb-ext-id">
              <img class="xb-ext-icon" src="/assets/icon.png?v=alpine1" width="42" height="42" alt="XPilot" fetchpriority="high">
              <div class="xb-ext-meta">
                <strong>${t('XPilot Chrome 插件', 'XPilot for Chrome')}</strong>
                <span>${t('普通 X 账号可用 · 免费试用 7 天免绑卡', 'Works on free X · 7-day free trial, no card')}</span>
              </div>
            </div>
            <div class="xb-ext-btns">
              <a class="xb-btn-primary" href="${installHero}">${ico('chrome')}${t('添加到 Chrome', 'Add to Chrome')}</a>
              <button id="play-all" type="button" class="xb-btn-ghost">${ico('play')}${t('看 48 秒演示', 'Watch demo · 48s')}</button>
            </div>
          </div>
        </div>
        <nav class="xb-rail" aria-label="${t('免费工具与插件快捷入口', 'Quick access to free tools and boards')}">
          <a class="xb-rail-link" href="${pfx}/tools/x-payout-calculator/">${ico('payout')}${t('500K 之路', '500K Calculator')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/ai-watermark-cleaner/">${ico('clean')}${t('去除 AI 水印', 'AI Watermark Cleaner')}</a>
          <a class="xb-rail-link" href="#boards" data-jump-board="speed">${ico('trend')}${t('爆款雷达', 'Viral Radar')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-bio-studio/">${ico('users')}${t('个人简介画布', 'X Bio Studio')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-post-checker/">${ico('check')}${t('发帖前检查', 'Post Checker')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-topic-cards/">${ico('card')}${t('选题灵感卡', 'Topic Cards')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-search-builder/">${ico('search')}${t('高级搜索', 'Search Builder')}</a>
          <span class="xb-rail-sep" aria-hidden="true"></span>
          <a class="xb-rail-link" href="${pfx}/tools/">${ico('grid')}${t('全部插件与工具 (38) →', 'All 38 Tools →')}</a>
        </nav>
      </div>
    </section>

    <section id="boards" class="xb-hub" data-cws-url="${installFoot}" aria-label="${t('XPilot 7 大实时榜单', 'XPilot Live X Boards')}">
      <div class="xb-wrap">
        <div class="xb-grid">
          <div class="xb-main-card">
            <div class="xb-tabs-bar">
              <div class="xb-tablist" role="tablist" focusgroup="tablist nomemory" aria-label="${t('切换 X 实时榜单', 'Switch live X boards')}">${tabsHtml}</div>
            </div>
            <div class="xb-toolbar">
              <div class="xb-toolbar-meta">
                <strong id="xb-board-title">${t('24h 飙升最快', 'Trending 24h')}</strong>
                <span id="xb-board-note">${t('近 24 小时 · 按每小时曝光增速排序', 'Last 24h · Ranked by views per hour')}</span>
                <span id="xb-board-stamp" class="xb-toolbar-stamp">${zh ? esc(formatStampZh(data.at)) : 'Live sync'}</span>
              </div>
              <div class="xb-toolbar-controls">
                <input id="xb-search" class="xb-search" type="search" placeholder="${t('筛选标题或作者…', 'Filter title or creator…')}" aria-label="${t('筛选当前榜单', 'Filter current board')}">
                <button id="xb-refresh" type="button" class="xb-refresh">${ico('refresh')}${t('刷新', 'Refresh')}</button>
              </div>
            </div>
            <div class="xb-filters" aria-label="${t('筛选内容形式与排序方式', 'Filter media type and sort')}">
              <div class="xb-filter-group" role="group" aria-label="${t('内容形式', 'Media type')}">
                <span class="xb-filter-lbl">${t('内容形式', 'Format')}</span>
                <button type="button" class="xb-fbtn" data-media-filter="all" aria-pressed="true">${t('全部', 'All')}</button>
                <button type="button" class="xb-fbtn" data-media-filter="photo" aria-pressed="false">${t('图片', 'Photo')}</button>
                <button type="button" class="xb-fbtn" data-media-filter="video" aria-pressed="false">${t('视频', 'Video')}</button>
                <button type="button" class="xb-fbtn" data-media-filter="article" aria-pressed="false">${t('长文', 'Article')}</button>
                <button type="button" class="xb-fbtn" data-media-filter="text" aria-pressed="false">${t('文字', 'Text')}</button>
              </div>
              <div class="xb-filter-group" role="group" aria-label="${t('排序方式', 'Sort order')}">
                <span class="xb-filter-lbl">${t('排序', 'Sort')}</span>
                <button type="button" class="xb-fbtn" data-sort-by="default" aria-pressed="true">${t('默认', 'Default')}</button>
                <button type="button" class="xb-fbtn" data-sort-by="views" aria-pressed="false">${t('曝光', 'Views')}</button>
                <button type="button" class="xb-fbtn" data-sort-by="ratio" aria-pressed="false">${t('曝光倍数', 'Ratio')}</button>
                <button type="button" class="xb-fbtn" data-sort-by="bookmark" aria-pressed="false">${t('收藏率', 'Save rate')}</button>
              </div>
            </div>
            <div class="xb-table-wrap" tabindex="0" role="region" aria-labelledby="xb-board-title">
              <table class="xb-table">
                <thead id="xb-thead">
                  <tr>
                    <th scope="col">${t('排名', '#')}</th>
                    <th scope="col">${t('原帖与作者', 'Post & creator')}</th>
                    <th scope="col" class="is-num">${t('每小时曝光', 'Views / hr')}</th>
                    <th scope="col" class="is-num">${t('收藏率', 'Save rate')}</th>
                    <th scope="col" class="is-num">${t('操作', 'Action')}</th>
                  </tr>
                </thead>
                <tbody id="xb-tbody">${initialSpeedRows}</tbody>
              </table>
            </div>
            <div class="xb-table-foot">
              <span>${t('想在 X 信息流里直接勾选榜单选题、让 AI 按博主风格批量写稿并排期？', 'Want to pick posts across these boards inside X and draft or schedule them with AI?')}</span>
              <a href="${installFoot}">${t('免费安装 XPilot 插件 ↗', 'Install XPilot for Chrome ↗')}</a>
            </div>
          </div>

          <aside class="xb-aside" aria-label="${t('XPilot 插件推荐与涨粉榜', 'XPilot extension and top creators')}">
            <div class="xb-plugin-card">
              <div class="xb-plugin-head">
                <img src="/assets/icon.png?v=alpine1" width="42" height="42" alt="XPilot">
                <div>
                  <strong>${t('XPilot Chrome 插件', 'XPilot Extension')}</strong>
                  <span>${t('X 原生右侧栏全自动运营副驾', 'All-in-One AI Copilot inside X')}</span>
                </div>
              </div>
              <h2>${t('把这 7 张实时榜直接装进你的 X 侧边栏', 'Bring all 7 live boards straight into X')}</h2>
              <ul class="xb-plugin-list">
                <li>${ico('check')}<span>${t('刷推实时标出每小时曝光流速与博主近 7 天爆款榜', 'Live views/hour badges & 7-day creator top posts in feed')}</span></li>
                <li>${ico('check')}<span>${t('大V小铃铛动态实时捕获，AI 秒出同语种热评抢首评', 'Real-time VIP Bell alerts with multi-language AI reply drafts')}</span></li>
                <li>${ico('check')}<span>${t('跨榜勾选热帖，用写作分身一键写稿并提交 X 原生排期', 'Clone writing styles, batch-draft from boards & schedule natively')}</span></li>
              </ul>
              <a class="xb-plugin-cta" href="${installRail}">${ico('chrome')}${t('免费添加到 Chrome ↗', 'Add to Chrome Free ↗')}</a>
              <p class="xb-plugin-foot">${t('免绑卡免费试用 7 天 · 支持普通号与蓝 V', '7-day free trial, no card · Free & Premium X')}</p>
            </div>

            <div class="xb-side-card">
              <div class="xb-side-head">
                <h2>${t('昨日涨粉冠军榜', 'Top Growing Creators')}</h2>
                <button type="button" class="xb-side-more" data-jump-board="creators">${t('完整榜 →', 'See all →')}</button>
              </div>
              <ol id="xb-creators-rail" class="xb-creator-list">${initialCreatorsRail}</ol>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section id="articles-gallery" class="xb-articles" aria-labelledby="xb-art-heading">
      <div class="xb-wrap">
        <div class="xb-art-head">
          <div class="xb-art-title-wrap">
            <h2 id="xb-art-heading">${t('热门文章', 'Featured X Articles')}</h2>
            <span id="xb-art-count" class="xb-art-count">${t(`${articlesCount} 篇`, `${articlesCount} articles`)}</span>
          </div>
          <input id="xb-art-search" class="xb-search" type="search" placeholder="${t('搜文章标题或作者…', 'Search articles or authors…')}" aria-label="${t('搜索热门文章', 'Search featured articles')}">
        </div>
        <div class="xb-art-tabs" role="tablist" aria-label="${t('按分区筛选热门文章', 'Filter articles by region')}">
          <button type="button" class="xb-art-tab" role="tab" data-art-region="all" aria-selected="true">${t('全部', 'All')}</button>
          <button type="button" class="xb-art-tab" role="tab" data-art-region="cn" aria-selected="false">${t('中文原创', 'Chinese Original')}</button>
          <button type="button" class="xb-art-tab" role="tab" data-art-region="trans" aria-selected="false">${t('海外精译', 'Translated')}</button>
          <button type="button" class="xb-art-tab" role="tab" data-art-region="gl" aria-selected="false">${t('全球英文', 'Global English')}</button>
        </div>
        <div id="xb-art-grid" class="xb-art-grid">${initialArticlesHtml}</div>
        <div class="xb-art-more-wrap">
          <button id="xb-art-more" type="button" class="xb-art-more">${t(`展开全部 ${articlesCount} 篇热门文章`, `Show all ${articlesCount} articles`)}</button>
        </div>
      </div>
    </section>

    <section id="breakouts" class="xb-overview" aria-labelledby="xb-ov-title">
      <div class="xb-wrap">
        <div class="xb-ov-head">
          <h2 id="xb-ov-title">${t('细分爆款速览', 'Board Highlights')}</h2>
          <p>${t('除了全站 24h 热榜与长文，还把小号黑马、6h 急升与海外蓝海拆开直看', 'Small-account breakouts, 6h rising spikes and early global topics at a glance')}</p>
        </div>
        <div class="xb-ov-grid">
          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('低粉爆款榜', 'Small-Account Breakouts')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="small">${t('完整榜 →', 'Full board →')}</button>
            </div>
            <p class="xb-mini-sub">${t('万粉以内单帖破 2 万曝光 · 右侧为破圈倍数', 'Under 10K followers · Breakout multiplier shown')}</p>
            <ol id="xb-mini-small" class="xb-mini-list">${miniListHtml('small', 4)}</ol>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('6h 上升最快', 'Rising in 6 Hours')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="rising">${t('完整榜 →', 'Full board →')}</button>
            </div>
            <p class="xb-mini-sub">${t('近 6 小时讨论度骤增的话题与热帖', 'Topics surging in new posts over 6 hours')}</p>
            <ol id="xb-mini-rising" class="xb-mini-list">${miniListHtml('rising', 5)}</ol>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('海外在火', 'Global Radar')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="overseas">${t('完整榜 →', 'Full board →')}</button>
            </div>
            <p class="xb-mini-sub">${t('海外高曝光趋势 · 中文区抢先切入选题', 'Surging global topics before local saturation')}</p>
            <ol id="xb-mini-overseas" class="xb-mini-list">${miniListHtml('overseas', 4)}</ol>
          </article>
        </div>
      </div>
    </section>
    ${seedScript}`;
}

module.exports = { renderBoardsHub };
