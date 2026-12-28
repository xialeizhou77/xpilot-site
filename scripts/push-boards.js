'use strict';

/*
 * Push the validated local data/boards.json snapshot to https://api.xpilot.one/boards/ingest.
 * Requires BOARDS_INGEST_TOKEN (or ADMIN_TOKEN) in the environment. Never logs credentials.
 */
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_API = 'https://api.xpilot.one/boards/ingest';
const DEFAULT_FILE = path.resolve(__dirname, '../data/boards.json');

async function pushBoards({
  filePath = DEFAULT_FILE,
  apiUrl = process.env.BOARDS_INGEST_URL || DEFAULT_API,
  token = process.env.BOARDS_INGEST_TOKEN || process.env.ADMIN_TOKEN || '',
  fetcher = fetch,
} = {}) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    return { skipped: true, reason: 'missing_token' };
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  const payload = JSON.parse(raw);
  if (!payload || typeof payload !== 'object' || !payload.lists || !Number.isSafeInteger(payload.at)) {
    throw new Error('Invalid local boards.json payload');
  }

  const res = await fetcher(apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + cleanToken,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  });

  const body = await res.json().catch(() => null);
  if (res.status === 409 && body?.code === 'stale_boards') {
    return { skipped: true, reason: 'stale_boards', status: 409 };
  }
  if (!res.ok || body?.ok !== true) {
    throw new Error(`Ingest failed HTTP ${res.status}: ${body?.code || 'unknown_error'}`);
  }
  return { skipped: false, status: res.status, data: body.data };
}

if (require.main === module) {
  pushBoards()
    .then((result) => {
      if (result.skipped) {
        console.log(`[push-boards] Skipped (${result.reason}).`);
      } else {
        console.log('[push-boards] Updated live API:', result.data.updatedAt, result.data.counts);
      }
    })
    .catch((err) => {
      console.error('[push-boards] FAILED:', err.message);
      process.exitCode = 1;
    });
}

module.exports = { pushBoards };
