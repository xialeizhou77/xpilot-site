import { collect as getEvidence } from './source.mjs';
import { collectPublic } from './public-source.mjs';

const origins = new Set(['https://xpilot.one', 'http://127.0.0.1:8141']);
const host = 'x-twitter-scraper-api2.p.rapidapi.com';
const windowMs = 600_000;
const dayMs = 86_400_000;
const maxCalls = 12;

async function readJson(message, limit) {
  if (!message.body || Number(message.headers.get('content-length')) > limit) throw Error();
  const reader = message.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    limit -= value.byteLength;
    if (limit < 0) {
      reader.cancel().catch(() => {});
      throw Error();
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

function positiveLimit(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

// Concurrent isolates share one conditional increment. Reserve before egress.
async function reserve(db, bucket, expires, limit) {
  const result = await db.prepare(`
    INSERT INTO visibility_limits(bucket, hits, expires) VALUES (?, 1, ?)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits < ?
  `).bind(bucket, expires, limit).run();
  return result.meta.changes === 1;
}

async function ipBucket(request, slot) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(slot + '|' + ip));
  return 'ip:' + Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

// D1 executes this batch in one transaction, including on a cold start.
async function acquire(db, handle, owner, now) {
  const cutoff = now - windowMs;
  const [cached, lock] = await db.batch([
    db.prepare('SELECT evidence,checked_at FROM visibility_cache WHERE handle=? AND checked_at>?')
      .bind(handle, cutoff),
    db.prepare(`
      INSERT INTO visibility_locks(handle, owner, expires)
      SELECT ?1, ?2, ?3
      WHERE (SELECT COUNT(*) FROM visibility_locks WHERE expires > ?4) < 3
        AND NOT EXISTS (SELECT 1 FROM visibility_cache WHERE handle=?1 AND checked_at>?5)
      ON CONFLICT(handle) DO UPDATE SET owner=excluded.owner, expires=excluded.expires
      WHERE visibility_locks.expires <= ?4
    `).bind(handle, owner, now + 30_000, now, cutoff),
  ]);
  return { cached: cached.results[0], acquired: lock.meta.changes === 1 };
}

// Never persist third-party profiles, post text or unrelated identifiers.
function trimEvidence(raw, handle, isPublic) {
  if (raw?.handle !== handle || !['public', 'protected', 'missing', 'unknown'].includes(raw.profile)) throw Error();
  const isId = id => typeof id === 'string' && /^[1-9]\d{0,24}$/.test(id);
  const posts = Array.isArray(raw.posts) ? raw.posts.filter(p => isId(p?.id))
    .map(p => ({ id: p.id, createdAt: Number.isSafeInteger(p.createdAt) ? p.createdAt : null })) : null;
  const targets = new Set(posts?.map(p => p.id));
  const search = Array.isArray(raw.search?.ids) ? {
    ids: raw.search.ids.filter(id => targets.has(id)), complete: raw.search.complete === true,
  } : null;
  function context(view, id) {
    if (!Array.isArray(view?.ids)) return null;
    return {
      ids: view.ids.includes(id) ? [id] : [],
      complete: view.complete === true,
      foldedIds: Array.isArray(view.foldedIds) && view.foldedIds.includes(id) ? [id] : [],
      foldedComplete: view.foldedComplete === true,
    };
  }
  const replies = Array.isArray(raw.replies) ? raw.replies.filter(r => isId(r?.id) && isId(r.parentId))
    .map(r => ({
      id: r.id, parentId: r.parentId,
      unrestricted: typeof r.unrestricted === 'boolean' ? r.unrestricted : null,
      relevance: context(r.relevance, r.id), recency: context(r.recency, r.id),
      ...(isPublic ? { likes: context(r.likes,r.id), direct: r.direct === true } : {}),
    })) : null;
  const suggestions = Array.isArray(raw.suggestions) ? (raw.suggestions.includes(handle) ? [handle] : []) : null;
  const evidence = { handle, profile: raw.profile, suggestions, posts, search, replies };
  if (isPublic) {
    evidence.source = 'fxembed';
    evidence.profileConfirmed = raw.profile === 'public' && raw.profileConfirmed === true;
    evidence.postConfirmed = [...new Set((raw.postConfirmed || []).filter(id => targets.has(id)))];
  }
  return evidence;
}

export function createWorker({ collect = getEvidence, upstream = fetch, now = Date.now, timeoutMs = 21_000 } = {}) {
  async function check(request, env, signal, respond) {
    let body;
    try { body = await readJson(request, 256); }
    catch { return respond(400, 'invalid'); }
    if (typeof body?.handle !== 'string' || Object.keys(body).length !== 1 || !/^[a-z0-9_]{1,15}$/i.test(body.handle)) {
      return respond(400, 'invalid');
    }
    const handle = body.handle.toLowerCase();
    const { DB: db, RAPIDAPI_KEY: key } = env;
    const daily = positiveLimit(env.DAILY_REQUEST_LIMIT);
    const perIp = positiveLimit(env.IP_CHECK_LIMIT ?? 5);
    const isPublic = env.SOURCE === 'fxembed';
    if (!db || !daily || !perIp || (!isPublic && (env.SOURCE !== 'rapidapi' || typeof key !== 'string' || !key.trim()))) {
      return respond(503, 'unconfigured');
    }

    const slot = Math.floor(now() / windowMs);
    const bucket = await ipBucket(request, slot);
    signal.throwIfAborted();
    if (!await reserve(db, bucket, (slot + 1) * windowMs, perIp)) return respond(429, 'rate');

    const owner = crypto.randomUUID();
    signal.throwIfAborted();
    const { cached, acquired } = await acquire(db, handle, owner, now());
    if (cached) return respond(200, { ok: true, evidence: JSON.parse(cached.evidence), at: cached.checked_at });
    if (!acquired) return respond(429, 'rate');

    let calls = 0, limited = false;
    async function get(path, params = {}) {
      signal.throwIfAborted();
      const valid = isPublic
        ? /^\/(?:profile\/(?:[a-z0-9_]{1,15}|id:\d{1,24})(?:\/statuses)?|(?:conversation|status)\/\d{10,25})$/i
        : /^\/x\/[a-z0-9_/-]+$/i;
      if (typeof path !== 'string' || !valid.test(path)) throw Error();
      const url = new URL((isPublic ? 'https://api.fxtwitter.com/2' : 'https://' + host) + path);
      for (const [name, value] of Object.entries(params)) {
        if (value != null) url.searchParams.set(name, String(value));
      }
      const day = Math.floor(now() / dayMs);
      if (limited || ++calls > maxCalls || !await reserve(db, 'day:' + day, (day + 1) * dayMs, daily)) {
        limited = true;
        throw Error();
      }
      signal.throwIfAborted();
      const response = await upstream(url.href, {
        // Workers supports manual redirects. Reject 3xx below without following the Location.
        signal, redirect: 'manual',
        headers: isPublic ? { Accept: 'application/json', 'User-Agent':'XPilot/1.0 (+https://xpilot.one/)' } : { 'x-rapidapi-host': host, 'x-rapidapi-key': key },
      });
      if (response.status === 429) limited = true;
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        throw Object.assign(Error(), { status: response.status });
      }
      const payload = await readJson(response, 4 * 1024 * 1024);
      if (isPublic) {
        if (!payload || typeof payload !== 'object' || Array.isArray(payload) || (payload.code != null && payload.code !== 200)) throw Error();
        return payload;
      }
      if (payload?.success !== true || !payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) throw Error();
      return payload.data;
    }

    try {
      signal.throwIfAborted();
      const raw = await (isPublic ? collectPublic : collect)(handle, get, now());
      signal.throwIfAborted();
      if (limited) return respond(429, 'rate');
      const evidence = trimEvidence(raw, handle, isPublic);
      if (evidence.profile === 'unknown' && !evidence.posts && !evidence.replies && !evidence.suggestions && !evidence.search) {
        return respond(502, 'unavailable');
      }
      const at = now();
      if (isPublic && evidence.profile === 'public' && evidence.posts == null && evidence.replies == null) {
        return respond(200, { ok: true, evidence, at });
      }
      await db.prepare('INSERT OR REPLACE INTO visibility_cache(handle,evidence,checked_at) VALUES(?,?,?)')
        .bind(handle, JSON.stringify(evidence), at).run();
      return respond(200, { ok: true, evidence, at });
    } catch {
      return limited ? respond(429, 'rate') : respond(502, 'unavailable');
    } finally {
      await db.prepare('DELETE FROM visibility_locks WHERE handle=? AND owner=?').bind(handle, owner).run();
    }
  }

  return {
    async fetch(request, env) {
      const origin = request.headers.get('origin');
      const allowed = origins.has(origin);
      const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
      if (allowed) headers['Access-Control-Allow-Origin'] = origin;
      const respond = (status, data) => Response.json(typeof data === 'string' ? { ok: false, error: data } : data, { status, headers });
      const url = new URL(request.url);
      if (!allowed) return respond(403, 'invalid');
      if (url.pathname !== '/check' || url.search) return respond(404, 'invalid');
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { ...headers,
          'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type',
        } });
      }
      if (request.method !== 'POST') return respond(405, 'invalid');
      if (!/^application\/json\s*(?:;|$)/i.test(request.headers.get('content-type') || '')) return respond(400, 'invalid');

      const controller = new AbortController();
      let timer;
      const deadline = new Promise(resolve => {
        timer = setTimeout(() => {
          resolve(respond(504, 'unavailable'));
          controller.abort();
        }, timeoutMs);
      });
      try {
        return await Promise.race([check(request, env, controller.signal, respond), deadline]);
      } catch {
        return respond(502, 'unavailable');
      } finally {
        clearTimeout(timer);
        controller.abort();
      }
    },

    async scheduled(_event, env) {
      const t = now();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM visibility_cache WHERE checked_at <= ?').bind(t - windowMs),
        env.DB.prepare('DELETE FROM visibility_locks WHERE expires <= ?').bind(t),
        env.DB.prepare('DELETE FROM visibility_limits WHERE expires <= ?').bind(t),
      ]);
    },
  };
}

export default createWorker();
