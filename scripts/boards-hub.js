'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { esc, cwsUrl, logo } = require('./seo-shared');

const renderVisibility = require('./visibility');
const { pageSize } = require('../boards');
const DATA_PATH = path.join(__dirname, '../data/boards.json');

const icons = {
  chrome: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 3.8 6M15.5 14l-4.6 7.8',
  play: 'M9.6 7.6 16.6 12l-7 4.4Z',
  hot: 'M12 1c1 5-4 6-3 11-1.9-.9-2.6-2.5-2.6-4.2C-1 17 6.3 22 10.3 22c-2.8-2.5-.8-5.5 1.5-8.1.7 3.2 5 4.3 1.9 8.1C19 21.5 22 17 20 11c-.9 1-1.7 1.7-2.6 2C18 7.4 15.5 4.1 12 1Z',
  users: 'M2 20v-1.5C2 16 4 14 6.5 14h5c2.5 0 4.5 2 4.5 4.5V20M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM22 20v-1.5c0-2.2-1.5-4-3.5-4.4M16.5 3.2a4 4 0 0 1 0 7.6',
  chevron: 'm9 6 6 6-6 6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0ZM16 16l5 5',
  check: 'M20 6 9 17l-5-5',
  refresh: 'M21 11a9 9 0 0 0-15.4-5.4L3 8M3 3v5h5M3 13a9 9 0 0 0 15.4 5.4L21 16M21 21v-5h-5',
};

