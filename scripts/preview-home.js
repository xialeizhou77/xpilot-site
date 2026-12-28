#!/usr/bin/env node
'use strict';
// Offline review build. Never writes into the published Pages tree.
const fs = require('node:fs');
const path = require('node:path');
const { englishPreview } = require('./boards-hub');
const root = path.resolve(__dirname, '..');
const read = asset => fs.readFileSync(path.join(root, asset), 'utf8');
const mime = {
  jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp',
  m4a: 'audio/mp4', mp4: 'video/mp4', woff2: 'font/woff2',
};

function inlineAssets(text) {
  return text.replace(/(["'(])\/(assets\/[\w.-]+\.(jpg|png|svg|webp|m4a|mp4|woff2))(?:\?[^"')\s]+)?(?=["')])/g,
    (_, prefix, asset, ext) => prefix + 'data:' + mime[ext] + ';base64,' + fs.readFileSync(path.join(root, asset)).toString('base64'));
}

function preview(lang) {
  const html = read(lang === 'zh' ? 'index.html' : 'en/index.html');
  const match = html.match(/(<body\b[^>]*>)([\s\S]*?)<\/body>/i);
  if (!match) throw Error('Missing homepage body for ' + lang);
  const login = lang === 'zh' ? '登录' : 'Sign in';
  const body = match[2]
    .replace('<a class="btn nav-cta"', '<a id="auth-trigger" href="/account/?lang='+lang+'">'+login+'</a><a class="btn nav-cta"')
    .replace(/<script id="xb-seed-data"[^>]*>[^<]*<\/script>/, '')
    .replace(/href="https:\/\/pancake\.waffo\.ai\/[^"]+"/g, 'href="'+(lang === 'zh' ? '/pricing/' : '/en/pricing/')+'"')
    .replace(/href="\/(?:en\/)?"/g, 'href="#top"');
  const snapshot = JSON.parse(read('data/boards.json'));
  if (lang === 'en') {
    for (const [key, list] of Object.entries(snapshot.lists)) {
      snapshot.lists[key] = list.map(row => englishPreview(row, key));
    }
  }
  const seed = JSON.stringify(snapshot).replace(/</g, '\\u003c');
  return {
    head: html.slice(0, match.index), tag: match[1],
    body: body.replace(/<[^>]*\s(?:src|href|poster)="\/assets\/[^>]+>/g, inlineAssets)
      + '<script id="xb-seed-data" type="application/json">' + seed + '</script>',
  };
}

function renderPreview(english = false, { tour = false } = {}) {
  const primary = english ? 'en' : 'zh';
  const alternate = english ? 'zh' : 'en';
  const page = preview(primary);
  // Follow the generated head's local dependencies in their original order.
  // Never embed the login/checkout flow or third-party tracking in a file preview.
  const resources = [...page.head.matchAll(/<(?:link|script)\b[^>]*\s(?:href|src)="\/([\w.-]+\.(css|js))(?:\?[^"]*)?"/g)]
    .filter(([, file]) => file !== 'auth.js')
    .map(([, file, ext]) => {
      const tag = ext === 'css' ? 'style' : 'script';
      const source = inlineAssets(read(file)).replace(/<\/script/gi, '<\\/script');
      return { tag, html:'<' + tag + ' data-preview-file="' + file + '">' + source + '</' + tag + '>' };
    });
  const embed = tag => resources.filter(r => r.tag === tag).map(r => r.html).join('\n');
  return `<!doctype html>
<html lang="${english ? 'en' : 'zh-CN'}"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<title>XPilot · ${english ? 'Homepage preview' : '官网预览'}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="${tour ? 'http://127.0.0.1:8142/' : 'https://xpilot.one/'}">
${inlineAssets('<link rel="icon" href="/assets/favicon.svg">')}
${embed('style')}</head>
${page.tag}${page.body}
<template id="preview-${alternate}">${preview(alternate).body}</template>
<script>{
const language = location.hash === '#${alternate}' ? '${alternate}' : '${primary}';
document.documentElement.lang = language==='zh'?'zh-CN':'en';
document.title = language==='zh' ? 'XPilot · 官网预览' : 'XPilot · Homepage preview';
if (language==='${alternate}') {
  document.body.replaceChildren(document.querySelector('#preview-${alternate}').content);
}
${tour ? `const nav = document.createElement('nav');
nav.setAttribute('aria-label',language==='zh'?'本机演示':'Local demo');
nav.style.cssText='position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:13px;border-radius:32px;background:#151614;color:white;box-shadow:0 3px 20px #15161430;z-index:99;padding:10px 16px;font-size:13px;font-weight:620;white-space:nowrap';
nav.innerHTML=language==='zh'?
  '<a style="color:#c3f83b" href="/tour/">全站导览</a><a href="/account/?role=admin&lang=zh">个人主页</a><a href="/admin/?role=admin&lang=zh">管理端主页</a>':
  '<a style="color:#c3f83b" href="/tour/">Tour</a><a href="/account/?role=admin&lang=en">Account</a><a href="/admin/?role=admin&lang=en">Admin</a>';
document.body.append(nav);` : ''}
document.querySelector('.lang-link').addEventListener('click',event=>{
  event.preventDefault();
  window.scrollTo(0,0);
  location.hash = language==='zh'?'en':'zh';
  location.reload();
});
// Keep fragment links in this file. Other routes use the selected preview base URL.
document.addEventListener('click',event=>{
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented) return;
  event.preventDefault();
  location.hash = link.hash;
  if (link.hash === '#top') window.scrollTo(0,0);
});
}</script>
${embed('script')}
</body></html>`;
}

if (require.main === module) {
  const english = process.argv.includes('--en');
  const output = path.resolve(root, '../xpilot-site-preview/XPilot' + (english ? '-EN' : '') + '.html');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, renderPreview(english));
  console.log(output);
}

module.exports = { renderPreview };
