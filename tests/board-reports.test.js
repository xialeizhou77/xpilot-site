'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { ROUTES } = require('../scripts/build-seo');
const Reports = require('../scripts/pages-boards');
const { boardMarkdown } = require('../board-report');
const { save, nextSnapshot } = require('../scripts/refresh-boards');
const source = require('../data/boards.json');
const topics = require('../data/board-topics-en.json');

const site = 'https://xpilot.one';
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('Missing live ranks offer a localized link back to live boards, cleared on later navigation', () => {
  for (const lang of ['en','zh-CN']) {
    let notice, onChange;
    const location = { pathname:'/boards/speed/', hash:'#post-123456' };
    const input = { value:'', addEventListener() {} };
    const document = {
      documentElement:{lang},
      getElementById:id => id === 'br-search' ? input : id === 'post-123456' || id === 'creator-demo' ? null : {},
      querySelectorAll:() => [],
      querySelector:selector => selector === '.br-nav' ? { before(node) { notice = node; } } : null,
      createElement:() => ({ setAttribute() {}, append(space, link) { this.link = link; }, scrollIntoView() {} }),
    };
    require('node:vm').runInNewContext(read('board-report.js'), {
      document, location, window:{ addEventListener(event, fn) { if (event === 'hashchange') onChange = fn; } },
    });
    assert.equal(notice.hidden, false);
    assert.equal(notice.link.href, lang === 'en' ? '/en/#boards' : '/#boards');
    assert.match(notice.textContent, lang === 'en' ? /snapshot/ : /快照/);
    for (const [hash, hidden] of [['#post-7',true], ['#creator-demo',false], ['#br-title',true]]) {
      location.hash = hash;
      onChange();
      assert.equal(notice.hidden, hidden);
    }
  }
});
const graph = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
const body = html => html.split('<body')[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');

test('Markdown summaries preserve filtered ranks while escaping external titles, author names and metrics', () => {
  const text = boardMarkdown('Trending [X]', [
    { rank: 7, domRow: {
      title: 'Hello\n![photo](untrusted) <em>text</em>', handle: '@a_b', metric: '10,400',
      url: 'https://x.com/i/web/status/2136592825383027082',
    } },
    { rank: 14, domRow: {
      title: 'Creator', handle: '[extra](ignored)', metric: '**3**', url: 'https://x.com/creator',
    } },
    { rank: 16, domRow: { title: 'Plain', url: 'https://other.invalid/status/1', metric: '40' } },
  ]);
  assert.deepEqual(text.split('\n'), [
    '# Trending \\[X\\]', '',
    '7. [Hello \\!\\[photo\\](untrusted) \\<em\\>text\\</em\\>](<https://x.com/i/web/status/2136592825383027082>) (@a\\_b) - **10,400**',
    '14. [Creator](<https://x.com/creator>) (\\[extra\\](ignored)) - **\\*\\*3\\*\\***',
    '16. Plain - **40**',
  ]);
});

test('Every sitemap URL has a single title and H1, unique summary, reciprocal language pair and crawlable home link', () => {
  const titles = new Set(), descriptions = new Set();
  const xml = read('sitemap.xml');
  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
  assert.equal(urls.length, ROUTES.length * 2);
  for (const prefix of ['', '/en']) {
    const home = read(prefix + '/index.html');
    const links = new Set([...body(home).matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)].map(m => {
      const url = new URL(m[1], site + prefix + '/');
      return url.origin + url.pathname;
    }));
    const schema = graph(home);
    for (const type of ['WebSite','Organization','SoftwareApplication']) {
      const node = schema.find(n => n['@type'] === type);
      assert.equal(node.name, 'XPilot');
      assert.ok([node.alternateName].flat().includes('X Pilot'));
    }
    assert.match(schema.find(n => n['@type'] === 'SoftwareApplication').installUrl, /\/dejfhjbmonpjnpiifeepkhhbjjaklmgn$/);
    for (const route of ROUTES) {
      const url = site + prefix + route.basePath;
      const html = read(prefix ? route.enOut : route.zhOut);
      const blocks = urls.filter(b => b.includes('<loc>' + url + '</loc>'));
      assert.equal(blocks.length, 1, url);
      assert.ok(blocks[0].includes('<lastmod>' + route.lastmod + '</lastmod>'));
      for (const language of ['zh-CN','en','x-default']) {
        const alternate = site + (language === 'zh-CN' ? '' : '/en') + route.basePath;
        const attr = 'hreflang="' + language + '" href="' + alternate + '"';
        assert.ok(blocks[0].includes(attr) && html.includes(attr), url + ' ' + language);
      }
      assert.ok(links.has(url), url + ' missing in homepage HTML');
      assert.equal((body(html).match(/<h1\b/g) || []).length, 1, url);
      assert.equal((html.match(/<title>/g) || []).length, 1, url);
      const title = html.match(/<title>([^<]+)<\/title>/)[1];
      const summary = html.match(/<meta name="description" content="([^"]+)"/)[1];
      assert.ok(!titles.has(title) && !descriptions.has(summary), url);
      titles.add(title);
      descriptions.add(summary);
      assert.match(html, /<meta name="robots" content="max-image-preview:large">/);
      const page = graph(html).find(n => n['@id'] === url + '#webpage');
      assert.equal(page.url, url);
      assert.equal(page.inLanguage, prefix ? 'en' : 'zh-CN');
      assert.equal(page.isPartOf['@id'], site + '/#website');
    }
  }
});

