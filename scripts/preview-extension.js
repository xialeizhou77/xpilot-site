'use strict';

// Chrome assigns unpacked extensions an ID based on their absolute directory.
// This file is generated exclusively for the loopback preview, never by the site build.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const dir = path.resolve(__dirname, '../../xpilot');
const ids = [];
if (fs.existsSync(path.join(dir,'manifest.json'))) {
  const {version} = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  for (const candidate of [dir, path.join(dir,'dist','xpilot-v' + version)]) {
    if (!fs.existsSync(path.join(candidate,'manifest.json'))) continue;
    const hash = createHash('sha256').update(fs.realpathSync(candidate)).digest('hex');
    ids.push(hash.slice(0,32).replace(/./g, digit => String.fromCharCode(97 + parseInt(digit,16))));
  }
}
fs.writeFileSync(path.resolve(__dirname, '../studio-local.json'), JSON.stringify({ids}));
