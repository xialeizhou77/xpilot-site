'use strict';

// Fresh, offline Chrome contexts. Only local static assets and the explicit
// in-memory API below are available. No live credentials, payments or email.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const site = 'https://xpilot.one';
const api = 'https://api.xpilot.one';
const screenshots = process.env.XPILOT_SCREENSHOTS;
const member = 'luna@example.test';
const operator = 'admin@example.test';
const password = 'demo-password';
const orderId = 'DEMO-20261226-000143';
const day = 86400000;
const now = Date.UTC(2026, 11, 26, 8);
const date = offset => new Date(now + offset * day).toISOString().slice(0, 10);

function membership(state) {
  if (!state.user.isAdmin) return { summary:{ isPro:false }, orders:[] };
  const seats = 3;
  const expires = now + 271 * day;
  const devices = state.devices;
  const deviceCount = devices.length;
  return {
    summary:{ isPro:true, activePlan:'year', status:'active', expires, deviceCount, seats,
      usedToday:47, limitText:100, photosMonth:12, limitImages:20 },
    orders:[
      { licenseId:41, orderId, plan:'year', status:'active', currency:'CNY', amountCents:29900, expires, devices, deviceCount, seats },
      { licenseId:29, orderId:'DEMO-20260811-000068', plan:'month', status:'expired', currency:'USD',
        amountCents:449, expires:now - 105 * day, devices:[], deviceCount:0, seats },
    ],
  };
}

function dashboard(days, revision) {
  const series = Array.from({length:days}, (_,i) => {
    const n = 90 - days + i;
    const uv = Math.round(115 + n * 2.2 + 42 * Math.sin(n) + 29 * Math.cos(n * 1.9));
    const pv = uv * 2 + n % 8 * 13 + revision;
    const newUsers = Math.round(uv / 10) + n % 5;
    const newPaidUsers = n % 5 + n % 3;
    const revenueCnyCents = newPaidUsers * 2990 + (n % 4 === 1 ? 8450 : 0);
    return {day:date(i + 1 - days), pv, uv, newUsers, newPaidUsers, revenueCnyCents};
  });
  const latest = series.at(-1);
  return {
    today:date(0), days, series, usdToCnyRate:7.2,
    summary:{ todayPv:latest.pv, todayUv:latest.uv, totalPv:105688, totalUv:43162,
      todayUsers:latest.newUsers, totalUsers:5280, todayPaidUsers:latest.newPaidUsers,
      totalPaidUsers:426, conversionRate:8.07, paidOrdersCount:581,
      totalRevenueCnyCents:3264100, todayRevenueCnyCents:latest.revenueCnyCents,
      revenueByCurrency:{ CNY:2616100, USD:90000 } },
    purchasesByChannel:[{channel:'github', buyers:6, firstBuyers:5, paid:7, cnyOrders:6,
      usdOrders:1, CNY:17940, USD:449, pendingAmount:0, refunded:1}],
    recentOrders:[{orderId, email:operator, createdAt:now - day, plan:'year', amountCents:29900,
      currency:'CNY', status:'paid', source:'waffo', channel:'github', medium:'referral', landing:'/extension/'}],
    recentUsers:[operator, member].map((email,i) => ({
      email, created:now - (i + 4) * day, lastLogin:now - i * day, provider:'email', paidCount:i ? 0 : 1,
    })),
    discounts:[],
  };
}

function mockApi(state, req, url) {
  const body = req.postDataJSON();
  switch (req.method() + ' ' + url.pathname) {
    case 'GET /auth/me': return { user:state.user };
    case 'POST /auth/password/login':
      assert.ok([member, operator].includes(body.email));
      assert.equal(body.password, password);
      state.user = { email:body.email, isAdmin:body.email === operator, hasPassword:true };
      return { user:state.user };
    case 'POST /auth/logout':
      state.user = null;
      return {};
    case 'GET /account/orders':
      assert.ok(state.user);
      return membership(state);
    case 'POST /account/release-device':
      assert.deepEqual(body, {licenseId:41, deviceId:101});
      state.devices = state.devices.filter(d => d.id !== body.deviceId);
      return {};
    case 'POST /auth/password/change':
      assert.deepEqual(body, {currentPassword:password, newPassword:'new-demo-password'});
      state.changes++;
      return {};
    case 'GET /admin/stats': {
      assert.ok(state.user?.isAdmin);
      const days = Number(url.searchParams.get('days'));
      assert.ok([7,14,30,90].includes(days));
      state.ranges.push(days);
      if (state.denied) return null;
      return dashboard(days, state.ranges.length);
    }
    default: throw new Error('Unexpected API request: ' + req.method() + ' ' + url.pathname);
  }
}

