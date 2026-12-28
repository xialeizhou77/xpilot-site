#!/usr/bin/env node
'use strict';

// Loopback-only product tour. All example data lives in the browser and is
// rebuilt at each page load. No proxy, server-side sessions or write routes.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { publicFiles } = require('./package-site');

const host = '127.0.0.1';
const port = 8142;
const origin = 'http://' + host + ':' + port;
const root = fs.realpathSync(path.join(__dirname, '..'));
const tour = path.resolve(root, '../reports/XPilot-Flight/全站导览.html');
const types = {
  '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.ico':'image/x-icon', '.txt':'text/plain', '.xml':'application/xml', '.woff2':'font/woff2',
  '.mp4':'video/mp4', '.m4a':'audio/mp4',
};

// This function is serialized into the preview HTML. Nothing is written to disk.
function demoSession(role) {
  const day = 86400000;
  const now = Date.now();
  const date = offset => new Date(now + offset * day).toISOString().slice(0, 10);
  const email = name => name + '@example.test';
  const user = () => role === 'guest' ? null : {
    email:email(role), isAdmin:role === 'admin', hasPassword:true,
  };
  let devices = [48, 7].map((ago, i) => ({id:101 + i, created:now - ago * day}));
  const orders = ['admin','pro','atlas','mei'].map((name, i) => ({
    orderId:'DEMO-100' + i, email:email(name), createdAt:now - i * day,
    plan:i < 2 ? 'year' : 'month', amountCents:i < 2 ? 29900 : 2990,
    currency:'CNY', status:'paid', source:'waffo', channel:i % 2 ? 'github' : 'x',
  }));
  const discounts = new Map();
  let refresh = 0;

  function account() {
    if (role === 'free') return {summary:{isPro:false}, orders:[]};
    const expires = now + 271 * day;
    const seats = 3, deviceCount = devices.length;
    return {
      summary:{isPro:true, activePlan:'year', status:'active', expires, seats, deviceCount,
        usedToday:47, limitText:100, photosMonth:12, limitImages:20},
      orders:[
        {...orders.find(o => o.email === user().email), licenseId:41, status:'active', expires, devices, seats, deviceCount},
        {licenseId:29, orderId:'DEMO-0924', plan:'month', status:'expired', currency:'USD',
          amountCents:449, expires:now - 105 * day, devices:[], deviceCount:0, seats},
      ],
    };
  }

  function dashboard(days) {
    const series = Array.from({length:days}, (_, i) => {
      const n = 90 - days + i;
      const uv = Math.round(115 + n * 2.2 + 42 * Math.sin(n) + 29 * Math.cos(n * 1.9));
      const pv = uv * 2 + n % 8 * 13 + (n === 89 ? refresh : 0);
      const newUsers = Math.round(uv / 10) + n % 5;
      const newPaidUsers = n % 5 + n % 3;
      const revenueCnyCents = newPaidUsers * 2990 + (n % 4 === 1 ? 8450 : 0);
      return {day:date(i + 1 - days), pv, uv, newUsers, newPaidUsers, revenueCnyCents};
    });
    const last = series.at(-1);
    return {
      today:date(0), days, series, usdToCnyRate:7.2,
      summary:{todayPv:last.pv, todayUv:last.uv, totalPv:105688 + refresh++, totalUv:43162,
        todayUsers:last.newUsers, totalUsers:5280, todayPaidUsers:last.newPaidUsers, totalPaidUsers:426,
        conversionRate:8.07, paidOrdersCount:581, totalRevenueCnyCents:3264100,
        todayRevenueCnyCents:last.revenueCnyCents, revenueByCurrency:{CNY:2616100,USD:90000}},
      purchasesByChannel:['x','github','google'].map((channel, i) => ({
        channel, buyers:9-i, firstBuyers:7-i, paid:10-i, cnyOrders:9-i, usdOrders:1,
        CNY:(9-i)*2990, USD:449, pendingAmount:0, refunded:i,
      })),
      recentOrders:orders,
      recentUsers:['admin','pro','free','atlas','mei','luna'].map((name, i) => ({
        email:email(name), created:now - (i + 4) * day, lastLogin:now - i * day, provider:'email',
        paidCount:orders.filter(o => o.email === email(name) && o.status === 'paid').length,
        discount:discounts.get(email(name)),
      })),
      discounts:[...discounts.values()],
    };
  }

  const ok = data => Response.json({ok:true, data});
  const blocked = () => Response.json({ok:false, code:'unauthorized'}, {status:403});
  function request(url, options = {}) {
    const action = (options.method || 'GET') + ' ' + url.pathname;
    if (action === 'GET /auth/me') return ok({user:user()});
    if (action === 'POST /auth/logout') { role = 'guest'; return ok({}); }
    if (action === 'POST /auth/password/login') {
      // Never read or retain credentials. This always picks the same fictional operator.
      role = 'admin';
      return ok({user:user()});
    }
    if (!user()) return blocked();
    if (action === 'GET /account/orders') return ok(account());
    if (action === 'POST /auth/password/change') return ok({});
    if (action === 'POST /account/release-device') {
      const {deviceId} = JSON.parse(options.body);
      devices = devices.filter(d => d.id !== deviceId);
      return ok({});
    }
    if (role !== 'admin') return blocked();
    if (action === 'GET /admin/stats') {
      const days = Number(url.searchParams.get('days'));
      return ok(dashboard([7,14,30,90].includes(days) ? days : 30));
    }
    if (action === 'POST /admin') {
      const {verb, orderId, plan, email} = JSON.parse(options.body);
      if (verb === 'issue') {
        orders.unshift({orderId, plan, email, createdAt:Date.now(), source:'demo', status:'issued'});
        return ok({orderId, code:'DEMO-ONLY-' + orders.length, delivered:false});
      }
      const order = orders.find(o => o.orderId === orderId);
      if (order && verb === 'revoke') order.status = 'refunded';
      if (order && verb === 'reset') devices = [];
      return ok({});
    }
    if (action === 'POST /admin/discounts/batch') {
      const {emails,percentOff,plans,maxUses,validDays,note} = JSON.parse(options.body);
      const offer = {percentOff, fold:(100 - percentOff)/10, plans, maxUses, note, usable:true,
        remainingUses:maxUses, usedCount:0, expiresAt:validDays ? now + validDays * day : null};
      for (const email of emails) discounts.set(email, {email, ...offer});
      return ok({...offer, updatedCount:emails.length, emailsSent:0});
    }
    if (action === 'POST /admin/discounts/revoke') {
      const {emails} = JSON.parse(options.body);
      return ok({revokedCount:emails.filter(email => discounts.delete(email)).length});
    }
    return blocked();
  }
  return {request, role:() => role};
}

