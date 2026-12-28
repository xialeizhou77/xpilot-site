'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
const destination = 'https://pancake.waffo.ai/session/checkout';
const user = { email: 'signed-in@example.invalid' };

// A small, deterministic browser surface. Run the actual page inline scripts,
// app, auth, and dynamic account button handlers. Never contact the network.
class Element {
  constructor(attrs = {}) {
    this.listeners = {};
    this.nodes = {};
    this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this.innerHTML = '';
    Object.assign(this, attrs);
  }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  dispatchEvent(event) { this.fire(event.type, event); }
  fire(type, attrs) {
    const e = { target: this, preventDefault() { this.defaultPrevented = true; }, ...attrs };
    for (const fn of this.listeners[type] || []) fn(e);
    return e;
  }
  getElementById(id) { return this.nodes[id] || null; }
  querySelector(key) { return this.nodes[key] || null; }
  querySelectorAll(key) { return this.nodes[key] || []; }
  hasAttribute(key) { return this[key] != null; }
  closest(key) { return key === 'a[href]' && this.href ? this : null; }
  append() {}
  close() { this.open = false; }
  showModal() { this.open = true; }
}

function visit(url, options = {}) {
  const location = new URL(url, 'https://xpilot.one');
  const file = options.file || location.pathname.slice(1) + (location.pathname.endsWith('/') ? 'index.html' : '');
  const html = read(file);
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  const accountPage = file === 'account/index.html';
  const publicPage = html.includes('googletagmanager.com');
  const document = new Element({ documentElement: { lang: 'zh-CN' }, body: new Element(), head: new Element(), referrer: options.referrer || '' });
  if (html.includes('noindex,nofollow')) document.nodes['meta[name="robots"][content*="noindex"]'] = {};
  const button = new Element({ dataset: { plan: 'month' }, disabled: false });
  const tier = new Element({ dataset: { plan: 'month' } });
  tier.href = 'https://pancake.waffo.ai/store/test/product/PROD_3JnJV7jCsgu0lqmbT9KGLU?currency=CNY';
  tier.origin = new URL(tier.href).origin;
  const wallet = new Element();
  wallet.nodes['.acc-buy'] = [button];
  if (accountPage) document.nodes['account-root'] = wallet;
  if (html.includes('tier-btn')) document.nodes['.tier-btn[data-plan]'] = [tier];
  const banner = new Element();
  if (file === 'success.html') document.nodes['order-account-banner'] = banner;
  const guest = new Element({ href: tier.href, origin: tier.origin, 'data-guest-checkout': '1' });
  const form = new Element();
  const body = new Element();
  const dialog = new Element({ open: false });
  body.nodes = {
    '.auth-guest a': guest, '.auth-msg': new Element(), '#auth-logout': new Element(),
    '#auth-email': new Element({ value: user.email }), '#auth-password': new Element({ value: 'test-only' }),
    '.auth-submit': new Element(), '#auth-modal-form': form,
  };
  dialog.nodes = { '.auth-body': body, '.auth-close': new Element() };
  document.createElement = tag => tag === 'dialog' ? dialog : new Element();
  const session = options.storage || new Map();
  const tabs = [], requests = [], events = [], polls = [], routes = [];
  const timers = new Set(), listeners = {};
  async function poll() {
    const [fn] = timers;
    if (fn) { timers.delete(fn); await fn(); }
  }
  const context = vm.createContext({
    document, location, URL, URLSearchParams, Event, clearInterval, navigator: options.navigator || {},
    AbortSignal: options.AbortSignal,
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    addEventListener(key, fn) { listeners[key] = fn; },
    history: { replaceState(state, title, value) { location.href = value; } },
    sessionStorage: {
      getItem(key) { return session.get(key); },
      removeItem(key) { session.delete(key); },
      setItem(key, value) { session.set(key, value); },
    },
    open(url) {
      const tab = { document: { body: {} }, location: { href: url }, close() { this.closed = true; } };
      tabs.push(tab);
      return options.popupBlocked ? null : tab;
    },
    async fetch(address, init = {}) {
      let data = {};
      let ok = true;
      const route = new URL(address).pathname;
      if (route === '/auth/me') {
        await options.sessionReady;
        data = { user: options.guest ? null : user };
      }
      if (route === '/auth/password/login') data = { user };
      if (route === '/checkout/receipt') {
        polls.push(init);
        if (options.offline) throw new Error('offline');
        data = { purchase: options.purchase ?? null };
      }
      if (route === '/checkout/create' || route === '/checkout/guest') {
        routes.push([route, init.credentials]);
        requests.push(JSON.parse(init.body));
        if (options.stall) {
          return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
        }
        ok = !options.fail;
        data = { checkoutUrl: destination, receiptProof: options.proof };
      }
      return { ok, json: async () => ({ ok, code: ok ? undefined : 'checkout_unavailable', data }) };
    },
  });
  context.window = context;
  vm.runInContext(inline[0], context);
  if (options.beforeRedirect) return;
  if (publicPage) {
    vm.runInContext(inline.find(js => js.includes('gtag(')), context);
    context.gtag = (cmd, name, params) => events.push({ name, ...params });
  }
  vm.runInContext(read('app.js'), context);
  if (html.includes('/auth.js?')) vm.runInContext(read('auth.js'), context);
  if (accountPage) vm.runInContext(read('account.js'), context);
  function click(el, init) { document.fire('click', el.fire('click', init)); }
  return { context, location, poll, polls, routes, listeners, click, account: button, guest, form, tier, banner, dialog, tabs, requests, events,
    names: () => events.map(e => e.name), ready: context.XPilotAuth?.ready };
}