async function exercise(browser, lang, width) {
  const phone = width < 600;
  const ctx = await browser.newContext({
    viewport:{width, height:phone ? 844 : 960}, locale:lang === 'zh' ? 'zh-CN' : 'en-US',
    timezoneId:'Asia/Shanghai', reducedMotion:'reduce', isMobile:phone, hasTouch:phone,
    offline:true, serviceWorkers:'block',
  });
  const errors = [];
  const state = {user:null, changes:0, ranges:[], devices:[
    {id:101, created:now - 48 * day}, {id:102, created:now - 7 * day},
  ]};
  const headers = {
    'Access-Control-Allow-Origin':site, 'Access-Control-Allow-Credentials':'true',
    'Access-Control-Allow-Headers':'Content-Type', 'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
  };
  try {
    await ctx.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === api) {
        if (req.method() === 'OPTIONS') return route.fulfill({status:204,headers});
        try {
          const data = mockApi(state, req, url);
          if (data === null) return route.fulfill({status:403,headers,json:{ok:false,code:'unauthorized'}});
          return route.fulfill({headers,json:{ok:true,data}});
        } catch (error) {
          errors.push(error.message);
          return route.abort();
        }
      }
      if (url.origin !== site || req.method() !== 'GET') return route.abort();
      const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    const visit = name => page.goto(site + '/' + name + '/?lang=' + lang);
    const click = selector => page.locator(selector).click();
    const visible = selector => page.locator(selector).first().waitFor({state:'visible'});
    const inspect = async (view, capture = false) => {
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => [
        document.documentElement, document.body, ...document.querySelectorAll('.bar,main,#account-root,#admin-root'),
      ].filter(el => el.scrollWidth > el.clientWidth + 2).map(el => [el.id || el.tagName, el.clientWidth, el.scrollWidth]));
      assert.deepEqual(wide, [], [view,lang,width,'horizontal overflow'].join(' '));
      assert.deepEqual(errors, []);
      if (capture && screenshots) {
        await page.evaluate(() => window.scrollTo(0,0));
        await page.screenshot({path:path.join(screenshots, view + '-' + lang + '-' + width + '.png'),
          fullPage:true, animations:'disabled'});
        await page.screenshot({path:path.join(screenshots, view + '-' + lang + '-' + width + '-viewport.png'),
          animations:'disabled'});
      }
    };
    const switchLanguage = async selector => {
      const before = await page.innerText(selector);
      for (const next of [lang === 'zh' ? 'en' : 'zh', lang]) {
        await click('label[for="lang-' + next + '"]');
        assert.equal((await page.getAttribute('html','lang')).slice(0,2), next);
        assert.equal((await page.innerText(selector)) === before, next === lang);
      }
    };
    const signIn = async email => {
      await page.fill('#acc-email', email);
      await page.fill('#acc-password', password);
      await click('#acc-auth-form [type=submit]');
      await visible('[data-tab=overview]');
      assert.ok((await page.innerText('#account-root')).includes(email));
    };

    const checkHeader = async () => {
      if (await page.isVisible('#menu')) {
        await click('#menu');
        await visible('#nav.open');
        await page.keyboard.press('Escape');
        assert.equal(await page.getAttribute('#menu','aria-expanded'), 'false');
      }
      const theme = await page.evaluate(() => [
        getComputedStyle(document.body).backgroundColor,
        getComputedStyle(document.querySelector('.brand .n-mark')).color,
        getComputedStyle(document.querySelector('#site-header')).backgroundColor
      ]);
      assert.deepEqual(theme, ['rgb(244, 247, 252)', 'rgb(19, 88, 242)', 'rgba(255, 255, 255, 0.86)']);
    };
    await visit('admin');
    await visible('#admin-root[data-view=login]');
    await inspect('admin-login');
    await visit('account');
    await visible('#acc-auth-form');
    await inspect('account-login', true);
    await switchLanguage('#acc-auth-form [type=submit]');
    await click('[data-auth-mode=register]');
    await visible('#acc-code');
    await inspect('registration');
    await click('[data-auth-mode=login]');
    await signIn(member);
    assert.equal(await page.locator('.acc-buy').count(), 3);
    await inspect('account-free', true);
    await checkHeader();
    if (width === 1440) {
      for (const size of [1181,1061,1001,768,375]) {
        await page.setViewportSize({width:size, height:900});
        await inspect('header-' + size);
      }
      await page.setViewportSize({width,height:960});
    }
    await click('[data-tab=orders]');
    await visible('#account-root .acc-empty');
    await visit('admin');
    await visible('#admin-root[data-view=forbidden]');
    assert.deepEqual(state.ranges, []);
    await inspect('admin-forbidden');

    await visit('account');
    await click('#acc-logout');
    await visible('#acc-email');
    assert.equal(state.user, null);
    await signIn(operator);
    await visible('.acc-hero.is-pro');
    assert.match(await page.innerText('#account-root'), /47\s*\/\s*100/);
    await inspect('account', true);
    await click('[data-tab=orders]');
    assert.equal(await page.locator('#account-root tbody tr').count(), 2);
    assert.ok((await page.innerText('#account-root')).includes(orderId));
    await inspect('orders');
    await click('[data-tab=devices]');
    const devices = page.locator('.acc-release');
    assert.equal(await devices.count(), 2);
    await inspect('devices');
    await devices.first().click();
    await visible('.acc-msg.is-ok');
    assert.equal(await devices.count(), 1);
    assert.equal(state.devices[0].id, 102);
    await click('[data-tab=password]');
    await inspect('password');
    await page.fill('#acc-cur-pwd',password);
    await page.fill('#acc-new-pwd','new-demo-password');
    await page.fill('#acc-new-pwd2','mismatch');
    await click('#acc-pwd-form [type=submit]');
    await visible('.acc-msg.is-bad');
    assert.equal(state.changes, 0);
    await page.fill('#acc-new-pwd2','new-demo-password');
    await click('#acc-pwd-form [type=submit]');
    await visible('.acc-msg.is-ok');
    assert.equal(state.changes, 1);

    await click('#account-root a[href^="/admin/"]');
    await visible('#admin-root[data-view=dashboard]');
    assert.deepEqual(state.ranges, [30]);
    assert.equal(await page.locator('[data-chart-card] svg').count(), 4);
    assert.equal(await page.locator('.adm-hit').count(), 120);
    assert.ok((await page.innerText('#admin-root')).includes(orderId));
    await inspect('admin', true);
    await checkHeader();
    await page.fill('#adm-issue-email',member);
    await switchLanguage('#admin-root h1');
    assert.equal(await page.inputValue('#adm-issue-email'), member);
    assert.deepEqual(state.ranges, [30]);
    await click('[data-days="7"]');
    await visible('[data-days="7"].is-active');
    assert.equal(await page.locator('.adm-hit').count(), 28);
    const chart = page.locator('[data-chart-card]').first();
    await chart.locator('.adm-hit').nth(3).hover();
    assert.ok((await chart.locator('[data-tip]').innerText()).includes(date(-3)));
    const slider = chart.locator('.adm-svg');
    await slider.press('ArrowLeft');
    assert.equal(await slider.getAttribute('aria-valuenow'), '3');
    assert.ok((await slider.getAttribute('aria-valuetext')).includes(date(-4)));
    await slider.press('End');
    assert.equal(await slider.getAttribute('aria-valuenow'), '7');
    if (phone) {
      await chart.locator('.adm-hit').nth(1).tap();
      assert.ok((await chart.locator('[data-tip]').innerText()).includes(date(-5)));
    }
    const pv = page.locator('.adm-kpi-val').first();
    const prior = await pv.innerText();
    await click('#adm-refresh');
    await page.waitForFunction(text => document.querySelector('.adm-kpi-val')?.innerText !== text, prior);
    assert.deepEqual(state.ranges, [30,7,7]);
    await inspect('refreshed');
    state.denied = true;
    await click('#adm-refresh');
    await visible('#admin-root[data-view=forbidden]');
    assert.equal(await page.locator('[data-chart-card]').count(), 0);
    assert.ok(!(await page.innerText('#admin-root')).includes(orderId));
    await inspect('access-revoked');

    // Check the gate's exact next URL and in-place language across sign-in.
    state.user = null;
    state.denied = false;
    await visit('admin');
    await click('.adm-gate a');
    await visible('#acc-auth-form');
    assert.equal(new URL(page.url()).searchParams.get('next'), '/admin/');
    const chosen = lang === 'zh' ? 'en' : 'zh';
    await click('label[for="lang-' + chosen + '"]');
    await page.fill('#acc-email', operator);
    await page.fill('#acc-password', password);
    await click('#acc-auth-form [type=submit]');
    await visible('#admin-root[data-view=dashboard]');
    assert.equal(new URL(page.url()).searchParams.get('lang'), chosen);
    assert.equal((await page.getAttribute('html','lang')).slice(0,2), chosen);
    await inspect('admin-return');
    console.log('PASS',lang,width,'membership, orders, devices, password, admin access, charts, refresh and language');
  } finally { await ctx.close(); }
}

(async () => {
  if (screenshots) fs.mkdirSync(screenshots, {recursive:true});
  const browser = await chromium.launch({channel:'chrome',args:['--disable-extensions']});
  try {
    for (const [lang,width] of [['zh',1440],['zh',390],['en',1024],['en',320]]) {
      await exercise(browser,lang,width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
