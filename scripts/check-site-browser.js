'use strict';

// Run after npm run build. No requests leave this browser and no extension is needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const snapshot = require('../data/boards.json');
const root = path.resolve(__dirname, '..');
const site = 'https://xpilot.one';
const api = 'https://api.xpilot.one/boards';
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

async function exercise(browser, lang, width) {
  const phone = width < 600;
  const home = site + (lang === 'zh' ? '/' : '/en/');
  const ctx = await browser.newContext({
    viewport:{ width, height:880 }, locale:lang === 'zh' ? 'zh-CN' : 'en-US',
    reducedMotion:'reduce', isMobile:phone, hasTouch:phone, offline:true, serviceWorkers:'block',
    ...(phone ? {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'} : {}),
  });
  const errors = [];
  const note = 'local-only-sample-492';
  let live = false;
  let checks = 0;
  // Explicit cross-board duplicate & deterministic media + pure-text rows.
  const first = { ...snapshot.lists.speed[0], title:'Unique-test-title', mediaType:'video',
    thumb:'https://pbs.twimg.com/media/example.jpg?name=orig',
    avatar:'https://pbs.twimg.com/profile_images/1/av.jpg',
    url:'https://x.com/example/status/2136592825383027082' };
  const secondText = { ...snapshot.lists.speed[1], title:'Pure-text-test-title', mediaType:'text',
    thumb:'', avatar:'https://pbs.twimg.com/profile_images/1/av.jpg',
    url:'https://x.com/example/status/2136592825383027083' };
  const source = {
    ...snapshot, at:Date.now(),
    lists:{ ...snapshot.lists,
      speed:[first, secondText, ...snapshot.lists.speed.slice(2)],
      rising:[first, ...snapshot.lists.rising.slice(1)] },
  };
  try {
    await ctx.route('**/*', async route => {
      const request = route.request();
      const dest = new URL(request.url());
      if ((request.postData() || '').includes(note) || dest.href.includes(note)) errors.push('Note in request');
      if (dest.href === 'https://visibility.xpilot.one/check') {
        const headers = {
          'Access-Control-Allow-Origin':site,
          'Access-Control-Allow-Methods':'POST, OPTIONS',
          'Access-Control-Allow-Headers':'Content-Type',
        };
        if (request.method() === 'OPTIONS') return route.fulfill({ status:204, headers });
        checks++;
        if (request.postDataJSON().handle !== 'example_1') errors.push('Unexpected account check');
        if (checks === 1) return route.fulfill({ status:429, headers, json:{ok:false,error:'rate'} });
        const at = Date.now();
        return route.fulfill({ headers, json:{ ok:true, at, evidence:{
          handle:'example_1', profile:'public', profileConfirmed:true, posts:[], replies:[],
          postConfirmed:[], suggestions:null, search:null,
        } } });
      }
      if (dest.href === api && live) return route.fulfill({
        headers:{'Access-Control-Allow-Origin':site}, json:{ ok:true, data:source },
      });
      if (dest.origin === 'https://pbs.twimg.com' && request.method() === 'GET') {
        return route.fulfill({ status:200, contentType:'image/png', body:tinyPng });
      }
      if (dest.origin !== site || request.method() !== 'GET') return route.abort();
      const filename = path.resolve(root, '.' + dest.pathname + (dest.pathname.endsWith('/') ? 'index.html' : ''));
      if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename)) return route.abort();
      return route.fulfill({ path:filename });
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(4000);
    page.on('pageerror', error => errors.push(error.message));
    const checkWidth = async () => {
      const wide = await page.evaluate(() => [
        document.documentElement, ...document.querySelectorAll('.bar,.xb-banner,.xb-banner-actions,.flight-tools,#flight-quiz,.fq-options,.xb-toolbar,#xb-panel,.xb-mix,.xb-insights,.xp-drawer,.td-grid,.tiers'),
      ].filter(node => node.scrollWidth > node.clientWidth + 2).map(node => node.className || node.tagName));
      assert.deepEqual(wide, [], lang + ' at ' + width);
    };
    const refresh = async () => {
      await page.click('#xb-refresh');
      await page.waitForSelector('#xb-refresh:enabled');
    };
    await page.goto(home);
    await page.waitForSelector('#xb-refresh:enabled');
    assert.match(await page.innerText('#xb-board-stamp'), /快照|Snapshot/);
    // Play a complete game. Verify the revealed winner before opening the
    // existing inspector and returning to the same question.
    await page.click('#flight-play');
    for (let i = 1; i <= 5; i++) {
      assert.equal(await page.innerText('#fq-progress'), i + ' / 5');
      const choices = page.locator('.fq-choice');
      assert.equal(await choices.locator('strong:visible').count(), 0);
      await choices.nth(i%2).click();
      const totals = (await choices.locator('strong').allTextContents()).map(text => Number(text.replace(/\D/g,'')));
      assert.ok(totals[0] > 0 && totals[1] > 0 && totals[0] !== totals[1]);
      const winner = await choices.nth(totals[0] > totals[1] ? 0 : 1).locator('span').textContent();
      assert.equal(await page.textContent('.fq-choice.won span'), winner);
      assert.equal(await choices.locator('strong:visible').count(), 2);
      assert.equal(await page.locator('.fq-choice:disabled').count(), 2);
      if (i === 1) {
        await page.click('#fq-lookup');
        assert.equal(await page.textContent('#xp-insp-title'), winner);
        await page.keyboard.press('Escape');
        assert.ok(await page.isVisible('#flight-quiz'));
      }
      await checkWidth();
      await page.click('#fq-next');
    }
    assert.equal(await page.innerText('#fq-progress'), '1 / 5');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#flight-play:focus').count());
    let lastUrl;
    for (let i = 0; i < 2; i++) {
      await page.click('#flight-shuffle');
      await page.waitForSelector('#xp-inspector[open]');
      const original = await page.getAttribute('#xp-insp-x', 'href');
      assert.notEqual(original, lastUrl);
      lastUrl = original;
      if (i === 0) await page.click('#xp-insp-close');
    }
    await page.click('#xp-insp-draft');
    await page.waitForSelector('#xw-reference a');
    assert.equal(await page.getAttribute('#xw-reference a', 'href'), lastUrl);
    await page.goto(home);
    await page.waitForSelector('#xb-refresh:enabled');
    await page.click('#xb-filter-menu summary');
    await page.click('[data-signal="multi"]');
    await page.click('#xb-done');
    assert.match(await page.innerText('#xb-results'),/跨榜热帖|Multi-board/);
    await page.click('#xb-clear');
    if (phone) {
      assert.ok(await page.isVisible('#xb-copy-install'));
      await page.click('#xb-mix-toggle');
    }
    await checkWidth();
    await page.click('[data-measure="views"]');
    await checkWidth();
    await page.click('[data-measure="count"]');
    live = true;
    await refresh();
    assert.match(await page.innerText('#xb-board-stamp'), /更新|Updated/);
    assert.equal(await page.innerText('.xb-donut strong'), String(source.lists.speed.length));
    if (!phone) {
      await page.waitForFunction(() => {
        const thumbImg = document.querySelector('.xb-thumb > img.xb-thumb-img.is-loaded');
        const textImg = document.querySelector('.xb-thumb .xb-text-card .xb-tc-av img.is-loaded');
        const avImg = document.querySelector('#xb-creators-rail .xb-creator-av img.is-loaded');
        return Boolean(
          thumbImg && getComputedStyle(thumbImg).opacity === '1' &&
          textImg && getComputedStyle(textImg).opacity === '1' &&
          avImg && getComputedStyle(avImg).opacity === '1'
        );
      });
      const thumbState = await page.evaluate(() => {
        const thumbImg = document.querySelector('.xb-thumb > img.xb-thumb-img.is-loaded');
        const textCard = document.querySelector('.xb-thumb .xb-text-card .xb-tc-av img.is-loaded');
        const avImg = document.querySelector('#xb-creators-rail .xb-creator-av img.is-loaded');
        return {
          thumbW: thumbImg ? thumbImg.naturalWidth : 0,
          thumbOpacity: thumbImg ? getComputedStyle(thumbImg).opacity : '0',
          thumbRectW: thumbImg ? thumbImg.getBoundingClientRect().width : 0,
          textCardOk: Boolean(textCard && textCard.naturalWidth > 0 && textCard.getBoundingClientRect().width <= 20),
          avW: avImg ? avImg.naturalWidth : 0,
          avOpacity: avImg ? getComputedStyle(avImg).opacity : '0',
        };
      });
      assert.ok(thumbState.thumbW > 0, 'thumb image naturalWidth > 0');
      assert.equal(thumbState.thumbOpacity, '1');
      assert.ok(thumbState.thumbRectW >= 50, 'thumb bounding box >= 50px');
      assert.ok(thumbState.textCardOk, 'pure-text mini post card renders crisp circular avatar');
      assert.ok(thumbState.avW > 0, 'creator avatar naturalWidth > 0');
      assert.equal(thumbState.avOpacity, '1');
      await page.click('#xb-tbody .xb-peek');
      await page.waitForSelector('#xp-inspector[open]');
      await page.waitForSelector('#xp-insp-av img.is-loaded');
      const inspAvW = await page.evaluate(() => document.querySelector('#xp-insp-av img.is-loaded')?.naturalWidth || 0);
      assert.ok(inspAvW > 0, 'inspector avatar naturalWidth > 0');
      await page.click('#xp-insp-close');
    }
    await page.click('.xb-legend [data-type="video"]');
    assert.equal(await page.getAttribute('[data-media-filter="video"]','aria-pressed'), 'true');
    await page.click('#xb-clear');
    if (phone) await page.click('#xb-mix-toggle');
    if (width > 1100) {
      await page.click('[data-sort="views"]');
      assert.equal(await page.getAttribute('th[aria-sort]', 'aria-sort'),'descending');
      await page.click('[data-sort="views"]');
      assert.equal(await page.getAttribute('th[aria-sort]', 'aria-sort'),'ascending');
      await page.click('#xb-clear');
    }
    await page.fill('#xb-search', first.title);
    assert.equal(await page.textContent('#xb-tab-rising span'), '1');
    await page.click('#xb-tbody .xp-save');
    await page.locator('#xb-tab-speed').press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getAttribute('#xb-tab-rising', 'aria-selected'), 'true');
    assert.equal(await page.inputValue('#xb-search'), first.title);
    assert.equal(await page.getAttribute('#xb-tbody .xp-save', 'aria-pressed'), 'true');
    live = false;
    await refresh();
    assert.match(await page.innerText('#xb-board-stamp'), /上次同步|Cached/);
    assert.equal(await page.innerText('#xb-tbody .xb-post-link'), first.title);
    await page.click('[data-library-open]');
    await page.fill('.xp-entry textarea', note);
    await page.keyboard.press('Escape');
    await page.goto(home + 'tools/');
    await page.fill('#tools-dir-search', 'XPilot');
    assert.equal(await page.innerText('#tools-dir-count'), '2');
    await page.click('.td-card.is-featured .xp-save');
    await page.click('[data-library-open]');
    await page.fill('.xp-find input', note);
    assert.equal(await page.inputValue('.xp-entry textarea'), note);
    await page.click('.xp-entry button');
    await page.click('.xp-undo button');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('.xp-export')]);
    const text = fs.readFileSync(await file.path(), 'utf8');
    assert.ok(text.includes(note) && text.includes(first.url) && text.includes('chromewebstore.google.com'));
    await checkWidth();
    await page.keyboard.press('Escape');
    if (width < 1061) {
      await page.click('#menu');
      assert.ok(await page.locator('#nav a:focus').count());
      await page.keyboard.press('Escape');
      assert.ok(await page.locator('#menu:focus').count());
    }
    const handle = page.locator('#xv-handle');
    assert.equal(checks,0);
    await handle.fill('invalid handle');
    await handle.press('Enter');
    assert.equal(checks,0);
    await handle.fill('https://x.com/Example_1?s=private');
    await handle.press('Enter');
    await page.waitForFunction(() => /上限|频繁|稍后|limit|later/i.test(document.getElementById('xv-info').textContent));
    await handle.press('Enter');
    await page.waitForSelector('#xv-result');
    assert.equal(await page.getAttribute('#xv-profile','href'), 'https://x.com/example_1');
    assert.equal(checks,2);
    await checkWidth();
    await page.goto(home + 'pricing/');
    assert.equal(await page.locator('.tier-btn').count(),3);
    assert.equal(await page.innerText('.site-saved [data-library-count]'), '2');
    await checkWidth();
    await page.evaluate(() => window.XPilotAuth.ready);
    const monthLink = page.locator('.tier-btn[data-plan="month"]');
    const guestUrl = await monthLink.getAttribute('href');
    await page.evaluate(() => window.XPilotAuth.setUser({email:'fixture@example.invalid'},
      {usable:true,plans:['month'],fold:8,percentOff:20,maxUses:0}));
    assert.equal(await monthLink.evaluate(link => link.href), home + 'pricing/#pricing');
    assert.equal(await page.locator('.cost-disc-wrap').count(), 1);
    await checkWidth();
    await page.evaluate(() => window.XPilotAuth.setUser(null));
    assert.equal(await monthLink.getAttribute('href'), guestUrl);
    assert.equal(await page.locator('.cost-disc-wrap').count(), 0);
    assert.equal(await page.textContent('#xpilot-discount-banner'), '');
    assert.deepEqual(errors,[]);
    console.log('PASS',lang,width,'rankings, filters, bookmarks, export, tools and pricing');
  } finally {
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--disable-extensions']});
  try {
    for (const [lang, width] of [['zh',1440],['en',1024],['zh',390],['en',320]]) {
      await exercise(browser, lang, width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
