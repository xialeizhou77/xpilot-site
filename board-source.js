'use strict';
(() => {
  const keys = ['speed', 'views', 'rising', 'small', 'overseas', 'articles', 'creators'];

  function trustedUrl(value, host) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.host === host && !url.username && !url.password) return url.href;
    } catch {}
    return null;
  }

  function count(value) {
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0;
    return typeof value === 'string' && value.length <= 32 && /^\+?\d+(\.\d+)?[万亿km]?$/i.test(value.replace(/[，,\s]/g, ''));
  }

  // Keep partial enrichment usable when an image or author is missing.
  function cleanRow(row) {
    const url = trustedUrl(row?.url, 'x.com');
    if (!url || typeof row.title !== 'string' || !row.title.trim() || !count(row.metric)) return null;
    const item = { title: row.title, url, metric: row.metric };
    for (const key of ['author', 'handle', 'mediaType', 'duration', 'region', 'excerpt']) {
      if (typeof row[key] === 'string') item[key] = row[key];
    }
    for (const key of ['avatar', 'thumb']) {
      const imageUrl = trustedUrl(row[key], 'pbs.twimg.com');
      if (imageUrl) item[key] = imageUrl;
    }
    for (const key of ['views', 'bookmarks', 'likes', 'viewsPerHour']) {
      if (Number.isFinite(row[key]) && row[key] >= 0) item[key] = row[key];
    }
    if (validTime(row.createdAt)) item.createdAt = row.createdAt;
    if (count(row.followers)) item.followers = row.followers;
    if (typeof row.bookmarkRate === 'string' && /^\d+(\.\d+)?%$/.test(row.bookmarkRate)) item.bookmarkRate = row.bookmarkRate;
    if (row.search === true) item.search = true;
    return item;
  }

  function validTime(ms) {
    return Number.isSafeInteger(ms) && ms > 0 && Number.isFinite(new Date(ms).getTime());
  }

  function cleanPayload(data) {
    if (!validTime(data?.at)) return null;
    const lists = {};
    for (const key of keys) {
      const rows = data.lists?.[key];
      if (!Array.isArray(rows)) return null;
      lists[key] = rows.map(cleanRow).filter(Boolean);
      if (!lists[key].length) return null;
    }
    return { ...data, lists };
  }

  async function load({ apiUrl, snapshotUrl, current, onSnapshot, refresh = false, fetcher = fetch, timeoutMs = 6000 }) {
    async function request(url, live) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetcher(url, { cache: live ? 'no-store' : 'no-cache', signal: controller.signal });
        if (!res.ok) return null;
        const json = await res.json();
        return cleanPayload(live ? (json?.ok === true && json.data) : json);
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    // The embedded seed has fewer rows than the snapshot at the same timestamp.
    // Paint the snapshot while the API is pending, then pick by data time, never arrival order.
    let result = current ? { data: current, source: 'cached' } : { data: null, source: 'error' };
    let pending = true;
    const api = request(apiUrl, true).finally(() => { pending = false; });
    const snapshot = refresh && current ? null : await request(snapshotUrl, false);
    if (snapshot && snapshot.at >= (result.data?.at || 0)) {
      result = { data: snapshot, source: 'snapshot' };
      if (pending) onSnapshot?.(snapshot);
    }
    const live = await api;
    if (live && live.at >= (result.data?.at || 0)) return { data: live, source: 'live' };
    return result;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { cleanPayload, load };
  else window.XPilotSource = { cleanPayload, load };
})();
