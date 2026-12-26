'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const now = Date.parse('2026-12-24T12:00:00Z');
const day = 86400000;
const handle = 'sample_1';
const owner = { id: '1234567890123456789', username: 'Sample_1', protected: false };
const other = { id: '2345678901234567890', username: 'Other', protected: false };
const id = n => '2100000000000000' + String(n).padStart(3, '0');
const post = (i, author = owner, patch = {}) => ({
  id: id(i), author, text: 'private fixture text', createdAt: new Date(now - day).toUTCString(), ...patch,
});
const page = (posts, patch = {}) => ({ posts, hasMore: false, cursor: null, ...patch });
const comments = (rows, patch = {}) => ({ comments: rows, hasMore: false, cursor: null, hiddenCursor: null, ...patch });
const chain = (...thread) => ({ tweet: thread.at(-1), thread });
const baseline = {
  '/x/user/info': owner,
  '/x/search/typeahead': { users: [owner, other, owner] },
  '/x/user/tweets': page([post(1)]),
  '/x/search/posts': page([post(1)]),
  '/x/user/replies': page([]),
};

async function run(fixtures = {}, name = handle) {
  const { collect } = await import('../services/visibility/source.mjs');
  const calls = [];
  const api = { ...baseline, ...fixtures };
  const result = await collect(name, async (path, args) => {
    calls.push({ path, args });
    const data = api[path];
    if (typeof data === 'function') return data(args);
    if (data instanceof Error) throw data;
    return data;
  }, now);
  assert.ok(calls.length <= 12);
  for (const { path, args } of calls) {
    assert.ok(Object.hasOwn(api, path), 'unexpected call to ' + path);
    assert.match(path, /^\/x\/[a-z/-]+$/);
    assert.doesNotMatch(JSON.stringify(args), /api.key|secret|private fixture/i);
  }
  assert.doesNotMatch(JSON.stringify(result), /private fixture|example\.test|sensitive error/i);
  return { result, calls };
}

test('lookup stops before collecting evidence for invalid, unavailable, ambiguous and protected profiles', async () => {
  assert.equal((await run({}, 'x?y')).calls.length, 0);
  for (const [profile, expected] of [
    [{ ...owner, protected: true }, 'protected'], [other, 'unknown'],
    [{ ...owner, protected: undefined }, 'unknown'], [{ ...owner, id: 123 }, 'unknown'],
    [null, 'unknown'], [new Error('sensitive error'), 'unknown'],
    [Object.assign(new Error(), { status: 404 }), 'missing'],
    [Object.assign(new Error(), { code: 'NOT_FOUND' }), 'missing'],
  ]) {
    const { calls, result } = await run({ '/x/user/info': profile });
    assert.deepEqual(calls, [{ path: '/x/user/info', args: { username: handle } }]);
    assert.deepEqual(result, { handle, profile: expected, suggestions: null, posts: null, search: null, replies: null });
  }
});

test('search and timeline use matching author IDs and rolling seven-day window, preserving decimal IDs', async () => {
  const start = now - 7 * day;
  const rows = [
    post(1), post(1), post(2, other), post(3, owner, { text: 'RT @other: x' }),
    post(4, owner, { text: '@other reply' }), post(5, owner, { isRepost: true }),
    post(6, owner, { createdAt: new Date(start).toISOString() }),
    post(7, owner, { createdAt: new Date(start - 1).toISOString() }),
    post(8, owner, { createdAt: new Date(now + 1).toISOString() }),
    post(9, owner, { id: 2100000000000000000 }), post(10, { ...owner, id: other.id }),
    post(11, owner, { isReply: true }), post(12, owner, { text: '  ' }),
  ];
  const { calls, result } = await run({
    '/x/user/tweets': page(rows),
    '/x/search/posts': page([rows[0], rows[6], rows[7]]),
  }, 'Sample_1');
  assert.deepEqual(result.suggestions, [handle, 'other']);
  assert.deepEqual(result.posts, [{ id: id(1), createdAt: now - day }, { id: id(6), createdAt: start }]);
  assert.deepEqual(result.search, { ids: [id(1), id(6)], complete: true });
  assert.deepEqual(calls.find(c => c.path === '/x/search/posts').args, {
    from: handle, product: 'Latest', replies: 'exclude', count: 40, since: '2026-12-17',
  });
  assert.equal(calls.length, 5);
});

test('empty typeahead provides no observation, while other valid candidates survive for the worker', async () => {
  const { result } = await run({ '/x/search/typeahead': { users: [] } });
  assert.equal(result.suggestions, null);
  const omitted = await run({ '/x/search/typeahead': { users: [other] } });
  assert.deepEqual(omitted.result.suggestions, ['other']);
});

test('missing results differ from upstream errors and incomplete pagination', async () => {
  const { result } = await run({
    '/x/user/tweets': page([]), '/x/search/posts': page([]),
  });
  assert.deepEqual(result.posts, []);
  assert.deepEqual(result.replies, []);
  assert.deepEqual(result.search, { ids: [], complete: true });
  const failed = await run({
    '/x/search/typeahead': { users: [{ username: 'https://example.test' }] },
    '/x/user/tweets': new Error('sensitive error'),
    '/x/user/replies': null, '/x/search/posts': page([post(2, other)]),
  });
  assert.equal(failed.result.suggestions, null);
  assert.equal(failed.result.posts, null);
  assert.equal(failed.result.replies, null);
  assert.deepEqual(failed.result.search, { ids: [], complete: false });
  const incomplete = await run({ '/x/search/posts': page([], { hasMore: true }) });
  assert.deepEqual(incomplete.result.search, { ids: [], complete: false });
  const failure = await run({ '/x/search/posts': new Error('sensitive error') });
  assert.equal(failure.result.search, null);
  assert.ok(failure.result.posts.length);
});

