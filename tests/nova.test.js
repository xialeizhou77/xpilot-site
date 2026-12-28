'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const render = require('../scripts/nova');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const controller = new vm.Script(read('nova.js'), { filename: 'nova.js' });

test('Both built homepages include a single sidebar, the vector film, navigation and checkout', () => {
  for (const lang of ['zh', 'en']) {
    const html = read(lang === 'zh' ? 'index.html' : 'en/index.html');
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const id of ['hero-deck', 'play-all', 'engine', 'autopilot', 'capabilities', 'pricing', 'tools-hub',
      'faq', 'xm-player', 'xm-screen', 'reel', 'menu', 'nav']) assert.ok(ids.includes(id), id);
    for (const src of ['nova.css', 'nova.js', 'film.js', 'player.js', 'home-more.css', 'app.js', 'auth.js']) {
      assert.ok(html.includes('"/' + src + '?v='));
      assert.ok(read(src).length);
    }
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.equal(html.match(/class="n-sheet"/g)?.length, 1);
    assert.doesNotMatch(html, /<canvas\b|id="filaments"|class="n-(?:cosmos|scene|side|core|chapters|motion|panel)\b/);
    assert.deepEqual([...html.matchAll(/data-chapter="(\d+)"/g)].map(m => Number(m[1])), [0, 1, 2, 3, 4, 5]);
    assert.ok(html.indexOf('src="/film.js') < html.indexOf('src="/player.js'));
    assert.doesNotMatch(html.replaceAll('/assets/pilot-cat.webp', ''), /data-(?:video|scene|shot)|<video\b|\/assets\/demos\/|\.(?:mp4|gif|webp)\b/i);
    assert.deepEqual([...html.matchAll(/data-plan="(\w+)"/g)].map(m => m[1]), ['month', 'quarter', 'year']);
    const currencies = [...html.matchAll(/https:\/\/pancake.waffo.ai\/store\/[^"]*currency=(CNY|USD)/g)].map(m => m[1]);
    assert.deepEqual(currencies, Array(3).fill(lang === 'zh' ? 'CNY' : 'USD'));
  }
});

test('The labelled demo totals are the sum of the seven daily values in both languages', () => {
  for (const lang of ['zh', 'en']) {
    const { intro } = render(lang);
    assert.ok(intro.includes(lang === 'zh' ? '>示例数据<' : '>Sample data<'));
    const daily = [...intro.matchAll(/role="img" aria-label="[^"]+? · ([\d,]+) [^"]+? · \+(\d+) [^"]+"/g)];
    assert.equal(daily.length, 7);
    const totals = [...intro.matchAll(/class="n-total">([+\d,]+)<\/div>/g)];
    assert.equal(totals.length, 2);
    for (const [i, total] of totals.entries()) {
      const sum = daily.reduce((n, row) => n + Number(row[i + 1].replaceAll(',', '')), 0);
      assert.equal(Number(total[1].replaceAll(',', '')), sum);
    }
  }
});

// Start from the template's real initial state rather than preselecting a tab in the fixture.
function sidebar(lang) {
  const { intro } = render(lang);
  const document = {};
  function element(tag) {
    const attrs = Object.fromEntries([...tag.matchAll(/ ([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    return {
      ...attrs, hidden: /\shidden\b/.test(tag), tabIndex: Number(attrs.tabindex),
      setAttribute(name, value) { this[name] = value; },
      addEventListener(type, fn) { this['on' + type] = fn; },
      focus() { document.activeElement = this; },
      click() { this.focus(); this.onclick(); }
    };
  }
  const tags = pattern => [...intro.matchAll(pattern)].map(m => element(m[0]));
  const tabs = tags(/<button\b[^>]*role="tab"[^>]*>/g);
  const panels = tags(/<div\b[^>]*role="tabpanel"[^>]*>/g);
  const topics = tags(/<button\b[^>]*data-topic="\d+"[^>]*>/g);
  const drafts = tags(/<div\b[^>]*class="n-draft"[^>]*>/g);
  const back = tags(/<button\b[^>]*class="n-back"[^>]*>/g);
  const [ranking] = tags(/<div\b[^>]*class="n-ranks"[^>]*>/g);
  assert.equal(tabs.length, 3);
  assert.equal(panels.length, tabs.length);
  assert.equal(topics.length, 5);
  assert.equal(drafts.length, topics.length);
  assert.equal(back.length, drafts.length);
  drafts.forEach((draft, i) => { draft.querySelector = key => key === 'button' ? back[i] : null; });
  const stage = {
    querySelectorAll: key => ({
      '[role="tab"]': tabs, '[role="tabpanel"]': panels, '[data-topic]': topics, '.n-draft': drafts
    })[key],
    querySelector: key => key === '.n-ranks' ? ranking : null
  };
  document.getElementById = id => id === 'hero-deck' ? stage : null;
  controller.runInNewContext({ document });

  function selected(index) {
    tabs.forEach((tab, i) => {
      assert.equal(tab['aria-controls'], panels[i].id);
      assert.equal(panels[i]['aria-labelledby'], tab.id);
      assert.equal(tab['aria-selected'], String(index === i));
      assert.equal(tab.tabIndex, index === i ? 0 : -1);
      assert.equal(panels[i].hidden, index !== i);
    });
  }
  function topic(index = null) {
    assert.equal(ranking.hidden, index !== null);
    drafts.forEach((draft, i) => assert.equal(draft.hidden, i !== index));
  }
  function key(key, expected, handled = true) {
    let prevented = false;
    document.activeElement.onkeydown({ key, preventDefault() { prevented = true; } });
    assert.equal(prevented, handled);
    selected(expected);
    assert.equal(document.activeElement, tabs[expected]);
  }
  return { intro, document, tabs, topics, back, selected, topic, key };
}

for (const lang of ['zh', 'en']) {
  test('Sidebar starts with a single localized growth chart and accessible tabs (' + lang + ')', () => {
    const ui = sidebar(lang);
    ui.selected(0);
    ui.topic();
    assert.equal(ui.intro.match(/role="tablist"/g)?.length, 1);
    assert.equal(ui.intro.match(/class="n-analytics"/g)?.length, 1);
    assert.equal(ui.intro.match(/tabindex="0" role="img" aria-label="[^"]+"/g)?.length, 7);
    assert.equal(ui.intro.match(/<time>/g)?.length, 3);
    const labels = [...ui.intro.matchAll(/<button[^>]*role="tab"[^>]*>(.*?)<\/button>/g)]
      .map(m => m[1].replace(/<[^>]+>/g, ''));
    assert.deepEqual(labels, lang === 'zh' ? ['增长看板', '热点榜', '排期'] : ['Overview', 'Trends', 'Schedule']);
    if (lang === 'en') assert.doesNotMatch(ui.intro, /[\u4e00-\u9fa5]/);
  });

  test('Sidebar click and keyboard selection keep focus, tab order and visible content together (' + lang + ')', () => {
    const ui = sidebar(lang);
    ui.tabs[1].click();
    ui.selected(1);
    ui.key('ArrowRight', 2);
    ui.key('ArrowRight', 0);
    ui.key('ArrowLeft', 2);
    ui.key('Home', 0);
    ui.key('End', 2);
    ui.key('ArrowLeft', 1);
    ui.key('Tab', 1, false);
  });

  test('Sidebar opens the corresponding sample draft, restores focus and clears the draft on tab changes (' + lang + ')', () => {
    const ui = sidebar(lang);
    const names = [...ui.intro.matchAll(/data-topic="\d+"[^>]*><span>[^<]*<\/span><strong>([^<]+)<\/strong>/g)].map(m => m[1]);
    assert.equal(names.length, ui.topics.length);
    assert.deepEqual([...ui.intro.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]), names);
    ui.tabs[1].click();
    ui.topics.forEach((button, i) => {
      button.click();
      ui.selected(1);
      ui.topic(i);
      assert.equal(ui.document.activeElement, ui.back[i]);
      ui.back[i].click();
      ui.topic();
      assert.equal(ui.document.activeElement, button);
    });
    ui.topics[2].click();
    ui.tabs[2].click();
    ui.selected(2);
    ui.tabs[1].click();
    ui.selected(1);
    ui.topic();
  });
}
