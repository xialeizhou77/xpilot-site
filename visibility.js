'use strict';

(() => {
  const { parseHandle, evaluate, guidedEvidence } = window.XPilotVisibility;
  const byId = id => document.getElementById('xv-' + id);
  const form = byId('form');
  if (!form) return;
  const field = byId('handle');
  const submit = form.querySelector('button');
  const info = byId('info');
  const result = byId('result');
  const dialog = byId('dialog');
  const cloud = document.getElementById('visibility').dataset.cloud === 'true' && location.protocol !== 'file:';
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (cn, en) => zh ? cn : en;
  const labels = {
    clear:t('可见','Visible'), limited:t('有异常','Anomaly'), unknown:t('无法判断','Unknown'),
  };
  const reasons = {
    noSuggestions:t('未取得有效的搜索建议。','No usable typeahead response.'),
    suggested:t('下拉候选中有完全匹配的用户名。','An exact handle appeared in suggestions.'),
    notSuggested:t('有其他候选，但未见这个用户名。','Suggestions appeared without this handle.'),
    noTimeline:t('未取得主页原创帖样本。','No profile timeline sample.'),
    noOriginals:t('近 7 天没有可核对的原创帖。','No eligible originals in the past week.'),
    noSearch:t('没有可对照的帖子搜索结果。','No usable search sample.'),
    searchIncomplete:t('结果未翻完，不能确认帖子缺失。','Search coverage is incomplete.'),
    fewOriginals:t('需要至少 2 条发布满 15 分钟的原创帖才能判断缺失。','A negative result requires two originals at least 15 minutes old.'),
    noReplies:t('没有可核对的他人对话样本。','No eligible replies to other accounts.'),
    noReplyData:t('未取得可核对的回复。','No reliable reply sample.'),
    threadIncomplete:t('未读完整个对话或折叠区。','Incomplete thread or folded replies.'),
    replyRules:t('原帖限制回复或回复权限不明。','Reply settings are restricted or unknown.'),
    replySeen:t('在原帖对话中找到了同一条回复。','The exact reply appeared under its parent.'),
    replyMissing:t('两种排序及折叠区均已查完，仍未找到该回复。','Missing in both complete views, including folded groups.'),
    rankUnavailable:t('未确认回复在原帖下可见，无法判断排序。','Ranking requires a visible reply.'),
    defaultVisible:t('默认排序中直接可见。','Visible in the default order.'),
    folded:t('仅在默认排序的折叠区找到。','Found in a folded group in the default view.'),
    chronologicalOnly:t('最新排序可见，完整默认列表中未见。','Visible by recency but absent in the full default list.'),
  };
  const errors = {
    invalid:t('请输入有效的 X 用户名或主页链接。','Enter a valid X username or profile link.'),
    unconfigured:cloud ? t('云端采样尚未启用。当前可手动核对。','Cloud sampling is disabled. You can check manually here.')
      : t('未连接到扩展。自动检测需在 Chrome 中启用 XPilot 1.3.23 或更新版本。当前可手动核对。','No extension connected. Automatic checks require XPilot 1.3.23 or later in Chrome. You can check manually here.'),
    rate:t('暂时达到检测上限，请稍后再试。','Check limit reached. Try again later.'),
    login:t('请在 Chrome 中登录另一个 X 账号后重试。','Sign in to another X account in Chrome to retry.'),
    self:t('本人视角无法代表其他人。请换另一个 X 账号检测。','Use a different X account to check public visibility.'),
    busy:t('已有检测进行中，请稍后再试。','A check is already running. Try again later.'),
    cancelled:t('已取消本次检测。','Check cancelled.'),
    unavailable:t('没有收到可靠的 X 页面数据。请稍后再试，或手动核对。','No reliable X observations. Retry later or check manually.'),
    missing:t('找不到该账号，请先确认用户名。','Account not found. Verify the username.'),
    protected:t('该账号受保护，无法从公开页面检测。','This account is protected. No public result is available.'),
    unverified:t('无法确认该账号的公开状态。','Could not confirm a public profile.'),
    observerRequired:t('请先从另一个账号确认主页公开可见。','Verify the public profile from another account first.'),
    wrongAuthor:t('请确认帖子或回复链接属于目标账号。','Use a post or reply link from the target account.'),
    badLink:t('请填写完整的 X 帖子链接，每行一条。','Use one full X post URL per line.'),
    oldPost:t('请选用近 7 天内发布的帖子和回复。','Use posts and replies from the past 7 days.'),
    needSample:t('请至少核对一项，未检查的项目可留空。','Check at least one item. You can skip the rest.'),
    needPair:t('请同时填写回复与原帖的链接。','Enter both the reply and its parent post URL.'),
    wrongParent:t('原帖应来自另一个账号，并早于回复。','The parent must be an earlier post by another account.'),
  };

  const installedId = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
  // A development server can advertise the local unpacked extension on loopback.
  const devId = location.origin === 'http://127.0.0.1:8141'
    && document.querySelector('meta[name="xpilot-dev-extension"]')?.content;
  const ids = /^[a-p]{32}$/.test(devId) ? [devId, installedId] : [installedId];
  let pending, current = '', manualUser = '';

  function message(id, payload, ms, signal) {
    return new Promise(resolve => {
      const fail = () => finish(null);
      const timer = setTimeout(fail, ms);
      function finish(response) {
        clearTimeout(timer);
        signal.removeEventListener('abort', fail);
        resolve(response);
      }
      if (signal.aborted || !window.chrome?.runtime?.sendMessage) return fail();
      signal.addEventListener('abort', fail, { once:true });
      try {
        chrome.runtime.sendMessage(id, payload, res => finish(chrome.runtime.lastError ? null : res));
      } catch { fail(); }
    });
  }

  async function fromBrowser(handle, signal) {
    for (const id of ids) {
      const ping = await message(id, {type:'XPILOT_VISIBILITY_PING'}, 1800, signal);
      if (signal.aborted) throw Error('cancelled');
      if (!ping?.ok || ping.version !== 1) continue;
      info.textContent = t('请在 XPilot 扩展页确认。检测期间会临时打开 X 页面。','Confirm in XPilot. It will open temporary X tabs for this check.');
      const reply = await message(id, {type:'XPILOT_VISIBILITY_SCAN',handle}, 120000, signal);
      if (reply?.ok !== true) throw Error(reply?.error || 'unavailable');
      return evaluate(handle, reply.evidence, Date.now());
    }
    throw Error('unconfigured');
  }

  async function fromCloud(handle, request) {
    const timer = setTimeout(() => request.abort(), 27000);
    try {
      const response = await fetch('https://visibility.xpilot.one/check', {
        method:'POST', credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer',
        signal:request.signal, headers:{'Content-Type':'application/json'}, body:JSON.stringify({ handle }),
      });
      const data = await response.json();
      if (!response.ok || data?.ok !== true) throw Error(data?.error || 'unavailable');
      if (!Number.isSafeInteger(data.at) || Math.abs(data.at - Date.now()) > 15 * 60000) throw Error('unavailable');
      return evaluate(handle, data.evidence, data.at);
    } finally { clearTimeout(timer); }
  }

  function renderCheck(li, check, index) {
    const badge = li.querySelector('strong');
    const link = li.querySelector('button');
    badge.dataset.state = check.state;
    badge.textContent = labels[check.state];
    if (check.state === 'limited') {
      badge.textContent = [t('未出现','Absent'),t('未搜到','Not found'),t('疑似隐藏','Possibly hidden'),
        check.reason === 'folded' ? t('已折叠','Folded') : t('排序有差异','Order differs')][index];
    }
    let text = reasons[check.reason];
    if (check.reason === 'postsFound') text = t('主页抽查 ' + check.count + ' 条，搜索命中 ' + check.found + ' 条。', check.found + ' of ' + check.count + ' sampled IDs found.');
    if (check.reason === 'postsMissing') text = t('搜索覆盖了采样时段，' + check.count + ' 条原创帖均未命中。','No matches for ' + check.count + ' originals in a complete search.');
    if (check.sampled > 1) text += t(' 共核实 ' + check.sampled + ' 条，异常 ' + check.flags + ' 条。',' ' + check.flags + ' of ' + check.sampled + ' replies flagged.');
    li.querySelector('p').textContent = text;
    link.hidden = !check.id;
    link.textContent = check.parentId ? t('查看原帖 ↗','Parent post ↗') : t('查看样本 ↗','Sample post ↗');
    link.onclick = check.id ? () => openX('/i/status/' + (check.parentId || check.id)) : null;
  }

  function display(report, mode) {
    const { handle, checks, completed, limited, score, at, blocked } = report;
    if (blocked) { info.textContent = errors[blocked]; return; }
    showMethod(false);
    const verdict = !completed ? t('证据不足，暂不评分','Insufficient evidence')
      : limited ? t(limited + ' 项可见性异常',limited + (limited === 1 ? ' anomaly' : ' anomalies'))
        : t('已测项目均可见','Visible in sampled checks');
    byId('user').textContent = '@' + handle;
    const points = score === null ? '—' : score + '/100';
    byId('score').textContent = points;
    byId('meter').style.setProperty('--xv-progress', (score || 0) + '%');
    byId('verdict').textContent = verdict;
    byId('details').dataset.state = limited ? 'limited' : completed === 4 ? 'clear' : 'unknown';
    const source = {manual:t('手动核对','Manual'),browser:t('XPilot 浏览器采样','XPilot browser'),cloud:t('XPilot 云端采样','XPilot cloud')}[mode];
    byId('origin').textContent = source + ' · ' + t('有效检测 ','Measured ') + completed + '/4';
    byId('time').dateTime = new Date(at).toISOString();
    byId('time').textContent = new Date(at).toLocaleString(zh ? 'zh-CN' : 'en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    byId('details').querySelectorAll('li').forEach((li,i) => renderCheck(li, checks[i], i));
    byId('edit').textContent = mode === 'manual' ? t('修改记录','Edit entries') : t('手动核对','Manual check');
    byId('recheck').textContent = mode === 'manual' ? t('自动检测','Auto check') : t('重新检测','Run again');
    info.className = 'sr-only';
    info.textContent = '@' + handle + ' · ' + verdict + ' · ' + points;
    result.hidden = false;
  }

  function clearResult() {
    pending?.abort();
    pending = null;
    result.hidden = true;
    info.textContent = '';
    info.className = '';
    field.removeAttribute('aria-invalid');
    form.removeAttribute('aria-busy');
    submit.disabled = false;
    field.readOnly = false;
    byId('guide').disabled = false;
  }
  function readUser() {
    const handle = parseHandle(field.value);
    if (!handle) {
      clearResult();
      info.textContent = errors.invalid;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return '';
    }
    field.value = current = handle;
    byId('prefix').hidden = false;
    return handle;
  }

  function guide(notice = '') {
    const handle = readUser();
    if (!handle || dialog.open) return;
    if (manualUser !== handle) {
      dialog.querySelectorAll('input,textarea,select').forEach(el => {
        if (el.type === 'checkbox') el.checked = false;
        else el.value = '';
      });
      manualUser = handle;
    }
    byId('notice').hidden = !notice;
    byId('notice').textContent = notice;
    byId('target').textContent = '@' + handle;
    byId('error').textContent = '';
    dialog.showModal();
    dialog.querySelector('.xv-body').scrollTop = 0;
  }

  async function lookup() {
    if (pending) return;
    const handle = readUser();
    if (!handle) return;
    clearResult();
    const request = pending = new AbortController();
    form.setAttribute('aria-busy','true');
    submit.disabled = field.readOnly = byId('guide').disabled = true;
    info.textContent = cloud ? t('正在对照 X 搜索与原帖对话…','Checking search results and conversations…')
      : t('正在连接 XPilot 扩展…','Connecting to XPilot…');
    try {
      const report = cloud ? await fromCloud(handle, request) : await fromBrowser(handle, request.signal);
      if (pending === request) display(report, cloud ? 'cloud' : 'browser');
    } catch (err) {
      if (pending !== request) return;
      info.textContent = Object.hasOwn(errors, err.message) ? errors[err.message] : errors.unavailable;
      if (err.message === 'unconfigured') guide(info.textContent);
    } finally {
      if (pending === request) {
        pending = null;
        form.removeAttribute('aria-busy');
        submit.disabled = field.readOnly = byId('guide').disabled = false;
      }
    }
  }
  function openX(path) { window.open('https://x.com' + path, '_blank', 'noopener,noreferrer'); }

  byId('calculate').addEventListener('click', () => {
    const values = {};
    for (const el of dialog.querySelectorAll('input,textarea,select')) {
      values[el.id.slice(3)] = el.type === 'checkbox' ? el.checked : el.value.trim();
    }
    try {
      const at = Date.now();
      const report = evaluate(current, guidedEvidence(current, values, at), at);
      dialog.close();
      clearResult();
      display(report, 'manual');
      result.scrollIntoView({ block:'nearest' });
    } catch (err) {
      byId('error').textContent = errors[err.message] || errors.invalid;
    }
  });
  dialog.querySelectorAll('[data-xv-link]').forEach(button => button.addEventListener('click', () => {
    const paths = { profile:'/' + current, explore:'/explore', replies:'/' + current + '/with_replies',
      search:'/search?f=live&q=' + encodeURIComponent('from:' + current + ' -filter:replies -filter:retweets') };
    openX(paths[button.dataset.xvLink]);
  }));
  function showMethod(open) {
    byId('explain').hidden = !open;
    byId('how').setAttribute('aria-expanded', String(open));
  }
  byId('how').addEventListener('click', () => showMethod(byId('explain').hidden));
  byId('guide').addEventListener('click', () => guide());
  byId('edit').addEventListener('click', () => guide());
  byId('dismiss').addEventListener('click', () => dialog.close());
  byId('close').addEventListener('click', () => { clearResult(); field.focus({ preventScroll:true }); });
  byId('recheck').addEventListener('click', lookup);
  field.addEventListener('input', () => {
    clearResult();
    current = '';
    byId('prefix').hidden = /[@＠/]/.test(field.value);
  });
  form.addEventListener('submit', e => { e.preventDefault(); lookup(); });
  const focusCheck = () => requestAnimationFrame(() => {
    if (location.hash === '#visibility') field.focus({ preventScroll:true });
  });
  document.querySelectorAll('a[href="#visibility"]').forEach(link => link.addEventListener('click', focusCheck));
  window.addEventListener('hashchange', focusCheck);
  window.addEventListener('pageshow', () => {
    if (document.activeElement === document.body) focusCheck();
  });
})();
