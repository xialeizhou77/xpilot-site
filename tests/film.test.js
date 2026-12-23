'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { frame, cuts } = require('../film.js');

test('All six chapters are deterministic, scalable, self-contained drawings in either language', () => {
  assert.deepEqual(cuts,[0,8,16,24,32,40,48]);
  for (const lang of ['zh','en']) {
    for (let i = 0; i <= 48 * 4; i++) {
      const svg = frame(i / 4,lang);
      assert.match(svg, /^<svg [^>]*viewBox="0 0 1600 900"[^>]*>.*<\/svg>$/s);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|<(?:image|video|foreignObject|script)\b|\bhref=/i);
      if (lang === 'en') assert.doesNotMatch(svg, /\p{Script=Han}/u);
      assert.equal((svg.match(/<g /g) || []).length, (svg.match(/<\/g>/g) || []).length);
    }
    for (const time of cuts.slice(0,-1)) {
      const still = frame(time + 4, lang);
      assert.notEqual(still, frame(time + 4.5, lang));
      assert.equal(still, frame(time + 4, lang));
    }
  }
});

test('Visible copy matches the feature sequence, metric units and user confirmation steps', () => {
  const expected = [
    [0, '这条推文', '每小时曝光'], [4.8, '66.7K/h', '普通 X 账号也能用'],
    [10.6, '近 7 天', '86.4K'], [14, '我的写作分身', '数字对比'],
    [18, '近 6 小时新增', '+401 帖'], [22.3, '第 30 天，我拿下了第一单。', '我砍掉了产品一半的功能。', '这个周末，我只做一件事。'],
    [29, '确认提交 3 篇到 X 排期'], [31, '已加入 X 原生排期'],
    [33.8, '近 24 小时', '20 个关键词'], [37.5, '确认回复', '第一位客户，就在那条帖子的评论区。'],
    [39, '已发送'], [44, '近 7 天净涨粉', '+175', '曝光', '个人数据分析需 X Premium'],
    [47, 'xpilot.one', '捕捉 X 热点，写出你的风格']
  ];
  for (const [t, ...parts] of expected) {
    const svg = frame(t, 'zh');
    for (const part of parts) assert.ok(svg.includes(part), t + 's missing ' + part);
  }
  assert.ok(frame(22.3,'en').includes('One weekend. One goal.'));
  assert.ok(frame(37.5,'en').includes('My first customer was in the replies.'));
  assert.ok(frame(34,'en').includes('>first customer</text>'));
  assert.ok(frame(37.5,'en').includes('How did you find your first customer?'));
});

test('Portrait layout changes composition without losing copy or progress', () => {
  const words = svg => [...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m => m[1]);
  for (const lang of ['zh', 'en']) {
    for (let t = 0; t < 48; t += 0.5) {
      const phone = frame(t, lang, true);
      assert.match(phone, /viewBox="0 0 920 1280"/);
      assert.doesNotMatch(phone, /NaN|undefined|Infinity/);
      assert.deepEqual(words(phone), words(frame(t, lang)));
    }
  }
});

test('The paused analytics chapter is readable and the outro never covers the chart', () => {
  for (const lang of ['en','zh']) for (const phone of [false,true]) {
    const still = frame(45.4,lang,phone);
    assert.ok(still.includes('+175'));
    assert.ok(!still.includes('xpilot.one'));
    for(let n=1080;n<1152;n++){
      const svg=frame(n/24,lang,phone);
      assert.ok(!(svg.includes('+175') && svg.includes('xpilot.one')));
    }
  }
});
