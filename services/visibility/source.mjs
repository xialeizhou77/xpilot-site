// Scrapy Social v1, https://scrapysocial.com/api/x/ . The transport accepts
// fixed endpoint paths and separate parameters and returns the unwrapped data.
const LIMIT = 12;
const WEEK = 7 * 86400000;
const COUNT = 40;
const username = s => typeof s === 'string' && /^[a-z0-9_]{1,15}$/i.test(s) ? s.toLowerCase() : '';
const isId = s => typeof s === 'string' && /^[1-9]\d{0,24}$/.test(s);
const postId = s => isId(s) && s.length >= 10;
const cursor = s => typeof s === 'string' && s.length && s.length <= 8192 ? s : null;
const ended = page => page.hasMore === false && page.cursor == null;
const unique = ids => [...new Set(ids)];

function suggestions(data, profile) {
  // No candidates means no usable comparison. Only a populated response can
  // distinguish an omitted target from an empty suggestion service.
  if (!Array.isArray(data?.users) || !data.users.length) return null;
  const names = [];
  for (const user of data.users) {
    const name = username(user?.username);
    if (!name || !isId(user.id) || (user.id === profile.id) !== (name === username(profile.username))) return null;
    names.push(name);
  }
  return unique(names);
}

function recent(row, now) {
  const time = typeof row?.createdAt === 'string' ? Date.parse(row.createdAt) : NaN;
  return time >= now - WEEK && time <= now;
}

function original(row) {
  // The clean timeline lacks a parent ID on some replies. Prefer skipping an
  // ambiguous leading mention to using a reply as a search control.
  return typeof row?.text === 'string' && row.text.trim().length > 0 &&
    !/^\s*(?:RT\s+)?@/i.test(row.text) && !row.isReply && !row.isRetweet &&
    !row.isRepost && !row.inReplyToStatusId && !row.retweetedTweet;
}

function replyAccess(parent) {
  // v1 examples do not expose the X permission setting. A public author,
  // a nonzero reply count or a successful fetch does not imply open replies.
  const value = parent.replySettings ?? parent.reply_settings;
  if (value === 'everyone' || value === 'anyone') return true;
  if (['mentionedUsers', 'following', 'subscribers', 'verified'].includes(value)) return false;
  return null;
}

function conversation(detail, id, mine) {
  const thread = detail?.thread;
  if (!Array.isArray(thread) || !mine(detail.tweet) || detail.tweet.id !== id ||
      thread.at(-1)?.id !== id || !mine(thread.at(-1)) || thread.some(p => !postId(p?.id)) ||
      unique(thread.map(p => p.id)).length !== thread.length) return null;
  if (thread.length === 1) return false;
  const parent = thread.at(-2);
  if (!isId(parent.author?.id) || !username(parent.author.username) ||
      thread.some(p => p.author?.protected === true) ||
      (detail.tweet.inReplyToStatusId != null && detail.tweet.inReplyToStatusId !== parent.id)) return null;
  if (parent.author.id === detail.tweet.author.id ||
      username(parent.author.username) === username(detail.tweet.author.username)) return false;
  const nested = thread.length > 2;
  return {
    root: thread[0].id,
    size: Number.isInteger(parent.stats?.replies) && parent.stats.replies >= 0 ? parent.stats.replies : Infinity,
    endpoint: nested ? '/x/tweet/comment-replies' : '/x/tweet/comments',
    key: nested ? 'replies' : 'comments',
    params: nested ? { commentId: parent.id } : { tweetId: parent.id },
    sample: { id, parentId: parent.id, unrestricted: replyAccess(parent), relevance: null, recency: null },
  };
}

async function observeRanking(item, ranking, request, extras, mine) {
  const { endpoint, key, params, sample } = item;
  const read = next => request(endpoint, { ...params, ranking, ...(next ? { cursor: next } : {}) });
  const matches = page => Array.isArray(page?.[key]) && (!page.comment || page.comment.id === sample.parentId);
  const validPost = p => postId(p?.id) && p.author?.protected !== true &&
    (p.id !== sample.id || !p.author || mine(p));
  const first = await read();
  if (!matches(first)) return;
  const ids = page => unique(page[key].filter(validPost).map(p => p.id));
  const valid = page => page[key].every(validPost);
  const result = {
    ids: ids(first), complete: valid(first) && ended(first),
    foldedIds: [], foldedComplete: false,
  };
  sample[ranking.toLowerCase()] = result;
  result.foldedComplete = result.complete && first.hiddenCursor === null;
  if (result.ids.includes(sample.id)) return;
  const hidden = cursor(first.hiddenCursor);
  // Keep regular and folded pages distinct. A cursor alone proves nothing
  // about the location of the target reply.
  if (hidden) extras.push({ priority: ranking === 'Relevance' ? 0 : 2, run: async () => {
    const page = await read(hidden);
    if (!matches(page)) return;
    result.foldedIds = ids(page);
    result.foldedComplete = result.complete && valid(page) && ended(page) && page.hiddenCursor == null;
  }});
  if (first.hasMore && cursor(first.cursor) && first.cursor !== hidden) extras.push({ priority: 3, run: async () => {
    const page = await read(first.cursor);
    if (!matches(page)) return;
    result.ids = unique([...result.ids, ...ids(page)]);
    result.complete = valid(first) && valid(page) && ended(page);
    result.foldedComplete = result.complete && first.hiddenCursor === null && page.hiddenCursor === null;
  }});
}

