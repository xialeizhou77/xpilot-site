'use strict';

const S = require('./seo-shared');
const { buildXSearchQuery, preset } = require('../search-builder');

function renderSearchBuilderPage(lang) {
  const zh = lang === 'zh';
  const t = (cn,en) => zh ? cn : en;
  const home = t('/', '/en/');
  const basePath = '/tools/x-search-builder/';
  const route = home + 'tools/x-search-builder/';
  const canonical = S.SITE_ORIGIN + route;
  const name = t('X（推特）高级搜索生成器','X (Twitter) advanced search builder');
  const title = t('推特高级搜索生成器 | 按日期和用户名查 X 历史推文 – XPilot',
    'X (Twitter) Advanced Search Builder for Old Tweets | XPilot');
  const description = t('按推特用户名、日期、关键词、点赞数和语言组合 X 高级搜索指令，找回旧推文或筛选热门帖子。提供 7 天和 30 天模板、日期示例，免费在浏览器内生成。',
    'Find old tweets by date, username, phrase or likes. Build an X search in your browser, copy the query or open Top and Latest results on X.');
  const crumbs = [[t('XPilot 首页','XPilot home'),home],[t('工具导航','Tools'),home+'tools/'],[t('高级搜索','Advanced search'),route]];
  const faqs = [
    [t('怎么查自己以前发过的推文？','How do I search my own old tweets?'),
      t('先重置条件，在「作者用户名」里填自己的 @用户名，再选起始和结束日期。记得原文中的几个连续字，可以填进「完整短语」。如果要找的是回复，记得取消「排除回复」。',
        'Reset the filters and enter your own @handle under Author. Add a date range and any exact phrase you remember. To find a reply, uncheck Exclude replies.')],
    [t('只想找某一天的推文，日期怎么填？','How do I search for posts from just one day?'),
      t('起始日期 since 包含当天，结束日期 until 不包含当天。查 4 月 8 日就把结束日期填成 4 月 9 日。预设按 UTC 自然日计算，近 7 天包含今天和此前 6 天。查找当地午夜附近的推文时，可以前后各多搜一天。',
        'The since date is inclusive and the until date is exclusive. To search April 8, use April 9 as the end date. Presets use UTC calendar days, including today. Widen the range by a day on each side for posts near local midnight.')],
    [t('为什么搜不到记得很清楚的推文？','Why can’t I find a post I remember?'),
      t('先移除点赞门槛、语言和内容筛选，只保留作者与日期，再逐项加回关键词。显示名称可能与 @用户名不同。搜索结果还受账号可见性和 X 搜索设置影响。',
        'Remove engagement, language and content filters. Start with just an author and date range, then add keywords back one by one. Check the handle against the display name. Visibility and your X search settings can affect results.')],
    [t('查询内容会保存在哪里？','Where does the query go?'),
      t('生成器在浏览器本地拼接指令，网站不保存你填写的搜索词。点复制会写入系统剪贴板。点「热门」或「最新」时，浏览器才会把指令作为网址参数发给 X，网址可能保留在浏览历史中。',
        'The builder runs in your browser. XPilot does not save your search terms. Copy writes to your clipboard. Opening Top or Latest sends the query to X in the URL, which can appear in your browser history.')],
  ];
  const head = S.renderHead({
    lang,basePath,title,description,
    styles:['/search-builder.css'],scripts:['/app.js','/search-builder.js'],
    jsonLdGraph:[
      S.organizationNode(),
      {
        '@type':'WebApplication','@id':canonical+'#tool',url:canonical,name,description,
        inLanguage:t('zh-CN','en'),applicationCategory:'UtilitiesApplication',operatingSystem:'Any',
        isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:t('CNY','USD')},
        publisher:{'@id':S.SITE_ORIGIN+'/#organization'},
      },
      S.breadcrumbNode(crumbs),S.faqNode(faqs),
    ],
  });
  const examples = [
    ['eclipse',t('找 NASA 在日食当天发的推文','Find NASA posts from the day of the eclipse'),
      t('用 from 限定作者，起止日期相隔一天。把 NASA 换成自己的用户名，就能查自己当天提到日食的推文。','Use from to specify the author and set the end date one day later. Replace NASA with your handle to find your own posts about the eclipse.')],
    ['phrase',t('找至少 100 赞的独立开发帖','Find “build in public” posts with 100+ likes'),
      t('引号锁定完整短语，减号排除抽奖帖。结果很少时先清空最低点赞数。','Quotes keep the phrase together. The minus sign excludes giveaways. Try clearing minimum likes if the results are sparse.')],
    ['images',t('只看带极光标签的图片和视频','Look for photos and videos tagged #Aurora'),
      t('用 filter:media 查带媒体的帖子，用 -filter:retweets 减少重复转帖。','Use filter:media for posts with media and -filter:retweets to skip reposts.')],
  ];
  const presets = [
    ['creator_7d',t('博主近 7 天原创','Creator posts · 7 days')],
    ['creator_top',t('博主千赞帖 · 30 天','1,000+ likes · 30 days')],
    ['ai_viral',t('AI 热帖 · 7 天','AI posts · 7 days')],
    ['indie_pain',t('用户求推荐','Product requests')],
    ['pure_alpha',t('无外链复盘帖','Playbooks without links')],
  ];
  const operators = [
    ['from:username', t('只看指定博主发出的推文（不含 @ 符号）', 'Posts authored by a specific account (without @)'), 'from:NASA since:2024-04-08 until:2024-04-09'],
    ['"exact phrase"', t('精确匹配连续短语，避免关键词被拆散', 'Match an exact contiguous phrase in order'), '"build in public" min_faves:100'],
    ['A OR B / -word', t('OR 表示任一命中（必须大写）；减号排除指定词', 'OR matches either term (uppercase); minus excludes a word'), '(AI OR LLM) -giveaway -promo'],
    ['since: / until:', t('按 UTC 日期范围检索：since 包含当天，until 不包含当天', 'UTC date range: since is inclusive, until is exclusive'), 'since:2026-12-01 until:2026-12-28'],
    ['min_faves: / min_retweets: / min_replies:', t('按最低点赞、转帖或回复数过滤，快速筛出高互动爆款', 'Filter by minimum likes, reposts or replies to surface high-engagement posts'), 'min_faves:200 min_retweets:20'],
    ['filter:media / -filter:replies / -filter:retweets / -filter:links', t('限定仅看图文视频，或排除回复、转帖与含外链的帖子', 'Keep media posts only, or exclude replies, reposts and external links'), 'filter:media -filter:replies -filter:retweets'],
    ['lang:zh / lang:en', t('按推文语言筛选，适合单独查看中文区或英文区讨论', 'Filter posts by language code (e.g. zh, en, ja, ko)'), t('独立开发 lang:zh min_faves:50', '"indie hacker" lang:en min_faves:50')],
  ];
  const input = (id,label,placeholder = '',type = 'text') => `<div class="tool-field">
            <label for="sb-${id}">${S.esc(label)}</label>
            <input id="sb-${id}" class="tool-input" type="${type}" autocomplete="off"${type === 'number' ? ' min="0" step="1" inputmode="numeric"' : ''}${placeholder ? ' placeholder="' + S.esc(placeholder) + '"' : ''}>
          </div>`;
  const check = (id,label) => `<label><input id="sb-${id}" type="checkbox"><span>${label}</span></label>`;
  return `${head}
<body class="seo-page">
${S.renderHeader({ lang,basePath,campaign:'tool_search_builder_nav_'+lang })}
  <main class="seo-main search-builder" id="xp-search-builder">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航','Breadcrumb')}">
        ${crumbs.slice(0,-1).map(([label,path]) => `<a href="${path}">${label}</a><span aria-hidden="true">/</span>`).join('')}
        <span aria-current="page">${crumbs.at(-1)[0]}</span>
      </nav>
      <div class="seo-hero">
        ${require('./spot').art('search')}
        ${require('./spot').title('search', lang)}
        <p>${t('按用户名、日期和互动数查找历史推文。免费生成指令，复制到搜索框或在 X 打开结果。',
          'Find old tweets by author, date and engagement. Build a query for free, then copy it or open results on X.')}</p>
      </div>
      <noscript><p>${t('启用 JavaScript 即可组合搜索条件。也可以直接复制下方的搜索示例。','Enable JavaScript to combine filters, or copy one of the search examples below.')}</p></noscript>
      <section class="tool-shell" aria-label="${t('生成搜索指令','Build a search query')}">
        <div class="tool-presets">
          <span class="tool-presets-lbl">${t('常用模板','Presets')}</span>
          ${presets.map(([key,label]) => `<button type="button" class="preset-chip" data-sb-preset="${key}" aria-pressed="false">${label}</button>`).join('\n          ')}
          <button type="button" class="preset-chip is-subtle" id="sb-reset">${t('重置','Reset')}</button>
        </div>
        <div class="sb-workspace">
          <div class="tool-grid">
            ${input('from',t('作者用户名','Author'),'@NASA')}
            ${input('keywords',t('关键词（可用 OR）','Keywords (supports OR)'),t('火星 OR 月球','Mars OR Moon'))}
            ${input('exact',t('完整短语','Exact phrase'),t('独立开发','build in public'))}
            <div class="tool-field">
              <label for="sb-lang">${t('推文语言','Post language')}</label>
              <select id="sb-lang" class="tool-input">
                ${[['',t('不限语言','Any language')],['zh',t('中文','Chinese')],['en',t('英文','English')],['ja',t('日文','Japanese')],['ko',t('韩文','Korean')]].map(([code,label]) => `<option value="${code}">${label}</option>`).join('')}
              </select>
            </div>
            ${input('since',t('起始日期（含）','Start date (inclusive)'),'','date')}
            ${input('until',t('结束日期（不含）','End date (exclusive)'),'','date')}
            ${input('faves',t('最低点赞数','Minimum likes'),'0','number')}
            ${input('rts',t('最低转帖数','Minimum reposts'),'0','number')}
            ${input('replies',t('最低回复数','Minimum replies'),'0','number')}
            ${input('hashtag',t('话题标签','Hashtag'),'#Aurora')}
            ${input('mention',t('提及的账号','Mentions'),'@NASA')}
            ${input('exclude',t('排除词（空格分隔）','Exclude words'),t('抽奖 促销','giveaway ad'))}
            <fieldset class="sb-checks">
              <legend class="sr-only">${t('筛选内容','Filter posts')}</legend>
              ${check('no-replies',t('排除回复','Exclude replies'))}
              ${check('no-retweets',t('排除转帖','Exclude reposts'))}
              ${check('no-links',t('排除含链接推文','Exclude links'))}
              ${check('only-media',t('仅图片和视频','Media only'))}
            </fieldset>
          </div>
          <aside class="tool-output-box" aria-labelledby="sb-result">
            <h2 id="sb-result">${t('X 搜索指令','Your X query')}</h2>
            <p id="sb-empty">${t('输入作者用户名或关键词，或选择上方的模板，即可预览搜索指令。','Enter an author or keyword, or choose a preset to preview your query.')}</p>
            <code id="sb-query-out" tabindex="-1" aria-live="polite"></code>
            <p id="sb-author-hint" role="status" hidden></p>
            <div class="tool-btn-row">
              <button type="button" class="tool-btn" id="sb-open-top" disabled>${t('在 X 看热门 ↗','Top on X ↗')}</button>
              <button type="button" class="tool-btn secondary" id="sb-open-live" disabled>${t('在 X 看最新 ↗','Latest on X ↗')}</button>
              <button type="button" class="tool-btn secondary" id="sb-copy" disabled>${t('复制搜索指令','Copy query')}</button>
            </div>
            <p id="sb-toast" role="status"></p>
            <p class="sb-note">${t('指令在本地生成。打开结果时，搜索词会发送给 X，查看结果需登录 X。','Queries are built locally. Opening results sends your search to X. Sign in to X to view results.')}</p>
          </aside>
        </div>
      </section>
      <section class="seo-content-sec" aria-labelledby="sb-operators">
        <h2 id="sb-operators">${t('X（推特）高级搜索常用语法速查表', 'X (Twitter) advanced search operator cheatsheet')}</h2>
        <p>${t('所有条件都可直接用空格串联，无需背诵完整语法。下表汇总最常用的 7 类 X 搜索操作符，既可在上方生成器勾选生成，也可直接复制到 X 搜索框。',
          'Combine any operators with spaces in the X search box. Use this quick reference alongside the interactive builder above.')}</p>
        <div tabindex="0" role="region" aria-labelledby="sb-op-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('作用说明', 'What it filters')}'; --col-3: '${t('指令示例', 'Example query')}'">
            <caption id="sb-op-caption">${t('推特高级搜索操作符对照表', 'Common X advanced search operators and examples')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('搜索语法', 'Operator')}</th>
                <th scope="col" class="is-xp">${t('作用说明', 'What it filters')}</th>
                <th scope="col">${t('示例', 'Example')}</th>
              </tr>
            </thead>
            <tbody>
              ${operators.map(([op, desc, ex]) => `<tr>
                <th scope="row"><code>${S.esc(op)}</code></th>
                <td class="is-xp">${S.esc(desc)}</td>
                <td><code>${S.esc(ex)}</code></td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
      </section>
      <section class="seo-content-sec" aria-labelledby="sb-examples">
        <h2 id="sb-examples">${t('按日期、短语或标签查找旧推文','Find old tweets by date, phrase or hashtag')}</h2>
        ${examples.map(([key,label,detail]) => `<article class="sb-example">
          <div><h3>${S.esc(label)}</h3><p>${S.esc(detail)}</p></div>
          <code>${S.esc(buildXSearchQuery(preset(key,lang)).query)}</code>
          <button type="button" class="preset-chip" data-sb-preset="${key}" aria-pressed="false" aria-label="${t('使用示例','Use example')} · ${S.esc(label)}">${t('使用示例 ↑','Try it ↑')}</button>
        </article>`).join('\n        ')}
      </section>
${S.renderFaqBox(lang,faqs,t('推特高级搜索常见问题','X advanced search FAQ'))}
      <section class="seo-content-sec sb-more" aria-labelledby="sb-next">
        <h2 id="sb-next">${t('找到推文之后','After your search')}</h2>
        <p>${t('比较不同发布时间的推文时，可以先看','To compare posts of different ages, start with ')}<a href="${home}features/x-trend-finder/">${t('每小时浏览量','views per hour')}</a>${t('。写下自己的观点后，用','. Before posting a response, use the ')}<a href="${home}tools/x-post-checker/">${t('推特字数检查器','tweet length checker')}</a>${t('查看折叠位置。经常跟踪同一组关键词，可以',' to preview the cutoff. For recurring keywords, ')}<a href="${home}extension/">${t('安装 XPilot 插件','install the XPilot extension')}</a>${t('，在 X 侧栏查看匹配的帖子。',' to review matching posts in the X sidebar.')}</p>
        <a href="https://help.x.com/en/using-x/x-advanced-search" rel="noopener noreferrer" target="_blank">${t('X 帮助中心 · 高级搜索（英文）↗','X Help Center · Advanced search ↗')}</a>
      </section>
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderSearchBuilderPage };
