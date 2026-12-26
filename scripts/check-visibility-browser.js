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

function sample() {
  const at = Date.now();
  const createdAt = at - 3600000;
  const id = String(BigInt(createdAt - 1288834974657) << 22n);
  return { ok: true, at, evidence: {
    handle, profile: 'public', profileConfirmed: true,
    posts: [{ id, createdAt }], postConfirmed: [id],
    replies: [], suggestions: null, search: null,
  } };
}

async function check(browser, lang, width) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    locale: lang === 'zh' ? 'zh-CN' : 'en-US',
    viewport: { width, height: mobile ? 844 : 920 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  try {
    const calls = [], errors = [];
    const url = site + (lang === 'zh' ? '/' : '/en/');
    const success = sample();
    await ctx.addCookies([{ name: 'fixture', value: 'private', url: endpoint }]);
    await ctx.route('**/*', async route => {
      const req = route.request();
      const dest = new URL(req.url());
      if (req.url() === endpoint) {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        const headers = await req.allHeaders();
        calls.push({ method: req.method(), headers, body: req.postData() });
        const limited = calls.length === 1;
        return route.fulfill({
          status: limited ? 429 : 200, headers: cors,
          json: limited ? { ok: false, error: 'rate' } : success,
        });
      }
      if (/example_1|tracking-private|shadowbanradar|chrome-extension:/.test(req.url()) ||
          dest.origin === new URL(endpoint).origin || (req.postData() || '').includes(handle)) {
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
    const checkLayout = async () => {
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
    await input.fill(mobile ? 'https://x.com/Example_1?s=tracking-private' : '@Example_1');
    assert.equal(calls.length, 0, 'Typing must not start a scan');
    await input.press('Enter');
    await page.waitForFunction(() => /上限|频繁|稍后|limit|later/i.test(document.getElementById('xv-info').textContent));
    assert.equal(calls.length, 1);
    assert.equal(await result.isVisible(), false);
    assert.ok(await submit.isEnabled());
    await checkLayout();

    await submit.click();
    await result.waitFor({ state: 'visible' });
    assert.equal((await page.locator('#xv-user').innerText()).trim(), '@' + handle);
    assert.equal(await page.locator('#xv-profile').getAttribute('href'), 'https://x.com/' + handle);
    const observations = result.locator('.xv-checks');
    assert.equal(await observations.locator('a').getAttribute('href'),
      'https://x.com/i/status/' + success.evidence.postConfirmed[0]);
    assert.deepEqual(await observations.locator('strong').evaluateAll(items =>
      items.map(item => item.dataset.state)), ['clear', 'unknown', 'unknown']);
    assert.doesNotMatch(await result.innerText(), /\d+\s*\/\s*100/);
    assert.equal(calls.length, 2);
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
    assert.equal(calls.length, 2);
    assert.deepEqual(errors, []);
    console.log('PASS', lang, width, 'ID-only scan, rate-limit retry, privacy and layout');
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
