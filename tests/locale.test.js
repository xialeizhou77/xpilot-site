'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROUTES } = require('../scripts/build-seo');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const locale = read('locale.js');
const app = new vm.Script(read('app.js'), { filename: 'app.js' });
const manual = 'xpilot_site_lang_manual';

// Run the real routing script against the alternate URLs emitted by the generator.
function visit(url, options = {}) {
  const location = new URL(url, 'https://xpilot.one');
  const file = location.pathname.slice(1) + (location.pathname.endsWith('/') ? 'index.html' : '');
  const html = read(file);
  const result = { redirect: null };
  location.replace = dest => { result.redirect = dest; };
  const store = options.store || new Map();
  const localStorage = {
    getItem(key) { if (options.blocked) throw Error('blocked'); return store.get(key); },
    setItem(key, value) { if (options.blocked) throw Error('blocked'); store.set(key, value); },
  };
  const control = attrs => ({...attrs, addEventListener(type, listener) { this[type] = listener; }});
  const links = [...html.matchAll(/<a class="lang-link[^"]*" href="([^"]+)" hreflang="([^"]+)"/g)]
    .map(([, href, hreflang]) => control({ href: new URL(href, location).href, hreflang }));
  const radios = [...html.matchAll(/name="site-lang" value="(zh|en)"/g)].map(([, value]) => control({ value }));
  const label = { dataset: { zh: '中文', en: 'English' } };
  const account = {};
  const document = {
    addEventListener(type, listener) { this[type] = listener; },
    documentElement: { lang: html.match(/<html lang="([^"]+)"/)[1] },
    getElementById() { return null; },
    querySelector(selector) {
      if (selector.startsWith('meta[name="robots"]')) return html.includes('content="noindex,nofollow"');
      if (selector.startsWith('link[rel="alternate"]')) {
        const hl = selector.match(/hreflang="([^"]+)"/)[1];
        const href = html.split('<link rel="alternate" hreflang="' + hl + '" href="')[1]?.split('"')[0];
        return href && { href };
      }
      if (selector.startsWith('#lang-')) return radios.find(r => r.value === selector.slice(6));
      return this.querySelectorAll(selector)[0];
    },
    querySelectorAll(selector) {
      return { 'a.lang-link': links, '[name="site-lang"]': radios,
        '[data-en][data-zh]': [label], 'a[href="/account/"]': [account] }[selector] || [];
    },
  };
  const context = vm.createContext({
    URL, URLSearchParams, document, location, localStorage,
    history: { replaceState(state, title, value) { location.href = value; } },
    navigator: { userAgent: 'Chrome', ...options.navigator },
    Intl: { DateTimeFormat: () => ({resolvedOptions: () => ({locale: options.system})}) },
    window: { addEventListener() {} },
  });
  if (html.includes('<script>' + locale + '</script>') || html.includes('src="/locale.js?')) {
    vm.runInContext(locale, context);
  }
  if (!result.redirect) app.runInContext(context);
  function follow(path) {
    const anchor = new URL(path, location);
    anchor.setAttribute = (name, value) => { anchor.href = new URL(value, location).href; };
    document.click?.({target: {closest: () => anchor}});
    return anchor.href;
  }
  return { ...result, store, location, links, radios, label, account, follow, lang: document.documentElement.lang };
}

test('Public URLs stay in the requested edition. Explicit lang preserves parameters and fragments', () => {
  for (const route of ROUTES) {
    const suffix = '?utm_campaign=a%20b&demo=voice#engine';
    const zh = route.basePath + suffix;
    const en = '/en' + zh;
    for (const file of [route.zhOut, route.enOut]) {
      const html = read(file);
      const script = html.indexOf('<script>' + locale + '</script>');
      assert.ok(script > html.indexOf('hreflang="x-default"') && script < html.indexOf('rel="stylesheet"'), file);
    }
    assert.equal(visit(zh, { navigator: { language: 'en-GB' } }).redirect, null);
    assert.equal(visit(zh.replace('?', '?lang=en&')).redirect, en.replace('?', '?lang=en&'));
    assert.equal(visit(en.replace('?', '?lang=zh&')).redirect, zh.replace('?', '?lang=zh&'));
    assert.equal(visit(en, { navigator: { language: 'en-GB' } }).redirect, null);
    assert.equal(visit(en, { navigator: { language: 'zh-CN' } }).redirect, null);
    assert.equal(visit(zh, { navigator: { language: 'zh-CN' } }).redirect, null);
  }
});

