'use strict';

const S = require('./seo-shared');
const { CATEGORIES, HOOK_TEMPLATES } = require('../viral-hooks');

function renderViralHooksPage(lang) {
  const isZh = lang === 'zh';
  const t = (zh, en) => (isZh ? zh : en);
  const pfx = isZh ? '' : '/en';
  const home = isZh ? '/' : '/en/';
  const basePath = '/tools/x-viral-hooks/';
  const canonical = S.SITE_ORIGIN + pfx + basePath;

  const name = t('X（推特）爆款开头钩子与写作分身模板库', 'X (Twitter) viral hook templates & persona builder');
  const title = t(
    'X（推特）爆款开头钩子库 · 24 套去 AI 味推文模板与分身提示词 | XPilot',
    'X (Twitter) Viral Hook Templates & Persona Builder | XPilot'
  );
  const description = t(
    '免费使用 24 套经过验证的推特（X）开头钩子模板与填空工作台，实时测算 280 加权字数，并在线生成去 AI 味的 3 行写作分身提示词。纯本地运行，无需登录。',
    'Customize 24 high-retention X (Twitter) opening hook templates with a live 280 weighted character counter, and generate a 3-line anti-AI writing persona prompt in your browser.'
  );

  const crumbs = [
    [t('XPilot 首页', 'XPilot Home'), home],
    [t('推特工具', 'X tools'), home + 'tools/'],
    [t('爆款钩子与分身库', 'Viral hooks & voice lab'), pfx + basePath],
  ];

  const catLabelMap = Object.fromEntries(CATEGORIES.map(([id, zh, en]) => [id, isZh ? zh : en]));

  const faqs = isZh
    ? [
      ['套用开头模板会不会显得千篇一律或有「AI 味」？', '产生 AI 味的根源是空洞套话（如「在这个时代、赋能、颠覆认知」）和没有一手细节。本库的 24 套模板全部用 `[方括号]` 留出了只有你本人才能填入的真实数字、用户原话和踩坑步骤，帮你省去「第一句怎么起头」的卡壳时间，同时保留 100% 个人经历。'],
      ['生成的「3 行写作分身卡」怎么在 XPilot 插件里使用？', '在右侧选好开场方式、句子节奏和禁用词红线后，点击「复制 3 行分身卡」，打开 X 右侧栏的 XPilot「分身写稿」面板新建或编辑自定义风格卡粘贴即可；同样可直接作为 Grok、Claude 或 ChatGPT 的系统提示词。'],
      ['我在编辑框里填写的产品数据和草稿会上传吗？', '不会。本页属于免统计本地工具，不加载任何第三方统计脚本，也不会把草稿写入网址参数或发送到服务器。离开页面前请先复制需要保留的内容。'],
      ['草稿写超了 280 个加权字符怎么办？', '单条普通 X 帖上限为 280 加权字符（1 个汉字计 2）。如果展开后篇幅较长，可复制草稿并点击「去网页创作台拆成串推」，自动按语义与加权字数拆分为多条编号 Thread。'],
    ]
    : [
      ['Will using hook templates make my posts sound generic or AI-generated?', 'Posts sound robotic when they rely on vague clichés ("In today\'s fast-paced world", "game-changer") instead of lived specifics. Every template here uses `[brackets]` for your own metrics, verbatim customer quotes, and edge cases so the structure hooks readers while the proof stays 100% yours.'],
      ['How do I use the 3-line Writing Persona Card inside XPilot?', 'Pick your opening style, sentence pacing, and anti-cliché guardrails on the right, copy the 3-line card, and paste it into a custom persona in XPilot’s sidebar writing workspace—or directly into your Grok, Claude, or ChatGPT system instructions.'],
      ['Does XPilot upload or track the drafts I edit on this page?', 'No. This tool omits third-party analytics scripts and processes everything locally inside your browser tab without writing text to URLs or external servers.'],
      ['What if my customized draft exceeds 280 weighted characters?', 'Standard X posts cap at 280 weighted characters (CJK and emoji count as 2; any URL counts as 23). Copy your draft and open XPilot Creator Studio to split longer notes cleanly into a numbered thread.'],
    ];

  const head = S.renderHead({
    lang,
    basePath,
    title,
    description,
    styles: ['/viral-hooks.css'],
    scripts: ['/app.js', '/post-checker.js', '/viral-hooks.js'],
    jsonLdGraph: [
      S.organizationNode(),
      {
        '@type': 'WebApplication',
        '@id': canonical + '#tool',
        url: canonical,
        name,
        description,
        inLanguage: t('zh-CN', 'en'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: t('CNY', 'USD') },
        publisher: { '@id': S.SITE_ORIGIN + '/#organization' },
      },
      S.itemListNode({
        name: t('24 套 X 爆款开头钩子框架', '24 X Viral Opening Hook Templates'),
        items: HOOK_TEMPLATES.map((tpl) => [isZh ? tpl.nameZh : tpl.nameEn, `${pfx}${basePath}#hook-${tpl.id}`]),
      }),
      S.breadcrumbNode(crumbs),
      S.faqNode(faqs),
    ],
  });

  const initialSample = isZh ? HOOK_TEMPLATES[0].hookZh : HOOK_TEMPLATES[0].hookEn;

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'tool_viral_hooks_nav_' + lang })}
  <main class="seo-main" id="xp-viral-hooks">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a><span aria-hidden="true">/</span>
        <a href="${crumbs[1][1]}">${crumbs[1][0]}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${crumbs[2][0]}</span>
      </nav>

      <div class="seo-hero">
        ${require('./spot').art('hooks')}
        ${require('./spot').title('hooks',lang)}
        <p>${t('选一个开头，点击 [方括号] 填入你的数据和亲身经历。边写边检查 280 加权字符上限，还能生成 3 行写作分身提示词。',
          'Pick an opening and replace the [bracketed] text with your own details. Check the 280-character limit as you write and build a three-line writing prompt.')}</p>
      </div>

      <section class="tool-shell" aria-label="${t('开头填空与分身生成工作台', 'Hook editor and persona builder')}">
        <div class="vh-workbench">
          <div class="vh-editor-pane">
            <div class="vh-editor-head">
              <label for="vh-editor">${t('实时填空改稿台', 'Interactive hook workbench')}</label>
              <span id="vh-weight" aria-live="polite">0 / 280</span>
            </div>
            <textarea id="vh-editor" autocomplete="off" spellcheck="false" dir="auto">${S.esc(initialSample)}</textarea>
            <div id="vh-firstline"></div>
            <div id="vh-slots" hidden></div>
            <div class="vh-actions">
              <button type="button" class="tool-btn" id="vh-copy">${t('复制改好草稿', 'Copy draft')}</button>
              <button type="button" class="preset-chip" id="vh-reset">${t('还原当前模板', 'Reset template')}</button>
              <button class="preset-chip" type="button" id="vh-to-studio" disabled>${t('复制草稿并打开创作台 →', 'Copy draft and open Studio →')}</button>
              <a class="preset-chip" href="${home}tools/x-post-checker/">${t('去字数与外链体检台 →', 'Full post pre-flight →')}</a>
            </div>
            <div id="vh-toast" role="status"></div>
            <a class="tool-link" id="vh-studio-link" href="${home}studio/#write" hidden>${t('手动复制后，打开创作台粘贴 →', 'After copying, open Studio to paste →')}</a>
          </div>

          <aside class="vh-persona-box" id="vh-persona" aria-labelledby="vh-p-title">
            <h2 id="vh-p-title">
              <svg width="38" height="38" viewBox="0 0 44 44" fill="#b6a1ff" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
                <path d="M9 6h26q5 0 5 5v17q0 6-5 6H21L9 41v-7q-5 0-5-5V11q0-5 5-5Z"/>
                <path d="M15 15v3m13-3v3m-12 6q6 5 12-1" fill="none"/>
                <path d="m36 1 2 6 5 2-5 2-2 6-2-6-6-2 6-2Z" fill="white" stroke-width="1.8"/>
              </svg>${t('3 行去 AI 味写作分身生成器', '3-line anti-AI persona builder')}</h2>
            <p>${t('把「开场、节奏、禁用词」锁成 3 行清晰指令，直接贴进 XPilot 写作分身或大模型 System Prompt。',
              'Lock your opening move, sentence rhythm and banned clichés into a reusable 3-line prompt card.')}</p>
            <div class="vh-persona-fields">
              <div>
                <label for="vh-p-domain">${t('你的常写领域（可选）', 'Your niche (optional)')}</label>
                <input id="vh-p-domain" type="text" maxlength="60" autocomplete="off" placeholder="${t('例如：独立开发 / AI 工程 / 跨境增长', 'e.g. Indie SaaS / AI engineering / Product design')}">
              </div>
              <div>
                <label for="vh-p-opening">${t('1. 开场切入方式', '1. Opening move')}</label>
                <select id="vh-p-opening">
                  <option value="scene">${t('具体现场、用户原话或实测数字直入', 'Concrete scene, user quote or tested metric')}</option>
                  <option value="contrarian">${t('反直觉结论先行 + 紧跟算例证据', 'Counter-intuitive finding + immediate proof')}</option>
                  <option value="mistake">${t('真实踩坑 / 线上故障复盘切入', 'Candid mistake & recovery post-mortem')}</option>
                </select>
              </div>
              <div>
                <label for="vh-p-rhythm">${t('2. 句子与段落节奏', '2. Sentence pacing')}</label>
                <select id="vh-p-rhythm">
                  <option value="crisp">${t('短句快节奏 · 一段一事方便手机扫读', 'Short crisp paragraphs · built for mobile scan')}</option>
                  <option value="engineer">${t('克制工程笔记风 · 多给参数少用形容词', 'Calm engineering notes · specs over adjectives')}</option>
                  <option value="friend">${t('平实口语复盘 · 像跟同行朋友当面聊', 'Candid peer debrief · plain active voice')}</option>
                </select>
              </div>
              <div>
                <label for="vh-p-guard">${t('3. 去 AI 味红线规则', '3. Anti-cliché guardrails')}</label>
                <select id="vh-p-guard">
                  <option value="strict">${t('禁段末拔高升华 + 禁赋能/闭环/颠覆认知等套话', 'No grand wrap-ups + ban "game-changer / delve" clichés')}</option>
                  <option value="clean">${t('零焦虑口号与感叹号堆砌 + 每条必带可执行动作', 'Zero hype or exclamation walls + actionable steps only')}</option>
                </select>
              </div>
            </div>
            <textarea id="vh-persona-out" readonly aria-label="${t('生成的 3 行写作分身卡', 'Generated 3-line persona card')}"></textarea>
            <div class="vh-actions">
              <button type="button" class="tool-btn" id="vh-persona-copy">${t('复制 3 行分身卡', 'Copy persona card')}</button>
            </div>
            <div id="vh-persona-toast" role="status"></div>
          </aside>
        </div>
      </section>

      <section class="seo-content-sec" aria-labelledby="vh-cat-heading">
        <div class="vh-catalog-bar">
          <h2 id="vh-cat-heading">${t('精选高留存开头模板', 'Curated opening hook frameworks')} <span id="vh-count">${HOOK_TEMPLATES.length}</span></h2>
          <label class="vh-search-wrap">
            <input id="vh-search" type="search" autocomplete="off" maxlength="100" placeholder="${t('搜索场景、关键词（如 复盘 / 定价 / 长文）', 'Search hooks (e.g. launch, pricing, metrics)')}" aria-label="${t('搜索开头钩子模板', 'Search hook templates')}">
          </label>
        </div>

        <div class="vh-cats" role="group" aria-label="${t('按创作场景筛选', 'Filter by creator scenario')}">
          ${CATEGORIES.map(([id, zh, en], idx) => `<button type="button" data-vh-cat="${id}" aria-pressed="${idx === 0}">${S.esc(isZh ? zh : en)}</button>`).join('\n          ')}
        </div>

        <div class="vh-grid">
          ${HOOK_TEMPLATES.map((tpl) => `<article class="vh-card" id="hook-${tpl.id}" data-vh-id="${tpl.id}">
            <div>
              <span class="vh-card-cat">${S.esc(catLabelMap[tpl.cat])}</span>
              <h3>${S.esc(isZh ? tpl.nameZh : tpl.nameEn)}</h3>
              <blockquote>${S.esc(isZh ? tpl.hookZh : tpl.hookEn)}</blockquote>
            </div>
            <div>
              <p class="vh-card-why">${S.esc(isZh ? tpl.whyZh : tpl.whyEn)}</p>
              <button type="button" class="vh-use-btn" data-vh-use="${tpl.id}">${t('载入改稿台 ↑', 'Load into editor ↑')}</button>
            </div>
          </article>`).join('\n          ')}
        </div>
        <p id="vh-empty" hidden>${t('没有匹配的开头模板，请尝试更短的关键词或切回「全部场景」。', 'No matching templates. Try a shorter keyword or select All.')}</p>
      </section>

${S.renderCtaBanner(
  lang,
  'tool_viral_hooks_cta_' + lang,
  t('在 X 侧栏一键克隆对标博主的写作分身', 'Clone creator writing voices directly inside the X sidebar'),
  t('安装 XPilot Chrome 插件后，不仅可以使用自定义分身卡，还能直接抽取你自己或任意对标博主近期高曝光原创，用内置免费 X Grok 批量拟稿并加入 X 原生排期。',
    'Install XPilot for Chrome to extract reusable style cards from your own top posts or any benchmark creator, batch-draft with built-in X Grok ($0 extra model fee), and schedule natively on X.')
)}
${S.renderFaqBox(lang, faqs, t('爆款开头与写作分身常见问题', 'Viral hooks & persona FAQ'))}
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderViralHooksPage };
