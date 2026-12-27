'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { renderSearchBuilderPage } = require('../scripts/pages-search-builder');
const { buildXSearchQuery, preset } = require('../search-builder');

test('search tool examples are present without JavaScript and match the bilingual interactive presets', () => {
  for (const lang of ['zh','en']) {
    const html = renderSearchBuilderPage(lang);
    const prefix = lang === 'zh' ? '/' : '/en/';
    const canonical = 'https://xpilot.one'+prefix+'tools/x-search-builder/';
    assert.ok(html.includes('<link rel="canonical" href="'+canonical+'">'));
    assert.equal(html.match(/<h1>/g).length,1);
    assert.doesNotMatch(html,/googletagmanager|<form\b|href="https:\/\/x\.com\/search\?/);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
    const app = graph.find(n => n['@type'] === 'WebApplication');
    assert.equal(app['@id'],canonical+'#tool');
    assert.equal(app.url,canonical);
    for (const key of ['eclipse','phrase','images']) {
      const query = buildXSearchQuery(preset(key,lang)).query.replaceAll('"','&quot;');
      assert.ok(html.includes('<code>'+query+'</code>'),query);
    }
    for (const path of ['tools/x-post-checker/','features/x-trend-finder/','extension/']) {
      assert.ok(html.includes('href="'+prefix+path+'"'));
    }
  }
});

test('phrases, exclusions, accounts, counts and media filters survive the X URL round trip', () => {
  const result = buildXSearchQuery({
    keywords:'X OR Twitter',exact:'"A & B" #1',exclude:'抽奖，-spam',from:'@NASA',mention:'esa',
    hashtag:'#月球',minFaves:'003',minRetweets:2,minReplies:1,lang:'en',
    since:'2024-02-29',until:'2024-03-01',noReplies:true,noRetweets:true,noLinks:true,onlyMedia:true,
  });
  assert.equal(result.query,'(X OR Twitter) "A & B #1" -抽奖 -spam #月球 from:NASA @esa min_faves:3 min_retweets:2 min_replies:1 lang:en since:2024-02-29 until:2024-03-01 -filter:replies -filter:retweets -filter:links filter:media');
  for (const mode of ['top','live']) {
    const url = new URL(result[mode+'Url']);
    assert.equal(url.origin+url.pathname,'https://x.com/search');
    assert.equal(url.searchParams.get('q'),result.query);
    assert.equal(url.searchParams.get('f'),mode);
    assert.equal(url.hash,'');
  }
});

test('invalid filters never silently search for a different handle, date or engagement level', () => {
  for (const bad of [{from:'bad/user'},{from:'user_0123456789_'},{mention:'@@name'},
    {hashtag:'one two'},{minFaves:'-1'},{minRetweets:'2.5'},{minReplies:'1e5'},
    {since:'2026-02-29'},{until:'2025-04-31'},{since:'2027-01-01',until:'2026-12-31'}]) {
    const result = buildXSearchQuery({keywords:'example',...bad});
    assert.ok(result.error,JSON.stringify(bad));
    assert.equal(result.query,'');
    assert.equal(result.liveUrl,undefined);
  }
});

function mount(lang = 'zh') {
  const html = renderSearchBuilderPage(lang);
  class Control {
    constructor(attrs, key) {
      this.type = attrs.match(/type="([^"]+)"/)?.[1] || '';
      this.value = '';
      this.checked = false;
      this.dataset = {sbPreset:key};
      this.listeners = {};
    }
    addEventListener(event,fn) { this.listeners[event] = fn; }
    setAttribute(key,value) { this[key] = value; }
    removeAttribute(key) { delete this[key]; }
    focus() { this.focused = true; }
    fire(event = 'click') { return this.listeners[event](); }
  }
  const controls = new Map();
  const presets = [];
  for (const [attrs,id] of html.matchAll(/<[^>]+\bid="sb-([^"]+)"[^>]*>/g)) controls.set(id,new Control(attrs));
  for (const [,key] of html.matchAll(/data-sb-preset="([^"]+)"/g)) {
    const button = new Control('',key);
    presets.push(button);
    controls.set(key,button);
  }
  const get = id => controls.get(id);
  const panel = {
    querySelector: selector => get(selector.slice(4)),
    querySelectorAll: selector => selector === '[data-sb-preset]' ? presets : [],
  };
  const urls = [], copies = [], events = [];
  const ctx = {
    URLSearchParams,
    document:{ documentElement:{lang},getElementById:id=>id==='xp-search-builder' ? panel : null },
    Date:class extends Date { static now() { return Date.parse('2028-03-01T00:00:01Z'); } },
    navigator:{clipboard:{async writeText(value) { copies.push(value); }}},
    open:(url,target,flags)=>urls.push({url:new URL(url),target,flags}),
    xpTrack:(...args)=>events.push(args),
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../search-builder'),'utf8'),ctx);
  return {get,urls,copies,events,ctx};
}

test('creator presets require a valid author and clear stale output on errors, reset and click-time edits', async () => {
  const {get,urls,copies} = mount();
  for (const key of ['creator_7d','creator_top']) {
    get(key).fire();
    assert.equal(get('from').focused,true);
    assert.equal(get('from')['aria-invalid'],'true');
    assert.equal(get('author-hint').hidden,false);
    assert.equal(get('copy').disabled,true);
    get('from').value = '@valid';
    get('from').fire('input');
    assert.match(get('query-out').textContent,/from:valid/);
    get('until').value = get('since').value;
    get('open-top').fire();
    assert.equal(get('query-out').textContent,'');
    get('from').value = 'bad/user';
    get('open-live').fire();
    await get('copy').fire();
    get('reset').fire();
    assert.equal(get('until').value,'');
    assert.equal(get('author-hint').hidden,true);
    assert.equal(get('copy').disabled,true);
  }
  assert.deepEqual(urls,[]);
  assert.deepEqual(copies,[]);
});

test('UTC presets include today, clear residual filters and open only on explicit request', async () => {
  const {get,urls,copies,events,ctx} = mount('en');
  for (const [key,days] of [['pure_alpha',14],['indie_pain',7],['ai_viral',7],['creator_top',30],['creator_7d',7]]) {
    get('from').value = '@test_creator';
    get('hashtag').value = 'old';
    get('exclude').value = 'private';
    get(key).fire();
    assert.equal(get('until').value,'2028-03-02');
    assert.equal(Date.parse(get('until').value)-Date.parse(get('since').value),days*86400000);
    if (key === 'creator_top') assert.equal(get('faves').value,'1000');
  }
  const query = 'from:test_creator since:2028-02-24 until:2028-03-02 -filter:replies -filter:retweets';
  assert.equal(get('query-out').textContent,query);
  await get('copy').fire();
  assert.deepEqual(copies,[query]);
  delete ctx.navigator.clipboard;
  await get('copy').fire();
  assert.match(get('toast').textContent,/manually/);
  assert.equal(urls.length,0);
  for (const mode of ['top','live']) {
    const button = get('open-'+mode);
    button.fire();
    assert.equal(button.href,undefined);
    assert.equal(urls.at(-1).url.searchParams.get('q'),query);
    assert.equal(urls.at(-1).url.searchParams.get('f'),mode);
    assert.equal(urls.at(-1).flags,'noopener,noreferrer');
  }
  assert.deepEqual(events,[]);
  get('eclipse').fire();
  assert.equal(get('query-out').textContent,'eclipse from:NASA since:2024-04-08 until:2024-04-09');
  assert.equal(get('query-out').focused,true);
});
