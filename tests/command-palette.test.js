'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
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

test('IME navigation and confirmation do not activate a command until normal Enter', () => {
  const element = () => ({
    addEventListener(name, fn) { this[name] = fn; },
    setAttribute() {}, appendChild() {}, append() {}, focus() {}, classList: { add() {} },
  });
  const dialog = {
    ...element(), querySelector: element,
    showModal() { this.open = true; }, close() { this.open = false; },
  };
  const context = {
    HTMLDialogElement: class {}, location: { protocol: 'file:' },
    document: {
      ...element(), documentElement: { lang: 'zh-CN' }, body: element(),
      createElement: tag => tag === 'dialog' ? dialog : element(),
    },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../command-palette'), 'utf8'), context);
  context.XPilotCommandPalette.open();
  const composing = { isComposing: true, preventDefault: () => assert.fail('IME event intercepted') };
  context.document.keydown({ ...composing, key: 'k', ctrlKey: true });
  for (const key of ['ArrowDown', 'ArrowUp', 'Enter']) dialog.keydown({ ...composing, key });
  dialog.keydown({ ...composing, key: 'Enter', isComposing: false, keyCode: 229 });
  assert.equal(dialog.open, true);
  assert.equal(context.location.href, undefined);
  dialog.keydown({ key: 'Enter', preventDefault() {} });
  assert.equal(dialog.open, false);
  assert.equal(context.location.href, '/#boards');
});
