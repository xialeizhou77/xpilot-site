'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { defaultCatalog, rankCommands } = require('../command-palette.js');

const sampleBoards = {
  lists: {
    speed: [
      { title: 'How to grow on X with 500 followers', author: 'Mika', handle: '@mikabuilds', url: 'https://x.com/mikabuilds/status/1001' },
    ],
    views: [
      { title: 'How to grow on X with 500 followers', author: 'Mika', handle: '@mikabuilds', url: 'https://x.com/mikabuilds/status/1001' },
    ],
    small: [],
    rising: [],
    overseas: [],
    articles: [
      { title: '独立开发者冷启动手册', author: '夏幂', handle: '@sorry2sea', url: 'https://x.com/sorry2sea/status/1002' },
    ],
    creators: [
      { title: '@mikabuilds', author: 'Mika', handle: '@mikabuilds', url: 'https://x.com/mikabuilds' },
    ],
  },
};

test('rankCommands returns default catalog items when query is empty and localizes routes', () => {
  const zhDefault = rankCommands('', defaultCatalog(true), sampleBoards, true);
  assert.equal(zhDefault.length, 10);
  assert.ok(zhDefault.some((item) => item.href === '/tools/x-payout-calculator/'));

  const enDefault = rankCommands('', defaultCatalog(false), sampleBoards, false);
  assert.ok(enDefault.some((item) => item.href === '/en/tools/x-payout-calculator/'));
});

test('rankCommands searches tools and deduplicates cross-board live entries', () => {
  const payoutHits = rankCommands('payout 500k', defaultCatalog(false), sampleBoards, false);
  assert.ok(payoutHits.some((item) => item.id === 'tool-payout'));

  const postHits = rankCommands('＠MIKABUILDS 500', defaultCatalog(false), sampleBoards, false);
  const matched = postHits.filter((item) => item.row?.url === 'https://x.com/mikabuilds/status/1001');
  assert.equal(matched.length, 1);
  assert.equal(matched[0].ranks.length, 2);

  const zhArtHits = rankCommands('冷启动', defaultCatalog(true), sampleBoards, true);
  assert.ok(zhArtHits.some((item) => item.row?.url === 'https://x.com/sorry2sea/status/1002'));
});
