'use strict';

// Exercise the built site offline. Every request is fulfilled from disk,
// handled as a fixture, or blocked. No preview server or extension required.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const site = 'https://xpilot.one';
const endpoint = 'https://visibility.xpilot.one/check';
const root = path.resolve(__dirname, '..');
const handle = 'example_1';
const cors = {
  'access-control-allow-origin': site,
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type',
};

function fixtures() {
  // Keep the report time distinct from the page load and HTTP response time.
  const report = {
    handle, source: 'report', score: 25, verdict: 'restricted', tested: 4,
    checks: [
      {status: 'clean', confidence: 'high'},
      {status: 'restricted', confidence: 'medium'},
      {status: 'restricted', confidence: 'high'},
      {status: 'restricted', confidence: 'low'},
    ],
    at: Date.now() - 8 * 3600000,
  };
  return [
    {status: 429, json: {ok: false, error: 'rate'}},
    {status: 404, json: {ok: false, error: 'no_report'}},
    {status: 200, json: {ok: true, report}},
    {status: 200, json: {ok: true, report: {...report, handle: 'someone_else'}}},
    {status: 200, json: {ok: true, report: {
      ...report, score: null, verdict: 'unknown', tested: 0,
      checks: report.checks.map(() => ({status: 'untested', confidence: null})),
    }}},
  ];
}

function evidenceSample() {
  const at = Date.now() - 120000;
  const createdAt = at - 3600000;
  const id = String(BigInt(createdAt - 1288834974657) << 22n);
  return { status: 200, json: { ok: true, at, evidence: {
    handle, profile: 'public', profileConfirmed: true,
    posts: [{ id, createdAt }], postConfirmed: [id],
    replies: [], suggestions: null, search: null,
  } } };
}

