'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const more = require('../scripts/home-more');
const controller = new vm.Script(fs.readFileSync(path.join(__dirname, '../player.js'), 'utf8'), { filename: 'player.js' });

// Exercise the real controller with a deterministic animation clock, independent of
// the SVG artwork. Each test gets its own document, event listeners and playhead.
function setup({ lang = 'zh', reduced = false, portrait = false, search = '' } = {}) {
  const element = () => ({
    dataset: {}, style: { setProperty(k, v) { this[k] = v; } }, textContent: '',
    addEventListener(type, fn) { this['on' + type] = fn; },
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return this[k]; },
    append(child) { child.parentElement = this; },
    focus() { document.activeElement = this; },
    click() { this.focus(); this.onclick({ target: this }); },
    setPointerCapture(id) { this.pointer = id; }
  });

  const html = more(lang, []);
  const chapters = [...html.matchAll(/data-chapter="(\d+)"[^>]*aria-description="([^"]+)"/g)]
    .map(([, i, label]) => ({ ...element(), index: Number(i), 'aria-description': label }));
  assert.deepEqual(chapters.map(c => c.index), [0, 1, 2, 3, 4, 5]);
  const nodes = { '#play-all': element() };
  for (const selector of ['#xm-player', '#xm-screen', '#reel', '.xm-play', '.xm-graphic', '.xm-seek', '.xm-clock', '.xm-duration', '.xm-expand', '.xm-sound']) {
    const attr = selector.startsWith('#') ? 'id' : 'class';
    assert.ok(html.includes(attr + '="' + selector.slice(1) + '"'), selector);
    nodes[selector] = element();
  }
  const slot = { ...element(), offsetHeight: 680 };
  const player = nodes['#xm-player'];
  const reel = nodes['#reel'];
  const seek = nodes['.xm-seek'];
  const motion = { ...element(), matches: reduced };
  const orientation = { ...element(), matches: portrait };
  const location = { hash: '', search };
  const document = {
    ...element(), documentElement: { lang }, hidden: false,
    getElementById: id => nodes['#' + id],
    querySelectorAll: () => [reel], querySelector: () => reel.open ? reel : null
  };
  slot.append(player);
  player.querySelector = key => nodes[key];
  player.querySelectorAll = key => key === '[data-chapter]' ? chapters : [];
  reel.showModal = () => { assert.ok(!reel.open); reel.open = true; };
  reel.close = () => { reel.open = false; reel.onclose(); };

  let visibility, id = 0, now = 100;
  const pending = new Map();
  const draws = [];
  const tracks = [];
  class Audio {
    constructor(url) {
      Object.assign(this, element(), { url, paused: true, currentTime: 0, readyState: 4 });
      tracks.push(this);
    }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const film = {
    cuts: [0, 8, 16, 24, 32, 40, 48],
    frame(t, locale, vertical) {
      assert.equal(locale, lang);
      assert.equal(vertical, orientation.matches);
      assert.ok(t >= 0 && t < 48);
      draws.push(t);
      return '<svg></svg>';
    }
  };
  const window = { ...element(), XPilotFilm: film };
  controller.runInNewContext({
    document, window, location, URLSearchParams, Audio,
    matchMedia: query => query.includes('orientation: portrait') ? orientation : motion,
    IntersectionObserver: class {
      constructor(fn) { visibility = fn; }
      observe(el) { assert.equal(el, nodes['#xm-screen']); }
    },
    MutationObserver: class { observe() {} },
    requestAnimationFrame(fn) { pending.set(++id, fn); return id; },
    cancelAnimationFrame(i) { pending.delete(i); }
  });

  return {
    chapters, player, reel, slot, document, draws, motion, seek, orientation, tracks,
    sound: nodes['.xm-sound'],
    play: nodes['.xm-play'], watch: nodes['#play-all'], expand: nodes['.xm-expand'],
    screen: nodes['#xm-screen'], clock: nodes['.xm-clock'],
    tick(ms = 0) {
      now += ms;
      for (const [key, fn] of [...pending]) {
        pending.delete(key);
        fn(now);
      }
      assert.ok(pending.size <= 1, 'Only one playback loop may be scheduled');
    },
    isPlaying(expected) {
      assert.equal(player.dataset.playing, String(expected));
      assert.equal(pending.size, Number(expected));
    },
    chapter(i) {
      assert.deepEqual(chapters.filter(c => c['aria-pressed'] === 'true'), [chapters[i]]);
      assert.equal(nodes['#xm-screen']['aria-description'], chapters[i]['aria-description']);
    },
    view(visible) { visibility([{ isIntersecting: visible }]); },
    hide(hidden) { document.hidden = hidden; document.onvisibilitychange(); },
    hash(value) { location.hash = value; window.onhashchange(); },
    key(key) { player.onkeydown({ key, preventDefault() {} }); },
    drag(t) { seek.valueAsNumber = t; seek.oninput(); }
  };
}

