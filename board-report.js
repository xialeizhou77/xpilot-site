'use strict';

// Leave all entries in the source HTML. Filters never change the URL, send a
// search term upstream or renumber a post relative to a smaller result set.
(() => {
  const input = document.getElementById('br-search');
  const count = document.getElementById('br-count');
  const empty = document.getElementById('br-empty');
  const zh = document.documentElement.lang.startsWith('zh');
  const normalize = text => text.normalize('NFKC').toLowerCase().trim();
  const boardKeyMatch = location.pathname.match(/\/boards\/([a-z]+)\//);
  const boardKey = boardKeyMatch ? boardKeyMatch[1] : 'speed';

  let cachedData = null;
  let fetchingData = null;
  async function loadFullData() {
    if (cachedData) return cachedData;
    if (window.__xpBoardsData) return (cachedData = window.__xpBoardsData);
    if (location.protocol === 'file:') return null;
    if (!fetchingData) {
      fetchingData = fetch('/data/boards.json', { cache: 'no-cache' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json && json.lists) {
            cachedData = json;
            window.__xpBoardsData = json;
          }
          return cachedData;
        })
        .catch(() => null);
    }
    return fetchingData;
  }

  const domRows = [];
  const rows = Array.from(document.querySelectorAll('.br-row'), (row, idx) => {
    const slot = row.querySelector('.br-save');
    const link = row.querySelector('h3 a');
    const title = link.textContent.replace(/ ↗$/, '').trim();
    const author = slot.dataset.author;
    const excerpt = row.querySelector('.br-body > p')?.textContent?.trim() || '';
    const detailsEl = row.querySelector('.br-details');
    const detailsText = detailsEl.textContent || '';
    const metricStrong = row.querySelector('.br-metric strong')?.textContent?.trim() || '';
    if (window.XPilotLibrary) slot.append(window.XPilotLibrary.button({
      title, author, kind: slot.dataset.kind, url: link.href,
    }));

    const domRow = {
      title,
      url: link.href,
      handle: author,
      author,
      excerpt,
      metric: metricStrong,
    };
    domRows.push(domRow);

    const text = normalize(link.textContent + ' ' + detailsText);
    const status = /^post-(\d{1,22})$/.exec(row.id);

    if (window.XPilotInspector?.open) {
      const peek = document.createElement('button');
      peek.type = 'button';
      peek.className = 'br-peek';
      peek.textContent = zh ? '速览拆解' : 'Inspect';
      peek.addEventListener('click', async () => {
        const data = await loadFullData();
        const sourceList = data?.lists?.[boardKey];
        const matchIdx = sourceList ? sourceList.findIndex((r) => r.url === link.href) : -1;
        if (sourceList && matchIdx >= 0) {
          window.XPilotInspector.open({
            rows: sourceList,
            index: matchIdx,
            boardKey,
            data,
          });
        } else {
          window.XPilotInspector.open({
            rows: domRows,
            index: idx,
            boardKey,
            data: data || { lists: { [boardKey]: domRows } },
          });
        }
      });
      detailsEl.append(peek);
    }

    if (status) {
      const draft = document.createElement('a');
      draft.className = 'br-draft';
      draft.href = (zh ? '/' : '/en/') + 'studio/#write?post=' + status[1];
      draft.textContent = zh ? '参考原帖写草稿' : 'Draft from this post';
      draft.addEventListener('click', () => {
        // Studio may have already loaded a newer snapshot without this post.
        try {
          sessionStorage.setItem('xp_studio_ref', JSON.stringify({ title, handle: author, url: link.href }));
        } catch {}
      });
      detailsEl.append(draft);
    }
    return { row, text };
  });

  function filter() {
    const words = normalize(input.value).split(/\s+/);
    let matches = 0;
    for (const { row, text } of rows) {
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
