#!/usr/bin/env node
'use strict';

// Serve the public site with a loopback-only ID for the unpacked sibling
// extension. Generated pages never contain the path-dependent development ID.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createHash } = require('node:crypto');

const root = fs.realpathSync(path.join(__dirname, '..'));
const extension = path.resolve(root, '../xpilot');
const port = 8141;
const host = '127.0.0.1';
const mime = {
  '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.json':'application/json',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml',
  '.ico':'image/x-icon', '.txt':'text/plain', '.xml':'application/xml', '.m4a':'audio/mp4', '.woff2':'font/woff2',
};

function extensionId() {
  if (process.env.XPILOT_EXTENSION_ID) {
    if (!/^[a-p]{32}$/.test(process.env.XPILOT_EXTENSION_ID)) throw Error('Invalid unpacked extension ID');
    return process.env.XPILOT_EXTENSION_ID;
  }
  if (!fs.existsSync(path.join(extension, 'manifest.json'))) return '';
  return createHash('sha256').update(fs.realpathSync(extension)).digest('hex').slice(0,32)
    .replace(/[a-f0-9]/g, n => String.fromCharCode(97 + parseInt(n,16)));
}

const id = extensionId();
http.createServer((req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if (!['HEAD','GET'].includes(req.method) || req.headers.host !== host + ':' + port) return res.writeHead(403).end();
  try {
    const url = new URL(req.url, 'http://' + host);
    const pathname = decodeURIComponent(url.pathname);
    if (!/^\/(?:[\w.-]+\/)*[\w.-]*$/.test(pathname) || pathname.includes('/.') || /^\/(?:services|scripts|tests)\//.test(pathname)) throw Error();
    const relative = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    const file = fs.realpathSync(root + relative);
    if (!file.startsWith(root + path.sep)) throw Error();
    if (fs.statSync(file).isDirectory()) return res.writeHead(302, { Location:pathname + '/' + url.search }).end();
    const type = mime[path.extname(file)];
    if (!type) throw Error();
    let body = fs.readFileSync(file);
    if (id && /^\/(?:en\/)?index\.html$/.test(relative)) {
      body = Buffer.from(body.toString().replace('<head>', '<head>\n  <meta name="xpilot-dev-extension" content="' + id + '">'));
    }
    res.writeHead(200, { 'Content-Type':type, 'Content-Length':body.length });
    return res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, host, () => console.log('XPilot preview http://' + host + ':' + port + '/?lang=zh'));