async function check(browser, lang, width) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    locale: lang === 'zh' ? 'zh-CN' : 'en-US',
    viewport: { width, height: mobile ? 844 : 920 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', offline: true, serviceWorkers: 'block',
  });
  try {
    const calls = [], errors = [];
    // The public checker now lives in Tools. Retain the report flow for builds
    // that mount the report form on the homepage.
    const prefix = lang === 'zh' ? '' : 'en/';
    const home = fs.readFileSync(path.join(root, prefix, 'index.html'), 'utf8');
    const homeReport = home.includes('id="xv-form"');
    const url = site + '/' + prefix + (homeReport ? '' : 'tools/');
    const responses = fixtures();
    if (!homeReport) responses.push(evidenceSample());
    await ctx.addCookies([{ name: 'fixture', value: 'private', url: endpoint }]);
    await ctx.route('**/*', async route => {
      const req = route.request();
      const dest = new URL(req.url());
      if (req.url() === endpoint) {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        const headers = await req.allHeaders();
        calls.push({ method: req.method(), headers, body: req.postData() });
        const response = responses[calls.length - 1];
        if (!response) return route.abort('blockedbyclient');
        return route.fulfill({ ...response, headers: cors });
      }
      if (/example_1|tracking-private|shadowbanradar|chrome-extension:/i.test(req.url()) ||
          dest.origin === new URL(endpoint).origin || /example_1|tracking-private/i.test(req.postData() || '')) {
        errors.push('Unexpected request to ' + dest.origin);
      }
      if (dest.origin !== site || req.method() !== 'GET') return route.abort('blockedbyclient');
      const name = dest.pathname.endsWith('/') ? dest.pathname + 'index.html' : dest.pathname;
      const file = path.resolve(root, '.' + name);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        return route.fulfill({ status: 404, body: 'Missing fixture' });
      }
      return route.fulfill({ path: file });
    });

    const page = await ctx.newPage();
    page.on('pageerror', err => errors.push(err.message));
    page.on('popup', () => errors.push('Unexpected popup'));
    page.on('dialog', dialog => { errors.push('Unexpected dialog'); return dialog.dismiss(); });
    page.setDefaultTimeout(5500);
    await page.goto(url, { waitUntil: 'load' });
    assert.equal(page.url(), url);
    const input = page.locator('#xv-handle');
    const submit = page.locator('#xv-form button[type="submit"]');
    const result = page.locator('#xv-result');
    const info = page.locator('#xv-info');
    const states = () => result.locator('.xv-checks li strong').evaluateAll(items =>
      items.map(item => item.dataset.state));
    const checkLayout = async () => {
      assert.equal(page.url(), url);
      if (homeReport) {
        assert.equal(await page.locator('#visibility a, #visibility iframe').count(), 0);
      } else {
        assert.equal(await page.locator('#visibility iframe, #visibility a:not(#xv-result a)').count(), 0);
        assert.equal(await page.locator('#xv-profile').count(), 1);
      }
      assert.equal(await page.locator('#xv-dialog, #xv-guide, dialog[open], [role="dialog"]:visible').count(), 0);
      assert.equal(ctx.pages().length, 1);
      const overflow = await page.evaluate(() => {
        const nodes = [document.documentElement, ...document.querySelectorAll('#visibility, #xv-form, #xv-result')];
        return nodes.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.tagName);
      });
      assert.deepEqual(overflow, [], 'Horizontal overflow in ' + lang + ' at ' + width + 'px');
    };
    await checkLayout();
    const how = page.locator('#xv-how');
    await how.click();
    await page.locator('#xv-explain').waitFor({ state: 'visible' });
    await checkLayout();
    await how.click();
    await page.locator('#xv-explain').waitFor({ state: 'hidden' });
    assert.equal(calls.length, 0, 'Loading the page must not start a scan');
    await input.fill('not a valid handle');
    await submit.click();
    await info.waitFor({ state: 'visible' });
    assert.ok((await info.innerText()).trim());
    assert.equal(calls.length, 0, 'Invalid input must stay on device');
    const query = async (value, key = false) => {
      const before = calls.length;
      if (value !== undefined) await input.fill(value);
      assert.equal(calls.length, before, 'Typing must not load a report');
      const [response] = await Promise.all([
        page.waitForResponse(r => r.url() === endpoint && r.request().method() === 'POST'),
        key ? input.press('Enter') : submit.click(),
      ]);
      await page.locator('#xv-form:not([aria-busy])').waitFor();
      assert.equal(calls.length, before + 1, 'Each submit must send exactly one request');
      assert.equal(response.status(), responses[before].status);
      assert.ok(await submit.isEnabled());
      await checkLayout();
    };

    await query('@Example_1', true);
    assert.match(await info.innerText(), /上限|频繁|稍后|limit|later/i);
    assert.equal(await result.isVisible(), false);

    if (homeReport) {
      await query(handle);
      assert.equal((await info.innerText()).trim(), lang === 'zh'
        ? '暂无该账号的公开报告。' : 'No public report is available for this account.');
      assert.equal(await result.isVisible(), false);

      await query('https://x.com/Example_1?s=tracking-private');
      assert.ok(await result.isVisible());
      assert.equal(await page.locator('#xv-user').innerText(), '@' + handle);
      assert.equal(await page.locator('#xv-score').innerText(), '25/100');
      assert.equal(await page.locator('#xv-time').getAttribute('datetime'),
        new Date(responses[2].json.report.at).toISOString());
      assert.deepEqual(await states(), ['clear', 'limited', 'limited', 'limited']);

      // Resubmit without editing. A mismatched response must clear the old card.
      await query();
      assert.equal(await result.isVisible(), false);
      assert.ok((await info.innerText()).trim());
      assert.doesNotMatch(await page.locator('#visibility').innerText(), /someone_else|25\/100/);

      await query(handle);
      assert.ok(await result.isVisible());
      assert.equal(await page.locator('#xv-user').innerText(), '@' + handle);
      assert.equal(await page.locator('#xv-score').innerText(), '—');
      assert.deepEqual(await states(), ['unknown', 'unknown', 'unknown', 'unknown']);
      assert.doesNotMatch(await result.innerText(), /\d+\s*\/\s*100/);
    } else {
      // None of the report-only fixtures can replace public observations.
      for (const fixture of responses.slice(1, -1)) {
        await query('https://x.com/Example_1?s=tracking-private');
        assert.equal(await result.isVisible(), false, JSON.stringify(fixture));
        assert.ok((await info.innerText()).trim());
        assert.doesNotMatch(await page.locator('#visibility').innerText(), /someone_else|25\/100/);
      }
      await query(handle);
      const sample = responses.at(-1).json;
      assert.ok(await result.isVisible());
      assert.equal(await page.locator('#xv-user').innerText(), '@' + handle);
      assert.equal(await page.locator('#xv-profile').getAttribute('href'), 'https://x.com/' + handle);
      assert.equal(await page.locator('#xv-time').getAttribute('datetime'), new Date(sample.at).toISOString());
      assert.equal(await result.locator('.xv-checks a').getAttribute('href'),
        'https://x.com/i/status/' + sample.evidence.postConfirmed[0]);
      assert.deepEqual(await states(), ['clear', 'unknown', 'unknown']);
      assert.doesNotMatch(await result.innerText(), /\d+\s*\/\s*100/);
    }
    for (const { method, headers, body } of calls) {
      assert.equal(method, 'POST');
      assert.match(headers['content-type'], /^application\/json/i);
      assert.deepEqual(JSON.parse(body), { handle });
      assert.equal(headers.cookie, undefined);
      assert.equal(headers.authorization, undefined);
      assert.equal(headers.referer, undefined);
    }
    await checkLayout();
    await page.locator('#xv-close').click();
    await result.waitFor({ state: 'hidden' });
    assert.equal(calls.length, responses.length);
    assert.deepEqual(errors, []);
    console.log('PASS', lang, width, homeReport ? 'inline report' : 'public evidence',
      'retry, missing, mismatched, untested, privacy and layout');
  } finally { await ctx.close(); }
}

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-background-networking', '--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND'],
  });
  try {
    for (const [lang, width] of [['zh', 1440], ['zh', 390], ['en', 1024], ['en', 320]]) {
      await check(browser, lang, width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
