// Only send typed read requests to XPilot. Never forward an input URL or an X session.
(() => {
  'use strict';
  const storeId = 'dejfhjbmonpjnpiifeepkhhbjjaklmgn';
  const install = 'https://chromewebstore.google.com/detail/' + storeId + '?utm_source=xpilot.one&utm_medium=seo&utm_campaign=studio_insights';
  const reserved = /^(home|search|settings|compose|notifications|explore|messages|i|intent|login|logout|signup|share|account|communities|jobs|lists|bookmarks|premium|grok|about|help|download|tos|privacy)$/i;
  const handleOK = value => typeof value === 'string' && /^[a-z0-9_]{1,15}$/i.test(value) && !reserved.test(value);
  const idOK = id => typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id);
  const failure = error => ({ok:false,error});
  const errors = new Set(['connect','login','loading','switched','limited','empty','upgrade','unavailable','protected','cancelled','timeout','busy']);

  function parse(input) {
    if (typeof input !== 'string') return null;
    const text = input.trim().normalize('NFKC');
    const name = text.replace(/^@/,'');
    if (handleOK(name)) return {kind:'author',handle:name};
    // Match the entire authority before parsing. Reject lookalike domains,
    // path traversal, non-default ports, embedded credentials and custom schemes.
    const path = /^(?:https?:\/\/)?(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/([^?#\\\s]+)(?:[?#][^\s]*)?$/i.exec(text)?.[1];
    if (!path) return null;
    const profile = path.replace(/\/$/,'');
    if (handleOK(profile)) return {kind:'author',handle:profile};
    const post = /^([a-z0-9_]+|i\/web)\/status(?:es)?\/([1-9]\d{0,19})(?:\/(?:photo|video)\/[1-9]\d*)?\/?$/i.exec(path);
    if (!post || (!/^i(?:\/web)?$/i.test(post[1]) && !handleOK(post[1]))) return null;
    return {kind:'post',id:post[2]};
  }

  function cleanTarget(target) {
    if (target?.kind === 'self') return {kind:'self'};
    if (target?.kind === 'author' && handleOK(target.handle)) return {kind:'author',handle:target.handle};
    if (target?.kind === 'post' && idOK(target.id)) return {kind:'post',id:target.id};
    return null;
  }

  const metric = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
  function report(answer, target) {
    const {handle, rows, at} = answer;
    if (!handleOK(handle) || !Array.isArray(rows) || !rows.length || rows.length > 100 ||
        !metric(at) || at > 8640000000000000 ||
        (target.kind === 'author' && handle.toLowerCase() !== target.handle.toLowerCase()) ||
        (target.kind === 'post' && (rows.length !== 1 || rows[0]?.id !== target.id))) return failure('unavailable');
    const ids = new Set();
    const clean = [];
    for (const row of rows) {
      if (!idOK(row?.id) || ids.has(row.id) || !handleOK(row.handle) ||
          row.handle.toLowerCase() !== handle.toLowerCase()) return failure('unavailable');
      ids.add(row.id);
      clean.push({id:row.id,handle,url:'https://x.com/' + handle + '/status/' + row.id,
        title:typeof row.title === 'string' ? row.title.slice(0,3000) : '',
        time:metric(row.time) && row.time <= 8640000000000000 ? row.time : null,
        views:metric(row.views),likes:metric(row.likes),replies:metric(row.replies),
        reposts:metric(row.reposts),bookmarks:metric(row.bookmarks)});
    }
    return {ok:true,handle,rows:clean,at,cached:answer.cached === true,partial:answer.partial === true};
  }

  async function ids() {
    if (globalThis.location?.origin === 'http://127.0.0.1:8141') {
      try {
        const {ids: local} = await (await fetch('/studio-local.json',{cache:'no-store',signal:AbortSignal.timeout(1500)})).json();
        if (Array.isArray(local)) return [...new Set([...local.slice(0,2).filter(id => typeof id === 'string' && /^[a-p]{32}$/.test(id)),storeId])];
      } catch {}
    }
    return [storeId];
  }

  function send(runtime, id, message) {
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve(failure('timeout')), message.action === 'connect' ? 120000 : 55000);
      const done = result => { clearTimeout(timer); resolve(result); };
      try {
        runtime.sendMessage(id,message,answer => {
          if (runtime.lastError || !answer) return done(null);
          if (answer.ok !== true) return done(failure(errors.has(answer.error) ? answer.error : 'unavailable'));
          done(message.action === 'disconnect' ? {ok:true} : report(answer,message.target));
        });
      } catch { done(null); }
    });
  }

  async function request({action, target, refresh}) {
    const message = {type:'XPILOT_STUDIO',action};
    if (action !== 'disconnect') {
      if (action !== 'read' && action !== 'connect') return failure('unavailable');
      message.target = cleanTarget(target);
      if (!message.target) return failure('unavailable');
      message.refresh = refresh === true;
    }
    const runtime = globalThis.chrome?.runtime;
    if (!runtime?.sendMessage) return failure('missing');
    for (const id of await ids()) {
      const answer = await send(runtime,id,message);
      if (answer) return answer;
    }
    return failure('missing');
  }

  const api = {parse, request, install};
  if (typeof module !== 'undefined') module.exports = api;
  else window.XPilotConnect = api;
})();