test('fetches a missing search control on the next page, never sends an initial empty cursor', async () => {
  const { calls, result } = await run({
    '/x/search/posts': args => args.cursor === 'opaque+/=' ? page([post(1)]) :
      page([post(2)], { hasMore: true, cursor: 'opaque+/=' }),
  });
  assert.deepEqual(result.search, { ids: [id(2), id(1)], complete: true });
  const lookups = calls.filter(c => c.path === '/x/search/posts');
  assert.ok(!('cursor' in lookups[0].args));
  assert.equal(lookups[1].args.cursor, 'opaque+/=');
});

test('reconciles thread parents, samples two roots and preserves regular, folded and time-ranked observations', async () => {
  const root = post(10, other, { stats: { replies: 400 } });
  const small = post(20, other, { stats: { replies: 3 } });
  const parent = post(11, other);
  const a = post(12, owner, { text: '@other A' });
  const b = post(21, owner, { text: '@other B' });
  const { result, calls } = await run({
    '/x/user/replies': page([root, a, small, b]),
    '/x/tweet/detail': ({ tweetId }) => tweetId === a.id ? chain(root, parent, a) : chain(small, b),
    '/x/tweet/comments': ({ ranking, cursor }) => ranking === 'Recency' ? comments([b]) :
      cursor === 'hidden' ? comments([b]) : comments([post(22,other)], { hiddenCursor: 'hidden' }),
    '/x/tweet/comment-replies': () => ({ comment: parent, replies: [a], hiddenCursor: null, hasMore: false }),
  });
  assert.equal(calls.length, 12);
  assert.equal(calls[5].args.tweetId, b.id);
  const [first, last] = result.replies;
  assert.deepEqual(first, {
    id: b.id, parentId: small.id, unrestricted: null,
    relevance: { ids: [id(22)], complete: true, foldedIds: [b.id], foldedComplete: true },
    recency: { ids: [b.id], complete: true, foldedIds: [], foldedComplete: true },
  });
  assert.equal(last.parentId, parent.id);
  assert.deepEqual(last.relevance.ids, [a.id]);
  assert.deepEqual(last.recency.ids, [a.id]);
  assert.equal(calls.filter(c => c.args.commentId === parent.id).length,2);
});

test('rejects self replies, missing chain entries and inconsistent tweet/author associations', async () => {
  const a = post(31), b = post(32), c = post(33);
  const { result, calls } = await run({
    '/x/user/replies': page([post(9, other), a, b, c]),
    '/x/tweet/detail': ({ tweetId }) => ({
      [a.id]: chain(post(3), a), [b.id]: chain(post(4, other), post(32,other)),
      [c.id]: { ...chain(post(5, other), c), tweet: b },
    })[tweetId],
  });
  assert.equal(result.replies, null);
  assert.equal(calls.length, 8);
});

test('de-duplicates root conversations, respects the hard call cap and marks unobserved pages incomplete', async () => {
  const root = post(10, other, { replySettings: 'everyone' }), root2 = post(20, other, { reply_settings: 'following' });
  const { result, calls } = await run({
    '/x/user/replies': page([post(11), post(12), post(21)]),
    '/x/tweet/detail': ({ tweetId }) => chain(tweetId === id(21) ? root2 : root, { ...post(11), id: tweetId }),
    '/x/tweet/comments': ({ ranking }) => ranking === 'Relevance'
      ? comments([], { hasMore: true, cursor: 'more', hiddenCursor: 'hidden' }) : new Error(),
  });
  assert.equal(calls.length,12);
  assert.equal(result.replies.length,2);
  assert.deepEqual(result.replies.map(r => r.unrestricted), [true,false]);
  for (const reply of result.replies) {
    assert.deepEqual(reply.relevance, { ids: [], foldedIds: [], complete: false, foldedComplete: false });
    assert.equal(reply.recency,null);
  }
});

test('verified replies cannot serve as search controls and mismatched folded authors are inconclusive', async () => {
  const a = post(1), parent = post(2,other);
  const { result } = await run({
    '/x/user/replies': page([a]),
    '/x/tweet/detail': chain(parent, a),
    '/x/tweet/comments': ({ cursor }) => cursor ? comments([post(1, other)]) : comments([], { hiddenCursor:'more' }),
  });
  assert.deepEqual(result.posts, []);
  assert.deepEqual(result.search.ids, []);
  for (const order of ['relevance','recency']) {
    assert.deepEqual(result.replies[0][order].foldedIds, []);
    assert.equal(result.replies[0][order].foldedComplete, false);
  }
});

test('only a completed second page can establish an exhaustive ranking', async () => {
  const a = post(3), parent = post(4,other);
  const { result } = await run({
    '/x/user/replies': page([a]),
    '/x/tweet/detail': chain(parent, a),
    '/x/tweet/comments': ({ cursor, ranking }) => {
      if (!cursor) return comments([post(9, other)], { hasMore: true, cursor:'page2' });
      if (ranking === 'Recency') throw new Error('sensitive error');
      return comments([post(9, other), a]);
    },
  });
  assert.deepEqual(result.replies[0].relevance, {
    ids: [id(9), a.id], complete:true, foldedIds:[], foldedComplete:true,
  });
  assert.deepEqual(result.replies[0].recency, {
    ids: [id(9)], complete:false, foldedIds:[], foldedComplete:false,
  });
});
