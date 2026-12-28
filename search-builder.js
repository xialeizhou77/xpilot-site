'use strict';

// The static examples and the interactive preview use the same query builder.
(function (root) {
  const text = value => String(value ?? '').trim().replace(/\s+/g, ' ');
  const words = value => text(value).split(/[,，\s]+/).filter(Boolean);
  const handle = value => text(value).replace(/^@/, '');
  const defaultFilters = { noReplies:true, noRetweets:true };
  const numeric = { minFaves:'min_faves', minRetweets:'min_retweets', minReplies:'min_replies' };

  function validate(o, requireAuthor) {
    for (const key of ['from','mention']) {
      if ((text(o[key]) || (key === 'from' && requireAuthor)) && !/^@?[a-z0-9_]{1,15}$/i.test(text(o[key]))) return key;
    }
    for (const key of ['since','until']) {
      const date = text(o[key]);
      if (!date) continue;
      const parsed = Date.parse(date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed) ||
          new Date(parsed).toISOString().slice(0,10) !== date) return key;
    }
    if (o.since && o.until && o.since >= o.until) return 'until';
    for (const key of Object.keys(numeric)) {
      const value = text(o[key]);
      if (value && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) return key;
    }
    if (text(o.hashtag) && !/^#?[\p{L}\p{M}\p{N}_]+$/u.test(text(o.hashtag))) return 'hashtag';
    if (o.lang && !/^[a-z]{2}(-[a-z]{2})?$/i.test(o.lang)) return 'lang';
    return '';
  }

  function buildXSearchQuery(o = {}, requireAuthor = false) {
    const error = validate(o, requireAuthor);
    if (error) return {error,query:''};
    const parts = [];
    const keywords = text(o.keywords);
    if (keywords) parts.push(/\sOR\s/.test(keywords) ? '(' + keywords + ')' : keywords);
    const exact = text(o.exact).replace(/"/g, '').trim();
    if (exact) parts.push('"' + exact + '"');
    const any = words(o.anyWords);
    if (any.length) parts.push(any.length > 1 ? '(' + any.join(' OR ') + ')' : any[0]);
    for (const excluded of words(o.exclude)) {
      const term = excluded.replace(/^-+/, '');
      if (term) parts.push('-' + term);
    }
    if (text(o.hashtag)) parts.push('#' + text(o.hashtag).replace(/^#/, ''));
    if (handle(o.from)) parts.push('from:' + handle(o.from));
    if (handle(o.mention)) parts.push('@' + handle(o.mention));
    for (const [field, op] of Object.entries(numeric)) {
      if (Number(o[field]) > 0) parts.push(op + ':' + Number(o[field]));
    }
    if (o.lang) parts.push('lang:' + o.lang.toLowerCase());
    if (o.since) parts.push('since:' + text(o.since));
    if (o.until) parts.push('until:' + text(o.until));
    if (o.noReplies) parts.push('-filter:replies');
    if (o.noRetweets) parts.push('-filter:retweets');
    if (o.noLinks) parts.push('-filter:links');
    if (o.onlyMedia) parts.push('filter:media');
    const query = parts.join(' ');
    if (!query) return {error:'keywords',query:''};
    const params = new URLSearchParams({q:query,src:'typed_query'});
    const base = 'https://x.com/search?' + params + '&f=';
    return {query,topUrl:base+'top',liveUrl:base+'live'};
  }

  function preset(key, lang, from = '', now = Date.now()) {
    const zh = lang === 'zh';
    const iso = days => new Date(now + days * 86400000).toISOString().slice(0,10);
    const range = days => ({...defaultFilters, since:iso(1-days), until:iso(1)});
    switch (key) {
      case 'eclipse': return {from:'NASA',since:'2024-04-08',until:'2024-04-09',keywords:'eclipse'};
      case 'phrase': return {exact:zh ? '独立开发' : 'build in public',lang,exclude:zh ? '抽奖' : 'giveaway',minFaves:100};
      case 'images': return {hashtag:'Aurora',onlyMedia:true,noRetweets:true};
      case 'creator_7d': return {...range(7),from};
      case 'creator_top': return {...range(30),from,minFaves:1000};
      case 'ai_viral': return {...range(7),lang,keywords:'"AI agent" OR Claude OR Cursor',minFaves:200};
      case 'indie_pain': return {...range(7),lang,keywords:zh ? '求推荐 OR 有没有好用的 OR 替代' : '"looking for an alternative" OR "wish there was a tool"',minFaves:20,noLinks:true};
      case 'pure_alpha': return {...range(14),lang,keywords:zh ? '复盘 OR 实测 OR 踩坑' : 'playbook OR breakdown OR lessons',minFaves:500,minRetweets:50,noLinks:true};
      default: return {};
    }
  }

  function mount(panel, lang) {
    const t = (zh,en) => lang === 'zh' ? zh : en;
    const control = key => panel.querySelector('#sb-' + key);
    const fields = { keywords:'keywords', exact:'exact', from:'from', mention:'mention', lang:'lang',
      exclude:'exclude', hashtag:'hashtag', minFaves:'faves', minRetweets:'rts', minReplies:'replies',
      since:'since', until:'until', noReplies:'no-replies', noRetweets:'no-retweets', noLinks:'no-links', onlyMedia:'only-media' };
    const entries = Object.entries(fields).map(([key,id]) => {
      const el = control(id);
      return [key,el,el.type === 'checkbox' ? 'checked' : 'value'];
    });
    const buttons = panel.querySelectorAll('[data-sb-preset]');
    const out = control('query-out'), hint = control('author-hint'), toast = control('toast'), empty = control('empty');
    const top = control('open-top'), live = control('open-live'), copy = control('copy');
    const messages = {
      from:t('请填写博主用户名，例如 @NASA。','Enter an author handle such as @NASA.'),
      mention:t('请填写有效的提及账号，例如 @NASA。','Enter a valid mention such as @NASA.'),
      since:t('请选择有效的开始日期。','Choose a valid start date.'),
      until:t('请选择有效的结束日期，需晚于开始日期。','Choose a valid end date after the start date.'),
      hashtag:t('请只填一个话题标签，不含空格。','Enter one hashtag without spaces.'),
      keywords:t('请添加关键词、用户名或其他搜索条件。','Add a keyword, author or another search filter.'),
    };
    let active = '';
    let revision = 0;
    function update(focus = false) {
      revision++;
      toast.textContent = '';
      const values = Object.fromEntries(entries.map(([key,el,attr]) => [key,el[attr]]));
      const result = buildXSearchQuery(values, active === 'creator_7d' || active === 'creator_top');
      const error = entries.find(([,el]) => el.validity?.badInput)?.[0] || result.error;
      const blank = error === 'keywords' && !Object.values(values).some(Boolean);
      for (const [key,el] of entries) {
        const invalid = !blank && error === key;
        el.setAttribute('aria-invalid', String(invalid));
        if (invalid) el.setAttribute('aria-describedby','sb-author-hint');
        else el.removeAttribute('aria-describedby');
      }
      empty.hidden = !blank;
      hint.hidden = !error || blank;
      hint.textContent = error ? messages[error] || t('请填写非负整数。','Use a non-negative whole number.') : '';
      out.textContent = error ? '' : result.query;
      for (const button of [top,live,copy]) button.disabled = !!error;
      if (error && focus) control(fields[error]).focus();
      return error ? null : result;
    }
    function fill(key) {
      const values = preset(key,lang,control('from').value.trim());
      for (const [field,el,attr] of entries) {
        el[attr] = attr === 'checked' ? !!values[field] : String(values[field] ?? '');
      }
      active = key;
      buttons.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.sbPreset === key)));
      update(true);
      if (['eclipse','phrase','images'].includes(key)) out.focus();
    }
    buttons.forEach(btn => btn.addEventListener('click',() => fill(btn.dataset.sbPreset)));
    control('reset').addEventListener('click',() => fill(''));
    for (const [,el] of entries) {
      el.addEventListener('input',() => update());
      el.addEventListener('change',() => update());
    }
    // Keep private queries out of hrefs, browser storage and analytics.
    for (const [btn,mode] of [[top,'topUrl'],[live,'liveUrl']]) {
      btn.addEventListener('click',() => {
        const result = update(true);
        if (result) root.open(result[mode],'_blank','noopener,noreferrer');
      });
    }
    copy.addEventListener('click',async () => {
      const result = update(true);
      if (!result) return;
      const copiedRevision = revision;
      try {
        await root.navigator.clipboard.writeText(result.query);
        if (copiedRevision === revision) toast.textContent = t('已复制搜索指令。','Query copied.');
      } catch {
        if (copiedRevision === revision) toast.textContent = t('无法访问剪贴板，请选中指令手动复制。','Select the query above and copy it manually.');
      }
    });
    try {
      const raw = root.sessionStorage?.getItem('xp_sb_prefill');
      if (raw) {
        root.sessionStorage.removeItem('xp_sb_prefill');
        const pre = JSON.parse(raw);
        if (pre?.from) {
          control('from').value = pre.from;
          control('no-replies').checked = true;
          control('no-retweets').checked = true;
          update();
          toast.textContent = t('已填入博主账号，可直接点击右侧「在 X 看热门」查看高赞帖。', 'Prefilled creator handle — open Top on X to view popular posts.');
          return;
        }
      }
    } catch {}
    update();
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { buildXSearchQuery, preset };
  if (typeof document !== 'undefined') {
    const panel = document.getElementById('xp-search-builder');
    if (panel) mount(panel,document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');
  }
})(globalThis);