test('A single poster is drawn offscreen, playback uses 24 fps and follows all six chapters through replay', () => {
  const a = setup();
  a.tick(10000);
  assert.deepEqual(a.draws, [3.1]);
  a.isPlaying(false);
  a.view(true);
  a.tick();
  a.tick(22);
  assert.deepEqual(a.draws, [3.1, 0]);
  a.tick(20);
  assert.equal(a.draws.at(-1), 1 / 24);
  a.chapter(0);
  a.tick(7958);
  for (let i = 1; i < 6; i++) {
    a.chapter(i);
    a.tick(8000);
  }
  a.isPlaying(false);
  assert.equal(a.clock.textContent, '0:48');
  assert.equal(a.play.title, '重播');
  a.play.click();
  a.isPlaying(true);
  a.chapter(0);
  assert.equal(a.clock.textContent, '0:00');
});

test('Offscreen and background time is excluded and neither visibility change overrides a manual pause', () => {
  const a = setup({ lang: 'en' });
  a.view(true);
  a.tick();
  a.tick(2900);
  assert.equal(a.play.title, 'Pause');
  for (const suspend of [hidden => a.view(!hidden), a.hide]) {
    suspend(true);
    a.isPlaying(false);
    a.tick(50000);
    suspend(false);
    a.isPlaying(true);
    a.tick();
    assert.equal(a.clock.textContent, '0:02');
  }
  a.screen.click();
  a.hide(true);
  a.view(false);
  a.hide(false);
  a.view(true);
  a.tick(50000);
  a.isPlaying(false);
  assert.equal(a.play.title, 'Play');
  a.chapters[3].click();
  a.chapter(3);
  assert.equal(Number(a.seek.value), 29.4);
  a.key('k');
  a.chapters[5].click();
  assert.equal(Number(a.seek.value), 40);
  a.key('ArrowLeft');
  a.chapter(4);
  a.key('Home');
  a.chapter(0);
});

test('Scrubbing temporarily suspends animation and respects the prior playback state on release', () => {
  const a = setup();
  a.view(true);
  for (const running of [true, false]) {
    a.seek.onpointerdown({ isPrimary: true, pointerId: 7, button: 0 });
    assert.equal(a.seek.pointer, 7);
    a.isPlaying(false);
    a.drag(9);
    a.chapter(1);
    a.drag(34.5);
    a.tick(12000);
    a.chapter(4);
    assert.equal(a.draws.at(-1), 34.5);
    assert.equal(a.seek['aria-valuetext'], '0:34 / 0:48');
    a.seek.onlostpointercapture();
    a.isPlaying(running);
    if (running) a.play.click();
  }
});

test('Repeated hero launches restart the shared player, while expanding inline preserves time and restores focus', () => {
  const a = setup();
  for (let i = 0; i < 3; i++) {
    a.watch.click();
    assert.equal(a.player.parentElement, a.reel);
    assert.equal(a.slot.style.minHeight, '680px');
    a.isPlaying(true);
    a.tick();
    assert.equal(a.clock.textContent, '0:00');
    a.tick(12000);
    a.chapter(1);
    a.reel.close();
    assert.equal(a.document.activeElement, a.watch);
    assert.equal(a.player.parentElement, a.slot);
    assert.equal(a.slot.style.minHeight, '');
    a.isPlaying(false);
  }
  a.view(true);
  a.play.click();
  a.expand.click();
  assert.ok(a.reel.open);
  a.isPlaying(false);
  assert.equal(a.clock.textContent, '0:12');
  a.key('f');
  assert.equal(a.reel.open, false);
  assert.equal(a.document.activeElement, a.expand);
});