function installDemo(makeSession) {
  if (location.origin !== 'http://127.0.0.1:8142') return;
  const key = 'xp_tour_role';
  const url = new URL(location.href);
  const roles = ['admin','pro','free','guest'];
  let role = url.searchParams.get('role');
  try { role ||= sessionStorage.getItem(key); } catch {}
  const demo = makeSession(roles.includes(role) ? role : 'admin');
  const t = (zh,en) => document.documentElement.lang.startsWith('zh') ? zh : en;
  let noticeTimer;
  function notice() {
    const out = document.getElementById('tour-notice');
    if (!out) return;
    out.textContent = t('本机演示已停用付款、发信和外部服务。', 'Payments, emails and external services are off in this demo.');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { out.textContent = ''; }, 3600);
  }
  function updateBar() {
    try { sessionStorage.setItem(key, demo.role()); } catch {}
    const bar = document.getElementById('xp-tour');
    if (!bar) return;
    const lang = t('zh','en');
    // From either home page, go straight to a full demo even after trying Guest.
    const query = '?lang=' + lang + (['/', '/en/', '/index.html', '/en/index.html'].includes(location.pathname) ? '&role=admin' : '');
    const names = [t('管理员','Admin'), 'Pro', t('免费版','Free'), t('未登录','Guest')];
    bar.innerHTML = `<strong>● ${t('本机演示','Local demo')}</strong>
      <a href="/tour/">${t('导览','Tour')}</a>
      <a href="/account/${query}">${t('会员','Account')}</a>
      <a href="/admin/${query}">${t('后台','Admin')}</a>
      <select aria-label="${t('演示身份','Demo role')}">${roles.map((value,i) =>
        `<option value="${value}">${names[i]}</option>`).join('')}</select>
      <span id="tour-notice" role="status"></span>`;
    const select = bar.querySelector('select');
    select.value = demo.role();
    select.onchange = () => {
      const target = new URL(location.href);
      target.searchParams.set('role', select.value);
      target.searchParams.set('lang', lang);
      location.assign(target);
    };
  }

  const localFetch = window.fetch.bind(window);
  window.fetch = async (input, options = {}) => {
    const target = new URL(input.url || input, location.href);
    if (target.origin === location.origin && (options.method || input.method || 'GET') === 'GET') {
      return localFetch(input, options);
    }
    if (target.origin === 'https://api.xpilot.one') {
      const before = demo.role();
      const response = demo.request(target, options);
      if (before !== demo.role()) updateBar();
      if (response.ok || target.pathname === '/boards') return response;
    }
    notice();
    return Response.json({ok:false, code:'unavailable'}, {status:503});
  };
  window.open = () => { notice(); return null; };
  function guard(event) {
    const target = event.target.closest('a[href],.tier-btn,.acc-buy,[data-guest-checkout]');
    if (!target) return;
    if (!target.matches('.tier-btn,.acc-buy,[data-guest-checkout]')) {
      if (target.origin === location.origin) return;
      if (target.origin === 'https://xpilot.one') {
        target.href = location.origin + target.pathname + target.search + target.hash;
        return;
      }
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    notice();
  }
  for (const event of ['click','auxclick','contextmenu']) document.addEventListener(event, guard, true);
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('aside');
    bar.id = 'xp-tour';
    document.body.append(bar);
    updateBar();
    new MutationObserver(updateBar).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    // Account controls are rendered again on each tab or language change.
    const lock = () => {
      for (const field of document.querySelectorAll('#adm-disc-mail,#adm-issue-mail')) {
        field.checked = false;
        field.disabled = true;
      }
      for (const field of document.querySelectorAll('input[type="password"]')) {
        field.placeholder = t('仅演示，请勿输入真实密码', 'Demo only. Use a dummy password.');
        field.autocomplete = 'off';
      }
    };
    for (const id of ['account-root','admin-root','auth-dialog']) {
      const root = document.getElementById(id);
      if (root) new MutationObserver(lock).observe(root, {childList:true, subtree:true});
    }
    lock();
  });
}