test('Browser locale and remembered preferences never override a canonical public URL', () => {
  for (const tag of ['zh', 'zh-CN', 'zh-Hans-SG', 'zh-Hant', 'zh-TW', 'zh-HK', 'ZH_MO']) {
    const page = visit('/', {navigator: {languages: ['ja', tag, 'en'], language: 'en'}});
    assert.equal(page.redirect, null, tag);
    assert.equal(page.store.size, 0);
  }
  assert.equal(visit('/', {navigator: { languages: ['en-US', 'zh-CN'] }}).redirect, null);
  assert.equal(visit('/', {navigator: { language: 'fr' }}).redirect, null);
  assert.equal(visit('/', {system: 'zh-Hant-TW'}).redirect, null);
  assert.equal(visit('/').redirect, null);
  assert.equal(visit('/', {store:new Map([[manual,'en']])}).redirect, null);
  assert.equal(visit('/en/', {store:new Map([[manual,'zh']])}).redirect, null);
  assert.doesNotMatch(locale, /userAgent/);
});

test('Explicit links win for this visit. Manual switches update the preference without losing the current section', () => {
  const store = new Map([[manual,'en']]);
  const page = visit('/pricing/?lang=zh&utm_source=email#faq', {store});
  assert.equal(page.redirect, null);
  assert.equal(store.get(manual), 'en');
  assert.equal(page.account.href, '/account/?lang=zh');
  const switchToEnglish = page.links.find(a => a.hreflang === 'en');
  switchToEnglish.click({});
  assert.equal(switchToEnglish.href, 'https://xpilot.one/en/pricing/?lang=en&utm_source=email#faq');
  const en = visit('/en/?demo=voice#engine', {store});
  en.links[0].click({});
  assert.equal(en.links[0].href, 'https://xpilot.one/?demo=voice#engine');
  assert.equal(store.get(manual), 'zh');
  assert.equal(visit('/pricing/', {store, navigator: {language: 'en-US'}}).redirect, null);
  assert.equal(visit('/en/terms.html?lang=zh-CN', {store}).redirect, '/terms.html?lang=zh-CN');
  assert.equal(visit('/?lang=en', {store}).redirect, '/en/?lang=en');
  assert.equal(visit('/?lang=oops', {store}).redirect, null);
  assert.equal(visit('/', {store: new Map([['xpilot_site_lang','zh']])}).redirect, null);
});

test('A switch still works when local storage is blocked and does not loop back', () => {
  const options = { blocked: true, navigator: {language: 'en-US'} };
  const en = visit('/en/?demo=voice#engine', options);
  en.links[0].click({});
  assert.equal(en.links[0].href, 'https://xpilot.one/?demo=voice&lang=zh#engine');
  const zh = visit(en.links[0].href, options);
  assert.equal(zh.redirect, null);
  assert.equal(zh.follow('/pricing/#plans'), 'https://xpilot.one/pricing/?lang=zh#plans');
  zh.links[0].click({});
  assert.equal(visit(zh.links[0].href, options).redirect, null);
});

test('Search crawlers, offline copies and the bilingual 404 keep their original content', () => {
  for (const userAgent of [
    'Googlebot/2.1',
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GoogleOther)',
    'Google-Extended',
    'Chrome-Lighthouse',
    'Bingbot',
    'Baiduspider',
    'GPTBot',
    'facebookexternalhit',
  ]) {
    assert.equal(visit('/', {navigator: {userAgent, language: 'en'}}).redirect, null, userAgent);
  }
  assert.equal(visit('file:///index.html').redirect, null);
  assert.equal(visit('/404.html').redirect, null);
});

test('Utility pages change language in place before authentication, retaining order and return parameters', () => {
  for (const url of ['/account/', '/admin/', '/success.html']) {
    const html = read(url.endsWith('/') ? url.slice(1)+'index.html' : url.slice(1));
    assert.ok(html.indexOf('/locale.js?') < html.indexOf('/app.js?') && html.indexOf('/app.js?') < html.indexOf('/auth.js?'));
    const page = visit(url + '?lang=en&next=%2Fadmin%2F&plan=year#tab', {navigator:{language:'zh'}});
    assert.equal(page.redirect, null);
    assert.equal(page.label.textContent, 'English');
    assert.equal(page.follow('/pricing/'), 'https://xpilot.one/pricing/?lang=en');
    assert.equal(page.follow('https://example.org/pay'), 'https://example.org/pay');
    assert.equal(page.store.size, 0);
    page.radios.find(el => el.value === 'zh').change();
    assert.equal(page.label.textContent, '中文');
    assert.equal(page.follow('/#faq'), 'https://xpilot.one/?lang=zh#faq');
    assert.equal(page.store.get(manual), 'zh');
    assert.equal(page.location.searchParams.get('next'), '/admin/');
    assert.equal(page.location.searchParams.get('plan'), 'year');
    assert.equal(page.location.searchParams.get('lang'), 'zh');
    assert.equal(page.location.hash, '#tab');
    assert.equal(visit(url, {store:page.store}).lang, 'zh-CN');
    assert.equal(visit(url, {navigator:{languages:['zh-TW', 'en']}}).lang, 'zh-CN');
  }
});
