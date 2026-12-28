'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { esc, cwsUrl, logo } = require('./seo-shared');

const { pageSize, parseCount, metricValue, fmtCompact, fmtRatio } = require('../boards');
const { cleanPayload } = require('../board-source');
const englishTopics = require('../data/board-topics-en.json');
const DATA_PATH = path.join(__dirname, '../data/boards.json');

const icons = {
  chrome: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 3.8 6M15.5 14l-4.6 7.8',
  play: 'M9.6 7.6 16.6 12l-7 4.4Z',
  hot: 'M12 1c1 5-4 6-3 11-1.9-.9-2.6-2.5-2.6-4.2C-1 17 6.3 22 10.3 22c-2.8-2.5-.8-5.5 1.5-8.1.7 3.2 5 4.3 1.9 8.1C19 21.5 22 17 20 11c-.9 1-1.7 1.7-2.6 2C18 7.4 15.5 4.1 12 1Z',
  pie: 'M21 14A9 9 0 1 1 10 3v11ZM14 2v8h8a9 9 0 0 0-8-8Z',
  trend: 'M3 17 10 10l4 4 8-9M15 5h7v7',
  copy: 'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
  chevron: 'm9 6 6 6-6 6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0ZM16 16l5 5',
  check: 'M20 6 9 17l-5-5',
  refresh: 'M21 11a9 9 0 0 0-15.4-5.4L3 8M3 3v5h5M3 13a9 9 0 0 0 15.4 5.4L21 16M21 21v-5h-5',
};