test('Search landings retain the first public URL without queries, fragments or private referrer paths', () => {
  const storage = new Map();
  const landing = '/en/boards/speed/';
  const p = visit(landing + '?q=private#post-123', { storage, referrer: 'https://www.google.com/search?q=private' });
  const first = { source:'google', medium:'organic', landing, campaign:'' };
  assert.deepEqual({ ...p.context.xpCheckoutContext.attribution }, first);
  const pricing = visit('/en/pricing/', { storage });
  assert.deepEqual({ ...pricing.context.xpCheckoutContext.attribution }, first);
  pricing.click(new Element({ href: 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn' }));
  const click = pricing.events.find(event => event.name === 'cws_install_click');
  assert.equal(click.first_landing, landing);
  assert.equal(click.first_medium, 'organic');
  assert.equal(click.first_channel, 'google');
  assert.doesNotMatch(JSON.stringify(click), /private|post-123/);
  assert.ok(!JSON.stringify([...storage]).includes('private'));
  for (const path of ['/extension/', '/tools/x-search-builder/', '/en/tools/x-post-checker/', '/tools/x-payout-calculator/', '/en/tools/x-payout-calculator/']) {
    const result = visit(path, { referrer:'https://www.bing.com/search?q=private' });
    assert.equal(result.context.xpCheckoutContext.attribution.landing, path);
    assert.equal(result.context.xpCheckoutContext.attribution.medium, 'organic');
  }
  assert.equal(visit('/', { referrer:'https://docs.google.com/' }).context.xpCheckoutContext.attribution.medium, 'referral');
  assert.equal(visit('/?utm_source=google&utm_medium=email', { referrer:'https://www.google.com/' })
    .context.xpCheckoutContext.attribution.medium, 'email');
});

test('Public analytics and 404 scrub inputs before scripts, retain campaign and remove private referrer path', () => {
  for (const path of ['/', '/pricing/', '/tools/', '/404.html']) {
    const p = visit(path + '?email=probe%40example.invalid&token=probe&utm_source=reddit&utm_campaign=launch_202612&utm_term=probe&demo=voice#engine',
      { referrer: 'https://www.reddit.com/path/probe?secret=probe' });
    const config = p.context.dataLayer[1];
    assert.equal(config[0], 'config');
    assert.equal(config[2].page_referrer, 'https://www.reddit.com/');
    assert.equal(config[2].page_location, 'https://xpilot.one' + path + '?utm_source=reddit&utm_campaign=launch_202612');
    assert.equal(p.location.hash, '#engine');
    assert.equal(p.location.searchParams.get('demo'), 'voice');
    assert.doesNotMatch(p.location.href, /probe/);
  }
  const missing = visit('/lost/probe@example.invalid?code=probe', { file: '404.html' });
  assert.equal(missing.context.xpAnalyticsPage.page_path, '/404.html');
  assert.doesNotMatch(JSON.stringify(missing.context.dataLayer), /probe/);
});

test('No third-party stats, no untrusted next or recipient claims on sensitive pages', async () => {
  for (const path of ['/account/', '/success.html', '/admin/']) {
    const p = visit(path + '?plan=year&lang=zh&token=probe&email=probe%40example.invalid&next=//example.invalid#token=probe');
    await p.ready;
    assert.equal(p.location.search, '?plan=year&lang=zh');
    assert.equal(p.location.hash, '');
    assert.equal(p.context.gtag, undefined);
    assert.doesNotMatch(p.banner.innerHTML, /example\.invalid|目标发码邮箱/);
    if (path === '/success.html') assert.match(p.banner.innerHTML, /下单时的邮箱/);
  }
  assert.equal(visit('/account/?next=%2Fadmin%2F').location.searchParams.get('next'), '/admin/');
});

test('A slow authenticated session never sends the user to the login prompt; no duplicate checkout or popup', async () => {
  let resolve;
  const sessionReady = new Promise(done => { resolve = done; });
  const p = visit('/pricing/', { sessionReady, popupBlocked: true });
  p.click(p.tier);
  p.click(p.tier);
  assert.equal(p.dialog.open, false);
  assert.equal(p.requests.length, 0);
  resolve();
  await tick();
  assert.deepEqual(p.names(), ['checkout_intent', 'begin_checkout']);
  assert.equal(p.requests.length, 1);
  assert.equal(p.tabs.length, 1);
  assert.equal(p.location.href, destination);
  assert.equal(p.events[0].flow, 'signed_in');
  assert.doesNotMatch(JSON.stringify(p.events), /example.invalid|checkoutUrl|link_url/);
});

test('Sign-out waits for confirmation, shares a pending request and handles an already expired session', async () => {
  const p = visit('/account/');
  await tick();
  const auth = p.context.XPilotAuth;
  const discount = {usable: true};
  auth.setUser(user, discount);
  let count = 0, notifications = 0, code = 'unavailable';
  p.context.document.addEventListener('xpilot:signout', () => notifications++);
  p.context.fetch = async (url, init) => {
    count++;
    assert.equal(new URL(url).pathname, '/auth/logout');
    assert.equal(init.credentials, 'include');
    return {ok:false, json:async () => ({ok:false, code})};
  };
  const pending = auth.signOut();
  assert.equal(auth.signOut(), pending);
  await assert.rejects(pending, {code:'unavailable'});
  assert.equal(count, 1);
  assert.equal(notifications, 0);
  assert.equal(auth.getDiscount(), discount);
  code = 'unauthorized';
  await auth.signOut();
  assert.equal(count, 2);
  assert.equal(notifications, 1);
  assert.equal(auth.getDiscount(), null);
});

test('Real account buttons deduplicate and carry first known attribution without GA, free text, IDs or referrer URLs', async () => {
  const storage = new Map();
  visit('/tools/?utm_source=reddit&utm_medium=organic_social&utm_campaign=launch_202612&utm_content=demo24&q=probe', { storage });
  visit('/pricing/?utm_source=github', { storage });
  const p = visit('/account/', { storage });
  await tick();
  p.click(p.account);
  p.click(p.account);
  assert.equal(p.account.disabled, true);
  await tick();
  assert.equal(p.account.disabled, false);
  assert.equal(p.requests.length, 1);
  assert.equal(p.requests[0].entry, 'account');
  assert.deepEqual(p.requests[0].attribution, { source: 'reddit', medium: 'social', campaign: 'launch_202612', landing: '/tools/' });
  assert.doesNotMatch(JSON.stringify(p.requests), /probe|demo24|client_id|example.invalid/);
  assert.deepEqual(p.names(), []);
});

test('Canceled sign-in, guest, direct links and login continuation emit separate events exactly once', async () => {
  const p = visit('/pricing/', { guest: true });
  await p.ready;
  p.click(p.tier);
  p.dialog.fire('cancel');
  assert.deepEqual(p.names(), ['checkout_intent', 'checkout_cancel']);
  p.click(p.tier);
  p.click(p.guest);
  await tick();
  assert.deepEqual(p.routes, [['/checkout/guest', 'omit']]);
  assert.equal(p.events.at(-1).flow, 'guest');
  p.click(p.tier, { metaKey: true });
  assert.equal(p.events.at(-1).flow, 'direct_link');
  assert.equal(p.requests.length, 1);
  p.click(p.tier);
  p.form.fire('submit');
  await tick();
  assert.equal(p.requests.length, 2);
  assert.deepEqual(p.names(), ['checkout_intent', 'checkout_cancel', 'checkout_intent', 'begin_checkout',
    'checkout_intent', 'checkout_click', 'checkout_intent', 'begin_checkout']);
});

test('A failed checkout never counts as a start, closes its popup, and permits retry', async () => {
  const options = { fail: true };
  const p = visit('/pricing/', options);
  await p.ready;
  p.click(p.tier);
  await tick();
  assert.deepEqual(p.names(), ['checkout_intent', 'checkout_error']);
  assert.equal(p.tabs[0].closed, true);
  options.fail = false;
  p.click(p.tier);
  await tick();
  assert.equal(p.requests.length, 2);
  assert.equal(p.tabs[1].location.href, destination);
  assert.deepEqual(p.names().slice(-2), ['checkout_intent', 'begin_checkout']);
});

test('A stalled signed-in checkout times out, closes its blank tab and unlocks the purchase button', async () => {
  const deadlines = [];
  const options = { stall: true, AbortSignal: { timeout(ms) {
    const controller = new AbortController();
    deadlines.push({ms, controller});
    return controller.signal;
  } } };
  const p = visit('/account/', options);
  await tick();
  p.click(p.account);
  assert.equal(p.account.disabled, true);
  assert.equal(deadlines.at(-1).ms, 15000);
  deadlines.at(-1).controller.abort();
  await tick();
  assert.equal(p.tabs[0].closed, true);
  assert.equal(p.account.disabled, false);
  assert.equal(p.dialog.open, true);
  p.dialog.close();
  options.stall = false;
  p.click(p.account);
  await tick();
  assert.equal(p.requests.length, 2);
  assert.equal(p.tabs[1].location.href, destination);
});

test('Store URL variants identify the same item without reporting full URLs or other extension IDs', () => {
  const p = visit('/');
  const id = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
  for (const item of [id, 'xpilot-official/' + id, id + 'x']) {
    p.click(new Element({ href: 'https://chromewebstore.google.com/detail/' + item + '?utm_campaign=home&token=probe' }));
  }
  assert.deepEqual(p.names(), ['cws_install_click', 'cws_install_click']);
  assert.doesNotMatch(JSON.stringify(p.events), /probe|link_url/);
});

test('An automatic locale redirect retains only the recognized source, including Gemini ahead of Google', async () => {
  const storage = new Map();
  visit('/', { storage, referrer: 'https://gemini.google.com/app/private-path', beforeRedirect: true });
  assert.deepEqual([...storage.values()], ['gemini']);
  const p = visit('/en/pricing/', { storage, referrer: 'https://xpilot.one/' });
  await p.ready;
  p.click(p.tier);
  await tick();
  assert.deepEqual(p.requests[0].attribution, { source: 'gemini', medium: 'ai', campaign: '', landing: '/en/pricing/' });
  assert.equal(storage.size, 1);
});

const proof = 'a'.repeat(64);
const purchase = { transaction_id: 'xp_' + 'b'.repeat(32), cents: 1725, currency: 'CNY',
  plan: 'month', channel: 'reddit', entry: 'pricing', email: user.email, orderId: 'privatePaymentID' };

test('Logged-in and guest checkouts only report a verified charge on the public page, once', async () => {
  for (const guest of [true, false]) {
    const options = { guest, proof, offline: true, storage: new Map() };
    const p = visit('/pricing/?utm_source=reddit', options);
    await p.ready;
    p.click(p.tier);
    if (guest) { p.click(p.guest); p.click(p.guest); }
    await tick();
    assert.equal(p.requests.length, 1);
    assert.equal(p.requests[0].attribution.source, 'reddit');
    assert.equal(p.requests[0].requestReceipt, true);
    assert.equal(p.tabs.length, 1);
    assert.equal(p.tabs[0].location.href, destination);
    await p.poll();
    options.offline = false;
    await p.poll();
    assert.deepEqual(p.names(), ['checkout_intent','begin_checkout']);
    assert.equal(p.polls[0].credentials, 'omit');
    assert.deepEqual(JSON.parse(p.polls[0].body), { proof });
    options.purchase = purchase;
    p.listeners.focus();
    await p.poll();
    p.listeners.pageshow();
    await p.poll();
    assert.deepEqual(p.names(), ['checkout_intent','begin_checkout','purchase']);
    const evt = p.events.at(-1);
    assert.equal(evt.transaction_id, purchase.transaction_id);
    assert.equal(evt.value, 17.25);
    assert.equal(evt.currency, 'CNY');
    assert.equal(evt.items[0].quantity, 1);
    assert.equal(evt.items[0].price, evt.value);
    assert.equal(evt.xp_channel, 'reddit');
    assert.equal(options.storage.has('xp_pending_receipts_v1'),false);
    assert.doesNotMatch(JSON.stringify(p.events), /privatePaymentID|example.invalid|aaaaaaaaaa|checkoutUrl|receiptProof/);
  }
});

test('A guest can still pay through the original product link if the session is unavailable', async () => {
  const p = visit('/pricing/', { guest:true, fail:true });
  await p.ready;
  p.click(p.tier);
  p.click(p.guest);
  await tick();
  assert.equal(p.tabs.length, 1);
  assert.equal(p.tabs[0].location.href,p.tier.href);
  assert.deepEqual(p.names(), ['checkout_intent','checkout_click']);
  assert.equal(p.events.at(-1).flow,'guest_fallback');
  assert.equal(p.dialog.open,false);
});

test('No purchase from a return URL, account, disabled tracking, unconfirmed amount or private receipt data', async () => {
  const storage = new Map([['xp_pending_receipts_v1', JSON.stringify([[proof,Date.now()+120000]])]]);
  for (const dest of ['/success.html?plan=month&paid=yes','/account/','/admin/','/404.html']) {
    const p=visit(dest,{storage,purchase});
    await p.ready;
    await p.poll();
    assert.equal(p.polls.length,0);
    assert.equal(p.context.xpWatchCheckout,undefined);
  }
  for (const navigator of [{globalPrivacyControl:true},{doNotTrack:'1'}]) {
    const p=visit('/pricing/',{storage,purchase,navigator});
    await p.ready;
    p.click(p.tier);
    await tick();
    await p.poll();
    assert.equal(p.requests[0].requestReceipt,false);
    assert.equal(p.polls.length,0);
  }
  const options={storage};
  const p=visit('/pricing/',options);
  for(const invalid of [{cents:0},{cents:1.5},{currency:'ZZZ'},{plan:'other'},{transaction_id:'ORD_PRIVATE'}]) {
    options.purchase={...purchase,...invalid};
    await p.poll();
  }
  assert.deepEqual(p.names(),[]);
  options.purchase=purchase;
  const reloaded=visit('/en/pricing/',options);
  await reloaded.poll();
  assert.deepEqual(reloaded.names(),['purchase']);
  assert.equal(storage.has('xp_pending_receipts_v1'),false);
});

test('Backlink directories and board CWS CTA clicks preserve attribution without leaking PII', () => {
  const cases = [
    ['https://link.juejin.cn/article/12345', 'juejin'],
    ['https://www.sideprojectors.com/project/128813', 'sideprojectors'],
    ['https://alternative.me/xpilot', 'alternative_me'],
    ['https://www.alternativeto.net/software/xpilot/', 'alternativeto'],
    ['https://www.saashub.com/xpilot', 'saashub'],
  ];
  for (const [referrer, expectedSource] of cases) {
    const p = visit('/boards/speed/?utm_medium=referral&utm_campaign=backlinks_202612&email=secret@example.invalid', { referrer });
    assert.deepEqual({ ...p.context.xpCheckoutContext.attribution }, {
      source: expectedSource, medium: 'referral', campaign: 'backlinks_202612', landing: '/boards/speed/',
    });
    assert.doesNotMatch(p.location.href, /secret@example\.invalid/);
    p.click(new Element({ href: 'https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn?utm_source=xpilot.one&utm_medium=seo&utm_campaign=board_speed_cta_zh' }));
    const evt = p.events.find(e => e.name === 'cws_install_click');
    assert.equal(evt.utm_campaign, 'board_speed_cta_zh');
    assert.equal(evt.first_channel, expectedSource);
    assert.equal(evt.first_landing, '/boards/speed/');
  }

  // Retired tool redirect stub preserves safe UTMs and strips PII query params
  const stub = read('tools/x-bio-studio/index.html');
  const script = stub.match(/<script>([\s\S]*?)<\/script>/)[1];
  let replaced = '';
  const ctx = vm.createContext({
    URLSearchParams,
    location: {
      search: '?utm_source=v2ex&utm_medium=referral&utm_campaign=backlinks_202612&email=leak@example.invalid&id=20261228',
      replace(u) { replaced = u; },
    },
  });
  vm.runInContext(script, ctx);
  assert.equal(replaced, '/tools/?utm_source=v2ex&utm_medium=referral&utm_campaign=backlinks_202612');
});

test('Discounted tiers use the signed-in checkout for Cmd/Ctrl and middle clicks', async () => {
  for (const [event, attrs] of [['click',{metaKey:true}], ['click',{ctrlKey:true}], ['auxclick',{button:1}]]) {
    const p = visit('/pricing/');
    await p.ready;
    p.context.XPilotAuth.setUser(user, {usable:true, plans:['month'], percentOff:20});
    const action = p.tier.fire(event, attrs);
    assert.equal(action.defaultPrevented,true);
    await tick();
    assert.equal(p.routes[0][0],'/checkout/create');
    assert.equal(p.requests.length,1);
    assert.equal(p.tabs[0].location.href,destination);
  }
});

test('Opening a discounted link through the browser menu never goes straight to guest pricing', async () => {
  const p = visit('/pricing/');
  await p.ready;
  const guestUrl = p.tier.href;
  const auth = p.context.XPilotAuth;
  auth.setUser(user, {usable:true, plans:['year'], percentOff:20});
  assert.equal(p.tier.href, guestUrl);
  auth.setUser(user, {usable:true, plans:['month'], percentOff:20});
  assert.equal(p.tier.href, '/pricing/#pricing');
  auth.setUser(null);
  assert.equal(p.tier.href, guestUrl);
  assert.equal(p.requests.length, 0);
});

test('Local previews and privacy opt-outs skip initializing the analytics queue', async () => {
  for (const [url,navigator] of [['http://127.0.0.1:8141/',{}], ['/',{doNotTrack:'1'}], ['/',{globalPrivacyControl:true}]]) {
    const p = visit(url,{navigator});
    await p.ready;
    assert.equal(p.context.dataLayer,undefined);
  }
});
