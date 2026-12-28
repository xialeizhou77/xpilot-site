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
    const media = slot.dataset.media || 'text';
    return { row, text, media, domRow, rank: idx + 1 };
  });

  let activeMedia = 'all';

  function filter() {
    const words = normalize(input.value).split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const { row, text, media } of rows) {
      const mediaOk = activeMedia === 'all' || media === activeMedia;
      const queryOk = !words.length || words.every(word => text.includes(word));
      row.hidden = !(mediaOk && queryOk);
      if (!row.hidden) matches++;
    }
    count.textContent = String(matches);
    empty.hidden = matches > 0;
  }

  const heading = document.querySelector('.br-heading');
  if (heading) {
    const toolsBar = document.createElement('div');
    toolsBar.className = 'br-toolbar-extra';

    if (boardKey !== 'creators' && boardKey !== 'articles') {
      const availableMedia = new Set(rows.map((r) => r.media));
      if (availableMedia.size > 1) {
        const mediaGroup = document.createElement('div');
        mediaGroup.className = 'br-media-pills';
        mediaGroup.setAttribute('role', 'group');
        mediaGroup.setAttribute('aria-label', zh ? '按内容格式筛选' : 'Filter by media format');
        const defs = [
          ['all', zh ? '全部' : 'All'],
          ['video', zh ? '视频' : 'Video'],
          ['photo', zh ? '图文' : 'Photo'],
          ['text', zh ? '纯文字' : 'Text'],
        ].filter(([k]) => k === 'all' || availableMedia.has(k));
        const mBtns = defs.map(([k, lbl]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = lbl;
          b.setAttribute('aria-pressed', String(k === 'all'));
          b.addEventListener('click', () => {
            activeMedia = k;
            mBtns.forEach((btn, idx) => btn.setAttribute('aria-pressed', String(defs[idx][0] === k)));
            filter();
          });
          mediaGroup.appendChild(b);
          return b;
        });
        toolsBar.appendChild(mediaGroup);
      }
    }

    const actionsWrap = document.createElement('div');
    actionsWrap.className = 'br-export-group';

    const copyMd = document.createElement('button');
    copyMd.type = 'button';
    copyMd.className = 'br-export-btn';
    copyMd.textContent = zh ? '复制 Markdown 摘要' : 'Copy Markdown';
    copyMd.addEventListener('click', async () => {
      const visible = rows.filter((r) => !r.row.hidden);
      if (!visible.length) return;
      const pageTitle = document.querySelector('h1')?.textContent?.trim() || 'XPilot Board';
      const mdLines = [`# ${pageTitle}`, ''];
      for (const r of visible) {
        const who = r.domRow.handle ? ` (${r.domRow.handle})` : '';
        mdLines.push(`${r.rank}. [${r.domRow.title}](${r.domRow.url})${who} - **${r.domRow.metric}**`);
      }
      try {
        await navigator.clipboard.writeText(mdLines.join('\n'));
        copyMd.textContent = zh ? '已复制 Markdown ✓' : 'Copied Markdown ✓';
        setTimeout(() => { copyMd.textContent = zh ? '复制 Markdown 摘要' : 'Copy Markdown'; }, 1800);
      } catch {}
    });

    const dlCsv = document.createElement('button');
    dlCsv.type = 'button';
    dlCsv.className = 'br-export-btn';
    dlCsv.textContent = zh ? '导出 CSV' : 'Export CSV';
    dlCsv.addEventListener('click', () => {
      const visible = rows.filter((r) => !r.row.hidden);
      if (!visible.length) return;
      const escCsv = (v) => {
        const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
        const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
        return /[",]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
      };
      const csvLines = ['Rank,Author,Format,Metric,Title,URL'];
      for (const r of visible) {
        csvLines.push([
          r.rank,
          escCsv(r.domRow.handle),
          escCsv(r.media),
          escCsv(r.domRow.metric),
          escCsv(r.domRow.title),
          escCsv(r.domRow.url),
        ].join(','));
      }
      const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `xpilot-${boardKey}-report.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    });

    actionsWrap.append(copyMd, dlCsv);
    toolsBar.appendChild(actionsWrap);
    heading.after(toolsBar);
  }

  input.hidden = false;
  input.addEventListener('input', filter);
  filter();
})();
