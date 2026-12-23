'use strict';
(() => {
  const player = document.getElementById('xm-player');
  const film = window.XPilotFilm;
  if (!player || !film) return;

  const slot = player.parentElement;
  const reel = document.getElementById('reel');
  const watch = document.getElementById('play-all');
  const screen = player.querySelector('#xm-screen');
  const graphic = player.querySelector('.xm-graphic');
  const play = player.querySelector('.xm-play');
  const sound = player.querySelector('.xm-sound');
  const expand = player.querySelector('.xm-expand');
  const seek = player.querySelector('.xm-seek');
  const clock = player.querySelector('.xm-clock');
  const chapters = [...player.querySelectorAll('[data-chapter]')];
  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const text = (zh, en) => lang === 'zh' ? zh : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width: 620px) and (orientation: portrait)');
  const cuts = film.cuts;
  const total = cuts[cuts.length - 1];
  const fps = 24;
  const format = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  seek.max = String(total);
  player.querySelector('.xm-duration').textContent = format(total);

  // A single playhead follows the inline player when it is moved into the dialog.
  // The user's play/pause intent is independent of temporary visibility changes.
  let playing = !reduced.matches;
  let inView = false;
  let scrubbing = false;
  let time = 0;
  let frameId = 0;
  let lastTick = 0;
  let step = -1;
  let lastFrame = -1;
  let previousFocus;

  // The film clock stays authoritative even while the optional score is buffering.
  const scoreUrl = '/assets/xpilot-score.m4a';
  let audio = null;
  let music = false;
  let playRequest = 0;

  function showMusic(enabled) {
    music = enabled;
    sound.setAttribute('aria-pressed', String(enabled));
    sound.title = enabled ? text('关闭配乐', 'Mute music') : text('开启配乐', 'Enable music');
  }

  function audioFailed() {
    playRequest++;
    audio?.pause();
    audio = null;
    showMusic(false);
    sound.title = text('配乐暂不可用，点击重试', 'Music unavailable. Click to retry.');
  }

  function syncMusic(active) {
    if (!audio) return;
    if (!music || !active) {
      // A pause may reject an earlier play() promise. It must not mute a later play.
      playRequest++;
      audio.pause();
      return;
    }
    try {
      if ((audio.paused || !audio.seeking) && Math.abs(audio.currentTime - time) > 0.08) audio.currentTime = time;
      if (audio.paused) {
        const request = ++playRequest;
        audio.play()?.catch(() => {
          if (request === playRequest) audioFailed();
        });
      }
    } catch {
      audioFailed();
    }
  }

  sound.addEventListener('click', () => {
    if (!audio) {
      try {
        const track = new Audio(scoreUrl);
        audio = track;
        track.addEventListener('error', () => {
          if (audio === track) audioFailed();
        });
        track.addEventListener('loadedmetadata', () => {
          if (audio === track && music) syncMusic(Boolean(frameId));
        });
      } catch {
        audioFailed();
        return;
      }
    }
    showMusic(!music);
    syncMusic(Boolean(frameId));
  });

  function render(poster = false, force = false) {
    const frame = Math.min(Math.floor(time * fps), Math.ceil(total * fps) - 1);
    if (!force && !poster && lastFrame === frame && time !== total) return;
    lastFrame = poster ? -1 : frame;
    graphic.innerHTML = film.frame(poster ? 3.1 : frame / fps, lang, portrait.matches);
    const next = cuts.findIndex(end => end > time);
    const current = next < 0 ? chapters.length - 1 : next - 1;
    if (current !== step) {
      step = current;
      chapters.forEach((chapter, i) => chapter.setAttribute('aria-pressed', String(i === step)));
      screen.setAttribute('aria-description', chapters[step].getAttribute('aria-description'));
    }
    const stamp = format(time);
    if (clock.textContent !== stamp) {
      clock.textContent = stamp;
      seek.setAttribute('aria-valuetext', stamp + ' / ' + format(total));
      if (frameId && music && audio?.readyState >= 2 && time < total) syncMusic(true);
    }
    seek.value = String(time);
    seek.style.setProperty('--xm-progress', (100 * time / total) + '%');
  }

  function tick(now) {
    if (lastTick) time = Math.min(total, time + (now - lastTick) / 1000);
    lastTick = now;
    render();
    if (time >= total) {
      playing = false;
      sync();
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  function sync() {
    const visible = !document.hidden && (reel.open || (inView && !document.querySelector('dialog[open]')));
    const active = visible && playing && !scrubbing;
    if (active && !frameId) {
      lastTick = 0;
      frameId = requestAnimationFrame(tick);
    } else if (!active && frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    player.dataset.playing = String(active);
    syncMusic(active);
    const label = active ? text('暂停', 'Pause') : time >= total ? text('重播', 'Replay') : text('播放', 'Play');
    play.title = label;
    play.setAttribute('aria-label', label);
    screen.setAttribute('aria-label', label);
    expand.title = reel.open ? text('关闭大屏', 'Close player') : text('放大播放', 'Enlarge player');
    expand.setAttribute('aria-label', expand.title);
  }

  function jump(target) {
    time = Math.max(0, Math.min(total, target));
    if (time === total) playing = false;
    lastTick = 0;
    render();
    sync();
  }

  function choose(i) {
    // Paused or reduced-motion chapter previews use a settled frame, not a transition.
    const still = reduced.matches || !playing;
    if (reduced.matches) playing = false;
    jump(cuts[i] + (still ? Math.min(5.4, (cuts[i + 1] - cuts[i]) * 0.9) : 0));
  }

  function toggle() {
    playing = !playing;
    if (time === total) jump(0);
    else sync();
  }

  play.addEventListener('click', toggle);
  screen.addEventListener('click', toggle);
  chapters.forEach((chapter, i) => chapter.addEventListener('click', () => choose(i)));
  seek.addEventListener('input', () => jump(seek.valueAsNumber));
  seek.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    seek.setPointerCapture(e.pointerId);
    scrubbing = true;
    sync();
  });
  seek.addEventListener('lostpointercapture', () => {
    scrubbing = false;
    sync();
  });

  function enlarge(restart) {
    if (reel.open) return;
    previousFocus = document.activeElement;
    slot.style.minHeight = slot.offsetHeight + 'px';
    reel.append(player);
    reel.showModal();
    if (restart) {
      playing = true;
      jump(0);
    } else sync();
    play.focus({ preventScroll: true });
  }

  watch?.addEventListener('click', () => enlarge(true));
  expand.addEventListener('click', () => reel.open ? reel.close() : enlarge(false));
  reel.addEventListener('close', () => {
    slot.append(player);
    slot.style.minHeight = '';
    sync();
    previousFocus?.focus({ preventScroll: true });
  });
  reel.addEventListener('click', e => {
    if (e.target === reel) reel.close();
  });
  player.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'k' || (key === ' ' && e.target === seek)) toggle();
    else if (key === 'f') expand.click();
    else if (key === 'arrowleft' || key === 'arrowright') jump(time + (key === 'arrowleft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
    else if (key === 'home') jump(0);
    else if (key === 'end') jump(total);
    else return;
    e.preventDefault();
  });

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  observer.observe(screen);
  document.addEventListener('visibilitychange', sync);
  const dialogs = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(d => dialogs.observe(d, { attributes: true, attributeFilter: ['open'] }));
  reduced.addEventListener('change', () => {
    if (reduced.matches) playing = false;
    sync();
  });
  portrait.addEventListener('change', () => render(lastFrame < 0, true));

  // Keep links shared by previous versions of the site useful.
  function useLink(initial) {
    const aliases = { boards: 0, viral: 0, creator: 1, voice: 2, batch: 2, plan: 3, keyword: 4, outreach: 4, inbox: 4, thread: 4, likes: 4, dashboard: 5 };
    const hash = location.hash;
    const i = hash === '#autopilot' ? 4 : hash === '#capabilities' ? 5 :
      initial ? aliases[new URLSearchParams(location.search).get('demo')] : undefined;
    if (Number.isInteger(i)) choose(i);
  }
  window.addEventListener('hashchange', () => useLink(false));
  render(true);
  sync();
  useLink(true);
})();
