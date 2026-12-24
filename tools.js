'use strict';
/*
 * XPilot Free Online X (Twitter) Tools Engine (100% client-side, zero network requests):
 * 1. buildXSearchQuery(opts)       — /tools/x-search-builder/
 * 2. auditXPost(rawText, opts)     — /tools/x-post-checker/ (aligned with extension src/core/preflight.js)
 * 3. calculateXPayout(opts)        — /tools/x-payout-calculator/
 */
(function (root) {
  // Start with the host, then scan the path separately. Avoid treating email
  // addresses, filenames and arbitrary dotted text as bare links.
  const URL_HOST_RE = /(?:https?:\/\/(?:[\p{L}\p{M}\p{N}-]{1,63}\.)+(?:xn--[a-z\d-]{1,59}|[a-z]{2,63}|\p{Script=Han}{2,16})|(?<![\w.@/#$])(?:[a-z\d-]{1,63}\.)+(?:com|org|net|edu|gov|co|io|ai|cn|uk|jp|de|me|one|dev|app|xyz|tech|so|tv|us|info|biz))(?![\w@-]|\.[a-z\d-])(?::\d{1,5}(?!\d))?/giu;
  const URL_PATH_CHAR = /[\p{L}\p{M}\p{N}\-._~:/?#[\]@!$&()*+=%]/uy;
  const HASHTAG_RE = /(?:^|\s)#[\p{L}\p{N}_]+/gu;
  const GRAPHEME_FALLBACK_RE = /\p{RI}\p{RI}|\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})?)*|[0-9#*]\uFE0F?\u20E3|[\s\S]/gu;
  const GRAPH_SEG = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

  const AI_SMELL_PATTERNS_ZH = [
    '在这个时代', '不得不说', '干货满满', '太炸裂了', '颠覆认知', '重磅来袭',
    '总而言之', '综上所述', '值得注意的是', '毫无疑问', '赋能', '抓手',
    '底层逻辑', '核心壁垒', '闭环', '降维打击', '弯道超车', '家人们',
    '让我们拭目以待', '不仅如此', '更重要的是', '归根结底', '深度解析',
  ];

  const AI_SMELL_PATTERNS_EN = [
    "in today's fast-paced", 'game changer', 'game-changer', 'delve into',
    'tapestry', 'unleash the power', 'revolutionize', 'buckle up',
    'here is why', "here's why", 'let that sink in', 'spoiler alert',
    'it is worth noting', 'in conclusion', 'at the end of the day',
  ];

  function sanitizeHandle(raw) {
    const clean = String(raw || '').trim().replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '');
    return clean.slice(0, 15);
  }

  function sanitizeDate(raw) {
    const s = String(raw || '').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
  }

  /* ---------- Tool 1: X Advanced Viral Search Query Builder ---------- */
  function buildXSearchQuery(opts) {
    const o = opts || {};
    const parts = [];

    const keywords = String(o.keywords || '').trim().replace(/\s+/g, ' ');
    if (keywords) parts.push(keywords);

    const exact = String(o.exact || '').trim().replace(/"/g, '');
    if (exact) parts.push(`"${exact}"`);

    const anyWords = String(o.anyWords || '')
      .split(/[,，\s]+/)
      .map((w) => w.trim().replace(/"/g, ''))
      .filter(Boolean);
    if (anyWords.length > 1) parts.push(`(${anyWords.join(' OR ')})`);
    else if (anyWords.length === 1) parts.push(anyWords[0]);

    const exclude = String(o.exclude || '')
      .split(/[,，\s]+/)
      .map((w) => w.trim().replace(/^-+/, ''))
      .filter(Boolean);
    for (const ex of exclude) parts.push(`-${ex}`);

    const hashtag = String(o.hashtag || '').trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '');
    if (hashtag) parts.push(`#${hashtag}`);

    const from = sanitizeHandle(o.from);
    if (from) parts.push(`from:${from}`);

    const mention = sanitizeHandle(o.mention);
    if (mention) parts.push(`@${mention}`);

    const minFaves = Math.max(0, Math.floor(Number(o.minFaves) || 0));
    if (minFaves > 0) parts.push(`min_faves:${minFaves}`);

    const minRetweets = Math.max(0, Math.floor(Number(o.minRetweets) || 0));
    if (minRetweets > 0) parts.push(`min_retweets:${minRetweets}`);

    const minReplies = Math.max(0, Math.floor(Number(o.minReplies) || 0));
    if (minReplies > 0) parts.push(`min_replies:${minReplies}`);

    const lang = String(o.lang || '').trim().toLowerCase();
    if (/^[a-z]{2}(?:-[a-z]{2})?$/.test(lang)) parts.push(`lang:${lang}`);

    const since = sanitizeDate(o.since);
    if (since) parts.push(`since:${since}`);

    const until = sanitizeDate(o.until);
    if (until) parts.push(`until:${until}`);

    if (o.noReplies) parts.push('-filter:replies');
    if (o.noRetweets) parts.push('-filter:retweets');
    if (o.noLinks) parts.push('-filter:links');
    if (o.onlyMedia) parts.push('filter:media');

    const query = parts.join(' ').trim();
    const encoded = encodeURIComponent(query || 'min_faves:100 -filter:replies');
    return {
      query,
      topUrl: `https://x.com/search?q=${encoded}&src=typed_query&f=top`,
      liveUrl: `https://x.com/search?q=${encoded}&src=typed_query&f=live`,
    };
  }

  /* ---------- Tool 2: X 280 Weighted Character & Link Checker ---------- */
  function urlEnd(text, offset) {
    if (!/[/?#]/.test(text.charAt(offset))) return offset;
    const stack = [];
    let pos = offset;
    // A closing bracket belonging to the prose ends the URL immediately,
    // even if the next word has no intervening whitespace.
    URL_PATH_CHAR.lastIndex = pos;
    while (URL_PATH_CHAR.test(text)) {
      const ch = text[pos];
      if (ch === '(' || ch === '[') stack.push(pos);
      if (ch === ')' || ch === ']') {
        const open = stack[stack.length - 1];
        if (open === undefined || text[open] !== (ch === ')' ? '(' : '[')) break;
        stack.pop();
      }
      pos = URL_PATH_CHAR.lastIndex;
    }
    if (stack.length) pos = stack[0];
    while (pos > offset && /[.:!?#]/.test(text[pos - 1])) pos--;
    return pos;
  }

  function extractUrlEntities(normText) {
    const str = String(normText || '');
    const entities = [];
    const re = new RegExp(URL_HOST_RE);
    let m;
    while ((m = re.exec(str)) !== null) {
      const end = urlEnd(str, re.lastIndex);
      const host = m[0].toLowerCase().replace(/^https?:\/\/|:\d+$/g, '');
      entities.push({
        url: str.slice(m.index, end),
        start: m.index,
        end,
        isExternal: !/^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/.test(host),
      });
      re.lastIndex = end;
    }
    return entities;
  }

  // A match suitable for estimating t.co length can still contain prose.
  // Skip the entire span when its end is uncertain, never guess a shorter URL
  // and delete part of a path. A bare name like logo.ai may also be a file.
  function canStripUrl(url) {
    const address = url.replace(/^https?:\/\//i, '');
    const split = address.search(/[/?#]/);
    if (split < 0 && address === url && !/^www\./i.test(address)) return false;
    const host = split < 0 ? address : address.slice(0, split);
    if (/\.\p{Script=Han}{3,}$/u.test(host)) return false;
    if (split < 0) return true;
    const path = address.slice(split);
    // Sentence breaks, or a path running straight into CJK copy (a.zip解压).
    // Allow standalone Unicode segments and explicit query values such as ?q=猫.
    if (/!|\.{2}|:(?!\/)|\?(?![^?#/=&]+=)|\.[A-Z][a-z]/.test(path)) return false;
    if (/[a-zA-Z0-9)]@\w/.test(path)) return false;
    return !/[a-zA-Z0-9._~%+)\]-][#@(\[*$]?[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(path);
  }

  function planExternalUrlRemoval(rawText) {
    // Use original indices rather than NFC offsets for all edits.
    const text = String(rawText || '');
    const found = extractUrlEntities(text).filter((e) => e.isExternal);
    const externals = found.filter((e) => canStripUrl(e.url));
    let out = text;
    for (let i = externals.length - 1; i >= 0; i--) {
      const { start, end } = externals[i];
      let before = out.slice(0, start);
      let after = out.slice(end);
      const beforeHasSpace = /[ \t]$/.test(before);
      const afterHasSpace = /^[ \t]/.test(after);
      if (beforeHasSpace && afterHasSpace) {
        after = after.replace(/^[ \t]+/, '');
      } else if (beforeHasSpace && (!after || /^[\r\n.,;:!?，。；：！？、）】》]/.test(after))) {
        before = before.replace(/[ \t]+$/, '');
      } else if ((!before || /[\r\n]$/.test(before)) && afterHasSpace) {
        after = after.replace(/^[ \t]+/, '');
      }
      out = before + after;
    }
    return { text: out, removed: externals.length, kept: found.length - externals.length };
  }

  function stripExternalUrls(rawText) {
    return planExternalUrlRemoval(rawText).text;
  }

  function segmentGraphemes(str) {
    if (!str) return [];
    if (GRAPH_SEG) {
      const out = [];
      for (const seg of GRAPH_SEG.segment(str)) out.push(seg.segment);
      return out;
    }
    return str.match(GRAPHEME_FALLBACK_RE) || [];
  }

  function isSingleWeightCodePoint(cp) {
    return (cp >= 0x0000 && cp <= 0x10ff) ||
           (cp >= 0x2000 && cp <= 0x200d) ||
           (cp >= 0x2010 && cp <= 0x201f) ||
           (cp >= 0x2032 && cp <= 0x2037);
  }

  function isEmojiCluster(g) {
    if (/\uFE0F|\u20E3/.test(g)) return true;
    if (!/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{RI}/u.test(g)) return false;
    for (const ch of g) {
      if (ch.codePointAt(0) >= 0x203c) return true;
    }
    return false;
  }

  function graphemeWeight(g) {
    if (isEmojiCluster(g)) return 2;
    let w = 0;
    for (const ch of g) {
      w += isSingleWeightCodePoint(ch.codePointAt(0)) ? 1 : 2;
    }
    return w;
  }

  function tokenizeWeightedText(rawText) {
    const norm = String(rawText || '').normalize('NFC');
    if (!norm) return { norm: '', entities: [], tokens: [] };
    const entities = extractUrlEntities(norm);
    const tokens = [];
    let lastIndex = 0;
    for (const ent of entities) {
      if (ent.start > lastIndex) {
        for (const g of segmentGraphemes(norm.slice(lastIndex, ent.start))) {
          tokens.push({ str: g, weight: graphemeWeight(g), isUrl: false });
        }
      }
      tokens.push({ str: ent.url, weight: 23, isUrl: true });
      lastIndex = ent.end;
    }
    if (lastIndex < norm.length) {
      for (const g of segmentGraphemes(norm.slice(lastIndex))) {
        tokens.push({ str: g, weight: graphemeWeight(g), isUrl: false });
      }
    }
    return { norm, entities, tokens };
  }

  function xWeightedLength(text) {
    const { tokens } = tokenizeWeightedText(text);
    let len = 0;
    for (const tok of tokens) len += tok.weight;
    return len;
  }

  function splitAtFold(rawText, limit = 280) {
    const { norm, tokens } = tokenizeWeightedText(rawText);
    if (!norm) return { visiblePart: '', foldedPart: '', overFold: false };
    let acc = 0;
    let vis = '';
    let fold = '';
    let exceeded = false;
    for (const tok of tokens) {
      if (!exceeded && acc + tok.weight <= limit) {
        vis += tok.str;
        acc += tok.weight;
      } else {
        exceeded = true;
        fold += tok.str;
      }
    }
    return { visiblePart: vis, foldedPart: fold, overFold: exceeded };
  }

  function auditXPost(rawText, opts) {
    const o = opts || {};
    const isEn = String(o.lang || 'zh').toLowerCase().startsWith('en');
    const rawStr = String(rawText || '');
    if (!/\S/.test(rawStr)) {
      return {
        empty: true,
        score: null,
        chars: 0,
        weightedLen: 0,
        remainingWeight: 280,
        lines: 0,
        externalUrls: [],
        hashtags: [],
        aiHits: [],
        warnings: [],
        fold: { visiblePart: '', foldedPart: '', overFold: false },
      };
    }

    const { norm: text, entities, tokens } = tokenizeWeightedText(rawStr);
    const chars = segmentGraphemes(text).length;
    let weightedLen = 0;
    for (const tok of tokens) weightedLen += tok.weight;
    const externalUrls = entities.filter((e) => e.isExternal).map((e) => e.url);
    const hashtags = (text.match(HASHTAG_RE) || []).map((h) => h.trim());
    const nonEmptyLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const hasBlankBreak = /\n\s*\n/.test(text);
    const low = text.toLowerCase();

    const aiHits = [];
    for (const w of AI_SMELL_PATTERNS_ZH) if (text.includes(w)) aiHits.push(w);
    for (const w of AI_SMELL_PATTERNS_EN) if (low.includes(w)) aiHits.push(w);
    if (/不是[^，。\n]{1,20}而是/.test(text)) {
      aiHits.push(isEn ? '"not X, but Y" cliché' : '「不是…而是…」套话');
    }
    if (text.includes('——')) aiHits.push('——');

    let score = 100;
    const warnings = [];

    if (externalUrls.length > 0) {
      score -= 18;
      warnings.push({
        level: 'warn',
        code: 'external_link',
        text: isEn
          ? `This draft has ${externalUrls.length} external link${externalUrls.length === 1 ? '' : 's'}. Keep the links readers need and put extra resources in a reply.`
          : `有 ${externalUrls.length} 个站外链接。正文里可以保留读者需要的链接，补充资料放在回复里。`,
      });
    }

    if (aiHits.length > 0) {
      score -= Math.min(35, aiHits.length * 12);
      warnings.push({
        level: 'bad',
        code: 'ai_smell',
        text: isEn
          ? `These phrases are easy to skim past (${aiHits.slice(0, 4).join(', ')}). Try a concrete example instead.`
          : `「${aiHits.slice(0, 4).join('」「')}」这类说法比较常见。试着换成一个具体例子。`,
      });
    }

    if (hashtags.length > 2) {
      score -= Math.min(18, (hashtags.length - 2) * 6);
      warnings.push({
        level: 'warn',
        code: 'hashtag_spam',
        text: isEn
          ? `You have ${hashtags.length} hashtags. Keep the one or two that best describe the post.`
          : `用了 ${hashtags.length} 个话题标签。可以只留一两个最相关的。`,
      });
    }

    if (weightedLen > 280) {
      score -= 8;
      warnings.push({
        level: 'info',
        code: 'over_fold',
        text: isEn
          ? `This draft uses ${weightedLen} weighted characters. To fit 280, cut ${weightedLen - 280}. For a longer post, put the main point first.`
          : `按加权字数算，草稿超过 280 字符上限 ${weightedLen - 280} 个字符。发长帖时，建议把重点放在开头。`,
      });
    }

    if (chars >= 90 && nonEmptyLines.length === 1 && !hasBlankBreak) {
      score -= 10;
      warnings.push({
        level: 'warn',
        code: 'wall_of_text',
        text: isEn
          ? 'This is one long paragraph. Try a line break where the idea changes.'
          : '这段有点长。换个话题时另起一段，手机上读起来会轻松些。',
      });
    }

    const firstLine = nonEmptyLines[0] || '';
    const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(firstLine);
    const firstLineWords = firstLine.split(/\s+/).filter(Boolean).length;
    const firstLineChars = segmentGraphemes(firstLine).length;
    const isLongHook = hasCjk
      ? firstLineChars > 55
      : (firstLineWords > 25 || firstLineChars > 120);
    if (isLongHook) {
      score -= 5;
      warnings.push({
        level: 'info',
        code: 'long_hook',
        text: isEn
          ? 'The opening line is long. Can the first sentence stand on its own?'
          : '第一行有点长。试试把最想说的那句话单独放一行。',
      });
    }

    if (!warnings.length) {
      warnings.push({
        level: 'ok',
        code: 'clean',
        text: isEn
          ? 'Your draft fits within 280 weighted characters. No other suggestions.'
          : '字数在 280 个加权字符以内，暂时没有其他修改建议。',
      });
    }

    score = Math.max(15, Math.min(100, score));
    return {
      empty: false,
      score,
      chars,
      weightedLen,
      remainingWeight: 280 - weightedLen,
      lines: nonEmptyLines.length,
      externalUrls,
      hashtags,
      aiHits,
      warnings,
      fold: splitAtFold(text, 280),
    };
  }

  /* ---------- Tool 3: X Original Content Rewards (reviewed 2026-12-23) ----------
   * https://help.x.com/en/using-x/original-content-rewards
   * Entry counts are verified Home Timeline impressions excluding replies.
   * Never reuse the old all-traffic inputs or infer paid impressions from them.
   */
  const WINDOW = 90;
  const TARGET = 500_000;
  const FOLLOWERS = 500;
  const MIN_USD = 30;

  function count(value) {
    if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('count');
    return value;
  }

  function forecastWindow(current, daily, history) {
    if (history != null) {
      if (!Array.isArray(history) || history.length !== WINDOW) throw new RangeError('history');
      let total = 0;
      for (const n of history) total = count(total + count(n));
      if (current != null && current !== total) throw new RangeError('mismatch');
      current = total;
    }
    count(current);
    count(daily);
    // At day 90 all historical days are gone. A constant daily pace is then stationary.
    const steady90d = count(WINDOW * daily);
    let remaining = current;
    let etaDays = current >= TARGET ? 0 : null;
    let firstDropDay = null;
    for (let d = 1; d <= WINDOW; d++) {
      if (history) remaining -= history[d - 1]; // oldest first
      // Uniform case: compare integer products instead of subtracting rounded averages.
      const hit = history
        ? count(remaining + d * daily) >= TARGET
        : current * (WINDOW - d) >= (TARGET - d * daily) * WINDOW;
      if (hit && etaDays === null) etaDays = d;
      if (!hit && etaDays !== null && firstDropDay === null) firstDropDay = d;
    }
    return { current, steady90d, etaDays, firstDropDay, historyMode: history ? 'daily' : 'uniform' };
  }

  // A hypothetical full period AFTER approval. No default RPM or invented confidence band.
  // RPM is in USD per 1,000 qualified impressions, up to six decimal places.
  function rewardScenario(qualified14d, rpmUsd) {
    if (qualified14d != null) count(qualified14d);
    if (rpmUsd != null && (typeof rpmUsd !== 'number' || !/^\d+(?:\.\d{1,6})?$/.test(String(rpmUsd)))) {
      throw new RangeError('rpm');
    }
    if (qualified14d == null || rpmUsd == null) return null;
    const [whole, fraction = ''] = String(rpmUsd).split('.');
    const microsPerThousand = BigInt(whole + fraction.padEnd(6, '0'));
    const nanoUsd = BigInt(qualified14d) * microsPerThousand;
    // Compare before formatting: e.g. $29.999 is still below the published minimum.
    const cents = (days) => {
      const divisor = 14n * 10_000_000n;
      return count(Number((nanoUsd * BigInt(days) + divisor / 2n) / divisor));
    };
    return {
      qualified14d, rpmUsd, usd14d: cents(14) / 100, usd30d: cents(30) / 100,
      belowMinimum: nanoUsd < BigInt(MIN_USD) * 1_000_000_000n,
    };
  }

  function calculateXPayout(opts = {}) {
    const { verifiedHome90d, dailyVerifiedHome, history90d, verifiedFollowers,
      qualified14d, rpmUsd } = opts;
    const windowResult = forecastWindow(verifiedHome90d, dailyVerifiedHome, history90d);
    const { current } = windowResult;
    const remainingFollowers = Math.max(0, FOLLOWERS - count(verifiedFollowers));
    const remainingImpressions = Math.max(0, TARGET - current);
    const progress = (n, target) => Math.floor(Math.min(n, target) * 1000 / target) / 10;
    return {
      ...windowResult, remainingImpressions, remainingFollowers,
      impPct: progress(current, TARGET), folPct: progress(verifiedFollowers, FOLLOWERS),
      baselineDaily: Math.ceil(TARGET / WINDOW),
      meetsNumericThresholds: remainingImpressions === 0 && remainingFollowers === 0,
      scenario: rewardScenario(qualified14d, rpmUsd),
    };
  }

  /* ---------- Tool 4: Two-Post Views-per-Hour Comparator (aligned with src/core/radar.js) ---------- */
  const MIN_AGE_HOURS = 0.1;

  function parsePostMetric(post) {
    if (!post || typeof post !== 'object') return null;
    const isInput = (n) => typeof n === 'number' || (typeof n === 'string' && n.trim() !== '');
    if (!isInput(post.views) || !isInput(post.ageHours)) return null;
    const views = Number(post.views);
    const ageHours = Number(post.ageHours);
    if (!Number.isSafeInteger(views) || views < 0 || !Number.isFinite(ageHours) || ageHours < 0) {
      return null;
    }
    const effectiveHours = Math.max(ageHours, MIN_AGE_HOURS);
    const vph = views / effectiveHours;
    return {
      views,
      ageHours,
      effectiveHours,
      vph,
      clamped: ageHours < MIN_AGE_HOURS,
    };
  }

  function comparePostVelocity(postA, postB) {
    const a = parsePostMetric(postA);
    const b = parsePostMetric(postB);
    if (!a || !b) return { valid: false, error: 'invalid_input' };
    const faster = Math.abs(a.vph - b.vph) <= Number.EPSILON * Math.max(a.vph, b.vph)
      ? 'tie' : (b.vph > a.vph ? 'b' : 'a');
    const higherTotal = a.views === b.views ? 'tie' : (b.views > a.views ? 'b' : 'a');
    const minVph = Math.min(a.vph, b.vph);
    const maxVph = Math.max(a.vph, b.vph);
    const ratio = minVph > 0 && Number.isFinite(maxVph / minVph) ? maxVph / minVph : null;
    return {
      valid: true,
      a,
      b,
      faster,
      higherTotal,
      ratio,
      rankReversal: (faster === 'b' && higherTotal === 'a') || (faster === 'a' && higherTotal === 'b'),
    };
  }

  /* ---------- Browser DOM Wiring ---------- */
  function initBrowserTools() {
    if (typeof document === 'undefined') return;
    const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const trackTool = (toolName, action) => {
      if (typeof root.xpTrack === 'function') {
        root.xpTrack('tool_interact', { tool_name: toolName, tool_action: action });
      }
    };

    // 1. Search Builder DOM
    const sbRoot = document.getElementById('xp-search-builder');
    if (sbRoot) {
      const getVal = (id) => sbRoot.querySelector('#' + id)?.value || '';
      const getChk = (id) => Boolean(sbRoot.querySelector('#' + id)?.checked);
      const setVal = (id, v) => { const el = sbRoot.querySelector('#' + id); if (el) el.value = v; };
      const setChk = (id, v) => { const el = sbRoot.querySelector('#' + id); if (el) el.checked = Boolean(v); };
      const outCode = sbRoot.querySelector('#sb-query-out');
      const openTop = sbRoot.querySelector('#sb-open-top');
      const openLive = sbRoot.querySelector('#sb-open-live');
      const copyBtn = sbRoot.querySelector('#sb-copy');
      const resetBtn = sbRoot.querySelector('#sb-reset');
      const toast = sbRoot.querySelector('#sb-toast');
      const hintEl = sbRoot.querySelector('#sb-author-hint');
      let activePreset = '';
      let currentRes = buildXSearchQuery({});

      // since is inclusive, until is exclusive. Count today as one UTC date.
      const setDateRange = (days) => {
        const now = Date.now();
        const iso = (delta) => new Date(now + delta * 86400000).toISOString().slice(0, 10);
        setVal('sb-since', iso(1 - days));
        setVal('sb-until', iso(1));
      };

      const clearPresetFields = () => {
        for (const id of ['sb-keywords', 'sb-exact', 'sb-any', 'sb-exclude', 'sb-hashtag', 'sb-from', 'sb-faves', 'sb-rts', 'sb-lang', 'sb-since', 'sb-until']) {
          setVal(id, '');
        }
        setChk('sb-no-replies', true);
        setChk('sb-no-retweets', true);
        setChk('sb-no-links', false);
        setChk('sb-only-media', false);
      };

      const updateSearch = () => {
        const creatorPreset = activePreset === 'creator_7d' || activePreset === 'creator_top';
        const author = getVal('sb-from').trim();
        const badAuthor = (creatorPreset || author) && !/^@?[A-Za-z0-9_]{1,15}$/.test(author);
        const since = getVal('sb-since');
        const until = getVal('sb-until');
        const badRange = since && until && since >= until;
        const errorField = badAuthor ? 'sb-from' : badRange ? 'sb-until' : '';
        if (hintEl) {
          hintEl.hidden = !errorField;
          hintEl.textContent = badAuthor
            ? (isZh ? '请填写有效的博主用户名，例如 @karpathy。' : 'Enter a valid creator handle, e.g. @karpathy.')
            : badRange ? (isZh ? '结束日期不包含当天，请选晚于开始日期的一天。' : 'The end date is exclusive. Choose a date after the start date.') : '';
        }
        for (const link of [openTop, openLive]) {
          if (!link) continue;
          // Never expose the user's search terms to outbound-link analytics.
          if (errorField) link.removeAttribute('href');
          else link.setAttribute('href', 'https://x.com/search');
          link.setAttribute('aria-disabled', String(Boolean(errorField)));
        }
        if (copyBtn) copyBtn.disabled = Boolean(errorField);
        if (errorField) {
          currentRes = null;
          if (outCode) outCode.textContent = '';
          if (toast) toast.textContent = '';
          return errorField;
        }
        currentRes = buildXSearchQuery({
          keywords: getVal('sb-keywords'),
          exact: getVal('sb-exact'),
          anyWords: getVal('sb-any'),
          exclude: getVal('sb-exclude'),
          hashtag: getVal('sb-hashtag'),
          from: getVal('sb-from'),
          minFaves: getVal('sb-faves'),
          minRetweets: getVal('sb-rts'),
          lang: getVal('sb-lang'),
          since,
          until,
          noReplies: getChk('sb-no-replies'),
          noRetweets: getChk('sb-no-retweets'),
          noLinks: getChk('sb-no-links'),
          onlyMedia: getChk('sb-only-media'),
        });
        const display = currentRes.query || 'min_faves:100 -filter:replies';
        if (outCode) outCode.textContent = display;
        return '';
      };

      const presets = {
        creator_7d: () => {
          const existingFrom = getVal('sb-from').trim();
          clearPresetFields();
          setVal('sb-from', existingFrom);
          setDateRange(7);
        },
        ai_viral: () => {
          clearPresetFields();
          setVal('sb-keywords', isZh ? 'AI Agent OR Claude OR Cursor' : 'AI agent OR Claude OR Cursor');
          setVal('sb-faves', '200');
          setVal('sb-lang', isZh ? 'zh' : 'en');
          setDateRange(7);
        },
        creator_top: () => {
          const existingFrom = getVal('sb-from').trim();
          clearPresetFields();
          setVal('sb-from', existingFrom);
          setVal('sb-faves', '1000');
          setDateRange(30);
        },
        indie_pain: () => {
          clearPresetFields();
          setVal('sb-keywords', isZh ? '求推荐 OR 有没有好用的 OR 替代' : '"looking for an alternative" OR "wish there was a tool"');
          setVal('sb-faves', '20');
          setVal('sb-lang', isZh ? 'zh' : 'en');
          setDateRange(7);
          setChk('sb-no-links', true);
        },
        pure_alpha: () => {
          clearPresetFields();
          setVal('sb-keywords', isZh ? '复盘 OR 实测 OR 踩坑' : 'playbook OR breakdown OR lessons');
          setVal('sb-faves', '500');
          setVal('sb-rts', '50');
          setVal('sb-lang', isZh ? 'zh' : 'en');
          setDateRange(14);
          setChk('sb-no-links', true);
        },
      };

      sbRoot.querySelectorAll('[data-sb-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.sbPreset;
          const fn = presets[key];
          if (fn) {
            activePreset = key;
            fn();
            const errorField = updateSearch();
            if (errorField) sbRoot.querySelector('#' + errorField)?.focus();
            trackTool('x_search_builder', 'preset_' + key);
          }
        });
      });
      sbRoot.querySelectorAll('input, select').forEach((el) => {
        el.addEventListener('input', updateSearch);
        el.addEventListener('change', updateSearch);
      });
      const openOnX = (mode, event) => {
        event.preventDefault();
        event.stopPropagation();
        const errorField = updateSearch();
        if (errorField) {
          sbRoot.querySelector('#' + errorField)?.focus();
          return;
        }
        const targetUrl = mode === 'top' ? currentRes.topUrl : currentRes.liveUrl;
        trackTool('x_search_builder', mode === 'top' ? 'open_x_top' : 'open_x_live');
        if (typeof root.open === 'function') {
          root.open(targetUrl, '_blank', 'noopener,noreferrer');
        }
      };
      openTop?.addEventListener('click', (e) => openOnX('top', e));
      openLive?.addEventListener('click', (e) => openOnX('live', e));
      copyBtn?.addEventListener('click', async () => {
        if (updateSearch()) return;
        const txt = outCode?.textContent || '';
        if (!txt) return;
        try {
          if (!navigator.clipboard) throw new Error('no_clipboard');
          await navigator.clipboard.writeText(txt);
          trackTool('x_search_builder', 'copy_query');
          if (toast) {
            toast.textContent = isZh ? '✓ 已复制搜索指令' : '✓ Copied search query';
            setTimeout(() => { toast.textContent = ''; }, 2200);
          }
        } catch {
          trackTool('x_search_builder', 'copy_failed');
          if (toast) {
            toast.textContent = isZh ? '复制失败，请手动选择上方指令复制' : 'Copy failed — select the query text manually';
            setTimeout(() => { toast.textContent = ''; }, 3000);
          }
        }
      });
      resetBtn?.addEventListener('click', () => {
        activePreset = '';
        clearPresetFields();
        updateSearch();
      });
      updateSearch();
    }

    // 2. Post Checker DOM
    const pcRoot = document.getElementById('xp-post-checker');
    if (pcRoot) {
      const ta = pcRoot.querySelector('#pc-input');
      const scoreEl = pcRoot.querySelector('#pc-score');
      const barEl = pcRoot.querySelector('#pc-bar');
      const wValEl = pcRoot.querySelector('#pc-weight');
      const cValEl = pcRoot.querySelector('#pc-chars');
      const lValEl = pcRoot.querySelector('#pc-links');
      const hValEl = pcRoot.querySelector('#pc-tags');
      const diagEl = pcRoot.querySelector('#pc-diags');
      const foldEl = pcRoot.querySelector('#pc-fold');
      const toast = pcRoot.querySelector('#pc-toast');
      const undoBtn = pcRoot.querySelector('#pc-undo-strip');
      const notify = (message, duration) => {
        if (!toast) return;
        toast.textContent = message;
        // An older undo/copy timer must not clear the current removal warning.
        if (duration) setTimeout(() => {
          if (toast.textContent === message) toast.textContent = '';
        }, duration);
      };
      let removal = null;
      let originalView = null;
      const undoLabel = undoBtn?.textContent || (isZh ? '撤销移除' : 'Undo remove');
      const updateUndo = () => {
        originalView?.remove();
        originalView = null;
        if (!undoBtn) return;
        undoBtn.hidden = !removal;
        undoBtn.textContent = !removal || ta.value === removal.after
          ? undoLabel : (isZh ? '查看移除前的原稿' : 'View original draft');
      };

      const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const renderAudit = () => {
        const r = auditXPost(ta?.value || '', { lang: isZh ? 'zh' : 'en' });
        if (scoreEl) {
          scoreEl.textContent = r.empty ? '—' : `${r.score} / 100`;
          scoreEl.className = 'score-big' + (r.empty || r.score >= 85 ? '' : r.score >= 65 ? ' is-mid' : ' is-low');
        }
        if (barEl) {
          const pct = Math.min(100, Math.round((r.weightedLen / 280) * 100));
          barEl.style.width = `${pct}%`;
          barEl.className = 'weight-bar-fill' + (r.weightedLen > 280 ? ' is-over' : r.weightedLen > 240 ? ' is-warn' : '');
        }
        if (wValEl) wValEl.textContent = `${r.weightedLen} / 280`;
        if (cValEl) cValEl.textContent = `${r.chars}`;
        if (lValEl) lValEl.textContent = `${r.externalUrls.length}`;
        if (hValEl) hValEl.textContent = `${r.hashtags.length}`;
        if (diagEl) {
          if (r.empty) {
            diagEl.innerHTML = `<li class="diag-item info">${isZh ? '输入草稿后，这里会列出字数、链接和措辞方面的建议。' : 'Type or paste a draft for notes on length, links and wording.'}</li>`;
          } else {
            diagEl.innerHTML = r.warnings.map((w) => `<li class="diag-item ${w.level}">${escHtml(w.text)}</li>`).join('');
          }
        }
        if (foldEl) {
          if (r.empty) {
            foldEl.innerHTML = `<span class="fold-empty">${isZh ? '在这里预览前 280 个加权字符。' : 'Preview the first 280 weighted characters here.'}</span>`;
          } else if (!r.fold.overFold) {
            foldEl.innerHTML = `${escHtml(r.fold.visiblePart)} <span class="fold-cutoff-mark">${isZh ? `还可写 ${r.remainingWeight} 个加权字符` : `${r.remainingWeight} weighted characters left`}</span>`;
          } else {
            foldEl.innerHTML = `${escHtml(r.fold.visiblePart)}<span class="fold-cutoff-mark">${isZh ? '此处为 280 字符参考线' : '280-character mark'}</span><span class="fold-hidden-txt">${escHtml(r.fold.foldedPart)}</span>`;
          }
        }
      };

      pcRoot.querySelectorAll('[data-pc-sample]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!ta) return;
          removal = null;
          updateUndo();
          if (toast) toast.textContent = '';
          if (btn.dataset.pcSample === 'bad') {
            ta.value = isZh
              ? '在这个时代，不得不说我们的新工具真是干货满满、重磅来袭！它不是简单的插件，而是内容运营的底层逻辑闭环。快来看看官网 https://example.com/launch #AI #出海 #副业 #SaaS #推特运营'
              : "In today's fast-paced world, our new launch is a total game changer! Unleash the power of workflows here: https://example.com/launch #AI #SaaS #Growth #BuildInPublic #Tech";
          } else {
            ta.value = isZh
              ? '一条推文发了 10 小时，有 2 万次浏览。另一条只发了半小时，已经有 5000 次。\n\n按每小时平均浏览量算，第二条是第一条的 5 倍。'
              : "One post has 20,000 views in ten hours. Another has 5,000 in half an hour.\n\nThe second post averages five times as many views per hour.";
          }
          renderAudit();
          trackTool('x_post_checker', 'sample_' + btn.dataset.pcSample);
        });
      });

      pcRoot.querySelector('#pc-strip-urls')?.addEventListener('click', () => {
        if (!ta) return;
        const { text, removed, kept } = planExternalUrlRemoval(ta.value);
        if (removed) {
          removal = { before: ta.value, after: text };
          ta.value = text;
          updateUndo();
          renderAudit();
          trackTool('x_post_checker', 'strip_urls');
        }
        const messages = [];
        if (removed) messages.push(isZh
          ? `已移除 ${removed} 个站外链接。`
          : `Removed ${removed} external link${removed === 1 ? '' : 's'}.`);
        if (kept) messages.push(isZh
          ? `有 ${kept} 处可能是文件名或连着正文，已保留。请手动检查。`
          : `Kept ${kept} uncertain match${kept === 1 ? '' : 'es'}. Check for filenames or links joined to text.`);
        notify(messages.join(isZh ? '' : ' ') || (isZh ? '没有可移除的站外链接。' : 'No external links to remove.'));
      });

      undoBtn?.addEventListener('click', () => {
        if (!ta || !removal) return;
        // After more typing, offer a read-only copy instead of replacing new edits.
        if (ta.value !== removal.after) {
          if (originalView) return updateUndo();
          originalView = document.createElement('textarea');
          originalView.className = 'tool-textarea';
          originalView.readOnly = true;
          originalView.setAttribute('aria-label', isZh ? '移除前的原稿' : 'Original draft');
          originalView.value = removal.before;
          undoBtn.parentElement.after(originalView);
          undoBtn.textContent = isZh ? '收起原稿' : 'Hide original draft';
          originalView.select();
          return;
        }
        ta.value = removal.before;
        removal = null;
        updateUndo();
        renderAudit();
        notify(isZh ? '已恢复移除前的原稿' : 'Restored original draft', 2200);
      });

      pcRoot.querySelector('#pc-copy')?.addEventListener('click', async () => {
        if (!ta?.value) return;
        try {
          if (!navigator.clipboard) throw new Error('no_clipboard');
          await navigator.clipboard.writeText(ta.value);
          trackTool('x_post_checker', 'copy_draft');
          notify(isZh ? '✓ 已复制草稿正文' : '✓ Copied draft text', 2200);
        } catch {
          trackTool('x_post_checker', 'copy_failed');
          notify(isZh ? '复制失败，请在输入框中手动全选复制' : 'Copy failed — select text in the box manually', 3000);
        }
      });

      let pcTrackedManual = false;
      ta?.addEventListener('input', () => {
        updateUndo();
        if (toast) toast.textContent = '';
        renderAudit();
        if (!pcTrackedManual && ta.value.trim().length >= 8) {
          pcTrackedManual = true;
          trackTool('x_post_checker', 'audit_draft');
        }
      });
      renderAudit();
    }

    // 3. Original Content Rewards
    const pyRoot = document.getElementById('xp-payout-calc');
    if (pyRoot && pyRoot.querySelector('#py-history')) {
      const el = id => pyRoot.querySelector('#py-' + id);
      const t = (zh, en) => isZh ? zh : en;
      const fmt = n => n.toLocaleString(isZh ? 'zh-CN' : 'en-US');
      const usd = n => '$' + n.toFixed(2);
      const minimum = '$' + MIN_USD;
      const value = id => el(id).value === '' ? null : el(id).valueAsNumber;
      function updatePayout() {
        const raw = el('history').value.trim();
        el('cur90').disabled = Boolean(raw);
        el('error').textContent = '';
        el('results').hidden = true;
        let res;
        try {
          if (pyRoot.querySelector('input:invalid')) throw new RangeError('input');
          const history90d = raw ? raw.split(/\s*[,，]\s*|\s+/).map(s => {
            if (!/^\d+$/.test(s)) throw new RangeError('history');
            return Number(s);
          }) : null;
          res = calculateXPayout({
            verifiedHome90d: raw ? null : value('cur90'), history90d,
            dailyVerifiedHome: value('daily'), verifiedFollowers: value('vfol'),
            qualified14d: value('qualified'), rpmUsd: value('rpm'),
          });
        } catch (err) {
          if (!(err instanceof RangeError)) throw err;
          el('error').textContent = err.message === 'history'
            ? t('请按从早到晚的顺序填写 90 个非负整数。', 'Enter 90 nonnegative whole counts, oldest first.')
            : t('请检查必填项和数值范围。次数须为非负整数，单价最多 6 位小数。', 'Check required fields and ranges. Use nonnegative whole counts and up to 6 decimals for RPM.');
          return;
        }
        el('results').hidden = false;
        const { etaDays: days, firstDropDay: drop, remainingFollowers: gap, scenario: s } = res;
        const mode = raw ? t('逐日移出', 'Daily history') : t('历史均摊', 'Uniform history');
        const eta = days === 0 ? t('当前曝光已达标', 'Impression target met today')
          : days === null ? t('按此速度无法达标', 'Out of reach at this pace')
          : t(`预计第 ${days} 天曝光达标`, `Impression target on day ${days}`);
        el('progress-bar').style.width = res.impPct + '%';
        el('kpi-progress').textContent = res.impPct + '%';
        el('kpi-eta').textContent = [mode, eta,
          drop && t(`第 ${drop} 天将跌破门槛`, `Below target again on day ${drop}`),
          t(`当前 ${fmt(res.current)}，第 90 天 ${fmt(res.steady90d)}`, `Now ${fmt(res.current)}, day 90 ${fmt(res.steady90d)}`),
        ].filter(Boolean).join(' · ');
        el('kpi-followers').textContent = fmt(value('vfol'));
        el('kpi-status').textContent = gap
          ? t(`还差 ${fmt(gap)} 名已认证粉丝`, `${fmt(gap)} more verified followers needed`)
          : res.meetsNumericThresholds
            ? t('两项数量门槛已满足，仍须通过 X 审核', 'Both counts met. X approval still required.')
            : t('粉丝数已达标，曝光尚未达标', 'Follower count met. Impressions still short.');
        el('kpi-biweekly').textContent = !s ? '—' : s.belowMinimum && s.usd14d === MIN_USD
          ? '< ' + usd(MIN_USD) : usd(s.usd14d);
        el('kpi-biweekly-sub').textContent = !s
          ? t('请填写合格曝光和假设单价。', 'Enter qualified impressions and an assumed RPM.')
          : t(`30 天约 ${usd(s.usd30d)}。本期估算`, `30 days ≈ ${usd(s.usd30d)}. This scenario is `) +
            (s.belowMinimum ? t('低于 ' + minimum + '。', 'below ' + minimum + '.')
              : t('达到 ' + minimum + ' 或以上。', 'at least ' + minimum + '.'));
      }
      const examples = {
        climbing: [450000, 6000, 420],
        plateau: [450000, 5000, 500],
        met: [500000, 4000, 500],
      };
      pyRoot.querySelectorAll('[data-py-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.pyPreset;
          el('history').value = '';
          [el('cur90').value, el('daily').value, el('vfol').value] = examples[key];
          updatePayout();
          trackTool('x_payout_calculator', 'preset_' + key);
        });
      });
      let tracked = false;
      pyRoot.addEventListener('input', () => {
        updatePayout();
        if (!tracked) trackTool('x_payout_calculator', 'adjust_calc');
        tracked = true;
      });
      updatePayout();
    }

    // 4. Two-Post Views-per-Hour Comparator (#xp-vph-compare)
    const vphRoot = document.getElementById('xp-vph-compare');
    if (vphRoot) {
      const q = (id) => vphRoot.querySelector('#' + id);
      const fmtInt = (n) => Math.round(n).toLocaleString(isZh ? 'zh-CN' : 'en-US');
      const readNum = (id) => {
        const raw = q(id)?.value ?? '';
        if (String(raw).trim() === '') return NaN;
        return Number(raw);
      };
      let vphTracked = false;
      const renderVph = (isUserEdit) => {
        const res = comparePostVelocity(
          { views: readNum('vph-a-views'), ageHours: readNum('vph-a-hours') },
          { views: readNum('vph-b-views'), ageHours: readNum('vph-b-hours') }
        );
        const errEl = q('vph-error');
        const sumEl = q('vph-summary');
        const aOut = q('vph-a-out');
        const bOut = q('vph-b-out');
        const aNote = q('vph-a-note');
        const bNote = q('vph-b-note');
        if (!res.valid) {
          if (errEl) {
            errEl.textContent = isZh
              ? '浏览量请填非负整数，发布时长请填非负小时数。3 分钟可填 0.05。'
              : 'Use a non-negative whole number of views and a non-negative age in hours. For 3 minutes enter 0.05.';
          }
          if (aOut) aOut.textContent = '—';
          if (bOut) bOut.textContent = '—';
          if (aNote) aNote.textContent = '';
          if (bNote) bNote.textContent = '';
          if (sumEl) sumEl.textContent = '';
          return;
        }
        if (errEl) errEl.textContent = '';
        if (aOut) aOut.textContent = `${fmtInt(res.a.vph)} /h`;
        if (bOut) bOut.textContent = `${fmtInt(res.b.vph)} /h`;
        if (aNote) {
          aNote.textContent = res.a.clamped
            ? (isZh ? '不足 6 分钟，按 6 分钟（0.1 小时）折算' : 'Under 6 min — calculated with 6-min (0.1h) floor')
            : (isZh ? `累计 ${fmtInt(res.a.views)} 次浏览` : `${fmtInt(res.a.views)} total views`);
        }
        if (bNote) {
          bNote.textContent = res.b.clamped
            ? (isZh ? '不足 6 分钟，按 6 分钟（0.1 小时）折算' : 'Under 6 min — calculated with 6-min (0.1h) floor')
            : (isZh ? `累计 ${fmtInt(res.b.views)} 次浏览` : `${fmtInt(res.b.views)} total views`);
        }
        if (sumEl) {
          if (res.faster === 'tie') {
            sumEl.textContent = isZh
              ? '两条帖子的平均每小时浏览量相同。'
              : 'Both posts have the same average views per hour.';
          } else {
            const label = (which) => (isZh ? '帖子 ' : 'Post ') + which.toUpperCase();
            const fast = label(res.faster);
            const slow = label(res.faster === 'b' ? 'a' : 'b');
            const ratio = res.ratio ? Number(res.ratio.toFixed(2)) : null;
            const approx = ratio !== res.ratio ? (isZh ? '约' : 'about ') : '';
            const baseTxt = ratio > 1
              ? (isZh ? `${fast} 的平均每小时浏览量${approx}是${slow} 的 ${ratio} 倍。` : `${fast} averages ${approx}${ratio}x as many views per hour as ${slow}.`)
              : (isZh ? `${fast} 的平均每小时浏览量更高。` : `${fast} has higher average views per hour since publication.`);
            const revTxt = res.rankReversal
              ? (isZh ? `按累计浏览量比较时，${slow} 排在前面。` : ` ${slow} leads in total views.`)
              : '';
            sumEl.textContent = baseTxt + revTxt;
          }
        }
        if (isUserEdit && !vphTracked) {
          vphTracked = true;
          trackTool('x_vph_compare', 'compare_posts');
        }
      };
      const vphPresets = {
        reversal: [20000, 10, 5000, 0.5],
        fresh: [500, 0.05, 1800, 1],
      };
      vphRoot.querySelectorAll('[data-vph-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const vals = vphPresets[btn.dataset.vphPreset];
          if (!vals) return;
          if (q('vph-a-views')) q('vph-a-views').value = String(vals[0]);
          if (q('vph-a-hours')) q('vph-a-hours').value = String(vals[1]);
          if (q('vph-b-views')) q('vph-b-views').value = String(vals[2]);
          if (q('vph-b-hours')) q('vph-b-hours').value = String(vals[3]);
          renderVph(false);
          trackTool('x_vph_compare', 'preset_' + btn.dataset.vphPreset);
        });
      });
      vphRoot.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', () => renderVph(true));
      });
      renderVph(false);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBrowserTools);
    else initBrowserTools();
  }

  const api = { buildXSearchQuery, extractUrlEntities, stripExternalUrls, xWeightedLength, splitAtFold, auditXPost, calculateXPayout, comparePostVelocity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XPilotTools = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
