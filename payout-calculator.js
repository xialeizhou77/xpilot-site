'use strict';

/*
 * X Original Content Rewards Calculator (reviewed 2026-12-28)
 * Official rules: https://help.x.com/en/using-x/original-content-rewards
 * Entry counts are verified Home Timeline impressions excluding replies.
 * Never reuse legacy all-traffic inputs or infer paid impressions from them.
 */
(function (root) {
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
    // At day 90 all historical days have expired; a constant daily pace is then stationary.
    const steady90d = count(WINDOW * daily);
    let remaining = current;
    let etaDays = current >= TARGET ? 0 : null;
    let firstDropDay = null;
    for (let d = 1; d <= WINDOW; d++) {
      if (history) remaining -= history[d - 1]; // oldest first
      // Uniform fallback: compare exact integer products instead of subtracting rounded averages.
      const hit = history
        ? count(remaining + d * daily) >= TARGET
        : current * (WINDOW - d) >= (TARGET - d * daily) * WINDOW;
      if (hit && etaDays === null) etaDays = d;
      if (!hit && etaDays !== null && firstDropDay === null) firstDropDay = d;
    }
    return { current, steady90d, etaDays, firstDropDay, historyMode: history ? 'daily' : 'uniform' };
  }

  // Hypothetical full 14-day period AFTER approval. No default RPM or invented confidence band.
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
    // Compare against the $30 minimum before rounding (e.g. $29.999 is still below minimum).
    const cents = (days) => {
      const divisor = 14n * 10_000_000n;
      return count(Number((nanoUsd * BigInt(days) + divisor / 2n) / divisor));
    };
    return {
      qualified14d,
      rpmUsd,
      usd14d: cents(14) / 100,
      usd30d: cents(30) / 100,
      belowMinimum: nanoUsd < BigInt(MIN_USD) * 1_000_000_000n,
    };
  }

  function buildPayoutSeries(opts = {}) {
    const { verifiedHome90d, dailyVerifiedHome, history90d } = opts;
    const base = forecastWindow(verifiedHome90d, dailyVerifiedHome, history90d);
    const points = [base.current];
    if (history90d) {
      let rolling = base.current;
      for (let d = 1; d <= WINDOW; d++) {
        rolling = count(rolling - history90d[d - 1] + dailyVerifiedHome);
        points.push(rolling);
      }
    } else {
      for (let d = 1; d <= WINDOW; d++) {
        const rolling = Math.round((base.current * (WINDOW - d) + d * dailyVerifiedHome * WINDOW) / WINDOW);
        points.push(rolling);
      }
    }
    return {
      points,
      target: TARGET,
      etaDays: base.etaDays,
      firstDropDay: base.firstDropDay,
    };
  }

  function calculateXPayout(opts = {}) {
    const {
      verifiedHome90d,
      dailyVerifiedHome,
      history90d,
      verifiedFollowers,
      qualified14d,
      rpmUsd,
    } = opts;
    const windowResult = forecastWindow(verifiedHome90d, dailyVerifiedHome, history90d);
    const { current } = windowResult;
    const remainingFollowers = Math.max(0, FOLLOWERS - count(verifiedFollowers));
    const remainingImpressions = Math.max(0, TARGET - current);
    const progress = (n, target) => Math.floor(Math.min(n, target) * 1000 / target) / 10;
    return {
      ...windowResult,
      remainingImpressions,
      remainingFollowers,
      impPct: progress(current, TARGET),
      folPct: progress(verifiedFollowers, FOLLOWERS),
      baselineDaily: Math.ceil(TARGET / WINDOW),
      meetsNumericThresholds: remainingImpressions === 0 && remainingFollowers === 0,
      scenario: rewardScenario(qualified14d, rpmUsd),
    };
  }

  /* ---------- Browser DOM Wiring ---------- */
  function initPayoutCalculator() {
    if (typeof document === 'undefined') return;
    const pyRoot = document.getElementById('xp-payout-calc');
    if (!pyRoot || !pyRoot.querySelector('#py-history')) return;

    const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const trackTool = (toolName, action) => {
      if (typeof root.xpTrack === 'function') {
        root.xpTrack('tool_interact', { tool_name: toolName, tool_action: action });
      }
    };
    const el = (id) => pyRoot.querySelector('#py-' + id);
    const t = (zh, en) => (isZh ? zh : en);
    const fmt = (n) => n.toLocaleString(isZh ? 'zh-CN' : 'en-US');
    const usd = (n) => '$' + n.toFixed(2);
    const minimum = '$' + MIN_USD;
    const value = (id) => (el(id).value === '' ? null : el(id).valueAsNumber);

    function updatePayout() {
      const raw = el('history').value.trim();
      el('cur90').disabled = Boolean(raw);
      el('error').textContent = '';
      el('results').hidden = true;
      let res;
      try {
        if (pyRoot.querySelector('input:invalid')) throw new RangeError('input');
        const history90d = raw
          ? raw.split(/\s*[,，]\s*|\s+/).map((s) => {
            if (!/^\d+$/.test(s)) throw new RangeError('history');
            return Number(s);
          })
          : null;
        res = calculateXPayout({
          verifiedHome90d: raw ? null : value('cur90'),
          history90d,
          dailyVerifiedHome: value('daily'),
          verifiedFollowers: value('vfol'),
          qualified14d: value('qualified'),
          rpmUsd: value('rpm'),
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
      const eta = days === 0
        ? t('当前曝光已达标', 'Impression target met today')
        : days === null
          ? t('按此速度无法达标', 'Out of reach at this pace')
          : t(`预计第 ${days} 天曝光达标`, `Impression target on day ${days}`);

      el('progress-bar').style.width = res.impPct + '%';
      el('kpi-progress').textContent = res.impPct + '%';
      el('kpi-eta').textContent = [
        mode,
        eta,
        drop && t(`第 ${drop} 天将跌破门槛`, `Below target again on day ${drop}`),
        t(`当前 ${fmt(res.current)}，第 90 天 ${fmt(res.steady90d)}`, `Now ${fmt(res.current)}, day 90 ${fmt(res.steady90d)}`),
      ].filter(Boolean).join(' · ');

      el('kpi-followers').textContent = fmt(value('vfol'));
      el('kpi-status').textContent = gap
        ? t(`还差 ${fmt(gap)} 名已认证粉丝`, `${fmt(gap)} more verified followers needed`)
        : res.meetsNumericThresholds
          ? t('两项数量门槛已满足，仍须通过 X 审核', 'Both counts met. X approval still required.')
          : t('粉丝数已达标，曝光尚未达标', 'Follower count met. Impressions still short.');

      el('kpi-biweekly').textContent = !s
        ? '—'
        : s.belowMinimum && s.usd14d === MIN_USD
          ? '< ' + usd(MIN_USD)
          : usd(s.usd14d);

      el('kpi-biweekly-sub').textContent = !s
        ? t('请填写合格曝光和假设单价。', 'Enter qualified impressions and an assumed RPM.')
        : t(`30 天约 ${usd(s.usd30d)}。本期估算`, `30 days ≈ ${usd(s.usd30d)}. This scenario is `) +
          (s.belowMinimum
            ? t('低于 ' + minimum + '。', 'below ' + minimum + '.')
            : t('达到 ' + minimum + ' 或以上。', 'at least ' + minimum + '.'));

      const chartEl = el('chart');
      if (chartEl) {
        const series = buildPayoutSeries({
          verifiedHome90d: raw ? null : value('cur90'),
          history90d: raw ? raw.split(/\s*[,，]\s*|\s+/).map(Number) : null,
          dailyVerifiedHome: value('daily'),
        });
        const pts = series.points;
        const maxY = Math.max(TARGET * 1.12, ...pts, 1);
        const W = 640, H = 176, padL = 12, padR = 12, padT = 20, padB = 26;
        const plotW = W - padL - padR, plotH = H - padT - padB;
        const px = (d) => (padL + (d / WINDOW) * plotW).toFixed(1);
        const py = (v) => (padT + plotH - (v / maxY) * plotH).toFixed(1);
        const linePath = pts.map((v, d) => `${d === 0 ? 'M' : 'L'}${px(d)},${py(v)}`).join(' ');
        const areaPath = `${linePath} L${px(WINDOW)},${(padT + plotH).toFixed(1)} L${px(0)},${(padT + plotH).toFixed(1)} Z`;
        const targetY = py(TARGET);
        const labelBelow = pts[0] >= TARGET * 0.92;
        const labelY = labelBelow ? Number(targetY) + 14 : Math.max(12, Number(targetY) - 6);
        const etaDot = series.etaDays != null
          ? `<circle cx="${px(series.etaDays)}" cy="${py(pts[series.etaDays])}" r="4.5" fill="#08875b" stroke="#fff" stroke-width="2"/>`
          : '';
        const dropDot = series.firstDropDay != null
          ? `<circle cx="${px(series.firstDropDay)}" cy="${py(pts[series.firstDropDay])}" r="4.5" fill="#d4511b" stroke="#fff" stroke-width="2"/>`
          : '';
        chartEl.innerHTML = `
          <div class="py-chart-head">
            <strong>${t('未来 90 天滚动曝光轨迹预测', 'Projected 90-day rolling impressions trajectory')}</strong>
            <span>${t('虚线为 500,000 门槛', 'Dashed line: 500,000 threshold')}</span>
          </div>
          <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
            <defs>
              <linearGradient id="py-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#547815" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#547815" stop-opacity="0.01"/>
              </linearGradient>
            </defs>
            <line x1="${padL}" y1="${targetY}" x2="${W - padR}" y2="${targetY}" stroke="#08875b" stroke-width="1.4" stroke-dasharray="5 4"/>
            <text x="${padL + 2}" y="${labelY}" text-anchor="start" fill="#08875b" font-size="11" font-weight="600">500k</text>
            <path d="${areaPath}" fill="url(#py-area-fill)"/>
            <path d="${linePath}" fill="none" stroke="#547815" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            ${etaDot}${dropDot}
            <text x="${padL}" y="${H - 6}" fill="#5b6f8d" font-size="11">${t('今天', 'Today')}</text>
            <text x="${px(45)}" y="${H - 6}" text-anchor="middle" fill="#5b6f8d" font-size="11">${t('第 45 天', 'Day 45')}</text>
            <text x="${W - padR}" y="${H - 6}" text-anchor="end" fill="#5b6f8d" font-size="11">${t('第 90 天', 'Day 90')}</text>
          </svg>`;
      }
    }

    const examples = {
      climbing: ['450000', '6000', '420'],
      plateau: ['450000', '5000', '500'],
      met: ['500000', '4000', '500'],
    };

    pyRoot.querySelectorAll('[data-py-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pyPreset;
        if (!examples[key]) return;
        el('history').value = '';
        [el('cur90').value, el('daily').value, el('vfol').value] = examples[key];
        updatePayout();
        trackTool('x_payout_calculator', 'preset_' + key);
      });
    });

    let tracked = false;
    pyRoot.addEventListener('input', () => {
      updatePayout();
      if (!tracked) {
        tracked = true;
        trackTool('x_payout_calculator', 'calculate');
      }
    });

    updatePayout();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPayoutCalculator);
    else initPayoutCalculator();
  }

  const api = { calculateXPayout, buildPayoutSeries };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XPilotPayout = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
