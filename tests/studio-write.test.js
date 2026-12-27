'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { count, splitThread, drafts, reference, calendar, localMinute } = require('../studio-write');

function storage() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: i => [...data.keys()][i],
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test('Writer estimates X character weights across scripts and grapheme sequences', () => {
  assert.equal(count('abc 你好!'), 9);
  assert.equal(count('—“Hello”'), 8);
  assert.equal(count('é'), count('e\u0301'));
  assert.equal(count('👨‍👩‍👧‍👦👨‍🎤🙋🏽🇨🇳1️⃣'), 10);
  assert.deepEqual(splitThread('中'.repeat(140), true), ['中'.repeat(140)]);
  assert.deepEqual(splitThread('👩🏿‍🚀'.repeat(141)), ['👩🏿‍🚀'.repeat(140), '👩🏿‍🚀']);
});

test('Links stay intact across splits and sentence punctuation is counted separately', () => {
  const long = 'https://xpilot.one/?post=' + '3'.repeat(300);
  assert.equal(count(long), 23);
  assert.equal(count('See (https://x.com/a/status/123).'), 30);
  assert.equal(count('链接 https://example.org。'), 30);
  assert.equal(count('example.com xpilot.one'), 47);
  assert.equal(count('a@example.org'), 13);
  assert.deepEqual(splitThread('A'.repeat(270) + ' ' + long), ['A'.repeat(270), long]);
  assert.deepEqual(splitThread('A'.repeat(256) + ' ' + long), ['A'.repeat(256) + ' ' + long]);
});

test('Automatic cuts prefer sentence boundaries, preserve internal paragraphs and respect manual separators', () => {
  const a = '一'.repeat(85) + '。';
  const b = '二'.repeat(61) + '！';
  assert.deepEqual(splitThread(a + b), [a, b]);
  assert.deepEqual(splitThread('\n foo---bar\r\n\r\nHi\n ---  \n  第二段\n---\n---\n'), ['foo---bar\n\nHi', '第二段']);
  assert.deepEqual(splitThread(' \n---\n\t'), []);
  assert.deepEqual(splitThread('part1\n---\npart2', true), ['1/2 part1', '2/2 part2']);
});

test('Thread numbering reserves space when a total of 9 posts becomes 10', () => {
  const text = 'Z'.repeat(2499);
  const parts = splitThread(text, true);
  assert.equal(parts.length, 10);
  assert.ok(parts.every((part, i) => part.startsWith((i + 1) + '/10 ') && count(part) <= 280));
  assert.equal(parts.map(part => part.slice(part.indexOf(' ') + 1)).join(''), text);
});

test('Selected per-post limits include numbering, while malformed limits revert to 280', () => {
  const text = '内容'.repeat(120);
  for (const length of [140, 200, 240, 280]) {
    const parts = splitThread(text, true, length);
    assert.ok(parts.every(part => count(part) <= length));
    assert.equal(parts.map(part => part.slice(part.indexOf(' ') + 1)).join(''), text);
  }
  assert.deepEqual(splitThread(text, false, -1), splitThread(text));
});

test('Reference cards only link to X or Twitter, dropping extra URL parameters and credentials', () => {
  const post = 'https://x.com/pilot/status/2239876543210123456';
  assert.deepEqual(reference({ url: post + '?s=20#test', author: '@pilot', title: 'Title', note: 'My angle' }),
    { url: post, handle: '@pilot', title: 'Title', note: 'My angle' });
  assert.equal(reference({ title: 'Safe', url: 'javascript:alert(1)' }).url, '');
  assert.equal(reference({ url: 'https://x.com.evil.com/pilot/status/12' }), null);
  assert.equal(reference({ url: 'https://abc:xyz@x.com/pilot/status/12' }).url, 'https://x.com/pilot/status/12');
});

test('Several drafts and reminders persist separately from their reference and survive switching', () => {
  const disk = storage();
  const db = drafts(disk);
  const first = db.active.id;
  Object.assign(db.active, { text: 'draft A', time: '2031-01-02T20:00', numbered: true, limit: 140 });
  db.save();
  db.create({ title: 'Original post', note: 'Inspiration only' });
  const second = db.active.id;
  assert.equal(db.active.text, '');
  db.active.text = 'Original content';
  db.save();
  const restored = drafts(disk);
  assert.equal(restored.active.id, second);
  assert.equal(restored.active.text, 'Original content');
  assert.equal(restored.active.source.note, 'Inspiration only');
  restored.select(first);
  assert.equal(drafts(disk).active.time, '2031-01-02T20:00');
  assert.equal(restored.active.numbered, true);
  assert.equal(restored.active.limit, 140);
  assert.equal(restored.active.source, null);
  assert.equal(restored.remove(), true);
  assert.equal(drafts(disk).active.id, second);
  assert.equal(drafts(disk).list().length, 1);
});

test('Unavailable storage retains drafts in memory and malformed records are ignored', () => {
  const disk = storage();
  disk.setItem('xp_draft_v1:broken', '{');
  disk.setItem('xp_draft_v1:mismatch', '{"id":"different","text":"text"}');
  disk.setItem('xp_draft_v1:bad', '{"id":"bad","text":{}}');
  assert.equal(drafts(disk).list().length, 1);
  for (const store of [null, { ...disk, setItem() { throw Error('quota'); } }]) {
    const db = drafts(store);
    db.active.text = 'Unsaved text';
    db.save();
    db.create({ title: 'another' });
    assert.equal(db.list().length, 2);
    assert.equal(db.unavailable, true);
    assert.ok(db.list().find(draft => draft.text === 'Unsaved text'));
  }
});

test('A stale browser tab cannot delete or silently replace a newer draft', () => {
  const disk = storage();
  const left = drafts(disk);
  left.active.text = 'Initial';
  left.save();
  const right = drafts(disk);
  left.active.text = 'Left';
  left.save();
  assert.equal(right.remove(), false);
  right.active.text = 'Right';
  assert.equal(right.save(), true);
  assert.deepEqual(drafts(disk).list().map(item => item.text).sort(), ['Left', 'Right']);
});

test('Calendar export handles local time, line folding, escaped titles and a single alarm', () => {
  const date = new Date('2031-09-20T08:50:00.000Z');
  const now = new Date('2031-09-20T02:00:00.000Z');
  const draft = {
    id: 'draft-1', text: 'Intro, ;\r\nEND:VEVENT\n' + '复盘'.repeat(100) + 'PRIVATE',
    time: localMinute(date), source: { title: 'NOT_IN_CALENDAR' },
  };
  const data = calendar(draft, true, now);
  assert.match(data, /DTSTART:20310920T085000Z\r\n/);
  assert.match(data, /BEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY/);
  assert.equal(data.match(/\r\nEND:VEVENT/g).length, 1);
  assert.ok(data.includes('Intro\\, \\;'));
  assert.ok(data.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  assert.doesNotMatch(data, /PRIVATE|NOT_IN_CALENDAR/);
  assert.equal(calendar(draft, false, date), null);
  assert.equal(calendar({ ...draft, time: '2031-02-31T12:00' }, false, now), null);
  assert.equal(calendar({ ...draft, text: ' ' }, false, now), null);
});
