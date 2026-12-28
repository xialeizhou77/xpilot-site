'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  CATEGORIES,
  HOOK_TEMPLATES,
  measureWeightedPreview,
  filterHooks,
  buildPersonaPrompt,
} = require('../viral-hooks');
const { renderViralHooksPage } = require('../scripts/pages-viral-hooks');
const { renderChangelogPage } = require('../scripts/pages-changelog');

test('HOOK_TEMPLATES contains 24 bilingual templates across 6 creator categories with zero em-dashes or stock AI clichés', () => {
  assert.equal(HOOK_TEMPLATES.length, 24);
  assert.equal(CATEGORIES.length, 7); // 'all' + 6 categories
  const banned = ['在这个时代', '颠覆认知', '赋能', '闭环', "in today's fast-paced", 'game-changer', 'delve into'];
  for (const tpl of HOOK_TEMPLATES) {
    assert.ok(tpl.id && tpl.cat && tpl.nameZh && tpl.nameEn && tpl.hookZh && tpl.hookEn);
    assert.doesNotMatch(tpl.nameEn + ' ' + tpl.hookEn + ' ' + tpl.whyEn, /[\u4e00-\u9fa5]/, `CJK leaked in ${tpl.id}`);
    for (const cliché of banned) {
      assert.ok(!tpl.hookZh.toLowerCase().includes(cliché), `${tpl.id} hookZh contains banned cliché ${cliché}`);
      assert.ok(!tpl.hookEn.toLowerCase().includes(cliché), `${tpl.id} hookEn contains banned cliché ${cliché}`);
    }
  }
});

test('measureWeightedPreview counts CJK, URLs, first-line weight and bracket placeholders accurately', () => {
  const sample = '周五见 [产品名] https://example.com/demo\n第二行 [3] 个细节';
  const res = measureWeightedPreview(sample);
  // Line 1: '周五见 '(7) + '[产品名]'(8) + ' '(1) + URL(23) = 39; '\n'(1) + '第二行 '(7) + '[3]'(3) + ' '(1) + '个细节'(6) = 18 => 57
  assert.equal(res.weighted, 57);
  assert.equal(res.firstLineWeight, 39);
  assert.equal(res.overLimit, false);
  assert.deepEqual(res.placeholders, ['[产品名]', '[3]']);
  assert.equal(measureWeightedPreview('字'.repeat(141)).overLimit, true);
});

test('Hook meter and first line use the post checker’s URL and grapheme boundaries', () => {
  const { measure } = require('../post-checker');
  const long = 'https://xpilot.one/path，今天' + '测'.repeat(130);
  assert.equal(measureWeightedPreview(long).weighted, 289);
  assert.equal(measureWeightedPreview(long).overLimit, true);
  for (const line of [long, 'xpilot.one/中文。🏃🏽‍♀️', 'Read (https://example.com/wiki/(aa)).', 'e\u0301 🇬🇧 #️⃣']) {
    const text = line + '\n[例子]';
    const stats = measureWeightedPreview(text);
    assert.equal(stats.weighted, measure(text).weightedLen);
    assert.equal(stats.firstLineWeight, measure(line).weightedLen);
    assert.equal(stats.remaining, measure(text).remainingWeight);
  }
});

test('filterHooks and buildPersonaPrompt support bilingual filtering and structured 3-line output', () => {
  assert.equal(filterHooks({ category: 'indie', isZh: true }).length, 4);
  assert.ok(filterHooks({ category: 'all', query: 'CSV', isZh: false }).length >= 1);

  const zhCard = buildPersonaPrompt({ opening: 'contrarian', rhythm: 'engineer', guardrail: 'strict', domain: '独立开发', isZh: true });
  assert.ok(zhCard.includes('【XPilot 3 行写作分身卡】'));
  assert.ok(zhCard.includes('专注领域：独立开发'));
  assert.ok(zhCard.includes('1. 开场：') && zhCard.includes('2. 节奏：') && zhCard.includes('3. 红线：'));

  const enCard = buildPersonaPrompt({ opening: 'scene', rhythm: 'crisp', guardrail: 'clean', domain: 'AI SaaS', isZh: false });
  assert.ok(enCard.includes('[XPilot 3-Line Writing Persona Card]'));
  assert.ok(enCard.includes('Niche focus: AI SaaS'));
  assert.doesNotMatch(enCard, /[\u4e00-\u9fa5]/);
});

test('Viral Hooks & Changelog pages keep strict privacy, English purity and schema integrity', () => {
  const vhJs = fs.readFileSync(path.join(__dirname, '../viral-hooks.js'), 'utf8');
  assert.doesNotMatch(vhJs, /innerHTML|\bfetch\(|XMLHttpRequest|localStorage|sessionStorage|xpTrack|sendBeacon/);

  for (const lang of ['zh', 'en']) {
    const vhHtml = renderViralHooksPage(lang);
    assert.ok(vhHtml.includes('id="xp-viral-hooks"'));
    assert.match(vhHtml, /<script defer src="\/post-checker\.js\?[^>]+>[\s\S]*<script defer src="\/viral-hooks\.js\?/);
    assert.doesNotMatch(vhHtml, /googletagmanager/);

    const clgHtml = renderChangelogPage(lang);
    assert.ok(clgHtml.includes('id="xp-changelog"'));
    assert.ok(clgHtml.includes('v1.3.29'));
    assert.ok(clgHtml.includes('dejfhjbmonpjnpiifeepkhhbjjaklmgn'));

    if (lang === 'en') {
      assert.doesNotMatch(vhHtml.replace(/>中文<\/a>/g, '>ZH</a>'), /[\u4e00-\u9fa5]/);
      assert.doesNotMatch(clgHtml.replace(/>中文<\/a>/g, '>ZH</a>'), /[\u4e00-\u9fa5]/);
    }
  }
});
