'use strict';

/* Progressive category filter for /changelog/ */
(() => {
  const root = document.getElementById('xp-changelog');
  if (!root) return;
  const btns = Array.from(root.querySelectorAll('[data-clg-filter]'));
  const items = Array.from(root.querySelectorAll('[data-clg-cat]'));
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.clgFilter;
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      items.forEach((item) => {
        const tags = (item.dataset.clgCat || '').split(/\s+/);
        item.hidden = cat !== 'all' && !tags.includes(cat);
      });
    });
  });
})();
