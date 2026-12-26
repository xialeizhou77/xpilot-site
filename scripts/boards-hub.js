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
  refresh: 'M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5',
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
  const v = parseCount(row.metric);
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
    ['rising', t('6h 上升榜', 'Rising 6h')],
    ['small', t('低粉爆款榜', 'Breakouts')],
    ['overseas', t('海外在火', 'Global Radar')],
    ['articles', t('热门长文榜', 'Top Articles')],
    ['creators', t('涨粉博主榜', 'Top Creators')],
  ];

  const tabsHtml = tabsDef.map(([key, label], i) => {
    const count = (lists[key] || []).length;
    return `<button type="button" class="xb-tab" role="tab" id="xb-tab-${key}" data-board="${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"${i === 0 ? ' focusgroupstart' : ''}><span>${esc(label)}</span>${count ? `<span class="xb-tab-count">${count}</span>` : ''}</button>`;
  }).join('');

  // Keep English static HTML free of Chinese tweets; hydrate live via boards.js.
  // Chinese homepage statically renders all initial rows for instant first paint & SEO.
  const initialSpeedRows = zh
    ? (lists.speed || []).map((row, idx) => {
      const rank = idx + 1;
      return `<tr>
        <th scope="row" class="xb-rank${rank <= 3 ? ' is-top' : ''}">${rank}</th>
        <td class="xb-post-cell">
          <a class="xb-post-link" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.title)}</a>
          ${row.author ? `<div class="xb-post-sub"><span>${esc(row.author)}</span></div>` : ''}
        </td>
        <td class="is-num ${rank <= 3 ? 'xb-metric-hot' : 'xb-metric-strong'}" data-label="每小时曝光">${esc(row.metric)}/时</td>
        <td class="is-num"><a class="xb-row-act" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">原帖 ↗</a></td>
      </tr>`;
    }).join('')
    : `<tr><td class="xb-empty" colspan="4">Loading live X board rankings…</td></tr>`;

  const initialCreatorsRail = zh
    ? (lists.creators || []).slice(0, 9).map((row, idx) => `<li>
        <a class="xb-creator-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <span class="xb-creator-rank${idx < 3 ? ' is-top' : ''}">${idx + 1}</span>
          <span class="xb-creator-info">
            <span class="xb-creator-name">${esc(row.title)}</span>
            <span class="xb-creator-handle">${esc(row.author || '')}</span>
          </span>
          <span class="xb-creator-gain">+${esc(String(row.metric || '').replace(/^\+/, ''))} 粉</span>
        </a>
      </li>`).join('')
    : `<li><div class="xb-empty">Loading top creators…</div></li>`;

  const miniListHtml = (key, limit) => {
    if (!zh) return `<li><div class="xb-empty">Loading live rankings…</div></li>`;
    return (lists[key] || []).slice(0, limit).map((row) => {
      const val = key === 'small'
        ? (breakoutRatio(row) || `${row.metric} 曝光`)
        : key === 'articles'
          ? `${row.metric} 收藏`
          : `${row.metric} 曝光`;
      const meta = [row.author, key === 'small' && row.followers ? `粉丝 ${row.followers}` : ''].filter(Boolean).join(' · ');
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
            <p>${t('把插件里的 7 张实时榜单全部搬到网页端免登直看；装上 XPilot Chrome 插件，在 X 侧栏同步盯大V小铃铛、看流速、一键分身写稿排期。', 'Browse all 7 live X rankings right here without signing in. Install the XPilot Chrome extension to track VIP bells, live velocity, AI drafting and native scheduling inside X.')}</p>
          </div>
          <div class="xb-ext-spot" aria-label="${t('XPilot Chrome 插件入口', 'XPilot Chrome Extension')}">
            <div class="xb-ext-id">
              <img class="xb-ext-icon" src="/assets/icon.png?v=alpine1" width="44" height="44" alt="XPilot" fetchpriority="high">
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
        <nav class="xb-rail" aria-label="${t('榜单与免费工具快捷入口', 'Quick access to boards and free tools')}">
          <a class="xb-rail-link" href="#boards" data-jump-board="speed">${ico('trend')}${t('24h 飙升榜', 'Trending 24h')}</a>
          <a class="xb-rail-link" href="#boards" data-jump-board="small">${ico('spark')}${t('低粉爆款榜', 'Breakouts')}</a>
          <a class="xb-rail-link" href="#boards" data-jump-board="creators">${ico('users')}${t('涨粉博主榜', 'Top Creators')}</a>
          <a class="xb-rail-link" href="#boards" data-jump-board="articles">${ico('book')}${t('热门长文榜', 'Top Articles')}</a>
          <span class="xb-rail-sep" aria-hidden="true"></span>
          <a class="xb-rail-link" href="${pfx}/tools/x-search-builder/">${ico('search')}${t('X 高级搜索', 'X Search Builder')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-post-checker/">${ico('check')}${t('发帖前检查', 'Post Checker')}</a>
          <a class="xb-rail-link" href="${pfx}/tools/x-payout-calculator/">${ico('payout')}${t('500K 收益计算器', 'Payout Calculator')}</a>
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
            <div class="xb-table-wrap" tabindex="0" role="region" aria-labelledby="xb-board-title">
              <table class="xb-table">
                <thead id="xb-thead">
                  <tr>
                    <th scope="col">${t('排名', '#')}</th>
                    <th scope="col">${t('原帖与话题', 'Post / Topic')}</th>
                    <th scope="col" class="is-num">${t('每小时曝光', 'Views / hr')}</th>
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

    <section id="breakouts" class="xb-overview" aria-labelledby="xb-ov-title">
      <div class="xb-wrap">
        <div class="xb-ov-head">
          <h2 id="xb-ov-title">${t('细分爆款速览', 'Board Highlights')}</h2>
          <p>${t('除了全站 24h 热榜，还把小号黑马、深度长文与海外蓝海拆开直看', 'Small-account breakouts, top bookmarked articles and early global topics at a glance')}</p>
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
              <h3>${t('热门长文榜', 'Top X Articles')}</h3>
              <button type="button" class="xb-side-more" data-jump-board="articles">${t('完整榜 →', 'Full board →')}</button>
            </div>
            <p class="xb-mini-sub">${t('近 7 天中文区高收藏深度文章', 'Most bookmarked long-form posts in 7 days')}</p>
            <ol id="xb-mini-articles" class="xb-mini-list">${miniListHtml('articles', 5)}</ol>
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
