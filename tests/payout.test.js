'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateXPayout, buildPayoutSeries } = require('../payout-calculator.js');

const run = (overrides = {}) => calculateXPayout({
  verifiedHome90d: 450000, dailyVerifiedHome: 6000, verifiedFollowers: 500, ...overrides,
});
const spike = (i, count) => {
  const days = Array(90).fill(0);
  days[i] = count;
  return days;
};

test('uniform history loses 5,000/day, not a nine-day countdown', () => {
  const r = run();
  assert.equal(r.etaDays, 50);
  assert.equal(r.remainingImpressions, 50000);
  assert.equal(r.steady90d, 540000);
  assert.equal(r.historyMode, 'uniform');
  assert.equal(r.baselineDaily, 5556);
  assert.equal(r.firstDropDay, null);
});

test('daily pace below maintenance, equal to expiry, or zero cannot bridge the gap', () => {
  for (const dailyVerifiedHome of [0, 4999, 5000, 5555]) {
    assert.equal(run({ dailyVerifiedHome }).etaDays, null);
  }
});

test('day 90 includes exactly 90 new days, with no rounding drift', () => {
  assert.equal(run({ verifiedHome90d: 0, dailyVerifiedHome: 5556 }).etaDays, 90);
  assert.equal(run({ verifiedHome90d: 0, dailyVerifiedHome: 5555 }).etaDays, null);
  assert.equal(run({ verifiedHome90d: 499999, dailyVerifiedHome: 5556 }).etaDays, 3);
  assert.equal(run({ verifiedHome90d: 499999 }).impPct, 99.9);
  assert.equal(run({ verifiedHome90d: 499999 }).etaDays, 1);
});

test('today, zero future volume, one follower short, and above-target progress', () => {
  const r = run({ verifiedHome90d: 500000, dailyVerifiedHome: 0, verifiedFollowers: 499 });
  assert.equal(r.etaDays, 0);
  assert.equal(r.firstDropDay, 1);
  assert.equal(r.remainingFollowers, 1);
  assert.equal(r.meetsNumericThresholds, false);
  const above = run({ verifiedHome90d: 900000, verifiedFollowers: 501 });
  assert.equal(above.impPct, 100);
  assert.equal(above.folPct, 100);
  assert.equal(above.meetsNumericThresholds, true);
  assert.equal(above.remainingImpressions, 0);
  assert.equal(above.scenario, null);
});

test('same total, oldest vs newest spike: temporary crossing below steady-state pace', () => {
  const calc = (i) => run({ history90d: spike(i, 450000), dailyVerifiedHome: 1000 });
  assert.equal(calc(0).etaDays, null);
  assert.equal(calc(89).etaDays, 50);
  assert.equal(calc(89).firstDropDay, 90);
  assert.equal(calc(89).steady90d, 90000);
  assert.equal(calc(89).historyMode, 'daily');
});

test('expiry and arrival are evaluated together, history alone supplies the total', () => {
  const r = run({ verifiedHome90d: undefined, history90d: spike(0, 499999), dailyVerifiedHome: 1 });
  assert.equal(r.current, 499999);
  assert.equal(r.etaDays, null);
  assert.equal(run({ history90d: Array(90).fill(5000) }).etaDays, 50);
  assert.equal(run({ history90d: spike(0, 450000) }).etaDays, 84);
});

test('reject wrong, sparse, mismatched or malformed daily histories', () => {
  for (const history90d of [[], Array(89).fill(0), Array(91).fill(0), Array(90),
    Array(90).fill(1), spike(0, -1), spike(0, NaN), '450000']) {
    assert.throws(() => run({ history90d }), RangeError);
  }
});