test('Report HTML, source URLs, cross-board positions and ItemList fragments agree without client rendering', () => {
  const data = Reports.prepare(source);
  for (const key of Reports.keys) {
    for (const prefix of ['', '/en']) {
      const base = prefix + Reports.boardPath(key);
      const html = read(base + 'index.html');
      const page = body(html);
      const schema = graph(html);
      const collection = schema.find(n => n['@type'] === 'CollectionPage');
      const list = schema.find(n => n['@id'] === collection.mainEntity['@id']);
      const parts = [...page.matchAll(/<li id="([^"]+)" class="br-row">([\s\S]*?)<\/li>/g)];
      assert.equal(collection.dateModified, new Date(source.at).toISOString());
      assert.equal(list['@type'], 'ItemList');
      assert.equal(list.numberOfItems, source.lists[key].length);
      assert.equal(list.itemListElement.length, parts.length);
      assert.equal(parts.length, source.lists[key].length);
      assert.doesNotMatch(page, /data-nosnippet|(?:NaN|Infinity)%/);
      assert.ok(page.includes('<time datetime="' + collection.dateModified + '"'));
      parts.forEach(([, id, rowHtml], i) => {
        const row = source.lists[key][i];
        const entry = list.itemListElement[i];
        assert.equal(id, data.lists[key][i].id);
        assert.equal(entry.url, site + base + '#' + id);
        assert.equal(entry.position, i + 1);
        assert.ok(rowHtml.includes('<h3><a href="https://x.com' + new URL(row.url).pathname + '"'));
        if (prefix && topics[id]) assert.ok(entry.name.includes(topics[id].slice(0, 30)), id);
        for (const [other, rank] of data.ranks.get(id)) {
          if (other === key) continue;
          assert.ok(rowHtml.includes('href="' + prefix + Reports.boardPath(other) + '#' + id + '"'), id);
          assert.ok(rowHtml.includes(' #' + rank + '</a>'), id);
        }
      });
    }
  }
  assert.equal(Reports.median([4,1,NaN,2,3]), 2.5);
  assert.equal(Reports.median([3,7,1]), 3);
});

test('English topics match numeric status IDs in both author-neutral URL forms and respect named authors', () => {
  const { englishPreview } = require('../scripts/boards-hub');
  const [id, title] = Object.entries(topics)[0];
  const row = { handle:'@demo', title:'Original', metric:20 };
  for (const path of ['i','i/web','demo','Demo']) {
    const url = 'https://x.com/' + path + '/status/' + id.slice(5);
    assert.equal(englishPreview({ ...row, url }, 'speed').title, title);
  }
  const url = 'https://x.com/different/status/' + id.slice(5);
  assert.equal(englishPreview({ ...row, url }, 'speed').title, row.title);
});

test('Feed text cannot terminate a JSON script, introduce markup or carry tracking into a report', () => {
  const changed = structuredClone(source);
  const sample = changed.lists.speed[0];
  sample.title = '</script><img src=x onerror=alert(1)>';
  sample.url += '?source=privateProbe#privateProbe';
  const html = Reports.renderBoardPage('zh', 'speed', Reports.prepare(changed));
  assert.ok(graph(html).find(n => n['@type'] === 'ItemList').itemListElement[0].name.includes(sample.title));
  assert.ok(body(html).includes('&lt;/script&gt;&lt;img'));
  assert.doesNotMatch(html, /privateProbe|<img src=x onerror/);
});

test('Refresh rejects stale, partial, duplicate and invalid input before replacing the previous snapshot', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xp-refresh-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const file = path.join(dir, 'boards.json');
  const now = Date.now();
  const previous = { ...source, at:now - 1000 };
  const before = JSON.stringify(previous);
  fs.writeFileSync(file, before);
  assert.equal(nextSnapshot(previous, previous), null);
  for (const mutate of [
    d => { d.at = previous.at - 1; },
    d => { d.at = now + 86400000; },
    d => { delete d.lists.speed; },
    d => { d.lists.speed.pop(); },
    d => { d.lists.views[1] = d.lists.views[0]; },
    d => { d.lists.speed[0].url = 'https://x.com.example.com/a/status/123'; },
    d => { d.lists.speed[0].url = 'https://x.com/search?q=probe'; },
    d => { d.lists.creators[0].url = 'https://x.com/creator/status/123'; },
  ]) {
    const candidate = { ...structuredClone(source), at:now };
    mutate(candidate);
    assert.throws(() => save(candidate, file));
    assert.equal(fs.readFileSync(file, 'utf8'), before);
  }
  save({ ...source, at:now }, file);
  const result = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(result.at, now);
  assert.equal(result.updatedAt, new Date(now).toISOString());
  assert.deepEqual(Reports.prepare(result).ranks, Reports.prepare(source).ranks);
  assert.deepEqual(fs.readdirSync(dir), ['boards.json']);
});

test('Public HTML links and fragments reach actual local documents and anchors', () => {
  const documents = new Map();
  const load = pathname => {
    if (!documents.has(pathname)) {
      const file = pathname.slice(1) + (pathname.endsWith('/') ? 'index.html' : '');
      documents.set(pathname, body(read(file)));
    }
    return documents.get(pathname);
  };
  for (const route of ROUTES) {
    for (const prefix of ['', '/en']) {
      const pathname = prefix + route.basePath;
      for (const [, href] of load(pathname).matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
        const url = new URL(href, site + pathname);
        if (url.origin !== site) continue;
        const destination = load(url.pathname);
        if (url.hash) assert.ok(destination.includes('id="' + url.hash.slice(1) + '"'), pathname + ' to ' + href);
      }
    }
  }
});
