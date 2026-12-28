'use strict';
/**
 * Sync all 7 live X boards (30 rich items each = 210 items total) from xbangdan.com
 * full subpages (/ , /posts/, /words/, /global/, /accounts/) and enrich media thumbnails,
 * avatars, views, bookmarks, and save rates via api.fxtwitter.com.
 *
 * Usage:
 *   node scripts/sync-boards.js && npm run verify
 */

const fs = require('node:fs');
const path = require('node:path');

const OUT_PATH = path.join(__dirname, '../data/boards.json');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const LIMIT = 30;
// Leave room for creators that exceed the follower limit after enrichment.
const SMALL_POOL_SIZE = LIMIT + 12;

function cleanHtml(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, key) => {
      if (key[0] !== '#') {
        return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[key.toLowerCase()] || '';
      }
      const n = Number(key.slice(1).replace(/^x/i, '0x'));
      return n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
    })
    .replace(/https?:\/\/t\.co\/\w+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function attr(tag, name) {
  const m = String(tag || '').match(new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))', 'i'));
  return m ? (m[1] || m[2] || m[3] || '') : '';
}

function normalizeXUrl(raw) {
  try {
    const u = new URL(cleanHtml(raw));
    if (u.origin === 'https://x.com' && !u.username && !u.password) {
      return u.origin + u.pathname.replace(/\/$/, '');
    }
  } catch {}
  return '';
}

function statusIdFromUrl(url) {
  return String(url || '').match(/\/status\/(\d+)/)?.[1] || '';
}

function isTwimg(u) {
  try {
    return new URL(String(u || '')).origin === 'https://pbs.twimg.com';
  } catch {
    return false;
  }
}

function parseNum(raw) {
  const s = String(raw || '').replace(/[+,，\s粉]/g, '');
  const m = s.match(/^([\d.]+)\s*(亿|万|M|K)?$/i);
  if (!m) return NaN;
  const n = Number(m[1]);
  const unit = (m[2] || '').toLowerCase();
  if (unit === '亿') return n * 1e8;
  if (unit === '万') return n * 1e4;
  if (unit === 'm') return n * 1e6;
  if (unit === 'k') return n * 1e3;
  return n;
}

function fmtWan(n) {
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1e8) return (n / 1e8).toFixed(1).replace(/\.0$/, '') + '亿';
  if (n >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万';
  return String(Math.round(n));
}

