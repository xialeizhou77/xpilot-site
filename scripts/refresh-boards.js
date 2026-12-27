'use strict';

// Read only the same public feed used on the homepage. Rendering and tests
// remain offline, so a failed request never blanks the published HTML.
const fs = require('node:fs');
const path = require('node:path');
const { keys, prepare } = require('./pages-boards');

function nextSnapshot(candidate, previous, now = Date.now()) {
  const { at, lists } = prepare(candidate);
  if (at < previous.at || at > now + 300000) throw Error('Out-of-date or future ranking timestamp');
  const counts = {};
  for (const key of keys) {
    counts[key] = lists[key].length;
    if (counts[key] !== previous.lists[key].length) throw Error('Unexpected ranking size for ' + key);
    // ID belongs to the rendered fragment, not the wire format.
    for (const row of lists[key]) delete row.id;
  }
  if (at === previous.at) return null;
  return { at, updatedAt:new Date(at).toISOString(), source:'xbangdan', counts, lists };
}

function save(candidate, target) {
  const previous = JSON.parse(fs.readFileSync(target, 'utf8'));
  const next = nextSnapshot(candidate, previous);
  if (!next) {
    console.log('No change since', previous.updatedAt);
    return;
  }
  const temp = target + '.' + process.pid + '.tmp';
  try {
    fs.writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { flag:'wx' });
    fs.renameSync(temp, target);
  } finally {
    fs.rmSync(temp, { force:true });
  }
  console.log('Saved', next.updatedAt, next.counts);
}

async function refresh() {
  const response = await fetch('https://api.xpilot.one/boards', {
    signal: AbortSignal.timeout(15000), redirect:'error', cache:'no-store', credentials:'omit',
  });
  if (!response.ok) throw Error('Board feed HTTP ' + response.status);
  const payload = await response.json();
  if (payload?.ok !== true || payload.data?.source !== 'xbangdan') throw Error('Unexpected feed');
  save(payload.data, path.resolve(__dirname, '../data/boards.json'));
}

if (require.main === module) refresh().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { nextSnapshot, save };
