'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { publicFiles } = require('../scripts/package-site');
const { createHandler, demoSession } = require('../scripts/preview-tour');

const handle = createHandler();
function serve(url, method = 'GET', host = '127.0.0.1:8142') {
  const headers = {};
  const response = {
    headers,
    setHeader(key, value) { headers[key] = value; },
    writeHead(status, values) { this.status = status; Object.assign(headers, values); return this; },
    end(data) { this.body = data?.toString() || ''; },
  };
  handle({url, method, headers:{host}}, response);
  return response;
}

test('Tour serves only public files and the exact local guide, without a proxy or writes', () => {
  assert.equal(serve('/', 'GET', 'xpilot.one').status, 403);
  assert.equal(serve('/admin/', 'POST').status, 403);
  assert.equal(serve('/admin?role=guest').headers.Location, '/admin/?role=guest');
  assert.equal(serve('/account/', 'HEAD').body, '');
  for (const url of ['//example.test/', '/.git/config', '/package.json', '/scripts/preview-tour.js',
    '/tests/preview-tour.test.js', '/tour/other.html', '/%2e%2e/reports/index.html', '/api/checkout']) {
    assert.equal(serve(url).status, 404, url);
  }
  const guide = path.resolve(__dirname, '../../reports/XPilot-Flight/全站导览.html');
  const tour = serve('/tour/');
  if (fs.existsSync(guide)) {
    assert.equal(tour.status, 200);
    assert.equal(tour.body, fs.readFileSync(guide, 'utf8'));
  } else {
    assert.equal(tour.status, 200);
    assert.equal(tour.body, require('../scripts/render-guide').linkIndex());
  }
});

test('Local-only hooks run before site scripts and never enter the public package', () => {
  const files = publicFiles();
  assert.ok(!files.some(name => /^(?:scripts|tests|tour)\//.test(name)));
  for (const file of files.filter(name => name.endsWith('.html'))) {
    const source = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
    assert.ok(!source.includes('xp_tour_role'), file);
    const {body, headers, status} = serve('/' + file);
    assert.equal(status, 200, file);
    assert.match(headers['Content-Security-Policy'], /connect-src 'self';/);
    assert.match(headers['Content-Security-Policy'], /form-action 'none';/);
    assert.ok(body.indexOf('<script>(function installDemo') === body.indexOf('<script') && body.includes('xp_tour_role'), file);
    assert.ok(!body.includes('href="https://pancake.waffo.ai/'), file);
  }
  const snapshot = serve('/data/boards.json').body;
  assert.ok(!snapshot.includes('https://pbs.twimg.com/'));
  assert.ok(JSON.parse(snapshot).lists.creators.length > 0);
  assert.ok(serve('/studio-connect.js').body.includes('window.XPilotConnect.request = async'));
});

test('The injected demo runs only on loopback and forwards only local reads', async () => {
  const source = serve('/account/').body.match(/<script>([\s\S]*?)<\/script>/)[1];
  const reads = [];
  const fetch = async url => { reads.push(url); return new Response('local'); };
  const window = {fetch};
  const document = {addEventListener() {}, getElementById() { return null; }};
  const context = {window, document, URL, Response, location:new URL('https://xpilot.one/account/')};
  vm.runInNewContext(source, context);
  assert.equal(window.fetch, fetch);
  context.location = new URL('http://127.0.0.1:8142/account/?role=free');
  vm.runInNewContext(source, context);
  const response = await window.fetch('https://api.xpilot.one/auth/me');
  assert.equal((await response.json()).data.user.email, 'free@example.test');
  for (const url of ['/account/', 'https://api.xpilot.one/auth/email/start', 'https://api.xpilot.one/checkout/create']) {
    assert.equal((await window.fetch(url, {method:'POST'})).status, 503);
  }
  assert.equal((await window.fetch('https://example.test/')).status, 503);
  assert.equal(window.open('https://example.test/'), null);
  await window.fetch('/data/boards.json');
  assert.deepEqual(reads, ['/data/boards.json']);
});

function api(demo, path, body) {
  const options = body ? {method:'POST', body:JSON.stringify(body)} : {};
  return demo.request(new URL(path, 'https://api.xpilot.one'), options);
}
async function data(demo, path, body) {
  const response = api(demo, path, body);
  assert.equal(response.status, 200, path);
  return (await response.json()).data;
}

test('Guest, Free and Pro have distinct access and cannot issue licenses or read admin stats', async () => {
  for (const role of ['guest', 'free', 'pro']) {
    const demo = demoSession(role);
    const {user} = await data(demo, '/auth/me');
    assert.equal(user?.isAdmin ?? null, role === 'guest' ? null : false);
    assert.equal(api(demo, '/admin/stats').status, 403);
    assert.equal(api(demo, '/admin', {verb:'issue'}).status, 403);
    if (role === 'guest') {
      assert.equal(api(demo, '/account/orders').status, 403);
      continue;
    }
    const {summary, orders} = await data(demo, '/account/orders');
    assert.equal(summary.isPro, role === 'pro');
    assert.equal(orders.length, role === 'pro' ? 2 : 0);
    if (role === 'pro') {
      await data(demo, '/account/release-device', {deviceId:orders[0].devices[0].id});
      assert.equal((await data(demo, '/account/orders')).summary.deviceCount, 1);
      assert.equal((await data(demoSession(role), '/account/orders')).summary.deviceCount, 2);
    }
  }
});

test('Demo sign-in ignores credentials, admin actions are ephemeral and never deliver mail', async () => {
  const demo = demoSession('guest');
  const {user} = await data(demo, '/auth/password/login', {email:'visitor@example.test', password:'dummy'});
  assert.equal(user.email, 'admin@example.test');
  assert.equal(user.isAdmin, true);
  for (const path of ['/auth/email/start', '/checkout/create', '/checkout/guest', '/unknown']) {
    assert.equal(api(demo, path, {}).status, 403);
  }
  const issued = await data(demo, '/admin', {verb:'issue', orderId:'test', plan:'year', email:user.email, sendEmail:true});
  assert.equal(issued.delivered, false);
  assert.match(issued.code, /^DEMO-ONLY-/);
  const emails = [user.email];
  const batch = await data(demo, '/admin/discounts/batch', {emails, percentOff:30, sendEmail:true});
  assert.equal(batch.emailsSent, 0);
  const stats = await data(demo, '/admin/stats?days=7');
  assert.equal(stats.series.length, 7);
  assert.equal(stats.recentOrders[0].orderId, 'test');
  assert.equal(stats.discounts[0].fold, 7);
  assert.equal((await data(demo, '/admin/discounts/revoke', {emails})).revokedCount, 1);
  assert.deepEqual((await data(demo, '/admin/stats')).discounts, []);
  await data(demo, '/auth/logout', {});
  assert.equal(demo.role(), 'guest');
  assert.equal(api(demo, '/admin/stats').status, 403);
});