function fmtDur(sec) {
  const s = Math.round(Number(sec) || 0);
  if (s <= 0) return '';
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function calcRate(bookmarks, views) {
  const b = Number(bookmarks);
  const v = Number(views);
  if (!Number.isFinite(b) || !Number.isFinite(v) || v <= 0 || b < 0) return '';
  const pct = (b / v) * 100;
  if (pct >= 100) return '';
  return pct.toFixed(2) + '%';
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function parsePostsPage(html) {
  const bySection = { r: [], v: [] };
  const parts = html.split(/<div\b[^>]*class="pc-b"[^>]*data-hot="([rv])"[^>]*>/i);
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i];
    const body = parts[i + 1] || '';
    if (!bySection[key]) continue;
    for (const [, card] of body.matchAll(/(<article\b[^>]*class="prow-card"[\s\S]*?<\/article>)/gi)) {
      const url = normalizeXUrl(card.match(/href="(https:\/\/x\.com\/[^"]+\/status\/\d+)"/)?.[1]);
      if (!url) continue;
      const title = cleanHtml(card.match(/class="prow-link"[^>]*>([\s\S]*?)<\/a>/i)?.[1]).slice(0, 180);
      const author = cleanHtml(card.match(/class="prow-who-n"[^>]*>([\s\S]*?)<\/span>/i)?.[1]);
      const handleRaw = url.match(/x\.com\/([A-Za-z0-9_]+)\/status\//)?.[1] || '';
      const handle = handleRaw ? '@' + handleRaw : '';
      const foRaw = cleanHtml(card.match(/class="prow-fo"[^>]*>([\s\S]*?)<\/span>/i)?.[1]);
      const foNum = parseNum(foRaw);
      const ageHrs = parseFloat(card.match(/data-age="([\d.]+)"/)?.[1] || '99');
      const mult = parseFloat(card.match(/data-mult="([\d.]+)"/)?.[1] || '0');
      const statMatch = card.match(/class="prow-stat"[^>]*><b>([^<]+)<\/b><i>([^<]+)<\/i>/i);
      const statVal = cleanHtml(statMatch?.[1]);
      const statUnit = cleanHtml(statMatch?.[2]);
      const statNum = parseNum(statVal);
      const vph = statUnit.includes('时') ? Math.round(statNum) : (Number.isFinite(statNum) && ageHrs > 0 ? Math.round(statNum / Math.max(0.5, ageHrs)) : 0);
      const views = statUnit.includes('时')
        ? (Number.isFinite(statNum) && ageHrs > 0 ? Math.round(statNum * Math.max(0.5, ageHrs)) : 0)
        : Math.round(statNum || 0);
      const createdAt = Number.isFinite(ageHrs) && ageHrs < 90 ? Math.round(Date.now() - ageHrs * 3600000) : 0;
      if (!title || !statVal) continue;
      bySection[key].push({
        title,
        author: author || handle,
        handle,
        followers: Number.isFinite(foNum) && foNum > 0 ? String(Math.round(foNum)) : '',
        metric: statVal,
        url,
        ageHrs,
        mult,
        views: views > 0 ? views : undefined,
        viewsPerHour: vph > 0 ? vph : undefined,
        createdAt: createdAt > 1600000000000 ? createdAt : undefined,
      });
    }
  }
  return bySection;
}

function parseWordsSmall(html) {
  const out = [];
  for (const [, tag, body] of html.matchAll(/(<[ou]l\b[^>]*\bhwe-ll\b[^>]*>)([\s\S]*?)<\/[ou]l\s*>/gi)) {
    void tag;
    for (const [, li] of body.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li\s*>/gi)) {
      const link = li.match(/(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/i);
      if (!link) continue;
      const url = normalizeXUrl(attr(link[1], 'href'));
      const detail = cleanHtml(li.match(/<small\b[^>]*>([\s\S]*?)<\/small>/i)?.[1]);
      const author = cleanHtml(link[2].match(/<b\b[^>]*>([\s\S]*?)<\/b>/i)?.[1]);
      const stats = detail.match(/([\d.,万]+)\s*粉\s*→\s*([\d.,万亿]+)\s*曝光\s*[·•]\s*(.+)/);
      if (!url || !stats) continue;
      const fo = parseNum(stats[1]);
      const views = parseNum(stats[2]);
      out.push({
        title: stats[3].trim().slice(0, 180),
        author,
        followers: Number.isFinite(fo) ? String(Math.round(fo)) : stats[1],
        metric: stats[2],
        views: Number.isFinite(views) ? Math.round(views) : undefined,
        url,
      });
    }
  }
  return out;
}

function parseHomeCreators(html) {
  const out = [];
  const seen = new Set();
  const creatorSection = html.match(/<div\b[^>]*class=["']rc-h["'][^>]*>\s*账号榜[\s\S]*?<\/section>/i)?.[0] || html;
  for (const [, handle, body] of creatorSection.matchAll(/<a\b[^>]*href="\/account\/([A-Za-z0-9_]{1,15})\/?"[^>]*>([\s\S]*?)<\/a\s*>/gi)) {
    if (!handle || seen.has(handle.toLowerCase())) continue;
    const rawMetric = cleanHtml(body.match(/class=["']mr-v["'][^>]*>([\s\S]*?)<\/span>/i)?.[1]);
    if (!rawMetric) continue;
    const num = parseNum(rawMetric);
    if (!Number.isFinite(num) || num <= 0) continue;
    const title = cleanHtml(body.match(/<b\b[^>]*>([\s\S]*?)<\/b>/i)?.[1]) || ('@' + handle);
    seen.add(handle.toLowerCase());
    out.push({
      title,
      author: '@' + handle,
      metric: '+' + Math.round(num),
      gain: Math.round(num),
      url: 'https://x.com/' + handle,
    });
  }
  return out;
}

function parseAccountsPage(html) {
  const out = [];
  for (const [, attrs, body] of html.matchAll(/<tr\b([^>]*data-h="[^"]+"[^>]*)>([\s\S]*?)<\/tr>/gi)) {
    const handle = attrs.match(/data-h="([A-Za-z0-9_]{1,32})"/)?.[1];
    if (!handle) continue;
    const gain = parseInt(attrs.match(/data-follow-d="(-?\d+)"/)?.[1] || '0', 10);
    if (!Number.isFinite(gain) || gain <= 0) continue;
    const followers = parseInt(attrs.match(/data-followers="(\d+)"/)?.[1] || '0', 10);
    const title = cleanHtml(body.match(/<b>([\s\S]*?)<\/b>/i)?.[1]) || ('@' + handle);
    out.push({
      title,
      author: '@' + handle,
      followers: followers > 0 ? String(followers) : undefined,
      metric: '+' + gain,
      gain,
      url: 'https://x.com/' + handle,
    });
  }
  return out;
}

function parseHomeArticles(html) {
  const out = [];
  const seen = new Set();
  let region = '';
  for (const [, block, anchor, body] of html.matchAll(/(<div\b[^>]*\bdata-(?:hot|hz)\s*=[^>]*>)|(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/gi)) {
    if (block) {
      region = attr(block, 'data-hot') || attr(block, 'data-hz');
      continue;
    }
    const cls = attr(anchor, 'class').split(/\s+/);
    if (!cls.includes('ac') || !['cn', 'trans', 'gl'].includes(region)) continue;
    const url = normalizeXUrl(attr(anchor, 'href'));
    if (!url || seen.has(url)) continue;
    const field = name => cleanHtml((body.match(new RegExp('class=["\\x27]' + name + '["\\x27][^>]*>\\s*(?:<b[^>]*>)?([^<]+)', 'i')) || [])[1]);
    const title = field('ac-t');
    const metric = field('ac-q');
    const author = field('ac-nm');
    const excerpt = cleanHtml((body.match(/class=["']ac-p["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1]).slice(0, 170);
    const thumbRaw = attr(body.match(/<img\b[^>]*>/i)?.[0] || '', 'src');
    if (!title || !metric) continue;
    seen.add(url);
    out.push({
      region,
      title: title.slice(0, 180),
      author,
      handle: url.match(/x\.com\/([A-Za-z0-9_]+)\/status\//)?.[1] ? '@' + url.match(/x\.com\/([A-Za-z0-9_]+)\/status\//)[1] : '',
      metric,
      url,
      mediaType: 'article',
      excerpt: excerpt || undefined,
      thumb: isTwimg(thumbRaw) ? thumbRaw : undefined,
    });
  }
  return out;
}

function parseGlobalData(html) {
  const m = html.match(/var GLOBAL_D=(\{[\s\S]*?\});\s*(?:var |function |<\/script>)/);
  if (!m) return { cats: {} };
  try {
    return JSON.parse(m[1]);
  } catch {
    return { cats: {} };
  }
}

function convertGlobalItem(it, { preferZh = true, isArticle = false } = {}) {
  const url = normalizeXUrl(it.url);
  if (!url) return null;
  const zhTitle = cleanHtml(it.zh || '');
  const enTitle = cleanHtml(it.text || '');
  const title = (preferZh && zhTitle ? zhTitle : (enTitle || zhTitle)).slice(0, 170);
  if (!title) return null;
  const views = Math.round(Number(it.views) || 0);
  const bookmarks = Math.round(Number(it.bookmarks) || 0);
  const likes = Math.round(Number(it.likes) || 0);
  const followers = Math.round(Number(it.followers) || 0);
  const createdMs = it.posted_at ? Date.parse(it.posted_at + (it.posted_at.includes('+') || it.posted_at.endsWith('Z') ? '' : '+08:00')) : 0;
  const ageHrs = createdMs > 1600000000000 ? Math.max(0.5, (Date.now() - createdMs) / 3600000) : 12;
  const vph = views > 0 ? Math.round(views / ageHrs) : 0;
  const firstMedia = Array.isArray(it.media) ? it.media[0] : null;
  let mediaType = isArticle ? 'article' : 'text';
  let thumb = '';
  let duration = '';
  if (firstMedia && isTwimg(firstMedia.url)) {
    thumb = firstMedia.url;
    if (firstMedia.type === 'video' || firstMedia.type === 'animated_gif') {
      mediaType = 'video';
      if (firstMedia.dur) duration = fmtDur(firstMedia.dur / 1000);
    } else if (!isArticle) {
      mediaType = 'photo';
    }
  }
  const avatar = isTwimg(it.avatar) ? it.avatar : '';
  const handle = it.handle ? '@' + String(it.handle).replace(/^@/, '') : '';
  const row = {
    title,
    author: cleanHtml(it.name || handle),
    handle,
    followers: followers > 0 ? String(followers) : undefined,
    metric: isArticle ? String(bookmarks || views) : fmtWan(views),
    url,
    views: views > 0 ? views : undefined,
    bookmarks: bookmarks >= 0 ? bookmarks : undefined,
    likes: likes >= 0 ? likes : undefined,
    viewsPerHour: vph > 0 ? vph : undefined,
    bookmarkRate: calcRate(bookmarks, views) || undefined,
    createdAt: createdMs > 1600000000000 ? createdMs : undefined,
    mediaType,
    thumb: thumb || undefined,
    avatar: avatar || undefined,
    duration: duration || undefined,
  };
  if (isArticle) {
    row.region = 'gl';
    if (enTitle && enTitle !== title) row.excerpt = enTitle.slice(0, 165);
  }
  return row;
}

async function mapLimit(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

async function enrichTweet(row, cacheById, fetcher) {
  const id = statusIdFromUrl(row.url);
  if (!id) return;
  const cached = cacheById.get(id);
  if (cached) {
    if (!row.thumb && cached.thumb) row.thumb = cached.thumb;
    if (!row.avatar && cached.avatar) row.avatar = cached.avatar;
    if (!row.mediaType && cached.mediaType) row.mediaType = cached.mediaType;
    if (!row.duration && cached.duration) row.duration = cached.duration;
    // Reuse static metadata only. Cached counters belong to a different
    // collection time and may disagree with the newly scraped view totals.
    if (!row.createdAt && cached.createdAt) row.createdAt = cached.createdAt;
    if (!row.handle && cached.handle) row.handle = cached.handle;
    if (!row.excerpt && cached.excerpt) row.excerpt = cached.excerpt;
  }
  try {
    const res = await fetcher(`https://api.fxtwitter.com/i/status/${id}`, {
      headers: { 'User-Agent': 'XPilot/1.3' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return;
    const json = await res.json();
    const tw = json?.tweet;
    if (!tw) return;
    if (tw.author?.screen_name) row.handle = '@' + tw.author.screen_name;
    if (!row.author && tw.author?.name) row.author = cleanHtml(tw.author.name);
    if (isTwimg(tw.author?.avatar_url)) row.avatar = tw.author.avatar_url;
    if (Number(tw.author?.followers) > 0) row.followers = String(Math.round(Number(tw.author.followers)));
    if (Number(tw.views) > 0) row.views = Math.round(Number(tw.views));
    if (tw.bookmarks != null && Number(tw.bookmarks) >= 0) row.bookmarks = Math.round(Number(tw.bookmarks));
    if (tw.likes != null && Number(tw.likes) >= 0) row.likes = Math.round(Number(tw.likes));
    if (Number(tw.created_timestamp) > 1600000000) {
      row.createdAt = Math.round(Number(tw.created_timestamp) * 1000);
      const ageHrs = Math.max(0.5, (Date.now() - row.createdAt) / 3600000);
      if (row.views && !row.viewsPerHour) row.viewsPerHour = Math.round(row.views / ageHrs);
    }
    const media = tw.media?.all?.[0];
    if (media) {
      const thumbUrl = media.thumbnail_url || media.url || '';
      if (isTwimg(thumbUrl)) row.thumb = thumbUrl;
      if (row.mediaType !== 'article') {
        if (media.type === 'video' || media.type === 'gif') {
          row.mediaType = 'video';
          const dur = fmtDur(media.duration);
          if (dur) row.duration = dur;
        } else if (media.type === 'photo') {
          row.mediaType = 'photo';
        }
      }
    } else if (!row.mediaType) {
      row.mediaType = tw.article ? 'article' : 'text';
    }
    if (tw.article?.cover_media?.media_info?.original_img_url && isTwimg(tw.article.cover_media.media_info.original_img_url)) {
      row.thumb = tw.article.cover_media.media_info.original_img_url;
      row.mediaType = 'article';
    }
  } catch {}
}

async function enrichRankings({ speed, views, rising, small, articles, overseas }, cacheById, fetcher = fetch) {
  const rows = [...speed, ...views, ...rising, ...small, ...articles];
  const byId = new Map();
  for (const row of rows) {
    const id = statusIdFromUrl(row.url);
    if (id && !byId.has(id)) byId.set(id, { ...row });
  }
  // On enrichment failure, prefer the totals board's observed count to the
  // speed board's estimate obtained by multiplying a rounded rate by age.
  for (const row of views) {
    const shared = byId.get(statusIdFromUrl(row.url));
    if (shared && row.views > 0) shared.views = row.views;
  }
  await mapLimit([...byId.values()], 12, row => enrichTweet(row, cacheById, fetcher));

  // One observation per status, including overseas posts that also appear
  // on a domestic board. Keep the individual board's headline and format.
  for (const row of [...rows, ...overseas]) {
    const shared = byId.get(statusIdFromUrl(row.url));
    if (shared) {
      for (const key of ['views', 'bookmarks', 'likes', 'followers', 'createdAt', 'viewsPerHour', 'handle']) {
        if (shared[key] != null) row[key] = shared[key];
      }
      for (const key of ['thumb', 'avatar', 'mediaType', 'duration', 'excerpt']) {
        if (!row[key] && shared[key]) row[key] = shared[key];
      }
    }
    row.bookmarkRate = calcRate(row.bookmarks, row.views) || undefined;
  }
  // Finalize the displayed primary metric and rank together. The small
  // account board is filtered and sorted by its final ratio separately.
  for (const [list, metric] of [[speed, 'viewsPerHour'], [rising, 'viewsPerHour'], [views, 'views'], [overseas, 'views']]) {
    for (const row of list) {
      if (row[metric] > 0) row.metric = fmtWan(row[metric]);
    }
    const score = row => row[metric] ?? (parseNum(row.metric) || 0);
    list.sort((a, b) => score(b) - score(a));
  }
}

async function enrichCreator(row, avatarCache) {
  const handle = String(row.author || '').replace(/^@/, '').trim();
  if (!handle) return;
  const cached = avatarCache.get(handle.toLowerCase());
  if (cached) {
    if (cached.avatar) row.avatar = cached.avatar;
    if (!row.followers && cached.followers) row.followers = cached.followers;
    if (row.avatar) return;
  }
  try {
    const res = await fetch(`https://api.fxtwitter.com/${handle}`, {
      headers: { 'User-Agent': 'XPilot/1.3' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return;
    const json = await res.json();
    const u = json?.user;
    if (!u) return;
    if (isTwimg(u.avatar_url)) row.avatar = u.avatar_url;
    if (!row.followers && Number(u.followers) > 0) row.followers = String(Math.round(Number(u.followers)));
  } catch {}
}

function stripTemp(row) {
  const clean = {};
  const allowed = [
    'title', 'metric', 'url', 'author', 'handle', 'followers', 'search',
    'thumb', 'avatar', 'mediaType', 'duration', 'excerpt', 'region',
    'views', 'bookmarks', 'likes', 'viewsPerHour', 'createdAt', 'bookmarkRate',
  ];
  for (const k of allowed) {
    if (row[k] !== undefined && row[k] !== '' && row[k] !== null) clean[k] = row[k];
  }
  return clean;
}

// Keep the fast, fresh cohorts first. If fewer than 30 posts qualify during
// quiet hours, fill only with the newest remaining posts in the same 24h feed.
// A truly incomplete feed still fails nextSnapshot, preserving the last good file.
function selectRising(posts) {
  const fresh = [], recent = [], reserve = [];
  for (const row of posts) {
    if (!Number.isFinite(row.ageHrs) || row.ageHrs < 0 || row.ageHrs > 24 || !(row.viewsPerHour > 0)) continue;
    if (row.ageHrs <= 6.2) fresh.push(row);
    else if (row.ageHrs <= 10) recent.push(row);
    else reserve.push(row);
  }
  const fastest = (a, b) => b.viewsPerHour - a.viewsPerHour;
  fresh.sort(fastest);
  recent.sort(fastest);
  reserve.sort((a,b) => a.ageHrs - b.ageHrs || fastest(a,b));
  return [...fresh, ...recent, ...reserve].slice(0, LIMIT)
    .map(row => ({ ...row, metric: fmtWan(row.viewsPerHour) }));
}

async function main() {
  // Load existing snapshot as warm enrichment cache
  const cacheById = new Map();
  const creatorCache = new Map();
  try {
    const prev = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
    for (const [key, arr] of Object.entries(prev.lists || {})) {
      for (const r of (arr || [])) {
        if (key === 'creators') {
          const h = String(r.author || '').replace(/^@/, '').toLowerCase();
          if (h && isTwimg(r.avatar)) creatorCache.set(h, { avatar: r.avatar, followers: r.followers });
        } else {
          const id = statusIdFromUrl(r.url);
          if (id) cacheById.set(id, r);
        }
      }
    }
  } catch {}

  console.log('[sync-boards] Fetching xbangdan.com full subpages...');
  const [homeHtml, postsHtml, wordsHtml, globalHtml, accountsHtml] = await Promise.all([
    fetchText('https://xbangdan.com/'),
    fetchText('https://xbangdan.com/posts/'),
    fetchText('https://xbangdan.com/words/'),
    fetchText('https://xbangdan.com/global/'),
    fetchText('https://xbangdan.com/accounts/'),
  ]);

  const postsBySec = parsePostsPage(postsHtml);
  const wordsSmall = parseWordsSmall(wordsHtml);
  const homeArticles = parseHomeArticles(homeHtml);
  const globalData = parseGlobalData(globalHtml);
  const homeCreators = parseHomeCreators(homeHtml);
  const accountCreators = parseAccountsPage(accountsHtml);

  // 1. speed (24h 飙升榜 — 30)
  const speed = postsBySec.r.slice(0, LIMIT);

  // 2. views (24h 曝光榜 — 30)
  const views = postsBySec.v.slice(0, LIMIT);

  // 3. Rising posts. Use a single candidate per status even when the author
  // and neutral permalink forms differ across the two source boards.
  const allPostsDedup = new Map();
  for (const row of [...postsBySec.r, ...postsBySec.v]) {
    const id = statusIdFromUrl(row.url);
    if (id && !allPostsDedup.has(id)) allPostsDedup.set(id, row);
  }
  const allPostsArr = [...allPostsDedup.values()];
  const rising = selectRising(allPostsArr);

  // 4. overseas (海外在火 — 30 diverse viral global posts with Chinese translation)
  const preferredCats = ['ai', 'creator', 'finance', 'crypto', 'news', 'video', 'image', 'opinion', 'ent', 'text'];
  const glByUrl = new Map();
  const glCandidates = [];
  for (const catKey of preferredCats) {
    const items = (globalData.cats?.[catKey]?.items || [])
      .slice()
      .sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    let taken = 0;
    const cap = catKey === 'ai' ? 8 : (catKey === 'creator' || catKey === 'finance' || catKey === 'crypto' ? 4 : 3);
    for (const it of items) {
      if (taken >= cap) break;
      const converted = convertGlobalItem(it, { preferZh: true });
      if (!converted || glByUrl.has(converted.url)) continue;
      glByUrl.set(converted.url, converted);
      glCandidates.push(converted);
      taken++;
    }
  }
  // Fill any remaining slots up to 30 by highest global views
  if (glCandidates.length < LIMIT) {
    const allGl = Object.values(globalData.cats || {}).flatMap(c => c.items || [])
      .sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    for (const it of allGl) {
      if (glCandidates.length >= LIMIT) break;
      const converted = convertGlobalItem(it, { preferZh: true });
      if (!converted || glByUrl.has(converted.url)) continue;
      glByUrl.set(converted.url, converted);
      glCandidates.push(converted);
    }
  }
  const overseas = glCandidates.sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, LIMIT);

  // 5. small (低粉爆款榜 — 30 strictly <= 10,000 followers & >= 20,000 views, sorted by breakout ratio)
  const smallMap = new Map();
  const addSmall = (r) => {
    const id = statusIdFromUrl(r.url);
    if (!id || smallMap.has(id)) return;
    const fo = parseNum(r.followers);
    const v = Number(r.views) || parseNum(r.metric);
    if (!Number.isFinite(fo) || fo <= 0 || fo > 10000) return;
    if (!Number.isFinite(v) || v < 20000) return;
    smallMap.set(id, { ...r, followers: String(Math.round(fo)), views: Math.round(v), metric: fmtWan(v) });
  };
  for (const r of wordsSmall) addSmall(r);
  for (const r of allPostsArr) {
    const fo = parseNum(r.followers);
    if (Number.isFinite(fo) && fo > 0 && fo <= 10000) addSmall(r);
  }
  const glSmallPool = Object.values(globalData.cats || {}).flatMap(c => c.items || [])
    .filter(it => Number(it.followers) > 0 && Number(it.followers) <= 10000 && Number(it.views) >= 20000 && it.zh)
    .sort((a, b) => (Number(b.views) / Number(b.followers)) - (Number(a.views) / Number(a.followers)));
  for (const it of glSmallPool) {
    if (smallMap.size >= SMALL_POOL_SIZE) break;
    const conv = convertGlobalItem(it, { preferZh: true });
    if (conv) addSmall(conv);
  }
  const smallCandidates = [...smallMap.values()]
    .sort((a, b) => ((b.views || 0) / parseNum(b.followers)) - ((a.views || 0) / parseNum(a.followers)))
    .slice(0, SMALL_POOL_SIZE);

  // 6. articles (热门长文榜 — 30)
  const artMap = new Map();
  for (const a of homeArticles) artMap.set(a.url, a);
  const glArticles = (globalData.cats?.article?.items || [])
    .slice()
    .sort((a, b) => (Number(b.bookmarks) || 0) - (Number(a.bookmarks) || 0));
  for (const it of glArticles) {
    if (artMap.size >= LIMIT) break;
    const conv = convertGlobalItem(it, { preferZh: true, isArticle: true });
    if (conv && !artMap.has(conv.url)) artMap.set(conv.url, conv);
  }
  const articles = [...artMap.values()].slice(0, LIMIT);

  // 7. creators (涨粉博主榜 — 30)
  const creatorMap = new Map();
  for (const c of [...homeCreators, ...accountCreators]) {
    const key = String(c.author || '').replace(/^@/, '').toLowerCase();
    if (!key) continue;
    const prev = creatorMap.get(key);
    if (!prev || (c.gain || 0) > (prev.gain || 0)) {
      creatorMap.set(key, { ...prev, ...c });
    }
  }
  const creators = [...creatorMap.values()]
    .sort((a, b) => (b.gain || 0) - (a.gain || 0))
    .slice(0, LIMIT);

  console.log('[sync-boards] Refreshing post and creator metrics...');
  await enrichRankings({ speed, views, rising, small: smallCandidates, articles, overseas }, cacheById);

  // Re-sort small strictly by updated ratio (keep followers <= 12000 tolerance after live refresh)
  const small = smallCandidates
    .filter(r => {
      const fo = parseNum(r.followers);
      const v = Number(r.views) || parseNum(r.metric);
      return Number.isFinite(fo) && fo > 0 && fo <= 12000 && Number.isFinite(v) && v >= 15000;
    })
    .map(r => ({ ...r, metric: fmtWan(Number(r.views) || parseNum(r.metric)) }))
    .sort((a, b) => ((b.views || 0) / parseNum(b.followers)) - ((a.views || 0) / parseNum(a.followers)))
    .slice(0, LIMIT);

  await mapLimit(creators, 10, (c) => enrichCreator(c, creatorCache));

  const at = Date.now();
  const lists = {
    speed: speed.map(stripTemp),
    views: views.map(stripTemp),
    rising: rising.map(stripTemp),
    small: small.map(stripTemp),
    overseas: overseas.map(stripTemp),
    articles: articles.map(stripTemp),
    creators: creators.map(stripTemp),
  };
  const counts = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.length]));
  const payload = {
    at,
    updatedAt: new Date(at).toISOString(),
    source: 'xbangdan',
    counts,
    lists,
  };

  require('./refresh-boards').save(payload, OUT_PATH);
}

if (require.main === module) main().catch((err) => {
  console.error('[sync-boards] FAILED:', err);
  process.exit(1);
});

module.exports = { enrichRankings, parseHomeCreators, selectRising };
