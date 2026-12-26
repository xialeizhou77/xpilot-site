'use strict';

// Editable views-per-hour example in the trend guide. The extension uses the same age floor.
(function (root) {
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

  const api = { comparePostVelocity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XPilotTools = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
