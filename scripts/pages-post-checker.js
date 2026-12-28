'use strict';

const S = require('./seo-shared');

function renderPostCheckerPage(lang) {
  const zh = lang === 'zh';
  const t = (cn, en) => zh ? cn : en;
  const home = t('/', '/en/');
  const basePath = '/tools/x-post-checker/';
  const path = home + 'tools/x-post-checker/';
  const url = S.SITE_ORIGIN + path;
  const name = t('推特（X）字数计算器', 'X (Twitter) character counter');
  const title = t('推特（X）字数计算器 · 280 字符限制与外链检查 | XPilot',
    'X (Twitter) Character Counter & Tweet Length Checker | XPilot');
  const description = t('免费检查推文字数，查看还剩多少加权字符，标出超过 280 的部分。支持中英文、组合表情和链接，草稿只在浏览器内处理。',
    'Count weighted characters in an X post, see what exceeds 280 and check links, hashtags and emoji. This free tool processes your draft in your browser.');
  const crumbs = [[t('首页', 'Home'), home], [t('推特工具', 'X tools'), home + 'tools/'], [name, path]];
  const short = t('周五见', 'See you Friday') + ' https://example.com';
  const long = t(
    '周末我把一周的草稿打印出来，用两种颜色标注。蓝色留给只有我能写出来的经历，红色留给读者看完就能试的步骤。第一遍读下来，整张纸上只有两处蓝色，剩下的都是泛泛的建议。\n\n我删掉了开头的三段，把那次把报价单发错客户的经历挪到第一句，再把补救邮件里的关键步骤写了出来。下一篇稿子，我打算先从一封真实的邮件写起。',
    'I printed a week of drafts and picked up two pens. Blue was for a detail only I could share. Red was for a step the reader could try that day.\n\nI found two blue lines on the whole page. One was about sending a quote to the wrong client. I moved it to the first line and followed it with the steps I took to fix the mistake.');
  const faqs = [
    [t('推特一条能发多少个汉字？', 'How many characters fit in a tweet?'),
      t('普通 X 帖子的上限是 280 个加权字符。只写汉字时，140 个汉字刚好用完。只写英文字母或数字时，可以写 280 个。混排时还要计入空格、换行、链接和表情。',
        'A standard X post allows 280 weighted characters. That fits 280 English letters or 140 Chinese characters. Spaces, line breaks, links and emoji also use part of the limit.')],
    [t('短网址和长网址分别占多少字？', 'Do short links leave more room?'),
      t('X 通过 t.co 处理识别到的网址，每条按 23 个字符计算。网址两侧的空格另计。「移除站外链接」会保留 X 和 Twitter 的帖子链接，遇到疑似文件名或紧连正文的链接也会保留供你核对。',
        'X wraps recognized links with t.co and counts each as 23 characters, regardless of length. Surrounding spaces count separately. “Remove external links” keeps X and Twitter post links, along with uncertain matches such as filenames.')],
    [t('为什么这里的结果有时和 X 不同？', 'Why might X show a different count?'),
      t('工具按粘贴的文字估算，无网址前缀的域名和少见的组合表情可能识别不全。在回复里，X 自动填入的用户名可能不计入字数。这里会把粘贴的用户名计入。长帖权限、最终长度和展示方式以 X 编辑器为准。',
        'This estimate counts the text you paste. Some bare domains or unusual emoji may be recognized differently. X can exclude usernames it adds to a reply, while this tool counts pasted mentions. Check the X composer for the final limit and long-post options.')],
    [t('草稿会上传或保存在网站上吗？', 'Does XPilot upload or save this draft?'),
      t('这个计算器只在当前页面处理草稿，不上传正文，也不会把它写进网址或浏览器存储。关闭页面前，请先复制需要保留的文字。',
        'The counter processes text on this page. It does not upload drafts or write them to a URL or browser storage. Copy any text you want to keep before leaving.')],
  ];
  const head = S.renderHead({
    lang, basePath, title, description,
    styles: ['/post-checker.css'],
    scripts: ['/app.js', '/post-checker.js'],
    jsonLdGraph: [
      S.organizationNode(),
      {
        '@type': 'WebApplication', '@id': url + '#tool', url, name, description,
        applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web',
        inLanguage: t('zh-CN', 'en'), isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: t('CNY', 'USD') },
        publisher: { '@id': S.SITE_ORIGIN + '/#organization' },
      },
      S.breadcrumbNode(crumbs), S.faqNode(faqs),
    ],
  });
  const weightRows = [
    [t('英文字母、数字、半角标点与空格', 'English letters, digits, ASCII punctuation & spaces'), t('计 1 个加权字符', '1 weighted char'), t('纯英文最多可写 280 个字符', 'Up to 280 characters')],
    [t('汉字、全角标点、日韩文字（CJK）', 'Chinese, Japanese & Korean (CJK) characters'), t('计 2 个加权字符', '2 weighted chars'), t('纯汉字最多可写 140 个汉字', 'Up to 140 CJK characters')],
    [t('单个 Emoji 或组合表情（如 👨‍👩‍👧‍👦）', 'Standard or ZWJ emoji sequences'), t('每个表情计 2 个加权字符', '2 weighted chars each'), t('不按底层码点叠加，整体按 2 计', 'Counted as 2 regardless of code points')],
    [t('识别到的任意网址（自动经 t.co 转换）', 'Any recognized URL (wrapped via t.co)'), t('固定计 23 个加权字符', 'Fixed 23 weighted chars'), t('无论原链接多短或多长均按 23 计；两侧空格另计', 'Same 23-char weight for short or long URLs; spaces count separately')],
    [t('实算示例：中英/链接混排', 'Worked example: text + URL'), t('3 个汉字(6) + 1 空格(1) + 1 链接(23) = 30', '12 letters(12) + 3 spaces(3) + 1 URL(23) = 38'), t('剩余 250 / 280（对应「链接示例」）', '242 / 280 remaining (matches “Link example”)')],
  ];
  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'tool_post_checker_' + lang })}
  <main class="seo-main pc-page">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a><span aria-hidden="true">/</span>
        <a href="${home}tools/">${crumbs[1][0]}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${name}</span>
      </nav>
      <div class="seo-hero">
        ${require('./spot').art('checker')}
        <span class="seo-kicker">${t('免费工具 · 无需登录', 'Free tool · No sign-in required')}</span>
        ${require('./spot').title('checker',lang)}
        <p>${t('输入推文，查看还剩多少字。高亮部分超出普通帖子的 280 个加权字符上限。草稿只在当前页面处理。',
          'Type or paste a draft to see how much room you have left. We highlight text beyond the standard 280-character limit. Drafts stay in your browser.')}</p>
      </div>

      <noscript><p>${t('请启用 JavaScript 进行本地计算，或查看下方的计算示例。', 'Enable JavaScript to run the counter or use the example below.')}</p></noscript>
      <section class="tool-shell" id="xp-post-checker" aria-label="${name}">
        <div class="pc-grid">
          <div class="tool-field">
            <div class="pc-head">
              <label for="pc-input">${t('推文草稿', 'Your draft')}</label>
              <button class="preset-chip" type="button" data-pc-sample="${S.esc(short)}">${t('链接示例', 'Link example')}</button>
              <button class="preset-chip" type="button" data-pc-sample="${S.esc(long).replaceAll('\n','&#10;')}">${t('超长示例', 'Long post')}</button>
            </div>
            <textarea id="pc-input" class="tool-input" autocomplete="off" spellcheck="false" rows="7" dir="auto" placeholder="${t('粘贴草稿，或点击上方示例…', 'Paste a draft or try an example above…')}"></textarea>
            <div class="tool-btn-row">
              <button class="tool-btn" type="button" id="pc-copy" disabled>${t('复制草稿', 'Copy draft')}</button>
              <button class="preset-chip" type="button" id="pc-strip-urls" disabled>${t('移除站外链接', 'Remove external links')}</button>
              <button class="preset-chip" type="button" id="pc-tidy" disabled>${t('压缩多余空行', 'Clean blank lines')}</button>
              <button class="preset-chip" type="button" id="pc-to-studio" disabled>${t('复制草稿并打开创作台 →', 'Copy draft and open Studio →')}</button>
              <button class="preset-chip is-subtle" type="button" id="pc-clear" disabled>${t('清空', 'Clear')}</button>
              <button class="preset-chip is-subtle" type="button" id="pc-undo-strip" hidden>${t('撤销', 'Undo')}</button>
            </div>
            <small id="pc-toast" role="status"></small>
            <a class="tool-link" id="pc-studio-link" href="${home}studio/#write" hidden>${t('手动复制后，打开创作台粘贴 →', 'After copying, open Studio to paste →')}</a>
            <textarea id="pc-original" class="tool-input" rows="4" aria-label="${t('原稿', 'Original draft')}" autocomplete="off" spellcheck="false" readonly hidden></textarea>
          </div>
          <div id="pc-summary">
            <div role="status" aria-atomic="true">
              <span class="pc-label">
                <svg width="30" height="30" viewBox="0 0 36 36" fill="#ffad5a" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m2 24 22-22 10 10-22 22Z"/><path d="m7 19 3 3m1-7 5 5m-1-9 3 3m1-7 5 5"/>
                </svg>${t('加权字数', 'Weighted characters')}</span>
              <strong id="pc-weight">0 / 280</strong>
              <progress id="pc-bar" aria-hidden="true" max="280" value="0"></progress>
              <span id="pc-remaining"></span>
            </div>
            <dl>
              <div><dt>${t('实际字符数', 'Characters')}</dt><dd id="pc-chars">0</dd></div>
              <div><dt>${t('首行钩子权重', 'Opening line weight')}</dt><dd id="pc-firstline">0 / 48</dd></div>
              <div><dt>${t('站外链接', 'External links')}</dt><dd id="pc-links">0</dd></div>
              <div><dt>${t('话题标签', 'Hashtags')}</dt><dd id="pc-tags">0</dd></div>
              <div><dt>${t('写作参考分', 'Writing score')}</dt><dd id="pc-score">—</dd></div>
            </dl>
            <ul id="pc-diags"></ul>
          </div>
        </div>
        <div id="pc-preview-wrap" class="pc-preview-wrap">
          <div class="pc-preview-head">
            <h2>${t('X 信息流实时显示预览', 'Simulated X timeline preview')}</h2>
            <span id="pc-fold-badge" class="pc-fold-badge">${t('单帖完整展示（未触发折叠）', 'Displays in full without truncation')}</span>
          </div>
          <div class="pc-xcard" aria-live="polite">
            <div class="pc-xcard-av" aria-hidden="true">X</div>
            <div class="pc-xcard-main">
              <div class="pc-xcard-meta">
                <strong>${t('你的 X 账号', 'Your X Profile')}</strong>
                <span>@creator · ${t('刚刚', 'now')}</span>
              </div>
              <p id="pc-card-body" class="pc-xcard-body is-empty" dir="auto">${t('在左侧输入草稿后，这里会实时模拟 X 信息流的链接缩短（t.co 固定 23 字符）、标签高亮与 5 行折叠线位置。', 'Start typing on the left to preview t.co 23-character link wrapping, hashtag highlights and timeline fold lines.')}</p>
              <div id="pc-card-more" class="pc-xcard-more" hidden>${t('显示更多（长段落或超过 5 行在时间线可能折叠）', 'Show more (posts over 5 lines may fold in timeline feeds)')}</div>
            </div>
          </div>
        </div>
        <div id="pc-fold" hidden>
          <h2>${t('超出 280 字符的部分', 'Text beyond 280 characters')}</h2>
          <p dir="auto"><span id="pc-fits"></span><mark id="pc-over"></mark></p>
        </div>
      </section>

      <section class="seo-content-sec pc-guide" aria-labelledby="pc-rules">
        <h2 id="pc-rules">${t('推文字数怎么算？280 加权字符对照表', 'How does X count characters? 280 weighted length reference')}</h2>
        <p>${t('一个英文字母、数字或空格计 1，一个汉字或组合表情计 2，每个识别到的网址计 23。', 'An English letter, digit or space counts as 1. A Chinese character or an emoji sequence counts as 2. Each recognized URL counts as 23.')} <a href="https://docs.x.com/fundamentals/counting-characters" target="_blank" rel="noopener noreferrer">${t('查看 X 官方计数规则 ↗', 'Read the official X counting rules ↗')}</a></p>
        <div tabindex="0" role="region" aria-labelledby="pc-weight-caption" class="cmp-table-wrap">
          <table class="cmp-table" style="--col-2: '${t('X 加权计分', 'Weight')}'; --col-3: '${t('280 上限说明', 'Limit notes')}'">
            <caption id="pc-weight-caption">${t('X（推特）普通帖子 280 加权字符计算规则与实算对照', 'X standard post 280 weighted character rules and worked example')}</caption>
            <thead>
              <tr>
                <th scope="col">${t('内容类型', 'Content type')}</th>
                <th scope="col" class="is-xp">${t('加权长度', 'Weighted count')}</th>
                <th scope="col">${t('上限与说明', 'Limit & notes')}</th>
              </tr>
            </thead>
            <tbody>
              ${weightRows.map(([kind, weight, note]) => `<tr>
                <th scope="row">${S.esc(kind)}</th>
                <td class="is-xp">${S.esc(weight)}</td>
                <td>${S.esc(note)}</td>
              </tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>
        <p><samp>${short}</samp> ${t('这条推文有 3 个汉字、1 个空格和 1 个链接，共计 6 + 1 + 23 = 30，还剩 250。', 'This example uses 12 letters, 3 spaces and one link. That adds up to 12 + 3 + 23 = 38, leaving 242.')}</p>
        <p>${t('写作参考分根据篇幅、外链、标签、段落和常见套话给出编辑建议，无法预测推文曝光。内容超过 280 加权字符时，可以直接前往', 'The writing score reflects editing suggestions on length, links, hashtags, paragraphs and stock phrases. It cannot predict reach. If your draft exceeds 280 characters, open ')}<a href="${home}studio/#write">${t('XPilot 创作台长帖分段', 'XPilot Creator Studio to split it into a thread')}</a>${t('自动拆成多条编号串推。', '.')}</p>
      </section>
      <section class="seo-cta-banner">
        <h2>${t('在 X 发帖框里检查字数', 'Count characters while writing on X')}</h2>
        <p>${t('安装 XPilot 后，在 X 发帖框或回复框按 Option+P（Mac）或 Alt+P（Windows），即可查看字数和外链提示。', 'After installing XPilot, press Option+P on Mac or Alt+P on Windows in a post or reply box to check length and links.')}</p>
        <a class="btn primary" href="${home}extension/">${t('查看插件安装指南 →', 'Set up XPilot for Chrome →')}</a>
      </section>
${S.renderFaqBox(lang, faqs)}
      <p class="pc-more"><a href="${home}tools/x-search-builder/">${t('想参考同类推文？试试推特高级搜索工具 →', 'Find related posts with the X advanced search builder →')}</a> · <a href="${home}tools/x-viral-hooks/">${t('第一句没灵感？打开爆款开头钩子库 →', 'Need a strong opening? Try 24 viral hooks →')}</a> · <a href="${home}studio/#write">${t('超过 280 字？去创作台自动分帖 →', 'Over 280 characters? Split into a thread in Studio →')}</a> · <a href="${home}tools/x-payout-calculator/">${t('测算 X 原创内容奖励进度 →', 'Forecast X Original Content Rewards →')}</a> · <a href="${home}tools/">${t('浏览全部 43 款 X 工具 →', 'Browse all 43 X tools →')}</a></p>
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}
module.exports = { renderPostCheckerPage };
