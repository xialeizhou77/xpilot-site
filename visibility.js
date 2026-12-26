'use strict';

(() => {
  const { parseHandle, evaluate } = window.XPilotVisibility;
  const byId = id => document.getElementById('xv-' + id);
  const form = byId('form');
  if (!form) return;
  const field = byId('handle');
  const submit = form.querySelector('button');
  const info = byId('info');
  const result = byId('result');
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
    rate:t('查询过于频繁，请稍后再试。','Too many checks. Please try again later.'),
    unavailable:t('暂时无法读取这个公开账号，请核对用户名或稍后重试。','Could not read this profile. Check the username or try again later.'),
    missing:t('没有找到这个账号，请核对用户名。','Account not found. Check the username.'),
    protected:t('该账号的帖子受保护，无法公开检测。','This profile is protected. Its posts cannot be checked publicly.'),
  };
  let pending, lastResult;

  async function fromCloud(handle, request) {
    if (lastResult?.handle === handle && Date.now() >= lastResult.at && Date.now() - lastResult.at < 600000) return lastResult;
    const timer = setTimeout(() => request.abort(), 27000);
    try {
      const response = await fetch('https://visibility.xpilot.one/check', {
        method:'POST', credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer',
        signal:request.signal, headers:{'Content-Type':'application/json'}, body:JSON.stringify({ handle }),
      });
      const data = await response.json();
      if (!response.ok || data?.ok !== true) throw Error(data?.error || 'unavailable');
      if (data.evidence?.handle !== handle || !Number.isSafeInteger(data.at) || data.at > Date.now() + 60000 || Date.now() - data.at > 11 * 60000) throw Error('unavailable');
      const report = evaluate(handle, data.evidence, data.at);
      if (!report.blocked && data.evidence.posts != null && data.evidence.replies != null) lastResult = report;
      return report;
    } finally { clearTimeout(timer); }
  }

  function row(title, state, detail, link, kind, badge) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    const mark = document.createElement('strong');
    const body = document.createElement('p');
    label.textContent = title;
    mark.dataset.state = state;
    mark.textContent = badge || labels[state];
    body.textContent = detail;
    li.append(label,mark,body);
    if (link) {
      const anchor = document.createElement('a');
      anchor.href = 'https://x.com/i/status/' + link;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = kind + ' ↗';
      li.append(anchor);
    }
    result.querySelector('ul').append(li);
  }

  function publicRows(report) {
    const {posts, directPosts, replies, directReplies, conversations, matched, parentId} = report;
    const linkCount = (n,total) => !total
      ? t('近 7 天未取得可核对的样本。','No usable sample from the past week.')
      : n ? t('近 7 天抽取 ' + total + ' 条，确认 ' + n + ' 条可直接访问。',n + ' of ' + total + ' sampled links confirmed in the past week.')
        : t('抽取 ' + total + ' 条，未能核实详情。','Could not verify any of the ' + total + ' sampled links.');
    row(t('原创帖','Original posts'),directPosts.length ? 'clear':'unknown',
      linkCount(directPosts.length, posts), directPosts[0], t('查看帖子','View post'));
    row(t('回复直链','Reply links'),directReplies.length ? 'clear':'unknown',
      linkCount(directReplies.length,replies),directReplies[0],t('查看回复','View reply'));
    const detail = matched
      ? t('在 ' + conversations + ' 个对话中找到 ' + matched + ' 条对应回复。',matched + ' replies matched across ' + conversations + ' conversations.')
      : conversations ? t('检查了 ' + conversations + ' 个对话，未找到对应回复。列表不完整，无法确认是否被隐藏。',
        'No match in ' + conversations + ' partial conversations. Incomplete lists cannot prove a hidden reply.')
      : t('没有可核对的原帖对话。','No usable parent conversation.');
    row(t('原帖下的回复','Replies in context'),matched ? 'clear':'unknown',detail,parentId,t('查看原帖','View parent'));
    byId('coverage').textContent = t('暂时无法核对 X 搜索、下拉建议和默认排序。仅凭直链可见，无法排除限流。','Search, autocomplete and default ranking are unavailable. Visible links do not rule out restrictions.');
  }

  function fullRows(report) {
    const titles = [t('搜索建议','Suggestions'),t('帖子搜索','Post search'),t('回复可见性','Replies'),t('回复排序','Ranking')];
    report.checks.forEach((check,i) => {
      let detail = reasons[check.reason];
      if (check.reason === 'postsFound') detail = t('主页抽查 ' + check.count + ' 条，搜索命中 ' + check.found + ' 条。',check.found + ' of ' + check.count + ' IDs found.');
      if (check.reason === 'postsMissing') detail = t('已覆盖采样时段，' + check.count + ' 条帖子均未命中。','No matches for ' + check.count + ' originals in a complete search.');
      row(titles[i],check.state,detail,check.parentId || check.id,check.parentId ? t('查看原帖','Parent post') : t('查看样本','View sample'));
    });
    byId('coverage').textContent = t('未核实的项目不计分。可见度无法证明 X 对账号采取了处罚。','Unverified checks are excluded. Only X can confirm enforcement.');
  }

  function display(report) {
    const { handle, completed, limited, score, at, blocked } = report;
    if (blocked) { info.textContent = errors[blocked] || errors.unavailable; return; }
    showMethod(false);
    const verdict = report.publicSource
      ? (report.matched ? t('主页和对话回复公开可见','Profile and replies visible') : t('公开主页可见','Public profile visible'))
      : t('已核实 ' + completed + ' 项，异常 ' + limited + ' 项',completed + ' measured, ' + limited + ' flagged') + (report.full ? ' · ' + score + '/100' : '');
    byId('user').textContent = '@' + handle;
    byId('profile').href = 'https://x.com/' + handle;
    byId('verdict').textContent = verdict;
    byId('details').dataset.state = limited ? 'limited' : 'clear';
    byId('time').dateTime = new Date(at).toISOString();
    byId('time').textContent = new Date(at).toLocaleString(zh ? 'zh-CN' : 'en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    result.querySelector('ul').replaceChildren();
    if (report.publicSource) publicRows(report);
    else fullRows(report);
    info.className = 'sr-only';
    info.textContent = '@' + handle + ' · ' + verdict;
    result.hidden = false;
    if (window.innerWidth <= 660 && result.getBoundingClientRect().bottom > innerHeight) {
      byId('form').scrollIntoView({block:'start'});
    }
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
  }

  async function lookup() {
    if (pending) return;
    const handle = parseHandle(field.value);
    clearResult();
    if (!handle) {
      info.textContent = errors.invalid;
      field.setAttribute('aria-invalid','true');
      field.focus();
      return;
    }
    field.value = handle;
    byId('prefix').hidden = false;
    const request = pending = new AbortController();
    form.setAttribute('aria-busy','true');
    submit.disabled = true;
    info.textContent = t('正在核对公开主页、近期帖子与回复…','Checking the profile, posts and replies…');
    try {
      const report = await fromCloud(handle,request);
      if (pending === request) display(report);
    } catch (err) {
      if (pending === request) info.textContent = Object.hasOwn(errors,err.message) ? errors[err.message] : errors.unavailable;
    } finally {
      if (pending === request) {
        pending = null;
        form.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    }
  }
  function showMethod(open) {
    byId('explain').hidden = !open;
    byId('how').setAttribute('aria-expanded', String(open));
  }
  byId('how').addEventListener('click', () => showMethod(byId('explain').hidden));
  byId('close').addEventListener('click', () => { clearResult(); field.focus({ preventScroll:true }); });
  field.addEventListener('input', () => {
    clearResult();
    byId('prefix').hidden = /[@＠/]/.test(field.value);
  });
  form.addEventListener('submit', e => { e.preventDefault(); lookup(); });
  const focusCheck = () => requestAnimationFrame(() => {
    if (location.hash === '#visibility') field.focus({ preventScroll:true });
  });
  document.querySelectorAll('a[href$="#visibility"]').forEach(link => link.addEventListener('click', focusCheck));
  window.addEventListener('hashchange', focusCheck);
  window.addEventListener('pageshow', () => {
    if (document.activeElement === document.body) focusCheck();
  });
})();
