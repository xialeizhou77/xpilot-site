'use strict';
// Build each game from a single published snapshot. Don't infer views from
// a rank or an hourly metric. A post can appear on several different boards.
(() => {
  const keys = ['speed', 'small', 'articles', 'overseas', 'views', 'rising'];
  function shuffled(items, random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function deck(data, random = Math.random) {
    const seen = new Set();
    const groups = [];
    for (const key of shuffled(keys, random)) {
      const rows = (data?.lists?.[key] || []).filter(row => {
        const id = row?.url?.match(/^https:\/\/x\.com\/(?:\w+|i\/web)\/status\/(\d+)(?:[/?#]|$)/)?.[1];
        if (!id || seen.has(id) || !row.title?.trim() || !Number.isSafeInteger(row.views) || row.views < 1) return false;
        // English HTML previews can have only a media label until a full snapshot arrives.
        if (!row.originalTitle && /^(?:Post|Video|Photo|Article) by @\w+(?: · [\d:]+)?$/.test(row.title)) return false;
        seen.add(id);
        return true;
      }).map(row => row.titleIsFallback && row.originalTitle
        ? { ...row, title:row.originalTitle, excerpt:row.originalExcerpt }
        : row);
      if (rows.length) groups.push({key, rows:shuffled(rows, random)});
    }
    return groups;
  }

  // Pair posts on the same board, rotating boards between questions.
  function rounds(groups, limit = 5) {
    const pool = groups.map(({key, rows}) => ({key, rows:[...rows]}));
    const questions = [];
    while (pool.length && questions.length < limit) {
      const group = pool.shift();
      const first = group.rows.pop();
      if (!first) continue;
      const next = group.rows.findIndex(row => row.views !== first.views);
      if (next < 0) continue;
      const [second] = group.rows.splice(next, 1);
      questions.push({key:group.key, pair:[first, second], winner:first.views > second.views ? 0 : 1});
      if (group.rows.length > 1) pool.push(group);
    }
    return questions;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {deck, rounds};
    return;
  }
  const play = document.getElementById('flight-play');
  const shuffle = document.getElementById('flight-shuffle');
  if (!play || !shuffle || !window.XPilotInspector) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (a,b) => zh ? a : b;
  const dialog = document.createElement('dialog');
  dialog.id = 'flight-quiz';
  dialog.setAttribute('closedby','any');
  dialog.setAttribute('aria-labelledby','fq-question');
  dialog.innerHTML = `
    <div class="fq-tools"><strong>${t('爆款猜猜看','Guess the hit')}</strong>
      <span id="fq-progress"></span>
      <button type="button" id="fq-close" aria-label="${t('关闭','Close')}">×</button>
    </div>
    <h2 id="fq-question" tabindex="-1">${t('哪条的总曝光更高？','Which post got more views?')}</h2>
    <p id="fq-date"></p>
    <div class="fq-options">
      ${['A','B'].map(letter=>`<button class="fq-choice" type="button">
        <b>${letter}</b><span dir="auto"></span><small></small><strong hidden></strong>
      </button>`).join('')}
    </div>
    <div id="fq-message" role="status"></div>
    <div id="fq-buttons" hidden>
      <button type="button" id="fq-lookup">${t('拆解胜出帖','Inspect winner')}</button>
      <button type="button" id="fq-next"></button>
    </div>`;
  document.body.append(dialog);
  const $ = id => dialog.querySelector('#fq-' + id);
  const choices = Array.from(dialog.querySelectorAll('.fq-choice'));
  let data, game, index, score, lastPost;
  function showQuestion() {
    const question = game[index];
    $('progress').textContent = (index + 1) + ' / ' + game.length;
    const board = window.XPilotInspector.analyzeBoardEntry(question.pair[0],question.key,data,zh).boardLabel;
    const time = new Date(data.at).toLocaleString(zh ? 'zh-CN' : 'en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    $('date').textContent = board + ' · ' + t('采集于 ','Sampled ') + time;
    $('message').textContent = t('选一条，揭晓上榜时的真实数据。','Pick a post to reveal the recorded views.');
    $('buttons').hidden = true;
    choices.forEach((button,i) => {
      const row = question.pair[i];
      button.disabled = false;
      button.classList.remove('won');
      button.querySelector('span').textContent = row.title;
      button.querySelector('small').textContent = row.handle || row.author || 'X';
      button.querySelector('strong').hidden = true;
    });
    if (!dialog.open) dialog.showModal();
    $('question').focus();
    dialog.scrollTop = 0;
  }

  function start() {
    data = window.__xpBoardsData;
    game = rounds(deck(data));
    if (!game.length) return;
    index = score = 0;
    showQuestion();
  }
  choices.forEach((button,choice) => button.addEventListener('click', () => {
    const {pair, winner} = game[index];
    const correct = choice === winner;
    if (correct) score++;
    const done = index === game.length - 1;
    choices.forEach((item,i) => {
      item.disabled = true;
      item.classList.toggle('won',i === winner);
      const count = item.querySelector('strong');
      count.hidden = false;
      count.textContent = pair[i].views.toLocaleString('en-US') + t(' 次曝光',' views');
    });
    const label = winner ? 'B' : 'A';
    const lead = (pair[winner].views - pair[1-winner].views).toLocaleString('en-US');
    $('message').textContent = (correct ? t('猜对了！','Correct! ') : t('可惜！','So close! ')) +
      t(label + ' 多了 ' + lead + ' 次曝光。', label + ' won by ' + lead + ' views. ') +
      (done ? t('最终得分 ','Final score ') : t('得分 ','Score ')) + score + '/' + (index+1);
    $('next').textContent = done ? t('再玩一局 ↻','Play again ↻') : t('下一题 →','Next →');
    $('buttons').hidden = false;
    $('next').focus();
  }));
  $('next').addEventListener('click', () => { if (++index < game.length) showQuestion(); else start(); });
  $('close').addEventListener('click', () => dialog.close());
  $('lookup').addEventListener('click', () => {
    const {key,pair,winner} = game[index];
    window.XPilotInspector.open({rows:pair, index:winner, boardKey:key, data});
  });
  play.addEventListener('click',start);
  shuffle.addEventListener('click', () => {
    const source = window.__xpBoardsData;
    const groups = deck(source);
    const group = groups.find(g => g.rows.some(row => row.url !== lastPost)) || groups[0];
    if (!group) return;
    const {key,rows} = group;
    if (rows[0].url === lastPost) rows.push(rows.shift());
    lastPost = rows[0].url;
    window.XPilotInspector.open({rows, boardKey:key, data:source});
  });
  function sync() {
    const pool = deck(window.__xpBoardsData);
    play.hidden = rounds(pool, 1).length === 0;
    shuffle.hidden = pool.length === 0;
  }
  sync();
  window.addEventListener('xp-boards-ready', sync);
})();
