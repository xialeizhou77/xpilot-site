'use strict';

// Leave all entries in the source HTML. Filters never change the URL, send a
// search term upstream or renumber a post relative to a smaller result set.
(() => {
  const input = document.getElementById('br-search');
  const count = document.getElementById('br-count');
  const empty = document.getElementById('br-empty');
  const zh = document.documentElement.lang.startsWith('zh');
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();
  const rows = Array.from(document.querySelectorAll('.br-row'), row => {
    const slot = row.querySelector('.br-save');
    const link = row.querySelector('h3 a');
    const title = link.textContent.replace(/ ↗$/, '');
    const author = slot.dataset.author;
    if (window.XPilotLibrary) slot.append(window.XPilotLibrary.button({
      title, author, kind: slot.dataset.kind, url:link.href,
    }));
    const text = normalize(link.textContent + ' ' + row.querySelector('.br-details').textContent);
    const status = /^post-(\d{1,22})$/.exec(row.id);
    if (status) {
      const draft = document.createElement('a');
      draft.className = 'br-draft';
      draft.href = (zh ? '/' : '/en/') + 'studio/#write?post=' + status[1];
      draft.textContent = zh ? '参考原帖写草稿' : 'Draft from this post';
      draft.addEventListener('click', () => {
        // Studio may have already loaded a newer snapshot without this post.
        try {
          sessionStorage.setItem('xp_studio_ref', JSON.stringify({ title, handle:author, url:link.href }));
        } catch {}
      });
      row.querySelector('.br-details').append(draft);
    }
    return { row, text };
  });

  function filter() {
    const words = normalize(input.value).split(/\s+/);
    let matches = 0;
    for (const {row, text} of rows) {
      row.hidden = !words.every(word => text.includes(word));
      if (!row.hidden) matches++;
    }
    count.textContent = String(matches);
    empty.hidden = matches > 0;
  }
  input.hidden = false;
  input.addEventListener('input', filter);
  filter();
})();
