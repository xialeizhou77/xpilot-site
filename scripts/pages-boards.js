'use strict';

// Reports use the exact local snapshot rendered on the home page. No runtime
// fetch or UI interaction is required to read a ranking or follow an X link.
const S = require('./seo-shared');
const { cleanPayload } = require('../board-source');
const { metricValue, parseCount, fmtRatio } = require('../boards');
const { englishPreview } = require('./boards-hub');

const boards = {
  speed: {
    name: ['24 小时飙升榜', 'Trending in 24h'], metric: 'speed',
    title: ['推特热榜 · 24 小时飙升推文', 'Trending X (Twitter) posts by views per hour'],
    note: ['按发布以来平均每小时浏览量观察近 24 小时的热门推文。点同一条推文的曝光榜名次，可以看它的累计浏览量是否也在前列。',
      'Find fast-moving posts in the 24-hour sample. Follow a post’s rank on Most viewed to see whether its total reach also stands out.'],
  },
  views: {
    name: ['24 小时曝光榜', 'Most viewed'], metric: 'views',
    title: ['X（推特）24 小时热门推文浏览量排行', 'Most viewed X (Twitter) posts in 24 hours'],
    note: ['对比近 24 小时入榜推文的累计浏览量。越早发布的帖子积累浏览的时间越长，结合每小时浏览量，能分辨新帖和已传播多时的帖子。',
      'Compare total views in the 24-hour sample. Older posts have had longer to accumulate views, so check their hourly averages alongside the totals.'],
  },
  small: {
    name: ['低粉爆款榜', 'Breakouts'], metric: 'ratio',
    title: ['推特低粉爆款榜 · 小账号推文浏览量与粉丝数对比', 'Small accounts breaking out on X (Twitter)'],
    note: ['浏览量除以作者粉丝数，得到曝光倍数。一个有 500 位粉丝的账号拿到 2 万次浏览，相当于 40 倍。粉丝基数越小，单条推文越容易拉高这个比值。',
      'Divide post views by the author’s follower count. A post with 20,000 views from an account with 500 followers reaches 40×. Very small audiences can amplify this ratio.'],
  },
  rising: {
    name: ['短时上升榜', 'Rising posts'], metric: 'speed',
    title: ['X（推特）短时上升榜 · 新推文每小时浏览量', 'Rising posts on X (Twitter) and hourly view rates'],
    note: ['从较新的推文里找出传播较快的帖子。对照 24 小时飙升榜，查看哪些帖子已经进入更长周期的榜单。刚发帖时，少量浏览也会明显改变小时均值。',
      'Look for recent posts that also appear on the 24-hour chart. Early averages can shift quickly because even a few views affect the rate on a new post.'],
  },
  overseas: {
    name: ['海外热榜', 'Global'], metric: 'views',
    title: ['推特海外热榜 · 全球热门推文与原帖', 'Global X (Twitter) trends and popular posts'],
    note: ['查看海外热门推文的浏览量、作者和收藏率。部分标题为译文，引用前请打开 X 原帖，核对作者、时间和上下文。',
      'Compare views, authors and save rates for a selection of international posts. Open the original on X for language, context and publication time.'],
  },
  articles: {
    name: ['热门长文榜', 'Articles'], metric: 'saves',
    title: ['推特热门长文榜 · X Articles 文章与收藏数据', 'Popular X (Twitter) Articles and bookmark counts'],
    note: ['长文按中文原创、译文和全球文章分组展示。比较不同流量的文章时，除了看收藏总数，也可以看收藏率，也就是收藏数占浏览量的比例。',
      'Browse X Articles grouped by Chinese originals, translations and international posts. Compare bookmark counts with saves per view to spot articles readers keep even at lower reach.'],
  },
  creators: {
    name: ['涨粉博主榜', 'Creators'], metric: 'growth',
    title: ['推特涨粉榜 · X 博主单日涨粉与粉丝总数', 'X (Twitter) creator rankings by daily follower gain'],
    note: ['查看采集日前一天的新增粉丝数和账号粉丝总数。打开博主主页，结合当天发帖和互动情况复盘。榜单无法确定是哪一条推文带来了关注。',
      'Compare follower gains for the day before collection with each account’s audience size. Visit the profile to review posts and conversations. These figures cannot attribute growth to a single post.'],
  },
};
const labels = {
  speed: ['浏览 / 小时', 'Views / hr'], views: ['浏览量', 'Views'], ratio: ['曝光倍数', 'Views / followers'],
  followers: ['粉丝数', 'Followers'], growth: ['单日涨粉', 'Daily gain'], bookmark: ['收藏率', 'Save rate'],
  saves: ['收藏数', 'Bookmarks'],
};
const keys = Object.keys(boards);
const boardPath = key => '/boards/' + key + '/';

