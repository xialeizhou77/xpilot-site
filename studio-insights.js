'use strict';

// Personal metrics come from the user's XPilot extension. Public ranking
// samples have a separate, explicit entry point and never fill a failed lookup.
(() => {
  const pad = n => String(n).padStart(2, '0');
  const count = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
  const timestamp = value => count(value) && Number.isFinite(new Date(value).getTime()) ? value : null;
  const handleOf = value => typeof value === 'string' && /^@?\w{1,15}$/.test(value) ? value.replace(/^@/, '') : '';
  const ratio = (value, views) => value != null && views > 0 ? value / views : null;

  // Keep post IDs as strings and never render arbitrary URLs from page messages.
  function postRef(url) {
    const match = typeof url === 'string' && url.match(/^https:\/\/x\.com\/(?:(\w{1,15})|i\/web)\/status\/(\d{1,22})(?=[/?#]|$)/i);
    if (!match) return {};
    const handle = match[1] && match[1] !== 'i' ? '@' + match[1] : '';
    return { id: match[2], url: 'https://x.com/' + (match[1] || 'i') + '/status/' + match[2], handle };
  }

  function fromConnection(response, target) {
    const account = handleOf(response?.handle);
    const posts = new Map();
    const single = target.kind === 'post';
    const author = target.kind === 'author' ? handleOf(target.handle) : account;
    if (!single && !author) return null;
    for (const raw of Array.isArray(response?.rows) ? response.rows : []) {
      if (typeof raw?.id !== 'string' || !/^\d{1,22}$/.test(raw.id)) continue;
      if ((single && raw.id !== target.id) || posts.has(raw.id)) continue;
      const ref = postRef(raw.url);
      if (ref.id && ref.id !== raw.id) continue;
      const handle = handleOf(raw.handle) || handleOf(ref.handle) || author;
      if (!single && handle.toLowerCase() !== author.toLowerCase()) continue;
      posts.set(raw.id, {
        id: raw.id, title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : '#' + raw.id,
        handle: handle ? '@' + handle : '', url: 'https://x.com/' + (handle || 'i') + '/status/' + raw.id,
        time: timestamp(raw.time), views: count(raw.views), likes: count(raw.likes), bookmarks: count(raw.bookmarks),
        replies: count(raw.replies), reposts: count(raw.reposts),
      });
    }
    if (!posts.size) return null;
    const rows = [...posts.values()];
    return {
      rows, kind: target.kind, handle: single ? rows[0].handle : '@' + author, at: timestamp(response.at),
      cached: response.cached === true, partial: response.partial === true || posts.size < response.rows.length,
    };
  }

  function inPeriod(rows, days, at) {
    if (!timestamp(at) || ![7, 30, 90].includes(days)) return rows;
    const start = at - days * 86400000;
    return rows.filter(row => row.time != null && row.time >= start && row.time <= at);
  }

  function fromBoards({ at, lists, source, filtered }) {
    const posts = new Map();
    for (const key of ['speed', 'views', 'rising', 'small', 'overseas', 'articles']) {
      for (const post of lists?.[key] || []) {
        const ref = postRef(post.url);
        if (!ref.id || count(post.views) == null) continue;
        const prior = posts.get(ref.id);
        if (prior && prior.views >= post.views) continue;
        posts.set(ref.id, { ...ref, title: post.title, views: count(post.views), time: timestamp(post.createdAt),
          likes: count(post.likes), bookmarks: count(post.bookmarks), replies: null, reposts: null });
      }
    }
    return { at: timestamp(at), source, kind:'sample', filtered: filtered === true, rows: [...posts.values()] };
  }

  function summarize(rows, field = 'likes') {
    const views = rows.map(row => row.views).filter(n => count(n) != null).sort((a, b) => a - b);
    const n = views.length;
    const total = views.reduce((sum, value) => sum + value, 0);
    const paired = rows.filter(row => row[field] != null && row.views > 0);
    const denominator = paired.reduce((sum, row) => sum + row.views, 0);
    return {
      count: rows.length, measured: n, total: n ? total : null, mean: n ? total / n : null,
      median: n ? (views[Math.floor((n - 1) / 2)] + views[Math.floor(n / 2)]) / 2 : null,
      rate: denominator ? paired.reduce((sum, row) => sum + row[field], 0) / denominator : null,
      paired: paired.length,
    };
  }

  function groupHours(rows, utc, field) {
    const cells = Array.from({ length: 56 }, () => []);
    const slots = Array.from({ length: 8 }, () => []);
    let timed = 0;
    for (const row of rows) {
      if (!Number.isFinite(row.time)) continue;
      const date = new Date(row.time);
      if (Number.isNaN(date.getTime())) continue;
      const day = ((utc ? date.getUTCDay() : date.getDay()) + 6) % 7;
      const slot = Math.floor((utc ? date.getUTCHours() : date.getHours()) / 3);
      cells[day * 8 + slot].push(row);
      slots[slot].push(row);
      timed++;
    }
    const group = (items, index) => ({ items, index, ...summarize(items, field) });
    return { cells: cells.map(group), slots: slots.map(group), timed };
  }

  function exportCsv(rows) {
    const quote = value => {
      const raw = String(value ?? '');
      const safe = /^[\s\p{Cc}\p{Cf}]*[-+@=＝＋－＠]/u.test(raw) ? "'" + raw : raw;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    return '\uFEFFTime,Post text,Post Link,Impressions,Likes,Bookmarks,Replies,Reposts\r\n' +
      rows.map(row => [Number.isFinite(row.time) ? new Date(row.time).toISOString() : '',
        row.title, row.url, row.views, row.likes, row.bookmarks, row.replies, row.reposts].map(quote).join(',')).join('\r\n');
  }

  function download(data, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function mount(root, ctx) {
    const { zh, esc } = ctx;
    const t = (cn, en) => zh ? cn : en;
    const locale = t('zh-CN', 'en-US');
    const days = zh ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: zh ? 2 : 1 });
    const fmt = n => n == null ? '—' : (n >= 100000 ? compact : number).format(n);
    const percent = n => n == null ? '—' : n > 0 && n < 0.0001 ? '&lt;0.01%' : (n * 100).toFixed(2) + '%';
    const totalPosts = count => t(count + ' 篇', count === 1 ? '1 post' : count + ' posts');
    const hourRange = i => pad(i * 3) + '–' + pad((i + 1) * 3);
    const span = i => days[Math.floor(i / 8)] + ' ' + hourRange(i % 8);
    const q = selector => root.querySelector(selector);
    const drawIcon = path => '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
    const search = drawIcon('M17 10A7 7 0 1 1 3 10a7 7 0 0 1 14 0Zm-2 5 6 6');
    const user = drawIcon('M16 7A4 4 0 1 1 8 7a4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2');
    const refresh = drawIcon('M20 10a8 8 0 1 0-2 7M20 5v5h-5');
    const sampleIcon = drawIcon('M3 17l7-7 4 4 7-8m-6 0h6v6');
    const plug = drawIcon('M8 2v5m8-5v5M5 7h14v3a7 7 0 0 1-14 0Zm7 10v5');
    const copyIcon = drawIcon('M9 9h12v12H9zM15 6V3H3v12h3');
    const helpIcon = drawIcon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.83c-.7.26-1 .67-1 1.67V14m0 3v.1');
    const arrow = drawIcon('M6 18 18 6M6 6h12v12');
    const save = drawIcon('M12 3v12m5-5-5 5-5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4');
    const pen = drawIcon('m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1 1-6zm10-10 5 5');
    const limit = 8;
    const field = 'likes';
    const bridge = window.XPilotConnect;
    const localPreview = location.origin === 'http://127.0.0.1:8141';
    const self = { kind:'self' };
    const inputLabel = t('@用户名、X 主页或帖子链接', '@handle, X profile or post URL');
    let grant = 'none', retryDisconnect = false, serial = 0, utc = false, target = self, data = null, rows = [];
    let heat = 'mean', sort = 'views', selected = null, groups, overview, ordered = [], page = 0;

    root.classList.add('si-root');
    root.innerHTML = `
      <section class="si-card si-source">
        <form class="si-query">
          <button type="button" data-si-self>${user}${t('我的账号','My account')}</button>
          <label>${search}<input type="search" maxlength="1024" data-si-input aria-describedby="si-input-error" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="${inputLabel}" placeholder="${t('@用户名或 X 链接','@handle or X URL')}"></label>
          <button type="submit" class="si-primary" data-si-submit>${t('分析','Analyze')}</button>
          <button type="button" data-si-reset>${sampleIcon}${t('热榜样本','Trending sample')}</button>
        </form>
        <p id="si-input-error" data-si-input-error role="alert"></p>
        <div class="si-head">
          <div class="si-identity">
            <span class="si-icon">${plug}</span>
            <div><h2 data-si-source></h2><p data-si-status role="status"></p>
              <p role="alert" data-si-error></p>
            </div>
          </div>
          <div class="si-controls si-actions">
            <button type="button" class="si-primary" data-si-connect hidden>${plug}${t('连接 XPilot 插件','Connect XPilot')}</button>
            <span data-si-connected hidden>${drawIcon('M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6')}${t('XPilot 已连接','XPilot connected')}</span>
            <button type="button" data-si-copy-link hidden>${copyIcon}${t('复制复盘页链接','Copy page link')}</button>
            <a data-si-install target="_blank" rel="noopener noreferrer" hidden>${t('安装或更新 XPilot','Install or update XPilot')}${arrow}</a>
            <a data-si-upgrade class="si-primary" href="${zh ? '' : '/en'}/pricing/" target="_blank" rel="noopener noreferrer" hidden>${t('试用与会员方案','Trial and Pro plans')}${arrow}</a>
            <a data-si-login class="si-primary" href="https://x.com/home" target="_blank" rel="noopener noreferrer" hidden>${t('打开 X','Open X')}${arrow}</a>
            <button type="button" data-si-retry hidden>${refresh}${t('重试','Retry')}</button>
            <select data-si-range aria-label="${t('数据范围','Date range')}" hidden>
              <option value="all">${t('全部样本','All available posts')}</option>
              ${[7,30,90].map(n => `<option value="${n}">${t('近 ' + n + ' 天','Last ' + n + ' days')}</option>`).join('')}
            </select>
            <button type="button" data-si-refresh hidden>${refresh}${t('刷新','Refresh')}</button>
            <button type="button" data-si-disconnect hidden></button>
          </div>
        </div>
        <label class="si-copy-fallback" data-si-handoff hidden>${t('未能连接。复制下方地址，在能看到 XPilot 侧栏的 Chrome 窗口中新建标签页，粘贴地址并打开。','Could not connect. Copy this address into a new tab in the Chrome window where you see the XPilot sidebar.')}
          <input type="text" readonly>
        </label>
        <div class="si-stats"></div>
        <p data-si-rate></p>
        <details class="si-guide" data-si-guide>
          <summary>${helpIcon}${t('数据复盘怎么用？','How to use Analytics')}${drawIcon('m6 9 6 6 6-6')}</summary>
          <ol>
            <li><strong>${t('在电脑 Chrome 中登录 X','Sign in to X in desktop Chrome')}</strong>
              <p>${t('在同一个 Chrome 窗口里启用 XPilot 1.3.28 或更高版本，登录','Enable XPilot 1.3.28 or later, sign in to')} <a href="https://x.com/home" target="_blank" rel="noopener noreferrer">X</a>${t('，再打开本页。',', then open this page in the same Chrome profile.')}</p></li>
            <li><strong>${t('连接你的账号','Connect your account')}</strong>
              <p>${t('在本页搜索框下方点「连接 XPilot 插件」，核对账号后点「允许连接」。看到「XPilot 已连接」就可以直接分析。','Below the search field on this page, select “Connect XPilot”. Check your handle and approve the connection. If you see “XPilot connected”, you’re ready.')}</p></li>
            <li><strong>${t('查博主或看单帖','Check a creator or post')}</strong>
              <p>${t('在上方输入 @OpenAI 或粘贴一条推文链接，点「分析」。点「我的账号」可随时返回自己的报告。','Enter @OpenAI or paste a post link above, then select “Analyze”. Choose “My account” to return to your own report.')}</p></li>
          </ol>
          <p class="si-guide-note">${t('账号和单帖分析需有效试用或 Pro 会员。想先看看报告？点「热榜样本」，无需安装插件。','Account and post analytics require an active trial or Pro. Select “Trending sample” to explore the report without the extension.')}</p>
        </details>
      </section>
      <div data-si-post hidden></div>
      <p class="si-card si-none" hidden>${t('这段时间没有带发布时间的帖子，试试更长的时间范围。','No dated posts in this period. Try a longer range.')}</p>
      <div data-si-report hidden>
        <div class="si-grid">
          <section class="si-card si-chart">
            <div class="si-head"><h2>${t('发布时间分布', 'Posting heatmap')}</h2>
              <div class="si-controls">
                <select data-si-zone aria-label="${t('显示时区', 'Time zone')}">
                  <option value="local">${t('本地时间', 'Local time')}</option><option value="utc">UTC</option>
                </select>
                <select data-si-heat aria-label="${t('热力图指标', 'Heatmap metric')}"></select>
              </div>
            </div>
            <p data-si-basis></p>
            <div class="si-heat"></div>
            <div class="si-caption"><span>${t('格内为帖数，点击查看对应内容', 'Select a cell to see posts. Numbers show counts.')}</span>
              <span>${t('低','Low')}${[1,2,3,4,5].map(n => '<i data-level="' + n + '"></i>').join('')}${t('高','High')}</span>
            </div>
          </section>
          <section class="si-card si-bars"><div class="si-head"><h2>${t('时段对比', 'By time of day')}</h2>
            <span data-si-measure></span></div><p>${t('合并每周同一时段，按所选指标排序', 'Across all weekdays, ranked by the selected metric')}</p>
            <div data-si-bars></div>
          </section>
        </div>
        <section class="si-card si-results">
          <div class="si-head">
            <div class="si-summary"><h2 tabindex="-1">${t('帖子表现','Post performance')}</h2>
              <span data-si-count role="status"></span>
              <button type="button" data-si-clear hidden>${t('清除筛选', 'Clear filter')} ×</button>
            </div>
            <div class="si-controls">
              <select data-si-sort aria-label="${t('排序方式', 'Sort posts')}"></select>
              <button type="button" data-si-export>${save}${t('导出 CSV', 'Export CSV')}</button>
            </div>
          </div>
          <p class="si-compare" hidden></p>
          <div data-si-list></div>
          <div class="si-pages"><button type="button" data-si-prev>${t('上一页', 'Previous')}</button><span></span><button type="button" data-si-next>${t('下一页', 'Next')}</button></div>
        </section>
      </div>`;

    const rateLabel = () => t('点赞率', 'Like rate');
    const heatLabel = () => ({ count: t('发帖数', 'Posts'), mean: t('篇均曝光', 'Avg. views'), rate: rateLabel() });
    const formatValue = n => heat === 'rate' ? percent(n) : fmt(n);
    const options = (select, labels, active) => {
      select.innerHTML = Object.entries(labels).map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
      select.value = active;
    };
    function stamp(time, asUtc = utc) {
      return Number.isFinite(time) ? new Date(time).toLocaleString(locale, {
        year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone:asUtc ? 'UTC' : undefined,
      }) + (asUtc ? ' UTC' : '') : '';
    }
    const exportButton = q('[data-si-export]');
    const input = q('[data-si-input]');
    const range = q('[data-si-range]');
    if (bridge?.install) q('[data-si-install]').href = bridge.install;

    function resetReport() {
      selected = null;
      rows = inPeriod(data.rows, Number(range.value), data.at);
      overview = summarize(rows);
      const { measured, paired, total, median, rate } = overview;
      const hasValues = key => rows.some(r => r[key] != null);
      heat = measured ? 'mean' : 'count';
      sort = measured ? 'views' : hasValues('likes') ? 'likes' : 'time';
      const rates = paired ? { rate: rateLabel() } : {};
      options(q('[data-si-heat]'), {
        ...(measured ? { mean: heatLabel().mean } : {}), count: heatLabel().count, ...rates,
      }, heat);
      options(q('[data-si-sort]'), {
        ...(measured ? { views: t('曝光最高', 'Most views') } : {}), ...rates,
        ...(hasValues('likes') ? { likes: t('点赞最多', 'Most likes') } : {}),
        ...(hasValues('bookmarks') ? { bookmarks: t('收藏最多', 'Most bookmarks') } : {}),
        ...(hasValues('time') || sort === 'time' ? { time: t('最新发布', 'Newest') } : {}),
      }, sort);
      const text = [];
      if (measured !== rows.length) text.push(t(
        `${measured}/${rows.length} 篇可见曝光量，缺失值不参与曝光统计。`,
        `View counts available for ${measured}/${rows.length} posts. Missing values are excluded.`
      ));
      if (paired) text.push(t(
        `点赞率按 ${paired} 篇数据完整且曝光大于零的帖子计算，用总点赞数除以对应总曝光。`,
        `Like rate uses total likes divided by total views for ${totalPosts(paired)} with both values and positive views.`
      ));
      q('[data-si-rate]').textContent = text.join(' ');
      const cards = [
        [t('帖子数','Posts'), number.format(rows.length), t('去重后', 'After deduplication')],
        [t('总曝光','Total views'), fmt(total), total == null ? '—' : number.format(total)],
        [t('曝光中位数','Median views'), fmt(median), median == null ? '—' : number.format(median)],
        [rateLabel(), percent(rate), t('点赞 ÷ 曝光', 'Likes ÷ views') + ' · ' + totalPosts(paired)],
      ];
      q('.si-stats').innerHTML = rows.length ? cards.map(([label, value, hint]) =>
        `<div title="${hint}"><span>${label}</span><strong>${value}</strong></div>`).join('') : '';
      q('.si-none').hidden = rows.length > 0;
      q('[data-si-report]').hidden = !rows.length;
      q('.si-results .si-controls').append(exportButton);
      if (rows.length) renderCharts();
    }

    function renderCharts() {
      groups = groupHours(rows, utc, field);
      const { cells, slots, timed } = groups;
      const zone = utc ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone || t('本地时间', 'Local time');
      q('[data-si-basis]').textContent = t(`${zone} · ${timed}/${rows.length} 篇有发布时间。样本表现仅作参考。`,
        `${zone} · ${timed}/${rows.length} posts timed. Past results may not repeat.`);
      q('[data-si-measure]').textContent = heatLabel()[heat];
      const peak = Math.max(...cells.map(g => g[heat] || 0));
      const slotPeak = Math.max(...slots.map(g => g[heat] || 0));
      let html = '<span></span>' + slots.map(({ index }) => `<span>${pad(index * 3)}</span>`).join('');
      for (const group of cells) {
        const { index, count } = group;
        if (index % 8 === 0) html += `<span>${days[index / 8]}</span>`;
        const label = span(index) + ' · ' + totalPosts(count) + ' · ' + heatLabel()[heat] + ' ' + formatValue(group[heat]);
        const level = !count || group[heat] == null ? 0 : 1 + Math.round(4 * Math.sqrt(group[heat] / (peak || 1)));
        const digits = count > 999 ? compact.format(count) : count;
        html += `<button type="button" data-si-cell="${index}" title="${label}" aria-label="${label}" data-level="${level}" ${count ? '' : 'disabled'}>${count ? digits : ''}</button>`;
      }
      const missing = `<p class="si-missing">${t('当前样本缺少发布时间，可在下方查看帖子表现。', 'No post times available. See individual post performance below.')}</p>`;
      q('.si-heat').innerHTML = timed ? html : '';
      q('.si-heat').hidden = !timed;
      q('.si-caption').hidden = !timed;
      q('.si-bars').hidden = !timed;
      q('.si-grid').classList.toggle('si-untimed', !timed);
      q('.si-chart .si-controls').hidden = !timed;
      q('.si-chart .si-missing')?.remove();
      if (!timed) q('.si-chart').insertAdjacentHTML('beforeend', missing);
      q('[data-si-bars]').innerHTML = slots.slice().sort((a, b) => (b[heat] ?? -1) - (a[heat] ?? -1))
        .map(group => {
          const size = Math.round(100 * (group[heat] || 0) / (slotPeak || 1));
          return `<button type="button" data-si-slot="${group.index}" ${group.count ? '' : 'disabled'}><span>${hourRange(group.index)}</span>
            <i><b style="width:${size}%"></b></i><small>${totalPosts(group.count)}</small><strong>${group.count ? formatValue(group[heat]) : '—'}</strong></button>`;
        }).join('');
      updateResults();
    }

    function updateResults() {
      const group = selected && groups[selected.type][selected.index];
      const list = group ? group.items : rows;
      const name = selected ? (selected.type === 'cells' ? span(selected.index) : hourRange(selected.index)) + ' · ' : '';
      for (const key of ['cell', 'slot']) {
        root.querySelectorAll('[data-si-' + key + ']').forEach(button => {
          const on = selected?.type === key + 's' && selected.index === Number(button.getAttribute('data-si-' + key));
          button.setAttribute('aria-pressed', String(on));
        });
      }
      const weight = row => row[field] == null || !row.views ? null : row[field] / row.views;
      const rank = row => (sort === 'rate' ? weight(row) : row[sort]) ?? -1;
      ordered = list.slice().sort((a, b) => rank(b) - rank(a) || (b.views ?? -1) - (a.views ?? -1));
      q('[data-si-clear]').hidden = !selected;
      q('[data-si-count]').textContent = name + totalPosts(ordered.length);
      const comparison = q('.si-compare');
      comparison.hidden = !group;
      comparison.innerHTML = group ? `${t('该时段篇均曝光', 'Avg. views in this window')} <strong>${fmt(group.mean)}</strong>
        ${t('全部帖子篇均曝光', 'Overall avg. views')} <strong>${fmt(overview.mean)}</strong>
        ${rateLabel()} <strong>${percent(group.rate)}</strong>
        ${group.count < 3 ? t('样本不足 3 篇，建议查看更多时段。', 'Fewer than 3 posts. Check other time windows too.') : ''}` : '';
      page = 0;
      renderPage();
    }

    function renderPage() {
      const start = page * limit;
      const labels = [t('曝光', 'Views'), t('点赞', 'Likes'), t('收藏', 'Saves'), rateLabel()];
      const heading = `<div class="si-row si-labels"><span>${t('内容', 'Post')}</span>${labels.map(l => '<span>' + l + '</span>').join('')}<span></span></div>`;
      q('[data-si-list]').innerHTML = heading + ordered.slice(start, start + limit).map((row, i) => {
        const ratio = row[field] != null && row.views ? row[field] / row.views : null;
        const values = [fmt(row.views), fmt(row.likes), fmt(row.bookmarks), percent(ratio)];
        const content = esc(row.title);
        const title = row.url ? `<a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${content}</a>` : `<span>${content}</span>`;
        return `<div class="si-row"><div class="si-entry"><b>${start + i + 1}</b>
          <div>${title}<small>${esc([row.handle, stamp(row.time)].filter(Boolean).join(' · '))}
            <button type="button" data-si-inspect="${start + i}">${t('单帖复盘','Analyze post')}</button></small></div></div>
          ${values.map((value, j) => `<div class="si-value"><small>${labels[j]}</small>${value}</div>`).join('')}
          <button type="button" data-si-write="${start + i}">${pen}${t('参考写作', 'Use idea')}</button></div>`;
      }).join('');
      q('.si-pages').hidden = ordered.length <= limit;
      q('.si-pages span').textContent = (page + 1) + ' / ' + Math.ceil(ordered.length / limit);
      q('[data-si-prev]').disabled = page === 0;
      q('[data-si-next]').disabled = (page + 1) * limit >= ordered.length;
    }

    function showPost() {
      const row = data.rows[0];
      ordered = [row];
      const container = q('[data-si-post]');
      const metrics = [
        ['likes', t('点赞', 'Likes')], ['bookmarks', t('收藏', 'Bookmarks')],
        ['replies', t('回复', 'Replies')], ['reposts', t('转帖', 'Reposts')],
      ];
      const peak = Math.max(1, ...metrics.map(([key]) => row[key] || 0));
      const elapsed = row.time && data.at ? (data.at - row.time) / 3600000 : 0;
      const speed = elapsed >= 0.1 && row.views != null ? row.views / elapsed : null;
      const unavailable = t('暂未提供', 'Not available');
      const exact = n => n == null ? '—' : number.format(n);
      const short = row.handle && row.handle.slice(1);
      container.innerHTML = `
        <section class="si-card si-original">
          <div class="si-head"><h2>${t('帖子内容','Post')}</h2>
            <a class="si-link" target="_blank" rel="noopener noreferrer" href="${esc(row.url)}">${t('查看原帖','View on X')}${arrow}</a>
          </div>
          <p class="si-title">${esc(row.title)}</p>
          <p>${esc(row.handle)} · ${t('发布于 ', 'Posted ')}${esc(stamp(row.time, false) || unavailable)}</p>
          <div class="si-controls">
            <button type="button" class="si-primary" data-si-write="0">${pen}${t('参考写作','Use idea')}</button>
            ${short ? `<button type="button" data-si-author>${user}${t('分析该博主', 'Analyze author')}</button>` : ''}
          </div>
        </section>
        <section class="si-card si-post-stats">
          <div class="si-head"><h2>${t('曝光和互动', 'Reach and interactions')}</h2><div class="si-controls"></div></div>
          <div class="si-stats">
            <div data-si-metric="views" title="${exact(row.views)}"><span>${t('总曝光', 'Views')}</span><strong>${fmt(row.views)}</strong></div>
            <div data-si-metric="speed" title="${exact(speed)}"><span>${t('平均每小时曝光', 'Avg. views / hour')}</span><strong>${fmt(speed)}</strong></div>
          </div>
          <div class="si-table">
            <div><span>${t('互动类型', 'Action')}</span><span></span><span>${t('次数', 'Count')}</span><span>${t('占曝光比', 'Per view')}</span></div>
            ${metrics.map(([key, label]) => `<div data-si-metric="${key}"><span>${label}</span>
              <i><b style="width:${100 * (row[key] || 0) / peak}%"></b></i>
              <strong title="${exact(row[key])}">${fmt(row[key])}</strong><span>${percent(ratio(row[key],row.views))}</span></div>`).join('')}
          </div>
          <p>${t('占曝光比为该项互动次数除以总曝光。横条按互动次数对比。缺失数据用「—」表示。', 'Rates divide each action count by views. Bars compare action counts. Unavailable values show as —.')}</p>
          ${row.views != null && elapsed > 0 && elapsed < 0.1 ? `<p>${t('发布未满 6 分钟，暂不估算小时曝光。','Hourly averages start six minutes after publication.')}</p>` : ''}
        </section>`;
      q('.si-post-stats .si-controls').append(exportButton);
      container.hidden = false;
    }

    const errors = {
      missing: t('请在能看到 XPilot 侧栏的 Chrome 窗口中打开本页。应用内置浏览器无法使用 Chrome 插件。', 'Open this page in the Chrome window where you see the XPilot sidebar. In-app browsers cannot use your Chrome extensions.'),
      upgrade: t('分析账号和帖子需要有效的 XPilot 试用或 Pro 会员。启用后请重试，也可以先查看热榜样本。', 'Account and post analytics require an active XPilot trial or Pro pass. Retry after activation or explore the trending sample.'),
      connect: t('连接后，本次浏览器会话内打开复盘页会自动读取近期帖子。你可以随时断开连接。', 'Once connected, your recent posts load automatically for this browser session. You can disconnect at any time.'),
      login: t('请在同一浏览器中登录 X，再回到这里重试。', 'Sign in to X in this browser, then return here and retry.'),
      loading: t('X 页面正在加载。请等待主页显示后再试。', 'X is loading. Retry after your home timeline appears.'),
      switched: t('X 登录账号已变化。请确认当前账号并重新授权。', 'Your signed-in X account changed. Check the active account and reconnect.'),
      limited: t('X 暂时限制了请求，请稍后再试。', 'X has temporarily limited requests. Try again later.'),
      empty: t('没有找到可用的帖子。请检查账号或链接，或稍后重试。', 'No posts were available. Check the account or link and retry.'),
      unavailable: t('暂时无法获取数据。请检查 X 和 XPilot 插件后重试。', 'Data is unavailable. Check X and the XPilot extension and retry.'),
      protected: t('当前账号无权查看这些内容。请检查 X 上的可见范围。', 'This content is not visible to your signed-in account. Check its visibility on X.'),
      cancelled: t('授权已取消。连接后才会显示账号和帖子数据。', 'Authorization was cancelled. Connect to view account and post data.'),
      timeout: t('等待插件响应超时。请检查插件和 X 标签页后重试。', 'The extension took too long. Check XPilot and the X tab and retry.'),
      busy: t('插件正在处理另一项请求，请稍后重试。', 'The extension is handling another request. Try again shortly.'),
      invalid: t('请输入有效的 @用户名、X 主页或帖子链接。', 'Enter a valid @handle, X profile or post link.'),
      sample: t('热榜样本暂时不可用，请稍后重试。', 'The trending sample is unavailable. Please try again later.'),
      selection: t('这组结果没有可分析的曝光数据，请更换筛选条件。', 'No view counts in this selection. Try another filter in Discover.'),
    };
    const heading = () => {
      if (target.kind === 'sample') return target.filtered ? t('选题库筛选结果', 'Filtered posts from Discover') : t('热榜样本','Trending sample');
      if (target.kind === 'post') return [t('单帖复盘','Post analysis'), data?.handle].filter(Boolean).join(' · ');
      if (target.kind === 'author') return t('博主复盘','Creator analytics') + ' · @' + target.handle;
      return [t('我的账号','My account'), data?.handle].filter(Boolean).join(' · ');
    };
    const control = (key, show) => { q('[data-si-' + key + ']').hidden = !show; };

    function setState(state, message = '') {
      const ready = state === 'ready';
      const pending = state === 'pending';
      const sample = target.kind === 'sample';
      const setup = ['connect','cancelled','switched'].includes(state);
      const uncertain = grant === 'unknown';
      const showAccess = !pending && !retryDisconnect;
      root.dataset.state = state;
      q('.si-source').setAttribute('aria-busy', String(pending));
      q('[data-si-source]').textContent = state === 'missing' ? t('当前浏览器未检测到 XPilot','XPilot not detected in this browser') : heading();
      const guide = q('[data-si-guide]');
      guide.hidden = pending;
      guide.open = setup || ['missing','login','loading','upgrade'].includes(state);
      q('.si-copy-fallback').hidden = true;
      q('[data-si-status]').textContent = message || (uncertain && !sample
        ? t('无法确认授权状态。你仍可撤销本次会话的授权。','Access is unconfirmed. You can still revoke access for this session.') : '');
      q('[data-si-error]').textContent = errors[state] || '';
      q('.si-icon').innerHTML = pending ? refresh : sample ? sampleIcon : ready ? user : plug;
      q('[data-si-self]').setAttribute('aria-pressed', String(target.kind === 'self'));
      q('[data-si-reset]').setAttribute('aria-pressed', String(sample && !target.filtered));
      control('connect', grant === 'none' && showAccess);
      control('connected', grant === 'active' && showAccess);
      control('copy-link', state === 'missing');
      control('install', state === 'missing' && !localPreview && bridge?.install);
      control('upgrade', state === 'upgrade');
      control('login', state === 'login' || state === 'loading');
      control('retry', retryDisconnect || (!pending && !ready && !setup && !['missing','invalid','selection'].includes(state)));
      q('[data-si-disconnect]').textContent = uncertain ? t('撤销授权','Revoke access') : t('断开连接','Disconnect');
      control('disconnect', grant !== 'none' && showAccess);
      control('refresh', ready && !sample);
      control('range', ready && !sample && data.kind !== 'post' && data.at && data.rows.some(row => row.time != null));
    }

    // Clear personal text and metrics immediately, including hidden DOM, on
    // every source change. A late response must never repaint the wrong account.
    function begin(next, message) {
      retryDisconnect = false;
      target = next;
      data = groups = overview = selected = null;
      rows = ordered = [];
      range.value = 'all';
      clearInputError();
      q('[data-si-post]').hidden = q('[data-si-report]').hidden = q('.si-none').hidden = true;
      q('.si-results .si-controls').append(exportButton);
      for (const node of root.querySelectorAll('.si-stats, [data-si-post], [data-si-rate], [data-si-list], [data-si-basis], .si-heat, [data-si-bars], [data-si-count], .si-compare, .si-pages span')) {
        node.replaceChildren();
      }
      setState('pending', message);
      return ++serial;
    }

    function showReady(result) {
      data = result;
      const when = data.at ? stamp(data.at, false) : '';
      const time = when ? t('本地时间 ', 'Local time ') + when : '';
      const origin = {
        sample: t('按帖子 ID 去重，仅含有曝光数据的上榜内容', 'Ranked posts with views, deduplicated by ID'),
        self: data.cached
          ? t('近 30 天内已同步的原创帖，刷新可获取最新一页', 'Synced originals from the last 30 days. Refresh to fetch the latest page.')
          : t('X 时间线最新一页的原创帖', 'Original posts from the latest page on X'),
        author: t('公开时间线最新一页的原创帖', 'One available page of recent public posts from this creator'),
        post: t('来自 XPilot 插件', 'From the XPilot extension'),
      };
      const source = data.source === 'snapshot' ? t('快照','Snapshot') : data.cached ? t('缓存','Cached') : '';
      const partial = data.partial ? t('仅涵盖部分帖子','Partial coverage') : '';
      setState('ready', [source, time, origin[data.kind], partial].filter(Boolean).join(' · '));
      if (data.kind === 'post') showPost();
      else resetReport();
    }

    async function sampleReport(subset) {
      const ticket = begin({kind:'sample', filtered:Boolean(subset)}, t('正在读取榜单…','Loading rankings…'));
      let result;
      try { result = fromBoards(subset || await ctx.boards()); } catch {}
      if (ticket !== serial) return;
      if (!result?.rows.length) return setState(subset ? 'selection' : 'sample');
      showReady(result);
    }

    // The worker accepts one request per origin. A pasted link can arrive while
    // the automatic account read is still running. Only queue the latest lookup.
    let inFlight;
    async function request(next, action = 'read', force = false) {
      const pendingText = {
        read: t('正在通过插件读取 X 数据…', 'Reading from X through XPilot…'),
        connect: t('请在 XPilot 插件中确认授权，完成后这里会自动更新。', 'Approve access in XPilot. The report will load automatically.'),
        disconnect: t('正在断开连接…','Disconnecting…'),
      };
      const ticket = begin(next, pendingText[action]);
      if (!bridge?.request) {
        grant = 'none';
        setState('missing');
        if (action === 'connect') showHandoff();
        return;
      }
      // A grant survives page reloads and can be saved before the first read
      // fails. Keep revocation available even if the user switches to a sample.
      if (action !== 'read' || grant !== 'active') grant = 'unknown';
      let response, pending;
      try {
        if (inFlight && action !== 'disconnect') {
          await inFlight.catch(() => {});
          if (ticket !== serial) return;
        }
        pending = bridge.request({action, target:next, ...(force ? {refresh:true} : {})});
        inFlight = pending;
        response = await pending;
      } catch { response = {ok:false,error:'unavailable'}; }
      finally { if (inFlight === pending) inFlight = null; }
      if (ticket !== serial) return;
      if (!response?.ok) {
        const error = Object.hasOwn(errors, response?.error) ? response.error : 'unavailable';
        retryDisconnect = action === 'disconnect';
        grant = 'unknown';
        if (!retryDisconnect) {
          if (['connect','switched','cancelled','missing'].includes(error)) grant = 'none';
          // Only the authorized post reader can return these content errors.
          if (['protected','limited','empty','upgrade'].includes(error)) grant = 'active';
        }
        setState(error, action === 'disconnect' ? t('未能确认断开状态。','Disconnection could not be confirmed.') : '');
        if (error === 'missing' && action === 'connect') showHandoff();
        return;
      }
      if (action === 'disconnect') {
        grant = 'none';
        input.value = '';
        return setState('connect', t('已断开连接。','Disconnected.'));
      }
      grant = 'active';
      const result = fromConnection(response, next);
      if (!result) return setState(response.rows?.length ? 'unavailable' : 'empty');
      showReady(result);
    }

    function open(subset) {
      if (subset?.filtered) {
        input.value = '';
        return sampleReport(subset);
      }
      if (!serial || (target.kind === 'self' && root.dataset.state === 'ready')) return request(self);
    }

    q('.si-query').addEventListener('submit', e => {
      e.preventDefault();
      const query = input.value.trim();
      if (!query || !bridge?.parse) {
        input.value = '';
        return request(self);
      }
      const next = bridge.parse(query);
      if (!next) {
        input.setAttribute('aria-invalid','true');
        q('[data-si-input-error]').textContent = errors.invalid;
        input.focus();
        return;
      }
      input.value = next.kind === 'post' ? 'https://x.com/i/status/' + next.id : '@' + next.handle;
      request(next);
    });
    function clearInputError() {
      input.removeAttribute('aria-invalid');
      q('[data-si-input-error]').textContent = '';
    }
    input.addEventListener('input', clearInputError);
    range.onchange = resetReport;

    const studioLink = location.origin + location.pathname + '#insights';
    function showHandoff() {
      const fallback = q('[data-si-handoff]');
      fallback.hidden = false;
      const field = fallback.querySelector('input');
      field.value = studioLink;
      field.focus();
      field.select();
    }
    q('[data-si-copy-link]').addEventListener('click', async () => {
      const copied = await ctx.copy(studioLink);
      if (root.dataset.state !== 'missing') return;
      if (copied) return ctx.toast(t('已复制，请粘贴到电脑 Chrome 的地址栏','Link copied. Paste it into desktop Chrome.'));
      showHandoff();
    });

    q('[data-si-heat]').onchange = e => { heat = e.target.value; renderCharts(); };
    q('[data-si-zone]').onchange = e => { utc = e.target.value === 'utc'; selected = null; renderCharts(); };
    q('[data-si-sort]').onchange = e => { sort = e.target.value; updateResults(); };
    root.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn || btn.disabled) return;
      const d = btn.dataset;
      if ('siSelf' in d) { input.value = ''; return request(self); }
      if ('siReset' in d) { input.value = ''; return sampleReport(); }
      if ('siRetry' in d) {
        if (retryDisconnect) return request(self, 'disconnect');
        return target.kind === 'sample' ? sampleReport() : request(target, 'read', true);
      }
      if ('siConnect' in d) return request(target.kind === 'sample' ? self : target, 'connect');
      if ('siDisconnect' in d) { input.value = ''; return request(self, 'disconnect'); }
      if ('siRefresh' in d) return request(target, 'read', true);
      if ('siAuthor' in d && data?.handle) {
        input.value = data.handle;
        return request({kind:'author',handle:data.handle.slice(1)});
      }
      if (!data) return;
      if ('siInspect' in d) {
        const row = ordered[Number(d.siInspect)];
        input.value = row.url;
        q('.si-source').scrollIntoView({block:'start'});
        return request({kind:'post',id:row.id});
      }
      if ('siExport' in d) download(exportCsv(ordered), 'xpilot-posts.csv');
      if ('siCell' in d || 'siSlot' in d || 'siClear' in d) {
        selected = 'siClear' in d || btn.getAttribute('aria-pressed') === 'true' ? null :
          { type: 'siCell' in d ? 'cells' : 'slots', index: Number(d.siCell ?? d.siSlot) };
        updateResults();
        const heading = q('.si-results h2');
        heading.focus({ preventScroll: true });
        q('.si-results').scrollIntoView({ block: 'start' });
      }
      if ('siPrev' in d || 'siNext' in d) {
        page += 'siPrev' in d ? -1 : 1;
        renderPage();
        q('.si-results').scrollIntoView({ block: 'start' });
      }
      if ('siWrite' in d) {
        const row = ordered[Number(d.siWrite)];
        const note = [row.views == null ? '' : t('曝光 ', 'Views ') + number.format(row.views), row.likes == null ? '' : t('点赞 ', 'Likes ') + number.format(row.likes)].filter(Boolean).join(' · ');
        ctx.write({ title: row.title, url: row.url, handle: row.handle, note });
      }
    });
    return { open };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { fromBoards, fromConnection, summarize, groupHours, exportCsv, inPeriod, ratio };
  else window.XPilotInsights = { mount };
})();
