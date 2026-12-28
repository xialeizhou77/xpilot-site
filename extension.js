'use strict';

/* Interactive Option+P / Alt+P Pre-Flight HUD simulator on /extension/ */
(() => {
  const trigger = document.getElementById('ext-sim-btn');
  const hud = document.getElementById('ext-sim-hud');
  if (!trigger || !hud) return;
  const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');

  function toggleHud(forceOpen) {
    const next = typeof forceOpen === 'boolean' ? forceOpen : hud.hidden;
    hud.hidden = !next;
    trigger.setAttribute('aria-expanded', String(next));
    trigger.textContent = next
      ? (isZh ? '收起 Option+P 体检演示' : 'Hide Option+P check')
      : (isZh ? '点此模拟按下 Option+P' : 'Simulate Option+P check');
  }

  trigger.addEventListener('click', () => toggleHud());

  document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyP') {
      e.preventDefault();
      toggleHud(true);
      hud.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
})();
