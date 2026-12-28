'use strict';

// Build a static-host artifact from the public routes, even before the new
// pages have been committed. Never copy the checkout or an earlier zip.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { ROUTES, RETIRED_REDIRECTS } = require('./build-seo');
const root = path.resolve(__dirname, '..');

function publicFiles() {
  const pages = ['404.html', 'account/index.html', 'admin/index.html', 'success.html',
    ...RETIRED_REDIRECTS.flatMap(({zhOut, enOut}) => [zhOut, enOut]),
    ...ROUTES.flatMap(({zhOut, enOut}) => [zhOut, enOut])];
  const files = new Set([...pages, '.nojekyll', 'CNAME', 'favicon.ico', 'llms.txt',
    'robots.txt', 'sitemap.xml', 'data/boards.json']);
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const [, ref] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) {
      const url = new URL(ref, 'https://xpilot.one/' + page);
      if (url.origin !== 'https://xpilot.one' || !/\.(js|css)$/i.test(url.pathname)) continue;
      if (!/^\/(?:[a-z][a-z0-9.-]*\.(?:js|css)|(?:account|admin)\/editorial\.css)$/.test(url.pathname)) {
        throw Error('Unexpected script or stylesheet on ' + page + ' — ' + url.pathname);
      }
      files.add(url.pathname.slice(1));
    }
  }
  for (const file of fs.readdirSync(path.join(root, 'assets'), {recursive:true})) {
    if (!file.split(path.sep).some(part => part.startsWith('.')) && /\.(?:svg|jpg|png|webp|mp4|m4a|woff2)$/i.test(file)) {
      files.add('assets/' + file);
    }
  }
  for (const file of files) {
    const abs = path.join(root, file);
    if (!fs.statSync(abs).isFile() || fs.realpathSync(abs) !== abs) throw Error('Invalid public file ' + file);
  }
  return [...files].sort();
}

function pack() {
  const files = publicFiles();
  const out = path.join(root, 'dist');
  fs.mkdirSync(out, { recursive:true });
  const tmp = fs.mkdtempSync(path.join(out, 'pack-'));
  try {
    const zip = path.join(tmp, 'xpilot-site.zip');
    execFileSync('zip', ['-Xq', zip, ...files], { cwd:root });
    execFileSync('unzip', ['-tqq', zip]);
    const actual = execFileSync('unzip', ['-Z1', zip], {encoding:'utf8'}).trim().split('\n').sort();
    if (actual.join('\n') !== files.join('\n')) throw Error('Unexpected archive contents');
    fs.renameSync(zip, path.join(out, 'xpilot-site.zip'));
    console.log('Verified dist/xpilot-site.zip (' + files.length + ' files)');
  } finally {
    fs.rmSync(tmp, { recursive:true, force:true });
  }
}

if (require.main === module) pack();
module.exports = { publicFiles };
