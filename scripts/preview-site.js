#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = fs.realpathSync(path.join(__dirname, '..'));
require('./preview-extension');
const port = 8141;
const host = '127.0.0.1';
const mime = {
  '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.json':'application/json',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml',
  '.ico':'image/x-icon', '.txt':'text/plain', '.xml':'application/xml', '.m4a':'audio/mp4', '.woff2':'font/woff2',
};

http.createServer((req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if (!['HEAD','GET'].includes(req.method) || req.headers.host !== host + ':' + port) return res.writeHead(403).end();
  try {
    const url = new URL(req.url, 'http://' + host);
    const pathname = decodeURIComponent(url.pathname);
    if (!/^\/(?:[\w.-]+\/)*[\w.-]*$/.test(pathname) || pathname.includes('/.') || /^\/(?:services|scripts|tests|node_modules)\//.test(pathname)) throw Error();
    const relative = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    const file = fs.realpathSync(root + relative);
    if (!file.startsWith(root + path.sep)) throw Error();
    if (fs.statSync(file).isDirectory()) return res.writeHead(302, { Location:pathname + '/' + url.search }).end();
    const type = mime[path.extname(file)];
    if (!type) throw Error();
    const body = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type':type, 'Content-Length':body.length });
    return res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, host, () => console.log('XPilot preview http://' + host + ':' + port + '/?lang=zh'));
