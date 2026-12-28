'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function render(view, { lang, user = null, data, search = '', hash = '' }) {
  const requests = [], scrolled = [];
  const root = { dataset:{}, querySelector:id => hash && id === hash ? {scrollIntoView:() => scrolled.push(id)} : null, querySelectorAll:() => [] };
  const document = {
    documentElement:{ lang }, getElementById:id => id === view + '-root' ? root : null,
    addEventListener(){}, querySelectorAll:() => [],
  };
  const XPilotAuth = {
    ready: Promise.resolve({ user }),
    async api(url) { requests.push(url); return data; },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', view + '.js'), 'utf8'),
    { document, window:{ XPilotAuth }, location:{ search, hash }, URLSearchParams, clearInterval });
  await new Promise(resolve => setImmediate(resolve));
  return { html:root.innerHTML, requests, scrolled };
}

test('Account pass shows a single illustration, localized tabs and real quota values', async () => {
  for (const lang of ['zh-CN', 'en']) {
    const guest = await render('account', { lang });
    assert.deepEqual(guest.requests, []);
    assert.match(guest.html, /id="acc-auth-form"/);
    assert.equal(guest.html.match(/pilot-cat.webp/g).length, 1);
    const session = { lang, user:{email:'member@example.test'}, data:{ summary:{
      isPro:true, activePlan:'month', status:'active', usedToday:24, photosMonth:3, deviceCount:2,
    } } };
    const profile = await render('account', session);
    assert.deepEqual(profile.requests, ['/account/orders']);
    assert.equal(profile.html.match(/pilot-cat.webp/g).length, 1);
    assert.equal(profile.html.match(/class="acc-quota-box"/g).length, 3);
    assert.match(profile.html, /24 <small>\/ 100/);
    assert.match(profile.html, /width:15%/);
    assert.doesNotMatch(profile.html, /href="\/admin\//);
    for (const tab of ['orders','devices','password']) {
      const pane = await render('account', { ...session, search:'?tab=' + tab });
      assert.ok(pane.html.includes('data-tab="' + tab + '" aria-current="page"'));
      assert.doesNotMatch(pane.html, /pilot-cat.webp/);
    }
  }
});

test('The admin gate hides shortcuts and financial content until access is confirmed', async () => {
  for (const lang of ['zh-CN', 'en']) {
    const user = { email:'operator@example.test', isAdmin:false };
    for (const visitor of [null,user]) {
      const gate = await render('admin',{lang,user:visitor});
      assert.deepEqual(gate.requests, []);
      assert.match(gate.html, /class="adm-gate"/);
      assert.doesNotMatch(gate.html, /adm-shortcuts|adm-kpi-val|adm-disc-emails/);
    }
    const data = { summary:{todayPv:5,todayUv:2,totalPv:12,totalUv:10,totalUsers:1,totalPaidUsers:0},
      recentUsers:[], recentOrders:[], series:[] };
    const panel = await render('admin', { lang, user:{...user,isAdmin:true}, data });
    assert.deepEqual(panel.requests,['/admin/stats?days=30']);
    assert.equal(panel.html.match(/class="adm-kpi-val"/g).length,4);
    for (const target of ['discounts','issue','orders','accounts']) {
      assert.ok(panel.html.includes('href="#' + target + '"'));
      assert.ok(panel.html.includes('id="' + target + '"'));
      const hash = '#' + target;
      const linked = await render('admin', {lang, user:{...user,isAdmin:true}, data, hash});
      assert.deepEqual(linked.scrolled, [hash]);
    }
  }
});

test('Quarterly savings follow the monthly price in each currency', async () => {
  for (const [lang, monthly, quarter] of [['zh-CN',2990,8450],['en',449,1249]]) {
    const user = {email:'free@example.test'};
    const data = {summary:{isPro:false},orders:[]};
    const {html} = await render('account', {lang,user,data});
    const saved = Math.round(100*(1-quarter/(3*monthly)));
    assert.ok(html.includes((lang==='en'?'3 months · Save ':'3 个自然月 · 省 ') + saved + '%'));
  }
});
