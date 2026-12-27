#!/usr/bin/env node
'use strict';
// Offline review build. Never writes into the published Pages tree.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = asset => fs.readFileSync(path.join(root, asset), 'utf8');
const english = process.argv.includes('--en');
const primary = english ? 'en' : 'zh';
const alternate = english ? 'zh' : 'en';
const output = path.resolve(root, '../xpilot-site-preview/XPilot' + (english ? '-EN' : '') + '.html');
const data = (asset, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, asset)).toString('base64');

function preview(lang) {
  const html = read(lang === 'zh' ? 'index.html' : 'en/index.html');
  const site = 'https://xpilot.one';
  const login = lang === 'zh' ? '登录' : 'Sign in';
  return html.split('<body class="nova">')[1].split('</body>')[0]
    .replace(/(<a class="lang-link n-language" href=")[^"]+"/, '$1#switch"')
    .replace('<a class="btn nav-cta"', '<a id="auth-trigger" href="/account/?lang='+lang+'">'+login+'</a><a class="btn nav-cta"')
    .replace(/<script id="xb-seed-data"[^>]*>[^<]*<\/script>/, '')
    .replace(/href="https:\/\/pancake\.waffo\.ai\/[^"]+"/g, 'href="'+(lang === 'zh' ? '/pricing/' : '/en/pricing/')+'"')
    .replace(/href="\/(?:en\/)?#visibility"/g, 'href="/tools/#visibility"')
    .replace(/href="\/(?:en\/)?"/g, 'href="#top"')
    .replace(/href="\//g, 'target="_blank" rel="noopener" href="'+site+'/')
    .replace(/src="(\/assets\/[^"]+\.(?:png|jpg))"/g, (_, asset) => 'src="'+data(asset, asset.endsWith('.jpg') ? 'image/jpeg' : 'image/png')+'"');
}
const body = preview(primary)+'<template id="preview-'+alternate+'">'+preview(alternate)+'</template>';
const styles = ['site.bundle.css','library.css','nova.css','boards.css','home-more.css'].map(read).join('\n');
const snapshot = read('data/boards.json').replace(/</g, '\\u003c');
const result = `<!doctype html>
<html lang="${english ? 'en' : 'zh-CN'}"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<title>XPilot · ${english ? 'Homepage preview' : '官网预览'}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="${data('assets/favicon.svg','image/svg+xml')}">
<style>${styles}</style></head>
<body id="top" class="nova">${body}
<script id="xb-seed-data" type="application/json">${snapshot}</script>
<script>
const language = location.hash === '#${alternate}' ? '${alternate}' : '${primary}';
document.documentElement.lang = language==='zh'?'zh-CN':'en';
document.title = language==='zh' ? 'XPilot · 官网预览' : 'XPilot · Homepage preview';
if (language==='${alternate}') {
  document.querySelectorAll('body > header,body > main,body > footer').forEach(node=>node.remove());
  document.body.prepend(document.querySelector('#preview-${alternate}').content.cloneNode(true));
}
document.querySelector('.n-language').addEventListener('click',event=>{
  event.preventDefault();
  window.scrollTo(0,0);
  location.hash = language==='zh'?'en':'zh';
  location.reload();
});
</script>
<script>${read('app.js')}</script>
<script>${read('library.js')}</script>
<script>${read('board-source.js')}</script>
<script>${read('boards.js')}</script>
<script>${read('nova.js')}</script>
<script>${read('film.js')}</script>
<script>${read('player.js').replace('/assets/xpilot-score.m4a', data('assets/xpilot-score.m4a', 'audio/mp4'))}</script>
</body></html>`;
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, result);
console.log(output);