test('invalid counts, overflow and legacy all-traffic input cannot produce estimates', () => {
  for (const field of ['verifiedHome90d', 'verifiedFollowers', 'dailyVerifiedHome', 'qualified14d']) {
    for (const n of [-1, 1.5, Infinity, NaN, 2 ** 54, '2', false]) {
      assert.throws(() => run({ [field]: n }), RangeError);
    }
  }
  for (const rpmUsd of [-1, NaN, Infinity, 0.0000001, '0.5']) {
    assert.throws(() => run({ rpmUsd }), RangeError);
  }
  assert.throws(() => run({ dailyVerifiedHome: Number.MAX_SAFE_INTEGER }), RangeError);
  assert.throws(() => calculateXPayout({
    current90dImpressions: 5e6, dailyImpressions: 80000, verifiedFollowers: 500,
  }), RangeError);
});

test('missing inputs are unknown, zero RPM or zero qualified impressions stay zero', () => {
  assert.equal(run({ qualified14d: 100000 }).scenario, null);
  assert.equal(run({ rpmUsd: 0.3 }).scenario, null);
  assert.equal(run({ qualified14d: 100000, rpmUsd: 0 }).scenario.usd14d, 0);
  assert.equal(run({ qualified14d: 0, rpmUsd: 0.3 }).scenario.usd14d, 0);
});

test('compare minimum before rounding, project 30 days from the unrounded amount', () => {
  const scenario = (n) => run({ qualified14d: n, rpmUsd: 1 }).scenario;
  assert.equal(scenario(29999).belowMinimum, true);
  assert.equal(scenario(30000).belowMinimum, false);
  assert.equal(scenario(30001).belowMinimum, false);
  assert.equal(scenario(30000).usd14d, 30);
  assert.equal(scenario(30000).usd30d, 64.29);
  assert.equal(scenario(4).usd30d, 0.01);
  assert.equal(scenario(5).usd14d, 0.01);
});

test('entry counts never change the hypothetical earnings of an approved creator', () => {
  const inputs = { qualified14d: 60000, rpmUsd: 0.5 };
  const a = run({ ...inputs, verifiedHome90d: 0, verifiedFollowers: 0 });
  const b = run({ ...inputs, verifiedHome90d: 550000, dailyVerifiedHome: 0 });
  assert.deepEqual(a.scenario, b.scenario);
  assert.equal(a.meetsNumericThresholds, false);
  assert.equal(b.meetsNumericThresholds, true);
  assert.equal(a.scenario.usd14d, 30);
});

test('500 reproducible histories match an independent 90-day slice-and-sum reference', () => {
  let seed = 12345;
  const random = (max) => ((seed = (1664525 * seed + 1013904223) >>> 0) % max);
  for (let i = 0; i < 500; i++) {
    const history90d = Array.from({ length: 90 }, () => random(11500));
    const dailyVerifiedHome = random(11000);
    const r = run({ history90d, dailyVerifiedHome, verifiedHome90d: undefined });
    const all = history90d.concat(Array(90).fill(dailyVerifiedHome));
    const hits = Array.from({ length: 91 }, (_, d) =>
      all.slice(d, d + 90).reduce((a, b) => a + b, 0) >= 500000);
    const first = hits.indexOf(true);
    const drop = first < 0 ? -1 : hits.indexOf(false, first + 1);
    assert.equal(r.etaDays, first < 0 ? null : first);
    assert.equal(r.firstDropDay, drop < 0 ? null : drop);
  }
});

test('buildPayoutSeries generates 91-day rolling trajectory matching etaDays and firstDropDay', () => {
  const uniform = buildPayoutSeries({ verifiedHome90d: 450000, dailyVerifiedHome: 6000 });
  assert.equal(uniform.points.length, 91);
  assert.equal(uniform.points[0], 450000);
  assert.equal(uniform.points[50], 500000);
  assert.equal(uniform.points[90], 540000);
  assert.equal(uniform.etaDays, 50);

  const daily = buildPayoutSeries({ history90d: spike(89, 450000), dailyVerifiedHome: 1000 });
  assert.equal(daily.points.length, 91);
  assert.equal(daily.etaDays, 50);
  assert.equal(daily.firstDropDay, 90);
  assert.ok(daily.points[50] >= 500000);
  assert.ok(daily.points[90] < 500000);
});