function ico(name) {
  return `<svg class="n-icon xb-${name}-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}

function topicFor(row) {
  const path = new URL(row.url).pathname;
  // X also serves author-neutral permalinks for the same numeric status ID.
  const neutral = /^\/i\/(?:web\/)?status\/(\d+)\/?$/.exec(path);
  if (neutral) return englishTopics['post-' + neutral[1]];
  const match = /^\/(\w{1,15})\/status\/(\d+)\/?$/.exec(path);
  if (match && ('@' + match[1]).toLowerCase() === row.handle?.toLowerCase()) {
    return englishTopics['post-' + match[2]];
  }
}

function englishPreview(row, key) {
  // A translated headline is not available for every post. Describe the actual
  // media and author rather than guessing a translation or changing the ranks.
  const { title, author, handle, mediaType, duration, region, excerpt, metric, followers, ...item } = row;
  const latin = value => value && /[A-Za-z]/.test(value) &&
    /^[\p{Script=Latin}\p{N}\p{M}\p{P}\p{S}\s]+$/u.test(value) && !/^https?:\/\/\S+$/.test(value);
  const account = row.url.match(/^https:\/\/x\.com\/(?!i\/)([A-Za-z0-9_]{1,15})\/status\/\d+/i)?.[1];
  const tag = [handle, author].find(text => /^@[A-Za-z0-9_]{1,15}$/.test(text || '')) || (account && '@' + account);
  const media = { video: 'Video', photo: 'Photo', text: 'Post', article: 'Article' };
  if (Object.hasOwn(media, mediaType)) item.mediaType = mediaType;
  if (item.mediaType === 'video' && /^\d{1,3}:\d\d(?::\d\d)?$/.test(duration)) item.duration = duration;
  if (['cn', 'trans', 'gl'].includes(region)) item.region = region;
  if (latin(excerpt)) item.excerpt = excerpt;
  item.metric = parseCount(metric);
  if (followers != null) item.followers = parseCount(followers);

  const topic = topicFor(row);
  if (topic) {
    item.title = topic;
    item.author = tag;
  } else if (latin(title)) {
    item.title = title;
    if (tag && title !== tag) item.author = tag;
  } else if (key === 'creators') {
    item.title = tag || 'X creator';
  } else {
    const kind = row.search ? 'X search' : media[item.mediaType] || 'Post';
    item.title = kind + (tag ? ' by ' + tag : '') + (item.duration ? ' · ' + item.duration : '');
  }
  return item;
}

function renderBoardsHub(lang, snapshot = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'))) {
  const zh = lang === 'zh';
  const t = (a, b) => (zh ? a : b);
  const data = cleanPayload(snapshot);
  if (!data) throw new Error('Invalid or incomplete rankings in data/boards.json');
  // Serve the very same rows as static HTML and as a small interactive fallback.
  const lists = {};
  for (const [key, rows] of Object.entries(data.lists)) {
    const preview = rows.slice(0, key === 'speed' ? pageSize : 6);
    lists[key] = zh ? preview : preview.map(row => englishPreview(row, key));
  }
  // Include English summaries only for posts in this snapshot. Never ship the
  // full historical translation table or use the position as an identifier.
  const topics = {};
  if (!zh) {
    for (const row of Object.values(data.lists).flat()) {
      const topic = topicFor(row);
      if (topic) topics[new URL(row.url).pathname] = topic;
    }
  }
  const seed = JSON.stringify({ at: data.at, lists, ...(!zh && { topics }) }).replace(/</g, '\\u003c');
  const seedScript = `<script id="xb-seed-data" type="application/json">${seed}</script>`;
  const timestamp = new Date(data.at).toISOString();
  const snapshotTime = new Date(data.at + (zh ? 8 * 3600000 : 0)).toISOString().slice(5, 16).replace('T', ' ');
  const compact = n => fmtCompact(n, zh) || '—';
  const prefix = zh ? '' : '/en';
  const boardLink = (key, label) => `<a class="xb-board-link" href="${prefix}/boards/${key}/">${esc(label)}<span aria-hidden="true"> ↗</span></a>`;
  const installHero = esc(cwsUrl('home_spotlight_' + lang));
  const installRail = esc(cwsUrl('home_rail_plugin_' + lang));
  const installFoot = esc(cwsUrl('home_board_footer_' + lang));

  const totalBoardEntries = Object.values(data.lists).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
  const topSpeedVal = Math.max(0, ...data.lists.speed.map(r => Number(r.viewsPerHour ?? parseCount(r.metric)) || 0));
  const topSpeedLabel = topSpeedVal > 0 ? compact(topSpeedVal) + t('/时', '/h') : '—';

  const tabsDef = [
    ['speed', t('24h 飙升榜', 'Trending 24h')],
    ['views', t('24h 曝光榜', 'Most viewed')],
    ['small', t('低粉爆款', 'Breakouts')],
    ['rising', t('短时上升', 'Rising')],
    ['overseas', t('海外热榜', 'Global')],
    ['articles', t('热门长文', 'Articles')],
    ['creators', t('涨粉博主', 'Creators')],
  ];
  const tabsHtml = tabsDef.map(([key, label], i) =>
    `<button type="button" class="xb-tab" role="tab" id="xb-tab-${key}" aria-controls="xb-panel" data-board="${key}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(label)}<span hidden></span></button>`
  ).join('');

  // Keep the first page in source order, with the same columns as the interactive board.
  const initialSpeedRows = lists.speed.map((row, idx) => {
      const rank = idx + 1;
      const rate = metricValue(row, 'bookmark');
      const byline = [row.handle || row.author, row.createdAt && new Date(row.createdAt).toISOString().slice(0, 10)].filter(Boolean).join(' · ');
      return `<tr>
        <th scope="row" class="xb-rank"><span data-rank="${rank}">${rank}</span></th>
        <td class="xb-post-cell">
          <div class="xb-row-flex">
            <span class="xb-thumb">${row.mediaType === 'video'
              ? '<span class="xb-video-ph"><span>▶</span></span>'
              : `<span class="xb-text-card"><span class="xb-tc-sheet"><span class="xb-tc-top"><span class="xb-tc-who"><span class="xb-tc-av">${esc(([...(String(row.author || row.handle || 'X').replace(/^@/, '').trim())][0] || 'X').toUpperCase())}</span><span class="xb-tc-bar"></span></span><span class="xb-tc-mark">“</span></span><span class="xb-tc-lines"><i></i><i></i></span></span></span>`}</span>
            <div class="xb-post-info">
              <a class="xb-post-link" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.title)}</a>
              ${byline ? `<div class="xb-post-sub"><span>${esc(byline)}</span></div>` : ''}
            </div>
          </div>
        </td>
        <td class="is-num xb-metric" data-label="${t('每小时曝光', 'Views / hr')}">${compact(row.viewsPerHour ?? parseCount(row.metric))}</td>
        <td class="is-num" data-label="${t('总曝光', 'Total views')}">${compact(row.views)}</td>
        <td class="is-num" data-label="${t('收藏率', 'Save rate')}">${Number.isFinite(rate) ? rate.toFixed(2) + '%' : '—'}</td>
        <td class="xb-action"></td>
      </tr>`;
    }).join('');

  const initialCreatorsRail = lists.creators.map((row, idx) => `<li>
        <a class="xb-creator-row" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
          <span class="xb-creator-rank" data-rank="${idx + 1}">${idx + 1}</span>
          <span class="xb-creator-av">${esc([...(row.title.replace(/^@/, '') || 'X')][0])}</span>
          <span class="xb-creator-info">
            <span class="xb-creator-name">${esc(row.title)}</span>
            ${row.author ? `<span class="xb-creator-handle">${esc(row.author)}</span>` : ''}
          </span>
          <span class="xb-creator-gain">+${metricValue(row, 'growth').toLocaleString('en-US')}</span>
        </a>
      </li>`).join('');

  const articlesCount = data.lists.articles.length;
  const regionNames = {
    cn: t('中文原创', 'Chinese Original'),
    trans: t('海外精译', 'Translated'),
    gl: t('全球长文', 'Global Essay'),
  };
  const initialArticlesHtml = lists.articles.map((row, idx) => {
      const rank = idx + 1;
      const dateLabel = row.createdAt ? new Date(row.createdAt).toISOString().slice(5, 10).replace('-', '/') : '';
      const regLabel = regionNames[row.region] || t('X 深度长文', 'X Longform');
      const whoLabel = row.handle || row.author || 'X Article';
      return `<a class="xb-art-card" href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">
        <div class="xb-art-cover">
          <div class="xb-art-cover-ph">
            <span class="xb-art-ph-meta"><b>${esc(regLabel)}</b>${dateLabel ? `<i>${esc(dateLabel)}</i>` : ''}</span>
            <span class="xb-art-ph-quote">${esc(row.title)}</span>
            <span class="xb-art-ph-foot">${esc(whoLabel)}</span>
          </div>
          <span class="xb-art-rank" data-rank="${rank}">${rank}</span>
        </div>
        <div class="xb-art-body">
          <h3>${esc(row.title)}</h3>
          ${row.excerpt ? `<p class="xb-art-excerpt">${esc(row.excerpt)}</p>` : ''}
          <div class="xb-art-author">${esc(row.author || row.handle || '')}</div>
          <div class="xb-art-metrics">
            <span class="xb-art-metrics-left">
              ${Number.isFinite(row.views) ? `<span>${compact(row.views)}${t(' 曝光', ' views')}</span>` : ''}
              <strong>${compact(metricValue(row, 'saves'))}${t(' 收藏', ' saves')}</strong>
            </span>
            <span>↗</span>
          </div>
        </div>
      </a>`;
    }).join('');

  const miniListHtml = (key, limit) => {
    return lists[key].slice(0, limit).map((row) => {
      const val = key === 'small'
        ? fmtRatio(metricValue(row, 'ratio'))
        : key === 'rising'
          ? compact(parseCount(row.metric)) + t('/时', '/h')
          : compact(parseCount(row.metric)) + t(' 曝光', ' views');
      const followers = compact(parseCount(row.followers));
      const meta = [row.handle || row.author, key === 'small' && row.followers ? t(`粉丝 ${followers}`, `${followers} followers`) : ''].filter(Boolean).join(' · ');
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

  return `
    <section class="xb-banner" aria-labelledby="xb-headline">
      <img class="xb-banner-bg" src="/assets/hero-flight.jpg" width="2172" height="724" alt="${t('蓝色纸飞机飞过雪山', 'A blue paper plane over snow-capped peaks')}" aria-hidden="true" fetchpriority="high">
      <div class="xb-banner-inner">
        <h1 id="xb-headline">${t('用 XPilot 看<span>推特热榜与爆款流速</span>', 'XPilot <span>for X (Twitter)</span>')}</h1>
        <p class="xb-banner-sub">${t('免登录浏览 7 大 X 实时榜单与长文库；装入 Chrome 侧栏即可看每小时浏览量、查博主 7 天爆款、AI 分身写稿与原生排期。', 'Explore seven live X rankings and top articles for free. Add the Chrome sidebar for hourly views, 7-day creator tops, AI voice drafting and native scheduling.')}</p>
        <div class="xb-banner-actions">
          <a class="xb-banner-cta" href="${installHero}">${ico('chrome')}${t('免费添加到 Chrome', 'Add to Chrome Free')}</a>
          <button id="xb-copy-install" type="button" class="xb-banner-cta" hidden>${ico('copy')}${t('复制安装链接', 'Copy install link')}</button>
          <button id="play-all" type="button" class="xb-banner-demo">${ico('play')}${t('看 48 秒演示', 'Watch demo · 48s')}</button>
          <small>${t('免费试用 7 天 · 无需绑卡 · 普通 X 账号可用','7 days free · No card needed · Works on free X')}</small>
        </div>
        <div class="xb-banner-telemetry" aria-label="${t('榜单实时概况', 'Live board overview')}">
          <a href="#boards"><strong>7</strong> ${t(`大榜单 · ${totalBoardEntries} 条样本`, `live boards · ${totalBoardEntries} ranked entries`)}</a>
          <a href="${prefix}/boards/speed/">${t('榜首流速', 'Peak pace')} <strong>${esc(topSpeedLabel)}</strong></a>
          <a href="#articles-gallery"><strong>${articlesCount}</strong> ${t('篇高收藏长文', 'featured X Articles')}</a>
          <a href="${prefix}/features/top-tweets-by-user/">${t('查任意博主 7 天热门帖 →', 'Find top posts by @handle →')}</a>
        </div>
        <div id="xb-install-hint" role="status" hidden></div>
      </div>
    </section>

    ${require('./studio').shortcuts(lang)}
    <section class="xb-hub" aria-labelledby="xb-hub-title">
      <div class="xb-wrap xb-grid">
        <div id="boards" class="xb-main-card">
          <div class="xb-toolbar">
            <div class="xb-toolbar-meta">
              <h2 id="xb-hub-title">${ico('hot')}${t('实时热榜', 'Live boards')}</h2>
              <span id="xb-board-stamp" class="xb-toolbar-stamp is-offline" role="status"><time datetime="${timestamp}">${t('快照', 'Snapshot')} · ${snapshotTime} ${t('北京时间', 'UTC')}</time></span>
              <button id="xb-refresh" type="button" aria-label="${t('刷新榜单', 'Refresh boards')}" title="${t('刷新榜单', 'Refresh boards')}">${ico('refresh')}</button>
            </div>
            <div class="xb-toolbar-controls">
              <label class="xb-query">${ico('search')}<input id="xb-search" class="xb-search" type="search" placeholder="${t('搜索推文或博主', 'Search boards')}" aria-label="${t('在七个榜单中搜索推文或博主', 'Search posts or creators across boards')}"></label>
              <button type="button" id="xb-mix-toggle" aria-expanded="false" aria-controls="xb-insights" aria-label="${t('内容分布','Post mix')}" hidden>${ico('pie')}</button>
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
                    <button type="button" data-media-filter="unknown" aria-pressed="false" hidden>${t('未分类', 'Other')}</button>
                  </div>
                  <div class="xb-filter-group" role="group" aria-label="${t('排序方式', 'Sort order')}">
                    <strong>${t('排序方式', 'Sort by')}</strong>
                    <button type="button" data-sort-by="default" aria-pressed="true">${t('默认', 'Default')}</button>
                    <button type="button" data-sort-by="speed" aria-pressed="false">${t('每小时曝光', 'Views / hr')}</button>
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
          <div class="xb-active-filters" hidden>
            <span id="xb-results" role="status"></span>
            <button type="button" id="xb-clear">${t('清除筛选', 'Clear filters')}</button>
          </div>
          <div id="xb-panel" role="tabpanel" aria-labelledby="xb-tab-speed" tabindex="0" data-nosnippet>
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
                  <th scope="col" class="xb-action"><span class="sr-only">${t('收藏', 'Save')}</span></th>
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
            <span>${t('数据来自 xbangdan.com', 'Data from xbangdan.com')} · <a href="${prefix}/features/x-trend-finder/">${t('指标说明', 'Metrics guide')}</a></span>
            <span class="xb-foot-actions">
              <button type="button" id="xb-export-csv" class="xb-export-btn" hidden>${t('导出当前榜单 CSV', 'Export board CSV')}</button>
              <a id="xb-full-board" href="${prefix}/boards/speed/">${t('完整榜单与数据', 'Full rankings and data')} ↗</a>
              <a href="${installFoot}">${t('免费安装 XPilot ↗', 'Install XPilot for Chrome ↗')}</a>
            </span>
          </div>
        </div>

        <aside class="xb-aside" aria-label="${t('榜单分析、涨粉榜与 XPilot 插件', 'Board insights, top creators and XPilot extension')}">
          <section class="xb-side-card xb-insights" id="xb-insights" aria-labelledby="xb-insight-title" hidden>
            <div class="xb-side-head">
              <h2 id="xb-insight-title">${ico('pie')}${t('内容分布', 'Post mix')}</h2>
              <div class="xb-modes" role="group" aria-label="${t('统计方式','Measure by')}">
                <button type="button" data-measure="count" aria-pressed="true">${t('数量', 'Posts')}</button>
                <button type="button" data-measure="views" aria-pressed="false">${t('曝光', 'Views')}</button>
              </div>
            </div>
            <div class="xb-mix">
              <div class="xb-donut" aria-hidden="true"><svg viewBox="0 0 100 100"></svg><strong></strong><span></span></div>
              <div class="xb-legend" role="group" aria-label="${t('按推文类型筛选', 'Filter by post type')}"></div>
            </div>
          </section>
          <div class="xb-side-card">
            <div class="xb-side-head">
              <h2>${ico('trend')}${boardLink('creators', t('昨日涨粉榜', 'Top creators'))}</h2>
              <button type="button" class="xb-side-more" data-jump-board="creators">${t('查看全部', 'See all')}${ico('chevron')}</button>
            </div>
            <div data-nosnippet><ol id="xb-creators-rail" class="xb-creator-list">${initialCreatorsRail}</ol></div>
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
            <h2 id="xb-art-heading">${boardLink('articles', t('热门文章', 'Featured X Articles'))}</h2>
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
        <div id="xb-art-grid" class="xb-art-grid" role="tabpanel" aria-labelledby="xb-region-all" data-nosnippet>${initialArticlesHtml}</div>
        <div class="xb-art-more-wrap">
          <button id="xb-art-more" type="button" class="xb-art-more">${t(`展开全部 ${articlesCount} 篇热门文章`, `Show all ${articlesCount} articles`)}</button>
        </div>
      </div>
    </section>

    <section id="breakouts" class="xb-overview" aria-labelledby="xb-ov-title">
      <div class="xb-wrap">
        <div class="xb-ov-head">
          <h2 id="xb-ov-title">${t('细分爆款速览', 'Board Highlights')}</h2>
          <p>${t('想按总浏览量找热门推文？查看', 'Looking for the most viewed posts? See the ')}${boardLink('views', t('24 小时曝光榜', '24-hour views ranking'))}</p>
        </div>
        <div class="xb-ov-grid">
          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${boardLink('small', t('低粉爆款榜', 'Small-Account Breakouts'))}</h3>
              <button type="button" class="xb-side-more" data-jump-board="small">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('单帖曝光量与作者粉丝数的比值', 'Post views divided by the author’s follower count')}</p>
            <div data-nosnippet><ol id="xb-mini-small" class="xb-mini-list">${miniListHtml('small', 4)}</ol></div>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${boardLink('rising', t('短时上升榜', 'Rising posts'))}</h3>
              <button type="button" class="xb-side-more" data-jump-board="rising">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('近期新帖，按每小时曝光排序', 'Recent posts by views per hour')}</p>
            <div data-nosnippet><ol id="xb-mini-rising" class="xb-mini-list">${miniListHtml('rising', 4)}</ol></div>
          </article>

          <article class="xb-mini-board">
            <div class="xb-mini-head">
              <h3>${boardLink('overseas', t('海外热榜', 'Global Radar'))}</h3>
              <button type="button" class="xb-side-more" data-jump-board="overseas">${t('完整榜', 'Full board')}${ico('chevron')}</button>
            </div>
            <p class="xb-mini-sub">${t('按海外帖子的总曝光排序', 'Surging global topics before local saturation')}</p>
            <div data-nosnippet><ol id="xb-mini-overseas" class="xb-mini-list">${miniListHtml('overseas', 4)}</ol></div>
          </article>
        </div>
      </div>
    </section>
    ${seedScript}`;
}

module.exports = { renderBoardsHub, englishPreview };