function ico(name) {
  return `<svg class="n-icon xb-${name}-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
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
  const data = loadBoardsData();
  const lists = data.lists || {};
  const installHero = esc(cwsUrl('home_spotlight_' + lang));
  const installRail = esc(cwsUrl('home_rail_plugin_' + lang));
  const installFoot = esc(cwsUrl('home_board_footer_' + lang));

  const tabsDef = [
    ['speed', t('24h 飙升榜', 'Trending 24h')],
    ['views', t('24h 曝光榜', 'Most viewed')],
    ['small', t('低粉爆款', 'Breakouts')],
    ['rising', t('6h 上升榜', 'Rising 6h')],
    ['overseas', t('海外热榜', 'Global')],
    ['articles', t('热门长文', 'Articles')],
    ['creators', t('涨粉博主', 'Creators')],
  ];
  const tabsHtml = tabsDef.map(([key, label], i) =>
    `<button type="button" class="xb-tab" role="tab" id="xb-tab-${key}" aria-controls="xb-panel" data-board="${key}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(label)}</button>`
  ).join('');

  // Serve the first page immediately, with the same columns as the interactive board.
  const initialSpeedRows = zh
    ? (lists.speed || []).slice(0, pageSize).map((row, idx) => {
      const rank = idx + 1;
      return `<tr>
        <th scope="row" class="xb-rank"><span data-rank="${rank}">${rank}</span></th>
        <td class="xb-post-cell">
          <div class="xb-row-flex">
            <span class="xb-thumb"><span class="xb-thumb-ph">${row.mediaType === 'video' ? '▶' : row.mediaType === 'photo' ? '图' : '文'}</span></span>
            <div class="xb-post-info">
              <a class="xb-post-link" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.title)}</a>
              <div class="xb-post-sub"><span>${esc(row.handle || row.author || '')}</span></div>
            </div>
          </div>
        </td>
        <td class="is-num xb-metric" data-label="每小时曝光">${esc(row.metric)}</td>
        <td class="is-num" data-label="总曝光">${row.views > 0 ? esc((row.views / 1e4).toFixed(1) + '万') : '—'}</td>
        <td class="is-num" data-label="收藏率">${esc(row.bookmarkRate || '—')}</td>
      </tr>`;
    }).join('')
    : `<tr><td class="xb-empty" colspan="5">Loading live X board rankings…</td></tr>`;

  const initialCreatorsRail = zh
    ? (lists.creators || []).slice(0, 9).map((row, idx) => `<li>
        <a class="xb-creator-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <span class="xb-creator-rank" data-rank="${idx + 1}">${idx + 1}</span>
          <span class="xb-creator-av">${esc([...(row.title || 'X')][0])}</span>
          <span class="xb-creator-info">
            <span class="xb-creator-name">${esc(row.title)}</span>
            <span class="xb-creator-handle">${esc(row.author || '')}</span>
          </span>
          <span class="xb-creator-gain">+${esc(String(row.metric || '').replace(/^\+/, ''))}</span>
        </a>
      </li>`).join('')
    : `<li><div class="xb-empty">Loading top creators…</div></li>`;

  // SSR Chinese featured articles gallery
  const articlesCount = (lists.articles || []).length;
  const initialArticlesHtml = zh
    ? (lists.articles || []).slice(0, 6).map((row, idx) => {
      const rank = idx + 1;
      return `<a class="xb-art-card" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
        <div class="xb-art-cover">
          <div class="xb-art-cover-ph"><span>${esc(row.title.slice(0, 26))}</span></div>
          <span class="xb-art-rank" data-rank="${rank}">${rank}</span>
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
          ? `${row.metric}/时`
          : `${row.metric} 曝光`;
      const meta = [row.handle || row.author, key === 'small' && row.followers ? `粉丝 ${row.followers}` : ''].filter(Boolean).join(' · ');
      return `<li>
        <a class="xb-mini-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <div>
            <span class="xb-mini-title">${esc(row.title)}</span>
            ${meta ? `<span class="xb-mini-meta">${esc(meta)}</span>` : ''}
          </div>
          <span class="xb-mini-val">${esc(val)}</span>
        </a>
      </li>`;
    }).join('');
  };

  // Keep a complete first page on first paint while fetching the remaining rankings.
  const slimSeed = zh ? {
    at: data.at,
    updatedAt: data.updatedAt,
    source: data.source,
    lists: Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, (v || []).slice(0, k === 'speed' ? pageSize : k === 'creators' ? 9 : 6)])),
  } : null;
  const seedScript = zh
    ? `<script id="xb-seed-data" type="application/json">${JSON.stringify(slimSeed).replace(/</g, '\\u003c')}</script>`
    : '';

  return `
    <section class="xb-banner" aria-labelledby="xb-headline">
      <img class="xb-banner-bg" src="/assets/hero-flight.jpg" width="2172" height="724" alt="${t('蓝色纸飞机飞过雪山', 'A blue paper plane over snow-capped peaks')}" aria-hidden="true" fetchpriority="high">
      <div class="xb-banner-inner">
        <p class="xb-banner-sub">${t('7 大爆款榜<span> · 博主动态提醒</span> · AI 写稿排期 · 免费试用 7 天', '7 boards<span> · Creator alerts</span> · AI scheduling · 7-day trial')}</p>
        <div class="xb-banner-actions">
          <a class="xb-banner-cta" href="${installHero}">${ico('chrome')}${t('免费添加到 Chrome', 'Add to Chrome Free')}</a>
          <button id="play-all" type="button" class="xb-banner-demo">${ico('play')}${t('看 48 秒演示', 'Watch demo · 48s')}</button>
        </div>
      </div>
    </section>

    <section class="xb-hub" aria-labelledby="xb-hub-title">
      <div class="xb-wrap xb-grid">
        ${renderVisibility(lang)}
        <div id="boards" class="xb-main-card">
          <div class="xb-toolbar">
            <div class="xb-toolbar-meta">
              <h2 id="xb-hub-title">${ico('hot')}${t('实时热榜', 'Live boards')}</h2>
              <span id="xb-board-stamp" class="xb-toolbar-stamp" role="status">${zh ? esc(formatStampZh(data.at)) : 'Syncing…'}</span>
              <button id="xb-refresh" type="button" aria-label="${t('刷新榜单', 'Refresh boards')}" title="${t('刷新榜单', 'Refresh boards')}">${ico('refresh')}</button>
            </div>
            <div class="xb-toolbar-controls">
              <label class="xb-query">${ico('search')}<input id="xb-search" class="xb-search" type="search" placeholder="${t('搜索标题或作者', 'Search this board')}" aria-label="${t('搜索当前榜单', 'Search current board')}"></label>
              <details id="xb-filter-menu">
                <summary>${ico('filter')}${t('筛选', 'Filters')}<span id="xb-filter-count" hidden></span></summary>
                <div class="xb-filters">
                  <div class="xb-filter-group" role="group" aria-label="${t('内容形式', 'Media type')}">
                    <strong>${t('内容形式', 'Format')}</strong>
                    <button type="button" data-media-filter="all" aria-pressed="true">${t('全部', 'All')}</button>
                    <button type="button" data-media-filter="photo" aria-pressed="false">${t('图片', 'Photo')}</button>
                    <button type="button" data-media-filter="video" aria-pressed="false">${t('视频', 'Video')}</button>
                    <button type="button" data-media-filter="article" aria-pressed="false">${t('长文', 'Article')}</button>
                    <button type="button" data-media-filter="text" aria-pressed="false">${t('文字', 'Text')}</button>
                  </div>
                  <div class="xb-filter-group" role="group" aria-label="${t('排序方式', 'Sort order')}">
                    <strong>${t('排序方式', 'Sort by')}</strong>
                    <button type="button" data-sort-by="default" aria-pressed="true">${t('默认', 'Default')}</button>
                    <button type="button" data-sort-by="views" aria-pressed="false">${t('曝光', 'Views')}</button>
                    <button type="button" data-sort-by="ratio" aria-pressed="false">${t('曝光倍数', 'Ratio')}</button>
                    <button type="button" data-sort-by="bookmark" aria-pressed="false">${t('收藏率', 'Save rate')}</button>
                  </div>
                  <div class="xb-filter-actions">
                    <button type="button" id="xb-reset">${t('重置', 'Reset')}</button>
                    <button type="button" id="xb-done">${t('完成', 'Done')}</button>
                  </div>
                </div>
              </details>
            </div>
          </div>
          <div class="xb-tabs-bar">
            <button class="xb-step" type="button" id="xb-prev" aria-label="${t('向左滚动榜单', 'Scroll boards left')}" hidden>${ico('chevron')}</button>
            <div class="xb-tablist" role="tablist" aria-label="${t('切换 X 实时榜单', 'Switch live X boards')}">${tabsHtml}</div>
            <button class="xb-step" type="button" id="xb-next" aria-label="${t('向右滚动榜单', 'Scroll boards right')}" hidden>${ico('chevron')}</button>
          </div>
          <div id="xb-panel" role="tabpanel" aria-labelledby="xb-tab-speed" tabindex="0">
            <table class="xb-table" aria-describedby="xb-board-note">
              <caption class="sr-only"><span id="xb-board-title">${t('24h 飙升最快', 'Trending 24h')}</span>
                <span id="xb-board-note">${t('近 24 小时，按每小时曝光排序', 'Last 24h, ranked by views per hour')}</span>
              </caption>
              <thead id="xb-thead">
                <tr>
                  <th scope="col">${t('排名', '#')}</th>
                  <th scope="col">${t('推文内容', 'Post & creator')}</th>
                  <th scope="col" class="is-num" aria-sort="descending">${t('每小时曝光', 'Views / hr')}</th>
                  <th scope="col" class="is-num">${t('总曝光', 'Total views')}</th>
                  <th scope="col" class="is-num">${t('收藏率', 'Save rate')}</th>
                </tr>
              </thead>
              <tbody id="xb-tbody">${initialSpeedRows}</tbody>
            </table>
          </div>
          <div class="xb-pager" hidden>
            <span id="xb-range" aria-live="polite"></span>
            <nav id="xb-pages" aria-label="${t('榜单分页', 'Board pages')}"></nav>
          </div>
          <div class="xb-table-foot">
            <span>${t('把榜单装进 X，随时收藏选题、起草推文。', 'Browse these boards and draft posts inside X.')}</span>
            <a href="${installFoot}">${t('免费安装 XPilot ↗', 'Install XPilot for Chrome ↗')}</a>
          </div>
        </div>

        <aside class="xb-aside" aria-label="${t('涨粉榜与 XPilot 插件', 'Top creators and XPilot extension')}">
          <div class="xb-side-card">
            <div class="xb-side-head">
              <h2>${ico('users')}${t('昨日涨粉榜', 'Top creators')}</h2>
              <button type="button" class="xb-side-more" data-jump-board="creators">${t('查看全部', 'See all')}${ico('chevron')}</button>
            </div>
            <ol id="xb-creators-rail" class="xb-creator-list">${initialCreatorsRail}</ol>
          </div>
          <div class="xb-plugin-card">
            <div class="xb-plugin-head">${logo}XPilot</div>
            <h2>${t('在 X 侧栏直接看热榜', 'Live boards inside X')}</h2>
            <ul class="xb-plugin-list">
              <li>${ico('check')}${t('刷推时查看每小时曝光量', 'See hourly views in your feed')}</li>
              <li>${ico('check')}${t('关注的博主发新帖，及时收到提醒', 'Get alerts when creators post')}</li>
              <li>${ico('check')}${t('用 AI 批量写稿，提交到 X 原生排期', 'Draft with AI and schedule on X')}</li>
            </ul>
            <a class="xb-plugin-cta" href="${installRail}">${ico('chrome')}${t('免费添加到 Chrome', 'Add to Chrome Free')}</a>
            <p>${t('免费试用 7 天 · 无需绑卡', '7-day free trial · No card required')}</p>
          </div>
        </aside>
      </div>
    </section>

    <section id="articles-gallery" class="xb-articles" aria-labelledby="xb-art-heading">
      <div class="xb-wrap">
        <div class="xb-art-head">
          <div class="xb-art-title-wrap">
            <h2 id="xb-art-heading">${t('热门文章', 'Featured X Articles')}</h2>
            <span id="xb-art-count" class="xb-art-count">${t(`${articlesCount} 篇`, `${articlesCount} articles`)}</span>
          </div>
          <label class="xb-query">${ico('search')}<input id="xb-art-search" class="xb-search" type="search" placeholder="${t('搜索文章或作者', 'Search articles')}" aria-label="${t('搜索热门文章', 'Search featured articles')}"></label>
        </div>
        <div class="xb-art-tabs" role="tablist" aria-label="${t('按分区筛选热门文章', 'Filter articles by region')}">
          <button type="button" class="xb-art-tab" role="tab" aria-controls="xb-art-grid" id="xb-region-all" tabindex="0" data-art-region="all" aria-selected="true">${t('全部', 'All')}</button>
          <button type="button" class="xb-art-tab" role="tab" aria-controls="xb-art-grid" id="xb-region-cn" tabindex="-1" data-art-region="cn" aria-selected="false">${t('中文原创', 'Chinese Original')}</button>
          <button type="button" class="xb-art-tab" role="tab" aria-controls="xb-art-grid" id="xb-region-trans" tabindex="-1" data-art-region="trans" aria-selected="false">${t('海外精译', 'Translated')}</button>
          <button type="button" class="xb-art-tab" role="tab" aria-controls="xb-art-grid" id="xb-region-gl" tabindex="-1" data-art-region="gl" aria-selected="false">${t('全球英文', 'Global English')}</button>
        </div>
        <div id="xb-art-grid" class="xb-art-grid" role="tabpanel" aria-labelledby="xb-region-all">${initialArticlesHtml}</div>
        <div class="xb-art-more-wrap">
          <button id="xb-art-more" type="button" class="xb-art-more">${t(`展开全部 ${articlesCount} 篇热门文章`, `Show all ${articlesCount} articles`)}</button>
        </div>
      </div>
    </section>

    <section id="breakouts" class="xb-overview" aria-labelledby="xb-ov-title">
      <div class="xb-wrap">
        <div class="xb-ov-head">
          <h2 id="xb-ov-title">${t('细分爆款速览', 'Board Highlights')}</h2>
          <p>${t('从小号爆款、短时增长和海外热帖中找选题', 'Small-account breakouts, 6h rising spikes and early global topics at a glance')}</p>
        </div>
        <div class="xb-ov-grid">
          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('低粉爆款榜', 'Small-Account Breakouts')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="small">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('单帖曝光量与作者粉丝数的比值', 'Under 10K followers · Breakout multiplier shown')}</p>
            <ol id="xb-mini-small" class="xb-mini-list">${miniListHtml('small', 4)}</ol>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('6h 上升最快', 'Rising in 6 Hours')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="rising">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('近 6–8 小时新帖 · 按每小时曝光增速排序', 'Fresh posts (last 6–8h) ranked by views/hour')}</p>
            <ol id="xb-mini-rising" class="xb-mini-list">${miniListHtml('rising', 4)}</ol>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${t('海外热榜', 'Global Radar')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="overseas">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('按海外帖子的总曝光排序', 'Surging global topics before local saturation')}</p>
            <ol id="xb-mini-overseas" class="xb-mini-list">${miniListHtml('overseas', 4)}</ol>
          </article>
        </div>
      </div>
    </section>
    ${seedScript}`;
}

module.exports = { renderBoardsHub };