const style = `
body {padding-bottom:75px!important}
#xp-tour {position:fixed;z-index:9999;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);
display:flex;align-items:center;gap:14px;padding:7px 9px 7px 14px;border:1px solid #fff4;border-radius:28px;
background:#151614;color:#fff;box-shadow:0 4px 20px #0003;white-space:nowrap;font:600 13px/1.5 system-ui}
#xp-tour strong {color:#c3f83b}
#xp-tour a {color:inherit;text-decoration:none}
#xp-tour a:hover {color:#c3f83b;text-decoration:underline}
#xp-tour select {min-height:30px;padding:0 4px;border:1px solid #ffffff50;background:#313230;color:#fff;border-radius:12px;font:inherit}
#tour-notice:not(:empty) {position:absolute;bottom:110%;left:0;width:100%;padding:8px;background:#151614;color:#fff;white-space:normal;text-align:center;border-radius:10px}
@media(max-width:420px){#xp-tour {font-size:11px;gap:8px;padding:5px 7px} #xp-tour select {padding:0}}
`;

function previewHtml(html) {
  const demo = `<script>(${installDemo})(${demoSession});</script><style>${style}</style>`;
  return html
    .replace(/<script [^>]*src="https?:[^"]+"[^>]*><\/script>/gi, '')
    .replace(/<link rel="preconnect"[^>]+>/gi, '')
    .replace(/href="https:\/\/pancake\.waffo\.ai\/[^"]+"/g, 'href="#demo-payment"')
    .replace(/url=https:\/\/xpilot\.one\//g, 'url=/')
    .replace(/<meta charset="utf-8">/i, tag => tag + demo);
}

function createHandler() {
  const files = new Set(publicFiles());
  return (req,res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
    if (!['GET','HEAD'].includes(req.method) || req.headers.host !== host + ':' + port) return res.writeHead(403).end();
    try {
      const url = new URL(req.url,origin);
      if (url.origin !== origin) throw Error();
      const name = url.pathname.slice(1);
      const relative = name.endsWith('/') || !name ? name + 'index.html' : name;
      if (name === 'tour' || files.has(name + '/index.html')) {
        return res.writeHead(302, {Location:url.pathname + '/' + url.search}).end();
      }
      if (name !== 'tour/' && !files.has(relative)) throw Error();
      const file = name === 'tour/' ? tour : path.join(root,relative);
      if (file === tour && !fs.existsSync(file)) {
        const body = Buffer.from(require('./render-guide').linkIndex());
        res.writeHead(200, {'Content-Type':types['.html'], 'Content-Length':body.length});
        return res.end(req.method === 'HEAD' ? undefined : body);
      }
      if (fs.realpathSync(file) !== file) throw Error();
      const ext = path.extname(file);
      let body = fs.readFileSync(file);
      if ((ext === '.html' && name !== 'tour/') || relative === 'data/boards.json') {
        // Let the boards render their offline initials and text cards immediately.
        const local = body.toString().replace(/("(?:avatar|thumb)"\s*:\s*")https:\/\/pbs\.twimg\.com\/[^"]*/g, '$1');
        body = Buffer.from(ext === '.html' ? previewHtml(local) : local);
      }
      if (relative === 'studio-connect.js') {
        body = Buffer.from(body + "\nwindow.XPilotConnect.request = async () => ({ok:false,error:'missing'});");
      }
      res.writeHead(200, {'Content-Type':types[ext] || 'text/plain', 'Content-Length':body.length});
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  };
}

if (require.main === module) {
  http.createServer(createHandler()).listen(port,host, () => console.log('XPilot demo ' + origin + '/tour/'));
}
module.exports = {createHandler, demoSession};
