'use strict';

// Inputs are observations, never a provider's verdict, score, or formatted report.
((root, factory) => {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XPilotVisibility = api;
})(globalThis, () => {
  const DAY = 86400000;
  const WINDOW = 7 * DAY;
  const INDEX_GRACE = 15 * 60000;
  const validId = id => typeof id === 'string' && /^[1-9][0-9]{9,24}$/.test(id);
  const idList = ids => Array.isArray(ids) && ids.every(validId);
  const asCheck = (state, reason, sample = {}) => ({ state, reason, ...sample });
  const unknown = reason => asCheck('unknown', reason);

  function parseHandle(value) {
    let candidate = String(value || '').trim();
    const match = candidate.match(/^(?:https?:\/\/)?(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/([a-z0-9_]{1,15})\/?(?:[?#]\S*)?$/i);
    if (match) {
      candidate = match[1];
      if (/^(?:home|search|settings|compose|notifications|explore|messages|i|intent|login|logout|signup|share)$/i.test(candidate)) return '';
    } else candidate = candidate.replace(/^[@＠]/, '');
    return /^[a-z0-9_]{1,15}$/i.test(candidate) ? candidate.toLowerCase() : '';
  }

  function suggestionCheck(handle, suggestions) {
    // An empty filtered list is only emitted after a valid, populated dropdown.
    if (!Array.isArray(suggestions) || !suggestions.every(s => typeof s === 'string' && /^[a-z0-9_]{1,15}$/i.test(s))) return unknown('noSuggestions');
    return suggestions.some(s => s.toLowerCase() === handle)
      ? asCheck('clear', 'suggested') : asCheck('limited', 'notSuggested');
  }

  function postCheck(posts, search, at) {
    if (!Array.isArray(posts)) return unknown('noTimeline');
    const samples = new Map();
    for (const post of posts) {
      if (!validId(post?.id) || !Number.isFinite(post.createdAt)) continue;
      const age = at - post.createdAt;
      if (age >= 0 && age <= WINDOW) samples.set(post.id, age);
    }
    if (!samples.size) return unknown('noOriginals');
    if (!idList(search?.ids)) return unknown('noSearch');
    const matches = [...samples.keys()].filter(id => search.ids.includes(id));
    if (matches.length) return asCheck('clear', 'postsFound', { id:matches[0], found:matches.length, count:samples.size });
    if (search.complete !== true) return unknown('searchIncomplete');
    const stable = [...samples.keys()].filter(id => samples.get(id) >= INDEX_GRACE);
    if (stable.length < 2) return unknown('fewOriginals');
    return asCheck('limited', 'postsMissing', { id:stable[0], count:stable.length });
  }

  function inspect(view, id) {
    if (!idList(view?.ids)) return 'unknown';
    if (view.ids.includes(id)) return 'shown';
    if (!idList(view.foldedIds)) return 'unknown';
    if (view.foldedIds.includes(id)) return 'folded';
    if (view.complete === true && view.foldedComplete === true) return 'absent';
    return 'unknown';
  }

  function inspectReply(sample) {
    const { id, parentId, unrestricted } = sample;
    const ref = { id, parentId };
    const normal = inspect(sample.relevance, id);
    const recent = inspect(sample.recency, id);
    const visible = state => state === 'shown' || state === 'folded';
    const uncertain = unrestricted === true ? 'threadIncomplete' : 'replyRules';
    // A directly observed reply cannot be missing. A single absent page proves nothing.
    const seen = visible(normal) || visible(recent) || inspect(sample.likes, id) === 'shown';
    const hidden = seen ? asCheck('clear', 'replySeen', ref)
      : unrestricted === true && normal === 'absent' && recent === 'absent'
        ? asCheck('limited', 'replyMissing', ref) : unknown(uncertain);
    let rank = unknown(seen ? uncertain : 'rankUnavailable');
    if (normal === 'shown') rank = asCheck('clear', 'defaultVisible', ref);
    else if (normal === 'folded') rank = asCheck('limited', 'folded', ref);
    else if (unrestricted === true && normal === 'absent' && recent === 'shown') {
      rank = asCheck('limited', 'chronologicalOnly', ref);
    }
    return [hidden, rank];
  }

  function replyChecks(replies) {
    if (!Array.isArray(replies)) return [unknown('noReplyData'), unknown('noReplyData')];
    const unique = new Map();
    for (const item of replies) {
      if (validId(item?.id) && validId(item.parentId) && item.id !== item.parentId) unique.set(item.id, inspectReply(item));
    }
    const pairs = [...unique.values()];
    if (!pairs.length) return [unknown('noReplies'), unknown('noReplies')];
    return [0,1].map(i => {
      const checks = pairs.map(row => row[i]);
      const measured = checks.filter(row => row.state !== 'unknown');
      if (!measured.length) return checks[0];
      const flags = measured.filter(row => row.state === 'limited');
      return { ...(flags[0] || measured[0]), sampled:measured.length, flags:flags.length };
    });
  }

  function evaluate(handle, evidence, at) {
    if (!handle || handle !== parseHandle(handle) || typeof evidence?.handle !== 'string' || handle !== evidence.handle.toLowerCase()
        || !Number.isFinite(at) || at <= 0) throw new Error('invalid');
    const blocked = evidence.self ? 'self' : evidence.profile === 'public' ? ''
      : ['protected','missing'].includes(evidence.profile) ? evidence.profile : 'unverified';
    const checks = blocked ? Array.from({length:4}, () => unknown(blocked)) : [
      suggestionCheck(handle, evidence.suggestions),
      postCheck(evidence.posts, evidence.search, at),
      ...replyChecks(evidence.replies),
    ];
    const completed = checks.filter(c => c.state !== 'unknown').length;
    const limited = checks.filter(c => c.state === 'limited').length;
    const score = completed ? Math.round(100 * (completed - limited) / completed) : null;
    const base = { handle, at, checks, completed, limited, score, blocked };
    if (blocked) return base;
    const posts = new Set((Array.isArray(evidence.posts) ? evidence.posts : [])
      .filter(item => validId(item?.id) && Number.isFinite(item.createdAt) && item.createdAt <= at && item.createdAt >= at - WINDOW)
      .map(item => item.id));
    const directPosts = [...new Set((idList(evidence.postConfirmed) ? evidence.postConfirmed : []).filter(id => posts.has(id)))];
    const samples = [...new Map((Array.isArray(evidence.replies) ? evidence.replies : [])
      .filter(r => validId(r?.id) && validId(r.parentId) && r.id !== r.parentId).map(r => [r.id,r])).values()];
    const directReplies = samples.filter(r => r.direct === true).map(r => r.id);
    const conversations = samples.filter(r => ['likes','recency','relevance'].some(k => idList(r[k]?.ids)));
    const matched = conversations.filter(r => inspectReply(r)[0].state === 'clear');
    return { ...base, profileConfirmed:evidence.profileConfirmed === true, posts:posts.size,
      directPosts, directReplies, replies:samples.length, conversations:conversations.length,
      matched:matched.length, parentId:(matched[0] || conversations[0])?.parentId,
      full:completed === 4, publicSource:evidence.source === 'fxembed' || evidence.profileConfirmed === true };

  }

  return { parseHandle, evaluate };
});