test('Reduced motion uses still previews and supports explicit playback and legacy links', () => {
  const a = setup({ lang: 'en', reduced: true, search: '?demo=voice' });
  a.view(true);
  a.tick(10000);
  a.chapter(2);
  a.isPlaying(false);
  a.hash('#autopilot');
  a.chapter(4);
  a.hash('#capabilities');
  a.chapter(5);
  assert.equal(Number(a.seek.value), 45.4);
  a.play.click();
  a.isPlaying(true);
  a.chapters[1].click();
  a.isPlaying(false);
  assert.equal(Number(a.seek.value), 13.4);
  a.watch.click();
  a.isPlaying(true);
  a.motion.onchange();
  a.isPlaying(false);
});

test('Orientation changes redraw the poster and paused frame without overriding reduced motion', () => {
  const a = setup({ portrait: true, reduced: true });
  a.orientation.matches = false;
  a.orientation.onchange();
  assert.deepEqual(a.draws, [3.1, 3.1]);
  a.view(true);
  a.chapters[3].click();
  const prior = a.draws.at(-1);
  a.orientation.matches = true;
  a.orientation.onchange();
  assert.equal(a.draws.at(-1), prior);
  a.isPlaying(false);
  a.play.click();
  a.isPlaying(true);
  a.motion.onchange();
  a.isPlaying(false);
});

test('Score loads only on demand, stays in sync, and respects mute across dialog launches', () => {
  const a = setup();
  a.view(true);
  a.tick();
  a.tick(2200);
  assert.equal(a.tracks.length, 0);
  a.sound.click();
  assert.equal(a.sound['aria-pressed'], 'true');
  const [track] = a.tracks;
  assert.equal(track.url, '/assets/xpilot-score.m4a');
  assert.equal(track.currentTime, 2.2);
  assert.equal(track.paused, false);
  a.chapters[2].click();
  assert.equal(track.currentTime, 16);
  a.seek.onpointerdown({ isPrimary: true, pointerId: 2, button: 0 });
  assert.ok(track.paused);
  a.drag(25.5);
  a.seek.onlostpointercapture();
  assert.equal(track.currentTime, 25.5);
  assert.equal(track.paused, false);
  a.hide(true);
  assert.ok(track.paused);
  a.hide(false);
  assert.equal(track.paused, false);
  a.play.click();
  assert.ok(track.paused);
  a.watch.click();
  assert.equal(track.currentTime, 0);
  assert.equal(track.paused, false);
  a.sound.click();
  assert.equal(a.sound['aria-pressed'], 'false');
  a.reel.close();
  a.watch.click();
  a.tick();
  a.tick(4000);
  assert.ok(track.paused);
  a.sound.click();
  assert.equal(track.currentTime, 4);
  assert.equal(a.tracks.length, 1);
  a.tick(44000);
  assert.ok(track.paused);
  a.play.click();
  assert.equal(track.currentTime, 0);
  assert.equal(track.paused, false);
});

test('Audio errors fall back to silent playback and interrupted requests cannot mute a later start', async () => {
  const a = setup({ lang: 'en', reduced: true });
  a.view(true);
  a.sound.click();
  const [track] = a.tracks;
  assert.ok(track.paused);
  let rejectPlay;
  track.play = () => {
    track.paused = false;
    return new Promise((_, reject) => { rejectPlay = reject; });
  };
  a.play.click();
  const interrupted = rejectPlay;
  a.play.click();
  a.play.click();
  interrupted(new Error('interrupted'));
  await Promise.resolve();
  assert.equal(a.sound['aria-pressed'], 'true');
  rejectPlay(new Error('blocked'));
  await Promise.resolve();
  a.isPlaying(true);
  assert.ok(track.paused);
  assert.equal(a.sound['aria-pressed'], 'false');
  a.sound.click();
  const retry = a.tracks[1];
  track.onerror();
  assert.equal(a.sound['aria-pressed'], 'true');
  retry.onerror();
  assert.equal(a.sound['aria-pressed'], 'false');
  assert.ok(retry.paused);
  a.isPlaying(true);
});
