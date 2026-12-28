'use strict';
const S = require('./seo-shared');

const tools = [
  ['discover','选题库','Discover','跨榜搜索与对比','Search and compare top posts'],
  ['write','长帖写作','Write','自动分帖与预览','Split drafts into threads'],
  ['insights','数据复盘','Analytics','分析我的帖子、账号或链接','Analyze an account or post'],
];
const svg = path => `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${path}"/></svg>`;

// Use the same stamps as the home page for the three studio destinations.
function stamp(id) {
  const color = {discover:'var(--lime)',write:'var(--violet)',insights:'var(--peach)'}[id];
  return `<svg class="st-stamp" width="36" height="36" viewBox="0 0 48 48" aria-hidden="true" stroke="currentColor" fill="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7">${require('./flight').marks[id]}</svg>`;
}

function shortcuts(lang) {
  const zh = lang === 'zh';
  return `<nav class="studio-links wrap" aria-label="${zh?'创作台':'Creator studio'}">
    ${tools.map(([id,cn,en,sub,desc])=>`<a href="${zh?'':'/en'}/studio/#${id}"><i>${stamp(id)}</i><strong>${zh?cn:en}</strong><span>${zh?sub:desc}</span>${svg('m9 6 6 6-6 6')}</a>`).join('\n    ')}
  </nav>`;
}

function render(lang) {
  const zh = lang === 'zh';
  const t = (a,b) => zh ? a : b;
  const basePath = '/studio/';
  const path = (zh ? '' : '/en') + basePath;
  const title = t('X 创作台 · 热帖选题库、长帖写作与数据复盘 | XPilot','X Creator Studio · Discover, Write & Analyze Posts | XPilot');
  const description = t('跨榜搜索热帖，比较收藏率与曝光倍数。将灵感整理成 X 长帖，自动分帖并预览。连接 XPilot 插件，自动复盘自己的帖子，也可输入 @用户名或推文链接直接分析。','Search top posts across X boards and compare save rates and reach. Draft threads, then connect XPilot to review your posts or analyze an X handle or post URL.');
  const label = t('创作台','Creator studio');
  const head = S.renderHead({
    basePath, lang, title, description, version: S.ASSET_VER,
    styles:['/studio.css','/studio-write.css','/studio-insights.css'],
    scripts:['/app.js','/board-source.js','/studio-discover.js','/studio-write.js','/studio-connect.js','/studio-insights.js','/studio.js'],
    jsonLdGraph:[
      S.organizationNode(),
      { '@type':'WebApplication', name:'XPilot '+label, applicationCategory:'ProductivityApplication',
        operatingSystem:'Web', description, url:S.SITE_ORIGIN + path,
        offers:{ '@type':'Offer', price:'0', priceCurrency:'USD' } },
      S.breadcrumbNode([[t('首页','Home'),zh?'/':'/en/'],[label,path]]),
    ],
  });
  return `${head}
<body class="studio-page">
${S.renderHeader({lang, basePath, campaign:'studio_nav_' + lang})}
  <main class="wrap studio">
    <div class="st-top">
      <h1>${label}</h1>
      <nav class="st-switch" aria-label="${label}">
        ${tools.map(([id,cn,en])=>`<a href="#${id}" data-st-view="${id}">${stamp(id)}${zh?cn:en}</a>`).join('\n        ')}
      </nav>
      <div class="st-privacy">${svg('M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5Zm-4 9 3 3 5-5')}${t('仅在本机保存','Saved on this device')}</div>
    </div>
    <noscript><p>${description} ${t('请启用 JavaScript 后使用创作台。','Enable JavaScript to use the studio.')}</p></noscript>
    <section id="discover" aria-label="${t('选题库','Discover')}" hidden></section>
    <section id="write" aria-label="${t('长帖写作','Write')}" hidden></section>
    <section id="insights" aria-label="${t('数据复盘','Analytics')}" hidden></section>
    <div role="status" id="st-toast" hidden></div>
  </main>
${S.renderFooter(lang)}
</body>
</html>
`;
}
module.exports = {render, shortcuts};
