'use strict';

// The directory is server-rendered. Category and keyword filters work locally.
(() => {
  function initToolsDirectory() {
    const rootEl = document.getElementById('tools-dir-root');
    if (!rootEl) return;
    const catBtns = Array.from(rootEl.querySelectorAll('[data-dir-cat]'));
    const searchIn = document.getElementById('tools-dir-search');
    const cards = Array.from(rootEl.querySelectorAll('[data-tool-card]'));
    const countEl = document.getElementById('tools-dir-count');
    let activeCat = 'all';

    function apply() {
      const q = (searchIn ? searchIn.value : '').trim().toLowerCase();
      let shown = 0;
      cards.forEach((card) => {
        const cat = card.dataset.cat || '';
        const hay = (card.dataset.hay || '').toLowerCase();
        const match = (activeCat === 'all' || cat === activeCat) && (!q || hay.includes(q));
        card.hidden = !match;
        if (match) shown++;
      });
      if (countEl) countEl.textContent = String(shown);
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.dirCat || 'all';
        catBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        apply();
      });
    });
    if (searchIn) searchIn.addEventListener('input', apply);
    apply();
  }

  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initToolsDirectory);
  else initToolsDirectory();
})();
