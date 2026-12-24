'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { extractUrlEntities, stripExternalUrls, xWeightedLength } = require('../tools.js');

// Keep these fixtures identical in the extension and the free web checker.
test('external link removal leaves surrounding prose, punctuation and combining characters untouched', () => {
  for (const [input, result] of [
    ['看 https://example.com；正文', '看；正文'],
    ['(https://example.com/a)next', '()next'],
    ['请看(https://example.com/a)and continue', '请看()and continue'],
    ['[https://example.com/a[b]]then', '[]then'],
    ['https://example.com/a,thanks', ',thanks'],
    ['https://example.com/a);next', ');next'],
    ['https://example.com/a(extra', '(extra'],
    ['https://example.com/中文路径', ''],
    ['https://例子.中国/路径?搜索=猫&语言=中文#结果。正文', '。正文'],
    ['e\u0301 https://example.com/新文 编辑', 'e\u0301 编辑'],
    ['邮件 info@example.com 或 @example.com', '邮件 info@example.com 或 @example.com'],
    ['Quote https://x.com/alice/status/12 and https://example.com/blog now', 'Quote https://x.com/alice/status/12 and now'],
  ]) {
    assert.equal(stripExternalUrls(input), result, input);
  }
});

test('removal protects filenames, mixed-script prose and sentence breaks while keeping link accounting intact', () => {
  for (const value of [
    '附件是 logo.ai 文件', '保留 libfoo.so 和 Photo.app', '说明 read.me',
    '下载 https://example.com/a.zip解压后双击。', '下载 https://example.com/a!正文',
    'See https://example.com/p...Next line', '正文 https://example.com/a:接着说',
    '详情 https://example.com/a?你怎么看', 'See https://example.com/p.Next sentence.',
    'https://example.com/p日本語', 'https://example.com/p한국어',
    'https://example.com/a.zip(解压后打开)', 'https://example.com/a#正文', 'https://example.com/a@someone',
    'https://例子.中国点击进入', 'https://example.com/docs/123正文',
  ]) {
    assert.equal(stripExternalUrls(value), value, value);
  }

  const ambiguous = 'https://example.com/a.zip解压后双击';
  assert.equal(xWeightedLength(ambiguous), 23);
  assert.equal(xWeightedLength('logo.ai'), 23);
  assert.equal(stripExternalUrls('附件 logo.ai 参考 https://logo.ai 和 blog.example.co.uk/files/v1.3.zip 下载 ' + ambiguous),
    '附件 logo.ai 参考 和 下载 ' + ambiguous);
  for (const url of ['www.example.com', 'docs.example.com/a.b', 'https://example.ai', 'https://example.com/q?q=标题&lang=en',
    'https://example.com/wiki/A_(B_(C))', 'https://example.com/中文路径/作品', 'https://xn--fsqu00a.xn--fiqs8s/下载']) {
    assert.equal(stripExternalUrls('看 ' + url + '。'), '看。', url);
  }
});

test('balanced paths, bare domains, quoted posts and Unicode use the same URL boundaries for length and removal', () => {
  for (const url of [
    'https://example.com/中文路径', 'https://例子.中国/作品',
    'https://example.com/wiki/A_(B_(C))', 'https://example.org/?id[]=23&lang=中文',
    'example.com', 'www.example.cn/a', 'https://x.com?lang=en', 'https://mobile.twitter.com/user',
  ]) {
    const input = '👩‍💻 (' + url + ')next';
    const entities = extractUrlEntities(input);
    assert.equal(entities.length, 1, input);
    const entity = entities[0];
    assert.equal(entity.url, url);
    assert.equal(input.slice(entity.start, entity.end), url);
    assert.equal(xWeightedLength(input), 2 + 2 + 23 + 5);
    assert.equal(xWeightedLength('x'.repeat(256) + ' ' + url), 280);
  }
  const links = extractUrlEntities('x.com/a https://www.twitter.com?lang=en https://x.com.example.org/1');
  assert.deepEqual(links.map((e) => e.isExternal), [false, false, true]);
  assert.equal(xWeightedLength('👨‍👩‍👧‍👦 👩🏾‍💻 🇯🇵 1️⃣ e\u0301 '), 14);
});
