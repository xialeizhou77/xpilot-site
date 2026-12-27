'use strict';

// All filtering stays on the device, including free-form search terms.
(() => {
  function initToolsDirectory() {
    const root = document.getElementById('tools-dir-root');
    if (!root) return;
    const categories = Array.from(root.querySelectorAll('[data-dir-cat]'));
    const search = document.getElementById('tools-dir-search');
    const count = document.getElementById('tools-dir-count');
    const empty = document.getElementById('tools-dir-empty');
    const clear = document.getElementById('tools-dir-clear');
    const reset = document.getElementById('tools-dir-reset');
    const normalize = text => text.normalize('NFKC').trim().toLowerCase();
    const entries = Array.from(root.querySelectorAll('[data-tool-card]'), card => ({
      card, category: card.dataset.cat, hay: normalize(card.dataset.hay),
    }));
    let active = 'all';

    function apply() {
      const words = normalize(search.value).split(/\s+/);
      // Count matches in other categories too, so an empty result is reversible.
      const counts = { all: 0 };
      for (const { card, category, hay } of entries) {
        const match = words.every(word => hay.includes(word));
        if (match) {
          counts.all++;
          counts[category] = (counts[category] || 0) + 1;
        }
        card.hidden = !match || (active !== 'all' && category !== active);
      }
      for (const button of categories) {
        const category = button.dataset.dirCat;
        const badge = document.getElementById('td-count-' + category);
        if (badge) badge.textContent = String(counts[category] || 0);
        button.setAttribute('aria-pressed', String(category === active));
      }
      count.textContent = String(counts[active] || 0);
      if (empty) empty.hidden = Boolean(counts[active]);
      if (clear) clear.hidden = !search.value;
    }

    function clearSearch() {
      search.value = '';
      apply();
      search.focus();
    }

    categories.forEach(button => button.addEventListener('click', () => {
      active = button.dataset.dirCat;
      apply();
    }));
    search.addEventListener('input', apply);
    clear?.addEventListener('click', clearSearch);
    reset?.addEventListener('click', () => {
      active = 'all';
      clearSearch();
    });
    apply();

    const library = globalThis.XPilotLibrary;
    if (!library) return;
    for (const { card } of entries) {
      const link = card.querySelector('.td-link');
      if (!link) continue;
      card.append(library.button({
        url: link.getAttribute('href'),
        title: link.querySelector('h3').textContent,
        kind: 'tool',
      }));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initToolsDirectory);
  else initToolsDirectory();
})();
