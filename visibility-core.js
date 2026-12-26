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
    const seen = visible(normal) || visible(recent);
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
    return { handle, at, checks, completed, limited, score, blocked };
  }

  // In guided mode links are parsed on-device. Snowflake timestamps rule out
  // fresh/unindexed, stale and future samples without requesting post content.
  function postLink(input) {
    const m = input.trim().match(/^https?:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/([a-z0-9_]{1,15})\/status\/(\d{15,20})\/?(?:[?#]\S*)?$/i);
    if (!m || !validId(m[2])) throw new Error('badLink');
    return { author:m[1].toLowerCase(), id:m[2], createdAt:Number(BigInt(m[2]) >> 22n) + 1288834974657 };
  }

  function guidedEvidence(handle, values, at) {
    if (!values.independent) throw new Error('observerRequired');
    const owned = raw => {
      const post = postLink(raw);
      if (post.author !== handle) throw new Error('wrongAuthor');
      if (post.createdAt > at || post.createdAt < at - WINDOW) throw new Error('oldPost');
      return post;
    };
    const list = raw => raw?.trim() ? raw.trim().split(/\s+/).map(owned) : [];
    const posts = list(values.posts);
    const ids = list(values.matches).map(p => p.id);
    const suggestions = values.suggestion === 'yes' ? [handle] : values.suggestion === 'no' ? [] : null;
    const search = ids.length || values.exhausted ? { ids, complete:!!values.exhausted } : null;
    let replies = null;
    if (values.reply || values.parent || values.normal || values.latest) {
      if (!values.reply || !values.parent) throw new Error('needPair');
      const reply = owned(values.reply), parent = postLink(values.parent);
      if (parent.author === handle || BigInt(parent.id) >= BigInt(reply.id)) throw new Error('wrongParent');
      const view = state => ['shown','folded','absent'].includes(state) ? {
        ids:state === 'shown' ? [reply.id] : [], foldedIds:state === 'folded' ? [reply.id] : [],
        complete:state === 'absent', foldedComplete:state === 'absent',
      } : null;
      replies = [{ id:reply.id, parentId:parent.id, unrestricted:values.unrestricted === true,
        relevance:view(values.normal), recency:view(values.latest) }];
    }
    if (!suggestions && !posts.length && !replies) throw new Error('needSample');
    return { handle, profile:'public', suggestions, posts:posts.length ? posts : null, search, replies };
  }

  return { parseHandle, evaluate, guidedEvidence };
});
