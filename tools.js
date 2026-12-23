'use strict';
/*
 * XPilot Free Online X (Twitter) Tools Engine (100% client-side, 0ms, zero network requests):
 * 1. buildXSearchQuery(opts)       — /tools/x-search-builder/
 * 2. auditXPost(rawText, opts)     — /tools/x-post-checker/ (aligned with extension src/core/preflight.js)
 * 3. calculateXPayout(opts)        — /tools/x-payout-calculator/ (aligned with extension src/core/estimate.js)
 */
(function (root) {
  const URL_RE = /https?:\/\/[^\s]+/gi;
  const HASHTAG_RE = /(?:^|\s)#[\p{L}\p{N}_]+/gu;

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

  /* ---------- Tool 2: X 280 Weighted Character & Link Penalty Checker ---------- */
  function xWeightedLength(text) {
    const raw = String(text || '');
    const withoutUrls = raw.replace(URL_RE, '');
    const urls = raw.match(URL_RE) || [];
    let len = urls.length * 23;
    for (const ch of withoutUrls) {
      len += ch.codePointAt(0) > 0x07ff ? 2 : 1;
    }
    return len;
  }

  function splitAtFold(rawText, limit = 280) {
    const raw = String(rawText || '');
    if (!raw) return { visiblePart: '', foldedPart: '', overFold: false };
    const tokens = [];
    let lastIndex = 0;
    const re = new RegExp(URL_RE.source, 'gi');
    let match;
    while ((match = re.exec(raw)) !== null) {
      if (match.index > lastIndex) {
        for (const ch of raw.slice(lastIndex, match.index)) {
          tokens.push({ str: ch, weight: ch.codePointAt(0) > 0x07ff ? 2 : 1 });
        }
      }
      tokens.push({ str: match[0], weight: 23 });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < raw.length) {
      for (const ch of raw.slice(lastIndex)) {
        tokens.push({ str: ch, weight: ch.codePointAt(0) > 0x07ff ? 2 : 1 });
      }
    }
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
    const text = String(rawText || '').trim();
    if (!text) {
      return {
        empty: true,
        score: 100,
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

    const chars = [...text].length;
    const weightedLen = xWeightedLength(text);
    const allUrls = text.match(URL_RE) || [];
    const externalUrls = allUrls.filter((u) => !/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i.test(u));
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
          ? `Outbound link penalty (${externalUrls.length} external URL): X suppresses posts that send readers off-site. Move the URL to your 1st reply.`
          : `外链降权预警（检测到 ${externalUrls.length} 个站外链接）：主帖带外链易被 X 推荐流限流，建议把链接移到首条评论。`,
      });
    }

    if (aiHits.length > 0) {
      score -= Math.min(35, aiHits.length * 12);
      warnings.push({
        level: 'bad',
        code: 'ai_smell',
        text: isEn
          ? `AI clichés detected (${aiHits.slice(0, 4).join(', ')}): rewrite in plain conversational language.`
          : `命中高频 AI 腔调（${aiHits.slice(0, 4).join(' / ')}）：建议改成直接的大白话开场。`,
      });
    }

    if (hashtags.length > 2) {
      score -= Math.min(18, (hashtags.length - 2) * 6);
      warnings.push({
        level: 'warn',
        code: 'hashtag_spam',
        text: isEn
          ? `Too many hashtags (${hashtags.length}): keep 0–2 tags so X does not classify the post as promotional spam.`
          : `话题标签过多（${hashtags.length} 个）：建议控制在 0–2 个，过多标签会触发营销降权。`,
      });
    }

    if (weightedLen > 280) {
      score -= 8;
      warnings.push({
        level: 'info',
        code: 'over_fold',
        text: isEn
          ? `Exceeds 280 weighted limit (${weightedLen}/280): free X accounts cannot post >280; X Premium posts fold behind "Show more" — ensure your hook lands before the cutoff.`
          : `超过 280 加权字符（当前 ${weightedLen}/280）：普通免费账号上限为 280；蓝 V 长帖会在 280 处被折叠为「显示更多」，请确保核心钩子在折叠线之前。`,
      });
    }

    if (chars >= 90 && nonEmptyLines.length === 1 && !hasBlankBreak) {
      score -= 10;
      warnings.push({
        level: 'warn',
        code: 'wall_of_text',
        text: isEn
          ? 'Single dense paragraph: add a blank line after your opening sentence to boost mobile dwell time.'
          : '整段无空行：建议在第一句钩子后空一行，大幅提升手机端停留完读率。',
      });
    }

    const firstLine = nonEmptyLines[0] || '';
    const hasCjk = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(firstLine);
    const firstLineWords = firstLine.split(/\s+/).filter(Boolean).length;
    const isLongHook = hasCjk
      ? [...firstLine].length > 55
      : (firstLineWords > 25 || [...firstLine].length > 120);
    if (isLongHook) {
      score -= 5;
      warnings.push({
        level: 'info',
        code: 'long_hook',
        text: isEn
          ? 'Opening line is over 25 words: tighten line 1 so timeline scrollers stop immediately.'
          : '首句超过 55 字偏长：建议把首句压缩得更短促有力，提高刷屏截停率。',
      });
    }

    if (!warnings.length) {
      warnings.push({
        level: 'ok',
        code: 'clean',
        text: isEn
          ? 'Clean high-reach structure: within 280 weighted characters, zero external link penalty, and zero AI clichés.'
          : '高推荐权重结构：未超 280 折叠线、零外链降权风险、零 AI 套话，可直接发布！',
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
      fold: splitAtFold(rawText, 280),
    };
  }

  /* ---------- Tool 3: X Payout & 5M Impressions Eligibility Calculator ---------- */
  function calculateXPayout(opts) {
    const o = opts || {};
    const TARGET_IMPRESSIONS = 5000000;
    const TARGET_VERIFIED_FOLLOWERS = 500;
    const USD_TO_CNY = 7.2;

    const current90d = Math.max(0, Number(o.current90dImpressions) || 0);
    const dailyImpressions = Math.max(0, Number(o.dailyImpressions) || 0);
    const verifiedFollowers = Math.max(0, Math.floor(Number(o.verifiedFollowers) || 0));
    const verifiedSharePct = Math.min(100, Math.max(1, Number(o.verifiedSharePct) || 18));
    const rpmPer1kVerified = Math.min(1, Math.max(0.002, Number(o.rpmPer1kVerified) || 0.026));
    const replySharePct = Math.min(95, Math.max(0, Number(o.replySharePct) || 0));

    const impPct = Math.min(100, (current90d / TARGET_IMPRESSIONS) * 100);
    const folPct = Math.min(100, (verifiedFollowers / TARGET_VERIFIED_FOLLOWERS) * 100);
    const remainingImpressions = Math.max(0, TARGET_IMPRESSIONS - current90d);
    const baselineDailyFor5M = Math.ceil(TARGET_IMPRESSIONS / 90);
    const etaDays = remainingImpressions === 0
      ? 0
      : dailyImpressions > 0
        ? Math.ceil(remainingImpressions / dailyImpressions)
        : null;

    // 14-day biweekly payout window (only original posts & quote posts earn; replies to others earn $0)
    const eligibleRatio = (100 - replySharePct) / 100;
    const biweeklyImpressions = dailyImpressions * 14 * eligibleRatio;
    const biweeklyVerifiedViews = biweeklyImpressions * (verifiedSharePct / 100);

    const midUsd = (biweeklyVerifiedViews / 1000) * rpmPer1kVerified;
    const loUsd = midUsd * 0.72;
    const hiUsd = midUsd * 1.32;
    const monthlyMidUsd = midUsd * (30 / 14);
    const yearlyMidUsd = midUsd * (365 / 14);

    return {
      impPct: Math.round(impPct * 10) / 10,
      folPct: Math.round(folPct * 10) / 10,
      remainingImpressions: Math.round(remainingImpressions),
      baselineDailyFor5M,
      etaDays,
      eligibleNow: current90d >= TARGET_IMPRESSIONS && verifiedFollowers >= TARGET_VERIFIED_FOLLOWERS,
      biweeklyVerifiedViews: Math.round(biweeklyVerifiedViews),
      biweeklyUsd: {
        lo: Math.round(loUsd * 100) / 100,
        mid: Math.round(midUsd * 100) / 100,
        hi: Math.round(hiUsd * 100) / 100,
      },
      monthlyMidUsd: Math.round(monthlyMidUsd * 100) / 100,
      yearlyMidUsd: Math.round(yearlyMidUsd),
      monthlyMidCny: Math.round(monthlyMidUsd * USD_TO_CNY),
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

      const isoDaysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

      const updateSearch = () => {
        const res = buildXSearchQuery({
          keywords: getVal('sb-keywords'),
          exact: getVal('sb-exact'),
          anyWords: getVal('sb-any'),
          exclude: getVal('sb-exclude'),
          hashtag: getVal('sb-hashtag'),
          from: getVal('sb-from'),
          minFaves: getVal('sb-faves'),
          minRetweets: getVal('sb-rts'),
          lang: getVal('sb-lang'),
          since: getVal('sb-since'),
          until: getVal('sb-until'),
          noReplies: getChk('sb-no-replies'),
          noRetweets: getChk('sb-no-retweets'),
          noLinks: getChk('sb-no-links'),
          onlyMedia: getChk('sb-only-media'),
        });
        const display = res.query || (isZh ? 'min_faves:100 -filter:replies' : 'min_faves:100 -filter:replies');
        if (outCode) outCode.textContent = display;
        if (openTop) openTop.href = res.topUrl;
        if (openLive) openLive.href = res.liveUrl;
      };

      const presets = {
        ai_viral: () => {
          setVal('sb-keywords', isZh ? 'AI Agent OR Claude OR Cursor' : 'AI agent OR Claude OR Cursor');
          setVal('sb-exact', ''); setVal('sb-from', ''); setVal('sb-faves', '200'); setVal('sb-rts', '');
          setVal('sb-lang', isZh ? 'zh' : 'en'); setVal('sb-since', isoDaysAgo(7)); setVal('sb-until', '');
          setChk('sb-no-replies', true); setChk('sb-no-retweets', true); setChk('sb-no-links', false); setChk('sb-only-media', false);
        },
        creator_top: () => {
          setVal('sb-keywords', ''); setVal('sb-exact', ''); setVal('sb-from', 'karpathy');
          setVal('sb-faves', '1000'); setVal('sb-rts', ''); setVal('sb-lang', '');
          setVal('sb-since', isoDaysAgo(30)); setVal('sb-until', '');
          setChk('sb-no-replies', true); setChk('sb-no-retweets', true); setChk('sb-no-links', false); setChk('sb-only-media', false);
        },
        indie_pain: () => {
          setVal('sb-keywords', isZh ? '求推荐 OR 有没有好用的 OR 替代' : '"looking for an alternative" OR "wish there was a tool"');
          setVal('sb-exact', ''); setVal('sb-from', ''); setVal('sb-faves', '20'); setVal('sb-rts', '');
          setVal('sb-lang', isZh ? 'zh' : 'en'); setVal('sb-since', isoDaysAgo(7)); setVal('sb-until', '');
          setChk('sb-no-replies', true); setChk('sb-no-retweets', true); setChk('sb-no-links', true); setChk('sb-only-media', false);
        },
        pure_alpha: () => {
          setVal('sb-keywords', isZh ? '复盘 OR 实测 OR 踩坑' : 'playbook OR breakdown OR lessons');
          setVal('sb-exact', ''); setVal('sb-from', ''); setVal('sb-faves', '500'); setVal('sb-rts', '50');
          setVal('sb-lang', isZh ? 'zh' : 'en'); setVal('sb-since', isoDaysAgo(14)); setVal('sb-until', '');
          setChk('sb-no-replies', true); setChk('sb-no-retweets', true); setChk('sb-no-links', true); setChk('sb-only-media', false);
        },
      };

      sbRoot.querySelectorAll('[data-sb-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fn = presets[btn.dataset.sbPreset];
          if (fn) {
            fn();
            updateSearch();
            trackTool('x_search_builder', 'preset_' + btn.dataset.sbPreset);
          }
        });
      });
      sbRoot.querySelectorAll('input, select').forEach((el) => {
        el.addEventListener('input', updateSearch);
        el.addEventListener('change', updateSearch);
      });
      openTop?.addEventListener('click', () => trackTool('x_search_builder', 'open_x_top'));
      openLive?.addEventListener('click', () => trackTool('x_search_builder', 'open_x_live'));
      copyBtn?.addEventListener('click', async () => {
        const txt = outCode?.textContent || '';
        if (navigator.clipboard && txt) {
          await navigator.clipboard.writeText(txt).catch(() => {});
          trackTool('x_search_builder', 'copy_query');
          if (toast) {
            toast.textContent = isZh ? '✓ 已复制搜索指令' : '✓ Copied search query';
            setTimeout(() => { toast.textContent = ''; }, 2200);
          }
        }
      });
      resetBtn?.addEventListener('click', () => {
        sbRoot.querySelectorAll('input[type="text"], input[type="number"], input[type="date"]').forEach((i) => { i.value = ''; });
        setVal('sb-lang', '');
        setChk('sb-no-replies', true); setChk('sb-no-retweets', true); setChk('sb-no-links', false); setChk('sb-only-media', false);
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

      const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const renderAudit = () => {
        const r = auditXPost(ta?.value || '', { lang: isZh ? 'zh' : 'en' });
        if (scoreEl) {
          scoreEl.textContent = `${r.score} / 100`;
          scoreEl.className = 'score-big' + (r.score >= 85 ? '' : r.score >= 65 ? ' is-mid' : ' is-low');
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
            diagEl.innerHTML = `<li class="diag-item info">${isZh ? '粘贴或输入你的推文草稿，实时查看 280 折叠线、外链降权与 AI 腔体检。' : 'Type or paste your X draft for instant 280-weight, fold-line, link penalty, and AI cliché checks.'}</li>`;
          } else {
            diagEl.innerHTML = r.warnings.map((w) => `<li class="diag-item ${w.level}">${escHtml(w.text)}</li>`).join('');
          }
        }
        if (foldEl) {
          if (r.empty) {
            foldEl.innerHTML = `<span class="fold-empty">${isZh ? '折叠线预览区（超过 280 加权字符的部分会被折叠到「显示更多」之后）' : 'Fold-line preview (text beyond 280 weighted chars folds behind "Show more")'}</span>`;
          } else if (!r.fold.overFold) {
            foldEl.innerHTML = `${escHtml(r.fold.visiblePart)} <span class="fold-cutoff-mark">${isZh ? `✓ 未触发折叠（剩余 ${r.remainingWeight} 权值）` : `✓ Full post visible (${r.remainingWeight} weight left)`}</span>`;
          } else {
            foldEl.innerHTML = `${escHtml(r.fold.visiblePart)}<span class="fold-cutoff-mark">${isZh ? '▼ 此处折叠「显示更多」' : '▼ Folds behind "Show more"'}</span><span class="fold-hidden-txt">${escHtml(r.fold.foldedPart)}</span>`;
          }
        }
      };

      pcRoot.querySelectorAll('[data-pc-sample]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!ta) return;
          if (btn.dataset.pcSample === 'bad') {
            ta.value = isZh
              ? '在这个时代，不得不说我们的新工具真是干货满满、重磅来袭！它不是简单的插件，而是内容运营的底层逻辑闭环。快来看看官网 https://example.com/launch #AI #出海 #副业 #SaaS #推特运营'
              : "In today's fast-paced world, our new launch is a total game changer! Unleash the power of workflows here: https://example.com/launch #AI #SaaS #Growth #BuildInPublic #Tech";
          } else {
            ta.value = isZh
              ? '实测把主帖里的外链挪到评论区 1 楼后，同样题材的单帖自然曝光从 1,400 涨到了 2.6 万。\n\n整理了 3 个最容易踩的 X 推荐流隐形降权坑，准备发帖前建议花 5 秒对照检查一遍。'
              : "Moving our launch URL from the main post to reply #1 lifted organic impressions from 1.4K to 26K on the exact same topic.\n\n3 silent X reach killers we stopped doing this month:";
          }
          renderAudit();
          trackTool('x_post_checker', 'sample_' + btn.dataset.pcSample);
        });
      });

      pcRoot.querySelector('#pc-strip-urls')?.addEventListener('click', () => {
        if (!ta) return;
        const urls = (ta.value.match(URL_RE) || []).filter((u) => !/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i.test(u));
        if (!urls.length) return;
        ta.value = ta.value.replace(URL_RE, (m) => (/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i.test(m) ? m : '')).replace(/[ \t]{2,}/g, ' ').trim();
        renderAudit();
        trackTool('x_post_checker', 'strip_urls');
        if (toast) {
          toast.textContent = isZh ? `✓ 已移出 ${urls.length} 个外链（建议贴在首条回复）` : `✓ Removed ${urls.length} external URL(s) for 1st reply`;
          setTimeout(() => { toast.textContent = ''; }, 2600);
        }
      });

      pcRoot.querySelector('#pc-copy')?.addEventListener('click', async () => {
        if (ta?.value && navigator.clipboard) {
          await navigator.clipboard.writeText(ta.value).catch(() => {});
          trackTool('x_post_checker', 'copy_draft');
          if (toast) {
            toast.textContent = isZh ? '✓ 已复制草稿正文' : '✓ Copied draft text';
            setTimeout(() => { toast.textContent = ''; }, 2200);
          }
        }
      });

      let pcTrackedManual = false;
      ta?.addEventListener('input', () => {
        renderAudit();
        if (!pcTrackedManual && ta.value.trim().length >= 8) {
          pcTrackedManual = true;
          trackTool('x_post_checker', 'audit_draft');
        }
      });
      renderAudit();
    }

    // 3. Payout Calculator DOM
    const pyRoot = document.getElementById('xp-payout-calc');
    if (pyRoot) {
      const val = (id) => Number(pyRoot.querySelector('#' + id)?.value || 0);
      const setVal = (id, v) => { const el = pyRoot.querySelector('#' + id); if (el) el.value = String(v); };
      const updatePayout = () => {
        const res = calculateXPayout({
          current90dImpressions: val('py-cur90'),
          dailyImpressions: val('py-daily'),
          verifiedFollowers: val('py-vfol'),
          verifiedSharePct: val('py-vshare'),
          rpmPer1kVerified: val('py-rpm'),
          replySharePct: val('py-reply'),
        });
        const setTxt = (id, t) => { const el = pyRoot.querySelector('#' + id); if (el) el.textContent = t; };
        setTxt('py-vshare-lbl', `${val('py-vshare')}%`);
        setTxt('py-rpm-lbl', `$${val('py-rpm').toFixed(3)}`);
        setTxt('py-reply-lbl', `${val('py-reply')}%`);

        const meter = pyRoot.querySelector('#py-progress-bar');
        if (meter) meter.style.width = Math.min(res.impPct, 100) + '%';
        setTxt('py-kpi-progress', `${res.impPct}%`);
        setTxt(
          'py-kpi-eta',
          res.eligibleNow
            ? (isZh ? '✓ 已满足 500 万曝光与 500 蓝 V 粉门槛' : '✓ Meets 5M views & 500 verified followers')
            : res.etaDays === 0
              ? (isZh ? `曝光已达标 · 蓝 V 粉进度 ${res.folPct}%` : `5M views met · Verified followers ${res.folPct}%`)
              : res.etaDays != null
                ? (isZh ? `按当前日均预计约 ${res.etaDays} 天达标 500 万` : `Est. ~${res.etaDays} days to hit 5M views`)
                : (isZh ? `90 天达标基准需日均 ${res.baselineDailyFor5M.toLocaleString()} 曝光` : `Needs ~${res.baselineDailyFor5M.toLocaleString()} views/day`)
        );
        setTxt('py-kpi-biweekly', `$${res.biweeklyUsd.lo.toFixed(0)} – $${res.biweeklyUsd.hi.toFixed(0)}`);
        setTxt('py-kpi-biweekly-sub', isZh ? `中位约 $${res.biweeklyUsd.mid.toFixed(1)} / 14 天发放周期` : `Midpoint ~$${res.biweeklyUsd.mid.toFixed(1)} per 14-day cycle`);
        setTxt('py-kpi-monthly', `$${res.monthlyMidUsd.toFixed(0)} / ${isZh ? '月' : 'mo'}`);
        setTxt('py-kpi-monthly-sub', isZh ? `约 ¥${res.monthlyMidCny.toLocaleString()}/月 · 年化约 $${res.yearlyMidUsd.toLocaleString()}` : `~$${res.yearlyMidUsd.toLocaleString()}/yr · ${res.biweeklyVerifiedViews.toLocaleString()} verified views/14d`);
      };

      pyRoot.querySelectorAll('[data-py-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = btn.dataset.pyPreset;
          if (p === 'climbing') {
            setVal('py-cur90', 1800000); setVal('py-daily', 65000); setVal('py-vfol', 420);
            setVal('py-vshare', 20); setVal('py-rpm', 0.026); setVal('py-reply', 25);
          } else if (p === 'tech_creator') {
            setVal('py-cur90', 6500000); setVal('py-daily', 120000); setVal('py-vfol', 1250);
            setVal('py-vshare', 24); setVal('py-rpm', 0.032); setVal('py-reply', 15);
          } else if (p === 'high_scale') {
            setVal('py-cur90', 22000000); setVal('py-daily', 380000); setVal('py-vfol', 4800);
            setVal('py-vshare', 22); setVal('py-rpm', 0.028); setVal('py-reply', 10);
          }
          updatePayout();
          trackTool('x_payout_calculator', 'preset_' + p);
        });
      });

      let pyTrackedManual = false;
      const onPayoutInput = () => {
        updatePayout();
        if (!pyTrackedManual) {
          pyTrackedManual = true;
          trackTool('x_payout_calculator', 'adjust_calc');
        }
      };
      pyRoot.querySelectorAll('input').forEach((el) => {
        el.addEventListener('input', onPayoutInput);
        el.addEventListener('change', onPayoutInput);
      });
      updatePayout();
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBrowserTools);
    else initBrowserTools();
  }

  const api = { buildXSearchQuery, xWeightedLength, splitAtFold, auditXPost, calculateXPayout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XPilotTools = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
