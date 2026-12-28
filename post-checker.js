'use strict';
// Local X draft checks. Keep the URL and grapheme rules in sync with XPilot src/core/preflight.js.
(() => {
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

  // Never split a grapheme or part of a URL to fill the last few positions.
  function measure(rawText, limit = 280) {
    const text = String(rawText || '').normalize('NFC');
    const links = extractUrlEntities(text);
    let weightedLen = 0;
    let chars = 0;
    let boundary = 0;
    let start = 0;
    function addText(chunk) {
      const units = segmentGraphemes(chunk);
      chars += units.length;
      for (const unit of units) {
        weightedLen += graphemeWeight(unit);
        if (weightedLen <= limit) boundary += unit.length;
      }
    }
    for (const link of links) {
      addText(text.slice(start, link.start));
      chars += segmentGraphemes(link.url).length;
      weightedLen += 23;
      if (weightedLen <= limit) boundary += link.url.length;
      start = link.end;
    }
    addText(text.slice(start));
    return {
      text, chars, links, weightedLen, remainingWeight: limit - weightedLen,
      fold: { visiblePart: text.slice(0, boundary), foldedPart: text.slice(boundary), overFold: weightedLen > limit },
    };
  }

  function auditXPost(rawText, opts = {}) {
    const en = opts.lang === 'en';
    const result = measure(rawText);
    const { text, chars, weightedLen, links } = result;
    const externalUrls = links.filter(link => link.isExternal).map(link => link.url);
    const hashtags = (text.match(HASHTAG_RE) || []).map(tag => tag.trim());
    const lower = text.toLowerCase();
    const aiHits = [...AI_SMELL_PATTERNS_EN, ...AI_SMELL_PATTERNS_ZH].filter(phrase => lower.includes(phrase));
    const warnings = [];
    let score = 100;
    const note = (code, deduction, zhText, enText) => {
      warnings.push({ code, text: en ? enText : zhText });
      score -= deduction;
    };
    if (weightedLen > 280) note('over_fold', 8,
      '高亮部分超出普通帖子的长度。可以拆成两条，或删减后重新检查。',
      'The highlighted text exceeds a standard post. Shorten your draft or split it into two posts.');
    if (externalUrls.length) note('external_link', 18,
      '检查站外链接是否需要保留。移除链接后可以撤销。',
      'Check which external links you need. You can undo link removal.');
    if (hashtags.length > 2) note('hashtag_spam', Math.min(18, (hashtags.length - 2) * 6),
      '话题标签较多，可只保留最相关的一两个。', 'Consider keeping just the most relevant hashtags.');
    if (chars >= 90 && !text.trim().includes('\n')) note('wall_of_text', 10,
      '这段较长，可以在换话题时另起一行。', 'Try a line break where the idea changes.');
    if (aiHits.length) note('ai_smell', Math.min(35, aiHits.length * 12),
      '试着用具体例子替换常见表达「' + aiHits.slice(0, 3).join('」「') + '」。',
      'Try replacing stock phrases like “' + aiHits.slice(0, 3).join('”, “') + '” with a concrete example.');
    return { ...result, externalUrls, hashtags, warnings, score: text.trim() ? Math.max(15, score) : null };
  }

  // Both editors hand off through the clipboard only. A late permission
  // response must not navigate away from a draft edited in the meantime.
  function bindDraftCopy(input, get, t) {
    const copy = get('copy');
    const studio = get('to-studio');
    const fallback = get('studio-link');
    const toast = get('toast');
    let busy = false;

    function update(showFallback = false) {
      copy.disabled = studio.disabled = busy || !input.value.trim();
      fallback.hidden = !showFallback;
    }

    async function copyDraft(openStudio) {
      const value = input.value;
      if (busy || !value.trim()) return;
      busy = true;
      update();
      toast.textContent = '';
      let copied = false;
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch { /* Browser permission denied or clipboard API unavailable. */ }
      busy = false;
      update(!copied && openStudio && input.value === value);
      if (input.value !== value) return;
      if (!copied) {
        input.focus();
        input.select();
        toast.textContent = t('请手动复制已选中的草稿。', 'Copy the selected draft manually.');
      } else if (openStudio) {
        location.assign(fallback.href);
      } else {
        toast.textContent = t('已复制草稿。', 'Draft copied.');
      }
    }

    copy.addEventListener('click', () => copyDraft(false));
    studio.addEventListener('click', () => copyDraft(true));
    return update;
  }

  function mount(rootElement) {
    const zh = document.documentElement.lang.startsWith('zh');
    const t = (cn, en) => zh ? cn : en;
    const get = name => rootElement.querySelector('#pc-' + name);
    const input = get('input');
    const toast = get('toast');
    const updateCopy = bindDraftCopy(input, get, t);
    const undo = get('undo-strip');
    const original = get('original');
    const tidyBtn = get('tidy');
    const firstLineEl = get('firstline');
    const cardBody = get('card-body');
    const cardMore = get('card-more');
    const foldBadge = get('fold-badge');
    let previous = null;

    function shortenDisplayUrl(rawUrl) {
      const clean = String(rawUrl || '').replace(/^https?:\/\/(?:www\.)?/i, '');
      return clean.length > 26 ? clean.slice(0, 25) + '…' : clean;
    }

    function renderCardPreview(rawVal, draft) {
      if (!cardBody) return;
      if (!rawVal.trim()) {
        cardBody.classList.toggle('is-empty', true);
        cardBody.textContent = t(
          '在左侧输入草稿后，这里会实时模拟 X 信息流的链接缩短（t.co 固定 23 字符）、标签高亮与 5 行折叠线位置。',
          'Start typing on the left to preview t.co 23-character link wrapping, hashtag highlights and timeline fold lines.'
        );
        if (cardMore) cardMore.hidden = true;
        if (foldBadge) {
          foldBadge.textContent = t('单帖完整展示（未触发折叠）', 'Displays in full without truncation');
          foldBadge.classList.toggle('is-warn', false);
        }
        return;
      }
      cardBody.classList.toggle('is-empty', false);
      const visible = draft.fold.overFold ? draft.fold.visiblePart : draft.text;
      const nodes = [];
      function append(text, highlight = false) {
        if (!text) return;
        const span = document.createElement('span');
        if (highlight) span.className = 'pc-xtoken';
        span.textContent = text;
        nodes.push(span);
      }
      function appendProse(text) {
        let start = 0;
        for (const match of text.matchAll(/(?<!\S)[#@][\p{L}\p{N}_]+/gu)) {
          append(text.slice(start, match.index));
          append(match[0], true);
          start = match.index + match[0].length;
        }
        append(text.slice(start));
      }
      let pos = 0;
      for (const link of draft.links) {
        if (link.end > visible.length) break;
        appendProse(visible.slice(pos, link.start));
        append(shortenDisplayUrl(link.url), true);
        pos = link.end;
      }
      appendProse(visible.slice(pos));
      if (draft.fold.overFold && draft.fold.foldedPart) {
        const over = document.createElement('mark');
        over.className = 'pc-xover';
        over.textContent = draft.fold.foldedPart;
        nodes.push(over);
      }
      cardBody.replaceChildren(...nodes);

      const lineCount = draft.text.split(/\r?\n/).length;
      const tallFold = lineCount > 5 || draft.weightedLen > 240;
      if (cardMore) cardMore.hidden = !tallFold;
      if (foldBadge) {
        if (draft.fold.overFold) {
          foldBadge.textContent = t('超出普通单帖 280 上限（需删减或拆成串推）', 'Exceeds 280 standard limit (shorten or split thread)');
          foldBadge.classList.toggle('is-warn', true);
        } else if (lineCount > 5) {
          foldBadge.textContent = t(`共 ${lineCount} 行 · 超过 5 行在信息流可能触发「显示更多」`, `${lineCount} lines · May show "Show more" fold in feed`);
          foldBadge.classList.toggle('is-warn', true);
        } else {
          foldBadge.textContent = t('单帖完整展示（未触发折叠）', 'Displays in full without truncation');
          foldBadge.classList.toggle('is-warn', false);
        }
      }
    }

    function update(message = '') {
      const draft = auditXPost(input.value, { lang: t('zh', 'en') });
      const { weightedLen, remainingWeight, fold } = draft;
      get('weight').textContent = weightedLen + ' / 280';
      get('bar').value = Math.min(280, weightedLen);
      get('summary').classList.toggle('pc-over', fold.overFold);
      get('remaining').textContent = fold.overFold
        ? t('超出 ' + -remainingWeight + ' 个加权字符', -remainingWeight + ' over the limit')
        : t('还可写 ' + remainingWeight + ' 个加权字符', remainingWeight + ' weighted characters left');
      get('chars').textContent = draft.chars;
      if (firstLineEl) {
        const firstLine = input.value.split(/\r?\n/)[0] || '';
        const flW = measure(firstLine).weightedLen;
        firstLineEl.textContent = flW + ' / 48';
      }
      get('links').textContent = draft.externalUrls.length;
      get('tags').textContent = draft.hashtags.length;
      get('score').textContent = draft.score === null ? '—' : draft.score + ' / 100';
      get('diags').replaceChildren(...draft.warnings.map(warning => {
        const li = document.createElement('li');
        li.textContent = warning.text;
        return li;
      }));
      get('fold').hidden = !fold.overFold;
      get('fits').textContent = fold.overFold ? fold.visiblePart : '';
      get('over').textContent = fold.foldedPart;
      updateCopy();
      get('clear').disabled = !input.value;
      get('strip-urls').disabled = !draft.externalUrls.length;
      if (tidyBtn) {
        const tidied = input.value.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
        tidyBtn.disabled = !input.value || tidied === input.value;
      }
      const toStudio = get('to-studio');
      if (toStudio) toStudio.classList.toggle('is-primary-hint', fold.overFold);
      renderCardPreview(input.value, draft);
      original.hidden = true;
      original.value = '';
      undo.hidden = !previous;
      undo.textContent = previous && previous.after !== input.value
        ? t('查看原稿', 'View original draft') : t('撤销', 'Undo');
      toast.textContent = message;
    }

    function replace(next, message) {
      if (input.value === next) return;
      if (input.value) previous = { before: input.value, after: next };
      input.value = next;
      update(message);
      input.focus();
    }

    input.addEventListener('input', () => update());
    for (const sample of rootElement.querySelectorAll('[data-pc-sample]')) {
      sample.addEventListener('click', () => {
        if (input.value) {
          toast.textContent = t('为保留你的草稿，请先清空输入框再试示例。', 'Clear the editor first to try a sample without overwriting your draft.');
          return;
        }
        input.value = sample.dataset.pcSample;
        update();
        input.focus();
      });
    }
    get('clear').addEventListener('click', () => replace('', t('草稿已清空，可撤销。', 'Draft cleared. You can undo this.')));
    if (tidyBtn) {
      tidyBtn.addEventListener('click', () => {
        const cleaned = input.value.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
        if (cleaned !== input.value) {
          replace(cleaned, t('已清理行尾空格与多余空行，可撤销。', 'Cleaned trailing spaces and extra blank lines.'));
        }
      });
    }
    get('strip-urls').addEventListener('click', () => {
      const { text, removed, kept } = planExternalUrlRemoval(input.value);
      const messages = [];
      if (removed) messages.push(t('已移除 ' + removed + ' 个站外链接。', 'Removed ' + removed + ' external link' + (removed === 1 ? '.' : 's.')));
      if (kept) messages.push(t('有 ' + kept + ' 处可能是文件名或连着正文，已保留。', 'Kept ' + kept + ' uncertain match' + (kept === 1 ? '.' : 'es.') + ' Check for filenames or links joined to text.'));
      if (removed) replace(text, messages.join(' '));
      else toast.textContent = messages.join(' ');
    });
    undo.addEventListener('click', () => {
      if (!previous) return;
      // Never overwrite edits made after removing a link or clearing a draft.
      if (previous.after !== input.value) {
        original.hidden = !original.hidden;
        original.value = original.hidden ? '' : previous.before;
        undo.textContent = original.hidden ? t('查看原稿', 'View original draft') : t('收起原稿', 'Hide original draft');
        if (!original.hidden) original.select();
        return;
      }
      input.value = previous.before;
      previous = null;
      update(t('已恢复原稿。', 'Draft restored.'));
      input.focus();
    });
    update();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { auditXPost, measure, planExternalUrlRemoval, bindDraftCopy };
  } else {
    globalThis.XPilotPostChecker = { measure, bindDraftCopy };
  }
  if (typeof document !== 'undefined') {
    const checker = document.getElementById('xp-post-checker');
    if (checker) mount(checker);
  }
})();