export async function collect(handle, get, now = Date.now()) {
  handle = username(handle);
  const out = { handle, profile: 'unknown', suggestions: null, posts: null, search: null, replies: null };
  if (!handle) return out;
  let calls = 0;
  async function request(path, params) {
    if (calls >= LIMIT) return null;
    ++calls;
    try {
      return await get(path, params);
    } catch (err) {
      if (path === '/x/user/info' && (err?.status === 404 || err?.code === 'NOT_FOUND')) out.profile = 'missing';
      return null;
    }
  }

  const info = await request('/x/user/info', { username: handle });
  if (username(info?.username) !== handle || !isId(info.id) || typeof info.protected !== 'boolean') return out;
  if (info.protected) {
    out.profile = 'protected';
    return out;
  }
  out.profile = 'public';
  const mine = row => postId(row?.id) && row.author?.id === info.id &&
    username(row.author.username) === handle && row.author.protected !== true;
  const params = { userId: info.id, count: COUNT };
  const searchParams = {
    from: handle, product: 'Latest', replies: 'exclude', count: COUNT,
    since: new Date(now - WEEK).toISOString().slice(0, 10),
  };
  const [typeahead, timeline, search, replies] = await Promise.all([
    request('/x/search/typeahead', { query: handle, resultTypes: 'users' }),
    request('/x/user/tweets', params),
    request('/x/search/posts', searchParams),
    request('/x/user/replies', params),
  ]);
  out.suggestions = suggestions(typeahead, info);
  const extras = [];
  const ownOriginal = p => mine(p) && recent(p, now) && original(p);
  if (Array.isArray(timeline?.posts)) {
    const posts = new Map();
    for (const row of timeline.posts.filter(ownOriginal)) posts.set(row.id, Date.parse(row.createdAt));
    out.posts = [...posts].map(([id, createdAt]) => ({ id, createdAt })).sort((a,b) => b.createdAt - a.createdAt);
  }
  if (Array.isArray(search?.posts)) {
    const ids = page => page.posts.filter(ownOriginal).map(row => row.id);
    const valid = page => page.posts.every(p => mine(p) && Number.isFinite(Date.parse(p.createdAt)) && original(p));
    out.search = { ids: unique(ids(search)), complete: valid(search) && ended(search) };
    if (search.hasMore && cursor(search.cursor) && out.posts?.some(p => !out.search.ids.includes(p.id))) {
      extras.push({ priority: 1, run: async () => {
        const page = await request('/x/search/posts', { ...searchParams, cursor: search.cursor });
        if (!Array.isArray(page?.posts)) return;
        out.search.ids = unique([...out.search.ids, ...ids(page)]);
        out.search.complete = valid(search) && valid(page) && ended(page);
      }});
    }
  }

  if (Array.isArray(replies?.posts)) {
    // Reply timelines can include the other author's post immediately before
    // our own. Use that hint only for ordering, then verify the actual chain.
    const candidates = new Map();
    replies.posts.forEach((row, index) => {
      if (!mine(row) || !recent(row, now) || row.isRepost || row.isRetweet || /^\s*RT\s+@/i.test(row.text)) return;
      const previous = replies.posts[index - 1];
      const mentioned = username(typeof row.text === 'string' && row.text.match(/^@([a-z0-9_]{1,15})\b/i)?.[1]);
      const n = previous?.stats?.replies;
      const size = mentioned && mentioned === username(previous?.author?.username) && Number.isInteger(n) && n >= 0 ? n : Infinity;
      candidates.set(row.id, size);
    });
    const ordered = [...candidates].sort((a,b) => a[1] - b[1]);
    const threads = new Map();
    let uncertain = false;
    // Five calls for profile + lists, at most three details, then reserve
    // both sorts for each of two independent conversations.
    for (const [id] of ordered.slice(0, 3)) {
      const item = conversation(await request('/x/tweet/detail', { tweetId: id }), id, mine);
      if (item === null) uncertain = true;
      if (!item) continue;
      // A verified reply may lack a leading mention. Never use it as an
      // original-post control even if the timeline endpoint mixed it in.
      if (out.posts) out.posts = out.posts.filter(p => p.id !== id);
      if (out.search) out.search.ids = out.search.ids.filter(found => found !== id);
      if (item.size < (threads.get(item.root)?.size ?? Infinity) || !threads.has(item.root)) threads.set(item.root, item);
      if (threads.size === 2) break;
    }
    const items = [...threads.values()].sort((a,b) => a.size - b.size);
    if (items.length || !uncertain) out.replies = items.map(item => item.sample);
    await Promise.all(items.flatMap(item =>
      ['Relevance', 'Recency'].map(order => observeRanking(item, order, request, extras, mine))));
  }

  // Allocate the remaining calls only after all initial observations finish.
  // An exhausted budget must leave paginated evidence incomplete.
  await Promise.all(extras.sort((a,b) => a.priority - b.priority)
    .slice(0, LIMIT - calls).map(extra => extra.run()));
  return out;
}