function entryId(row, key) {
  const path = new URL(row.url).pathname;
  if (key === 'creators') {
    const match = /^\/(\w{1,15})\/?$/.exec(path);
    return match && 'creator-' + match[1].toLowerCase();
  }
  const match = /^\/(?:\w{1,15}|i\/web)\/status\/(\d{1,22})\/?$/.exec(path);
  return match && 'post-' + match[1];
}

function prepare(snapshot) {
  const data = cleanPayload(snapshot);
  if (!data) throw Error('Incomplete board data. Keep the previous snapshot.');
  const ranks = new Map();
  for (const key of keys) {
    const rows = data.lists[key];
    if (rows.length !== snapshot.lists[key].length) throw Error('Invalid source rows in ' + key);
    rows.forEach((row, i) => {
      const id = entryId(row, key);
      if (!id || row.search) throw Error('Expected an X post or creator permalink in ' + key);
      if (!ranks.has(id)) ranks.set(id, new Map());
      if (ranks.get(id).has(key)) throw Error('Duplicate ranking in ' + key);
      ranks.get(id).set(key, i + 1);
      row.id = id;
      // No query parameters, referral codes or fragments from external data.
      row.url = 'https://x.com' + new URL(row.url).pathname;
    });
  }
  return { lists: data.lists, at: data.at, ranks };
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = sorted.length;
  if (!n) return NaN;
  return (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2;
}

function metric(row, column) {
  const value = metricValue(row, column);
  if (Number.isFinite(value)) return value;
  return ['speed', 'views'].includes(column) ? parseCount(row.metric) : NaN;
}

function display(n, column) {
  if (!Number.isFinite(n)) return '—';
  if (column === 'ratio') return fmtRatio(n);
  if (column === 'bookmark') return n.toFixed(2) + '%';
  return (column === 'growth' ? '+' : '') + n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

function snippet(text, length) {
  const chars = Array.from(String(text || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim());
  return chars.slice(0, length).join('') + (chars.length > length ? '…' : '');
}

function account(row) {
  const handle = [row.handle, row.author].find(v => /^@\w{1,15}$/.test(v || ''));
  if (handle) return handle;
  const slug = new URL(row.url).pathname.split('/')[1];
  return slug === 'i' ? row.author || '' : '@' + slug;
}

// Use actual ranks from the captured sample. Metrics are enriched separately
// and can change between requests, so the largest figure may differ from #1.
function observation(rows, ranks, key, zh) {
  const t = (cn, en) => zh ? cn : en;
  const pair = { speed:'views', views:'speed', rising:'speed', small:'overseas', overseas:'small' }[key];
  if (pair) {
    const matches = rows.filter(row => ranks.get(row.id).has(pair));
    if (matches.length) {
      const first = matches[0];
      const here = ranks.get(first.id).get(key);
      const there = ranks.get(first.id).get(pair);
      const label = boards[pair].name[zh ? 0 : 1];
      const author = account(first);
      if (!author) return '';
      return t(`本榜有 ${matches.length} 条推文也进入了「${label}」。其中 ${author} 的推文在本榜排第 ${here}，在「${label}」排第 ${there}。`,
        `${matches.length} of these posts ${matches.length === 1 ? 'appears' : 'appear'} on ${label}. The post by ${author} ranks #${here} here and #${there} on ${label}.`);
    }
  }
  const by = boards[key].metric;
  const values = rows.map(row => metric(row, by));
  const middle = median(values);
  const index = key === 'articles' ? values.indexOf(Math.max(...values.filter(Number.isFinite))) : 0;
  const factor = values[index] / middle;
  if (!Number.isFinite(factor) || factor <= 1) return '';
  const author = account(rows[index]);
  if (!author) return '';
  const multiple = factor.toLocaleString('en-US', {maximumFractionDigits:1});
  if (key === 'articles') {
    return t(`第 ${index + 1} 篇来自 ${author}，收藏数为本期最高，约为全部入榜长文中位数的 ${multiple} 倍。`,
      `Article #${index + 1} by ${author} has the most bookmarks in this sample, about ${multiple} times the median.`);
  }
  return t(`排在第一的 ${author}，${labels[by][0]}约为本榜中位数的 ${multiple} 倍。`,
    `${author} ranks first, with about ${multiple} times the median for ${labels[by][1].toLowerCase()} on this board.`);
}

function renderBoardPage(lang, key, data) {
  const zh = lang === 'zh';
  const tr = pair => pair[zh ? 0 : 1];
  const t = (cn, en) => zh ? cn : en;
  const prefix = zh ? '' : '/en';
  const spec = boards[key];
  const rows = data.lists[key];
  const date = new Date(data.at).toISOString();
  const stamp = new Date(data.at + (zh ? 28800000 : 0)).toISOString().slice(0, 16).replace('T', ' ');
  const basePath = boardPath(key);
  const path = prefix + basePath;
  const primary = spec.metric;
  const secondary = { speed:'views', views:'speed', saves:'views', growth:'followers', ratio:'followers' }[primary];
  const values = rows.map(row => metric(row, primary));
  const center = median(values);
  const max = values.some(Number.isFinite) ? Math.max(...values.filter(Number.isFinite)) : NaN;
  const total = rows.length;
  const shared = rows.filter(row => data.ranks.get(row.id).size > 1).length;
  const summary = [
    [t('入榜数量', 'Entries'), total],
    [tr(labels[primary]) + t(' · 中位数', ' · median'), display(center, primary)],
    [tr(labels[primary]) + t(' · 最高值', ' · high'), display(max, primary)],
    key === 'creators'
      ? [t('粉丝数中位数', 'Median followers'), display(median(rows.map(row => metricValue(row, 'followers'))), 'followers')]
      : [t('同时上其他榜', 'Also on other boards'), shared],
  ];
  const title = tr(spec.title);
  const insight = observation(rows, data.ranks, key, zh);
  const description = t(`${stamp.slice(0, 10)}「${tr(spec.name)}」共收录 ${total} 项。`,
    `${tr(spec.name)} on X, ${stamp.slice(0, 10)} · ${total} entries. `) + (insight || tr(spec.note));
  const groups = new Map([
    ['cn', t('中文原创', 'Chinese original')], ['trans', t('译文', 'Translation')], ['gl', t('全球文章', 'International')],
  ]);
  const items = [];
  const list = rows.map((row, i) => {
    const { id, url } = row;
    const localized = zh ? row : englishPreview(row, key);
    const handle = account(row);
    const headline = snippet(localized.title, key === 'articles' ? 112 : 90) || handle || t('查看原帖', 'View post');
    const name = headline.includes(handle) ? headline : handle + ' · ' + headline;
    items.push([name, path + '#' + id]);
    const excerpt = key === 'articles' ? snippet(localized.excerpt, 80) : '';
    const extra = [secondary, ...(key === 'creators' ? [] : [primary === 'ratio' ? 'views' : 'bookmark'])];
    const links = [...data.ranks.get(id)].filter(([other]) => other !== key)
      .map(([other, rank]) => `<a href="${prefix}${boardPath(other)}#${id}">${tr(boards[other].name)} #${rank}</a>`);
    const main = values[i];
    const percentage = max && Number.isFinite(main) ? (main * 100 / max).toFixed(2) : 0;
    const posted = row.createdAt ? new Date(row.createdAt + (zh ? 28800000 : 0)).toISOString().slice(0,10) : '';
    const mediaMap = { video: t('视频', 'Video'), photo: t('图文', 'Photo'), article: t('长文', 'Article'), text: t('文字', 'Post') };
    const mediaTag = key !== 'creators' && key !== 'articles' && mediaMap[row.mediaType] ? mediaMap[row.mediaType] : '';
    const group = key === 'articles' && groups.get(row.region);
    const byline = [handle, (zh && row.author !== handle ? row.author : ''), mediaTag, group, posted, ...extra.map(col => {
      const n = metricValue(row, col);
      return Number.isFinite(n) ? tr(labels[col]) + ' ' + display(n, col) : '';
    })].filter(Boolean);
    return `<li id="${id}" class="br-row">
          <a class="br-rank" href="#${id}" aria-label="${t('第 ', 'Rank ')}${i+1}">${String(i+1).padStart(2, '0')}</a>
          <div class="br-body">
            <h3><a href="${S.esc(url)}" target="_blank" rel="noopener noreferrer" dir="auto">${S.esc(headline)} <span aria-hidden="true">↗</span></a></h3>
            ${excerpt ? '<p>' + S.esc(excerpt) + '</p>' : ''}
            <div class="br-details">${byline.map(part => '<span>' + S.esc(part) + '</span>').join('')}</div>
            ${links.length ? '<div class="br-related">' + links.join('') + '</div>' : ''}
          </div>
          <div class="br-metric"><strong>${display(main, primary)}</strong>
            <span aria-hidden="true"><i style="width:${percentage}%"></i></span>
            <small>${tr(labels[primary])}</small>
          </div>
          <div class="br-save" data-kind="${key === 'creators' ? 'creator' : key === 'articles' ? 'article' : 'post'}" data-media="${S.esc(row.mediaType || 'text')}" data-author="${S.esc(handle)}"></div>
        </li>`;
  }).join('\n        ');
  const head = S.renderHead({
    lang, basePath, title: title + ' | XPilot', description,
    scripts: ['/app.js', '/inspector.js', '/board-report.js'], styles: ['/inspector.css', '/board-report.css'],
    jsonLdGraph: [
      S.organizationNode(),
      { '@type': 'CollectionPage', dateModified: date },
      S.itemListNode({ name: title, items }),
      S.breadcrumbNode([[t('XPilot 首页', 'XPilot home'), prefix + '/'], [tr(spec.name), path]]),
    ],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign:'board_' + key + '_' + lang })}
  <main class="seo-main br-page">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航','Breadcrumb')}"><a href="${prefix}/">XPilot</a> / <span aria-current="page">${tr(spec.name)}</span></nav>
      <header class="seo-hero">
        ${require('./spot').art(key)}
        <span class="seo-kicker">${t('榜单快照', 'Ranking snapshot')} · <time datetime="${date}">${stamp} ${t('北京时间','UTC')}</time></span>
        ${require('./spot').title(key, lang)}
        <p>${tr(spec.note)}</p>
      </header>
      <nav class="br-nav" aria-label="${t('切换榜单', 'Rankings')}">
        ${keys.map(k => `<a href="${prefix}${boardPath(k)}"${k === key ? ' aria-current="page"' : ''}>${tr(boards[k].name)}</a>`).join('\n        ')}
      </nav>
      <dl class="br-summary">${summary.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${insight ? `<p class="br-insight">${S.esc(insight)}</p>` : ''}
      <section class="br-list" aria-labelledby="br-title">
        <div class="br-heading">
          <h2 id="br-title">${tr(spec.name)} <span id="br-count" role="status">${total}</span></h2>
          <input type="search" id="br-search" hidden autocomplete="off" maxlength="120" placeholder="${t('搜索本榜标题或作者','Filter by title or author')}" aria-label="${t('搜索本榜标题或作者','Filter by title or author')}">
        </div>
        <p id="br-empty" hidden>${t('没有匹配项，请换个关键词或清空搜索。', 'No matches. Try a different term or clear the search.')}</p>
        <ol>${list}</ol>
      </section>
      <section class="br-notes" aria-labelledby="br-source">
        <h2 id="br-source">${t('X 榜单来源与统计方法', 'Sources and methodology')}</h2>
        <p>${t('来源为', 'Data from ')} <a href="https://xbangdan.com/" target="_blank" rel="noopener noreferrer">${t('X 榜单', 'XBangdan')}</a>${t('。名次沿用本次发布的快照，榜单更新后可能变化。中位数只统计有效样本，横条表示相对本榜最高值的比例。各项数据采集时间可能略有不同，个别数值与名次可能不完全一致。', '. Ranks reflect this published snapshot and may change with each update. The median uses available values on this board. Each bar shows the share of the peak value. Metrics collected at slightly different times may differ from rank order.')}</p>
        <p>${t('榜单只覆盖样本，不能代表全站排名。点击标题即可回到 X 核对原文。', 'These samples cover part of X. Open a title for the original on X. Untranslated posts are identified by author or format.')}</p>
        <div class="tool-btn-row">
          <a href="${prefix}/#boards">${t('查看最新热榜', 'Browse live boards')} →</a>
          <a href="${prefix}/features/x-trend-finder/">${t('比较两条推文的流速', 'Compare hourly views')} →</a>
          <a href="${prefix}/tools/x-search-builder/">${t('按博主和日期查推文', 'Search by author and date')} →</a>
          <a href="${prefix}/features/top-tweets-by-user/">${t('查指定博主 7 天热门帖', 'Lookup creator top posts')} →</a>
          <a href="${prefix}/tools/">${t('43 款 X 工具导航', '43 X tools directory')} →</a>
          <a href="${prefix}/extension/">${t('插件安装指南', 'Extension setup guide')} →</a>
        </div>
      </section>
${S.renderCtaBanner(
    lang,
    'board_' + key + '_cta_' + lang,
    t('在 X 信息流里直接看每小时浏览量', 'See live views per hour directly inside X'),
    t('安装 XPilot Chrome 插件后，刷推时即可查看每小时流速、博主近 7 天热门原创、关键词巡检与原生排期。免费试用 7 天，无需绑卡。',
      'Install the XPilot Chrome extension to view hourly velocity badges right in your X feed, check 7-day creator top posts, monitor keywords and schedule posts. 7-day free trial, no card required.')
  )}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`.replace(/^[ \t]+$/gm, '');
}

module.exports = { keys, boardPath, prepare, median, renderBoardPage };
