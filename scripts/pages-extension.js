'use strict';

const S = require('./seo-shared');

function renderExtensionPage(lang) {
  const zh = lang === 'zh';
  const t = (cn, en) => zh ? cn : en;
  const basePath = '/extension/';
  const home = t('/', '/en/');
  const store = new URL(S.CWS_BASE);
  const id = store.pathname.split('/').at(-1);
  const crumbs = [
    [t('XPilot 首页', 'XPilot home'), home],
    [t('插件安装指南', 'Extension setup'), home + 'extension/'],
  ];
  const faqs = [
    [t('点击 Chrome 工具栏图标后，为什么没有弹出窗口？', 'Why doesn’t the toolbar icon open a popup?'),
      t('XPilot 的面板直接显示在 X 网页里。回到 x.com/home，查看右侧搜索框下方或右下角。面板收起时，点一下 XPilot 摘要卡即可展开。',
        'XPilot opens inside the X page. Go to x.com/home and look below the search box on the right or in the lower-right corner. Click the compact XPilot card to expand it.')],
    [t('刷新 X 后仍看不到 XPilot，怎么排查？', 'What if XPilot is still missing after a refresh?'),
      t('在登录 X 的 Chrome 窗口中打开 chrome://extensions/，确认 XPilot 已启用。点「详情」，检查网站访问权限是否允许访问 x.com。更改后重新加载 X。如果商店里无法安装，请确认你使用的是普通窗口。访客或无痕窗口无法安装扩展。',
        'Open chrome://extensions/ in the Chrome profile you use for X. Check that XPilot is on, open Details and review site access for x.com. Reload X after any change. If you can’t install the extension, switch from Guest or Incognito to a regular window.')],
    [t('怎样把悬浮面板移回右侧栏？', 'How do I move the floating panel into the sidebar?'),
      t('先把浏览器窗口拉宽，直到 X 显示右侧栏。打开 XPilot「设置」→「通用设置」，在「面板显示方式」里选「嵌入右侧栏」。如果希望随手拖动面板，可以选「悬浮弹窗」。',
        'Widen the window until X shows its right sidebar. In XPilot, open Settings → General → Panel position and choose In sidebar. Choose Floating if you prefer a panel you can drag.')],
    [t('普通 X 账号能看博主的热门推文吗？', 'Can I find a creator’s top posts with a free X account?'),
      t('可以。在 XPilot 试用期或 Pro 有效期内，点推文旁的「7天榜」，查看该作者近一周已读取的原创帖，按累计浏览量排序。点榜单中的一行即可打开原帖。回复、转帖和没有浏览数据的帖子不参与排名。',
        'Yes. During the XPilot trial or with Pro, select “7d top” next to a post. XPilot ranks the author’s available original posts from the past week by total views. Open any row to read the post. The list excludes replies, reposts and posts without view counts.')],
  ];

  const head = S.renderHead({
    lang, basePath,
    title: t('安装 XPilot（X Pilot）推特插件 | Chrome 设置与常见问题',
      'Install XPilot (X Pilot) for X (Twitter) in Chrome'),
    description: t('核对 XPilot 的 Chrome 应用商店扩展 ID，安装后在 X（推特）首页找到侧栏。用一条示例草稿检查快捷键、字数与外链，排查面板不显示和网站权限问题。',
      'Verify the XPilot Chrome Web Store ID, open the sidebar on X, test the draft checker with a sample post and fix missing panels or site access issues.'),
    styles: ['/extension.css'],
    scripts: ['/app.js', '/extension.js'],
    jsonLdGraph: [S.organizationNode(), S.softwareApplicationNode(lang), S.breadcrumbNode(crumbs), S.faqNode(faqs)],
  });

  return `${head}
<body class="seo-page">
${S.renderHeader({ lang, basePath, campaign: 'extension_nav_' + lang })}
  <main class="seo-main install-guide">
    <div class="wrap">
      <nav class="seo-crumb" aria-label="${t('面包屑导航', 'Breadcrumb')}">
        <a href="${home}">${crumbs[0][0]}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${crumbs[1][0]}</span>
      </nav>

      <section class="seo-visual-split trend-lead">
        <div class="seo-hero">
          <span class="seo-kicker">${t('适用于桌面版 Chrome', 'For desktop Chrome')}</span>
          <h1>${t('在 Chrome 安装 XPilot', 'Install XPilot in Chrome')}</h1>
          <p>${t('XPilot 是一款独立开发的 X（推特）插件。刷推时，你可以直接在信息流里查看每小时浏览量，点击作者旁的「7天榜」找出近期热门推文。',
            'XPilot is an independent Chrome extension for X (Twitter). See views per hour in your feed and use “7d top” to find a creator’s most viewed posts this week.')}</p>
          <div class="tool-btn-row">
            <a class="tool-btn" target="_blank" rel="noopener" href="${S.esc(S.cwsUrl('extension_install_' + lang))}">${t('打开 Chrome 应用商店 ↗', 'Open Chrome Web Store ↗')}</a>
            <a class="tool-link" href="#first-use">${t('已安装，试试快捷键 ↓', 'Test the shortcut ↓')}</a>
          </div>
          <small>${t('免费试用 7 天，无需绑卡。', '7-day free trial. No card required.')} <a href="${home}pricing/">${t('查看试用权益和价格', 'Trial details and pricing')}</a></small>
        </div>
        <aside class="install-id" aria-labelledby="verify-id">
          <h2 id="verify-id">${S.logo}${t('如何认准 XPilot？', 'Is this the right XPilot?')}</h2>
          <p>${t('搜索「X Pilot」时可能出现同名产品。打开商店详情页，核对地址栏中的域名和扩展 ID。', 'Searching for “X Pilot” may turn up similar names. Check the domain and extension ID in the address bar on the store listing.')}</p>
          <dl>
            <div><dt>${t('商店域名', 'Store domain')}</dt><dd>${S.esc(store.hostname)}</dd></div>
            <div><dt>${t('插件官网', 'Extension website')}</dt><dd>${S.esc(new URL(S.SITE_ORIGIN).hostname)}</dd></div>
            <div><dt>${t('扩展 ID', 'Extension ID')}</dt><dd><code>${S.esc(id)}</code></dd></div>
          </dl>
        </aside>
      </section>

      <section id="install" class="seo-content-sec" aria-labelledby="install-title">
        <h2 id="install-title">${t('从商店安装到打开 X 侧栏', 'From the store to your X sidebar')}</h2>
        <ol class="install-steps">
          <li>
            <h3>${t('选择 Chrome 个人资料', 'Choose your Chrome profile')}</h3>
            <p>${t('用平时登录推特的 Chrome 个人资料打开上方商店链接。工作和个人账号分开时，先检查浏览器右上角的头像。',
              'Use the store link above in the Chrome profile you use for X. If you keep work and personal accounts separate, check the profile picture in the browser toolbar.')}</p>
          </li>
          <li>
            <h3>${t('核对网站访问权限', 'Review site access')}</h3>
            <p>${t('核对 ID 后，点「添加至 Chrome」。XPilot 需要访问 x.com 才能显示侧栏和帖子旁的按钮。阅读权限提示和', 'After checking the ID, choose “Add to Chrome”. XPilot needs access to x.com to display the sidebar and buttons next to posts. Review the permissions and the ')}<a href="${home}privacy.html">${t('隐私政策', 'privacy policy')}</a>${t('，同意后点「添加扩展程序」。', ', then choose “Add extension” if you agree.')}</p>
          </li>
          <li>
            <h3>${t('回到 X 主页', 'Return to X')}</h3>
            <p>${t('打开', 'Open ')}<a href="https://x.com/home" target="_blank" rel="noopener noreferrer">${t('X 主页 ↗', 'X Home ↗')}</a>${t('并登录。如果之前已经打开 X，请刷新页面。看右侧搜索框下方，窗口较窄时请看页面右下角。', ' and sign in. Refresh any X tabs you already had open. Look below the search box on the right, or in the lower-right corner if the window is narrow.')}</p>
          </li>
        </ol>
        <div class="ext-diagram" aria-label="${t('XPilot 在 X 网页中的显示位置示意', 'Where XPilot appears inside X.com')}">
          <div class="ext-diag-feed">
            <div class="ext-diag-bar"><span>x.com/home</span><span>${t('中间时间线', 'Main timeline')}</span></div>
            <div class="ext-diag-post">
              <div class="ext-diag-row"><strong>@creator</strong><span class="ext-pill-vph">14.2K/h</span><span class="ext-pill-7d">${t('7天榜', '7d top')}</span></div>
              <div class="ext-diag-lines"><i></i><i></i></div>
            </div>
            <div class="ext-diag-composer">
              <span>${t('发帖框 / 回复框', 'X Composer')}</span>
              <kbd>Option+P</kbd>
            </div>
          </div>
          <div class="ext-diag-rail">
            <div class="ext-diag-rail-head">${S.logo}<strong>XPilot</strong><span>${t('右侧栏面板', 'Right sidebar')}</span></div>
            <div class="ext-diag-tabs"><span>${t('24h 热榜', '24h Trends')}</span><span>${t('分身写稿', 'AI Drafts')}</span><span>${t('巡检', 'Patrol')}</span></div>
            <div class="ext-diag-lines"><i></i><i></i><i></i></div>
          </div>
        </div>
        <p class="install-mobile"><strong>${t('复盘自己的帖子', 'Review your posts')}</strong> · ${t('在同一个 Chrome 窗口打开', 'In the same Chrome window, open ')}<a href="${home}studio/#insights">${t('创作台 → 数据复盘', 'Studio → Analytics')}</a>${t('，点搜索框下方的「连接 XPilot 插件」，核对账号后点「允许连接」。已连接时会自动显示近期帖子。需 XPilot 1.3.28 或以上版本和有效试用或 Pro 通行证。', '. Select “Connect XPilot” below the search field, check your handle and choose “Connect”. Your recent posts load automatically once connected. Requires XPilot 1.3.28 or later and an active trial or Pro pass.')}</p>
        <p class="install-mobile">${t('正在用手机？可以直接', 'On your phone? ')}<a href="${home}#boards">${t('浏览网页版推特热榜', 'Browse X trends on the web')}</a>${t('，无需安装插件。', ' without installing the extension.')}</p>
      </section>

      <section class="seo-visual-split" id="first-use" aria-labelledby="first-use-title">
        <div>
          <span class="seo-kicker">${t('首次使用', 'First use')}</span>
          <h2 id="first-use-title">${t('用一条草稿验证安装', 'Test the installation with a draft')}</h2>
          <p>${t('把示例文字粘贴到 X 发帖框，保留网址前的空格。光标停在输入框内，按', 'Paste the sample text into the X composer, including the space before the URL. Keep the cursor in the composer and press ')}<kbd>Option+P</kbd>${t('（Mac）或', ' on Mac or ')}<kbd>Alt+P</kbd>${t('（Windows）。', ' on Windows.')}</p>
          <p>${t('「发帖体检」会显示加权字数和站外链接提示。检查在本机完成，按快捷键不会发帖。试完可以直接删掉示例。',
            'Pre-Flight shows a weighted character count and flags the external link. The check runs locally. The shortcut leaves your draft unpublished, so you can delete the sample when you’re done.')}</p>
          <p>${t('也可以用', 'Try the same draft in the ')}<a href="${home}tools/x-post-checker/">${t('网页版推特字数计算器', 'online X character counter')}</a>${t('核对结果。', ' to check the result.')}</p>
        </div>
        <figure class="install-sample">
          <figcaption>${t('示例草稿', 'Sample draft')}</figcaption>
          <samp>${t('周五见', 'See you Friday')} https://example.com</samp>
          <strong>${t('发帖体检 · 权值 30/280', 'Pre-Flight · Weighted 38/280')}</strong>
          <p>${t('3 个汉字各计 2，空格计 1，网址计 23。', 'The text and spaces count as 15 characters. XPilot counts the URL as 23.')}</p>
          <div class="ext-sim-actions">
            <button type="button" id="ext-sim-btn" class="preset-chip" aria-expanded="false" aria-controls="ext-sim-hud">${t('点此模拟按下 Option+P', 'Simulate Option+P check')}</button>
          </div>
          <div id="ext-sim-hud" class="ext-sim-hud" hidden role="status">
            <div class="ext-hud-head"><span>${S.logo}XPilot ${t('离线发帖体检', 'Local Pre-Flight')}</span><b>0ms</b></div>
            <ul>
              <li>${t('加权长度：30 / 280（剩余 250，单帖完整展示）', 'Weighted length: 38 / 280 (242 left, no fold cutoff)')}</li>
              <li>${t('站外链接：检测到 1 条网址（经 t.co 固定计 23 字符）', 'External URL: 1 link detected (counted as 23 via t.co)')}</li>
              <li>${t('文风扫描：0 处高频 AI 套话，0 个冗余标签', 'Style scan: 0 stock AI phrases, 0 excess hashtags')}</li>
            </ul>
          </div>
        </figure>
      </section>

${S.renderFaqBox(lang, faqs, t('安装与使用问题', 'Setup and troubleshooting'))}
      <p class="install-help">
        <a href="https://support.google.com/chrome/answer/2664769?hl=${t('zh-Hans', 'en')}">${t('Chrome 帮助 · 管理扩展程序和网站权限 ↗', 'Chrome Help · Manage extensions and site access ↗')}</a>
        <a href="${home}changelog/#permissions">${t('查看 XPilot 扩展权限与本地安全架构 →', 'Review XPilot permissions & local-first security →')}</a>
        <a href="${home}features/x-trend-finder/">${t('下一步，比较两条推文的每小时浏览量 →', 'Next, compare views per hour for two posts →')}</a>
      </p>
    </div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}

module.exports = { renderExtensionPage };
