// Public FxEmbed v2 API, https://api.fxtwitter.com/2/openapi.json
// get(path, params) returns an API JSON envelope. Only whitelisted observations
// leave this module. Likes order is not a substitute for X's relevance order.
const LIMIT = 12;
const WEEK = 7 * 86400000;
const name = s => typeof s === 'string' && /^[A-Za-z0-9_]{1,15}$/.test(s) ? s.toLowerCase() : '';
const userId = id => typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id);
const postId = id => userId(id) && id.length >= 10;
const byTime = (a,b) => b.createdAt - a.createdAt;
const original = p => p.replying_to === null && !p.reposted_by && !/^\s*RT\s+@/i.test(p.text || '');

function timestamp(post) {
  if (Number.isSafeInteger(post.created_timestamp)) return post.created_timestamp * 1000;
  return typeof post.created_at === 'string' ? Date.parse(post.created_at) : NaN;
}

function observations(rows, mine, now) {
  const posts = new Map(), replies = new Map();
  // with_replies includes both sides of the conversation and may include
  // nested threads. Only use a parent's count to prioritize short threads.
  const parents = new Map(rows.filter(p => postId(p?.id)).map(p => [p.id, p]));
  let sampledAt = null;
  for (const p of rows) {
    if (!mine(p) || p.reposted_by) continue;
    const createdAt = timestamp(p);
    if (!Number.isFinite(createdAt) || createdAt <= 0 || createdAt > now) continue;
    sampledAt = Math.max(sampledAt || 0, createdAt);
    if (createdAt < now - WEEK) continue;
    const id = p.id;
    if (original(p)) {
      posts.set(id, { id, createdAt });
      continue;
    }
    const parentId = p.replying_to?.status;
    const other = name(p.replying_to?.screen_name);
    if (!postId(parentId) || !other || other === name(p.author.screen_name) ||
        BigInt(parentId) >= BigInt(id)) continue;
    const parent = parents.get(parentId);
    if (parent && (name(parent.author?.screen_name) !== other || parent.author?.protected ||
        parent.author?.id === p.author.id)) continue;
    const size = Number.isSafeInteger(parent?.replies) && parent.replies >= 0 ? parent.replies : Infinity;
    const sample = { id, createdAt, parentId, other, size, nested: !!parent?.replying_to };
    if (!replies.has(parentId) || replies.get(parentId).createdAt < createdAt) replies.set(parentId, sample);
  }
  return {
    posts: [...posts.values()].sort(byTime).slice(0,12),
    replies: [...replies.values()].sort((a,b) => a.nested - b.nested || a.size - b.size || byTime(a,b)),
    sampledAt,
  };
}

async function observeReply(sample, mine, request, continuations) {
  const { id, parentId, other } = sample;
  const matches = p => mine(p) && p.id === id && !p.reposted_by &&
    p.replying_to?.status === parentId && name(p.replying_to?.screen_name) === other;
  async function view(ranking_mode) {
    const path = '/conversation/' + parentId;
    const valid = page => page?.status?.id === parentId && name(page.status.author?.screen_name) === other &&
      page.status.author?.protected !== true && Array.isArray(page.replies);
    const data = await request(path, { ranking_mode });
    if (!valid(data)) return null;
    // The API does not guarantee access to all folded groups or reply rules.
    // An empty or paginated view therefore never confirms an absent reply.
    const result = {
      ids: data.replies.some(matches) ? [id] : [],
      complete: false, foldedIds: [], foldedComplete: false,
    };
    const cursor = data.cursor?.bottom;
    if (!result.ids.length && typeof cursor === 'string' && cursor.length > 0 && cursor.length <= 2048) {
      // At most one continuation per order. Some empty pages repeat the
      // same cursor, so their presence cannot imply more replies exist.
      continuations.push({
        mode: ranking_mode, sample,
        async run() {
          const page = await request(path, { ranking_mode, cursor });
          if (valid(page) && page.replies.some(matches)) result.ids.push(id);
        },
      });
    }
    return result;
  }
  const [detail, recency, likes] = await Promise.all([
    request('/status/' + id), view('recency'), view('likes'),
  ]);
  return {
    id, parentId, unrestricted: null, relevance: null, recency, likes,
    direct: matches(detail?.status),
  };
}

export async function collectPublic(handle, get, now = Date.now()) {
  handle = name(handle);
  const out = {
    handle, profile: 'unknown', profileConfirmed: false, suggestions: null,
    posts: null, postConfirmed: [], search: null, replies: null, sampledAt: null,
  };
  if (!handle || !Number.isFinite(now) || now <= 0) return out;
  let calls = 0, rateLimited = false;
  async function request(path, params = {}, retryTransient = false) {
    if (calls >= LIMIT || rateLimited) return null;
    ++calls;
    let status;
    try {
      const data = await get(path, params);
      if (data && (data.code == null || data.code === 200)) return data;
      status = data?.code;
    } catch (err) { status = err?.status; }
    if (status === 429) rateLimited = true;
    if (retryTransient && (status == null || status >= 500)) return request(path, params);
    return null;
  }

  const path = '/profile/' + handle;
  const profile = await request(path, {about_account:'true'}) || await request(path);
  const user = profile?.user;
  if (!userId(user?.id) || name(user.screen_name) !== handle || typeof user.protected !== 'boolean') return out;
  if (user.protected) return { ...out, profile:'protected' };
  out.profile = 'public';
  out.profileConfirmed = true;

  // Retry a transient timeline error once inside the same total allowance.
  const timeline = await request('/profile/id:' + user.id + '/statuses', {with_replies:'true', count:20}, true);
  if (!Array.isArray(timeline?.results)) return out;
  const mine = p => postId(p?.id) && p.author?.id === user.id &&
    name(p.author.screen_name) === handle && p.author.protected !== true;
  if (timeline.results.length && !timeline.results.some(mine)) return out;
  const { posts, replies, sampledAt } = observations(timeline.results, mine, now);
  out.sampledAt = sampledAt;
  out.posts = posts;

  // Check up to two independent conversations first. Each needs one
  // permalink and two rankings, keeping simultaneous requests at or below 6.
  const continuations = [];
  const observe = item => observeReply(item, mine, request, continuations);
  out.replies = await Promise.all(replies.slice(0,2).map(observe));
  const room = LIMIT - calls - Number(posts.length > 0);
  const pages = continuations.sort((a,b) =>
    (a.mode === 'likes') - (b.mode === 'likes') || replies.indexOf(a.sample) - replies.indexOf(b.sample)
  ).slice(0,room);
  // Prefer following an advertised continuation to starting another thread.
  const third = replies.length >= 3 && room - pages.length >= 3;
  const controls = posts.slice(0, Math.min(3, LIMIT - calls - pages.length - (third ? 3 : 0)));
  const confirmations = controls.map(async ({id}) => {
    const detail = (await request('/status/' + id))?.status;
    return mine(detail) && detail.id === id && original(detail) ? id : null;
  });
  const [confirmed, extra] = await Promise.all([
    Promise.all(confirmations), third ? observe(replies[2]) : null, ...pages.map(page => page.run()),
  ]);
  out.postConfirmed = confirmed.filter(Boolean);
  if (extra) out.replies.push(extra);
  return out;
}
