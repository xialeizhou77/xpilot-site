'use strict';
const { esc, cwsUrl, logo } = require('./seo-shared');

const shapes = {
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  arrow: 'M5 19 19 5M6 5H19V18',
  play: 'M9 7.5 16 12 9 16.5Z',
  menu: 'M3 8H21M3 16H21',
  check: 'M20 11V12A9 9 0 1 1 14 3.25M7.8 10.8 12 15 21 4',
  chart: 'M4 20V13M10 20V5M16 20V10M22 20V2',
  trend: 'M2 18 10 10 14 14 22 5M15 5H22V12',
  calendar: 'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M8 2V8M16 2V8M3 11H21',
  chevron: 'M9 5L16 12 9 19',
  back: 'M20 12H4M11 5L4 12 11 19',
  pen: 'M4 20 6 14 17 3Q18 2 20 4Q22 6 21 7L10 18ZM15 5 19 9M14 20H22',
  clock: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 15',
  chrome: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 8h9M8.5 14 3.8 6M15.5 14l-4.6 7.8'
};
const icon = name => `<svg class="n-icon n-${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;

function chart(t) {
  const daily = [2700, 6100, 4400, 10400, 7900, 12600, 16200];
  const low = Math.min(...daily), high = Math.max(...daily);
  const marks = daily.map((value,i)=>[i*352/(daily.length-1),124-113*(value-low)/(high-low)]);
  const points = [marks[0],[18,119],[37,106],marks[1],[81,98],[99,106],marks[2],
    [137,96],[155,73],marks[3],[194,65],[212,77],marks[4],[254,63],[271,44],marks[5],
    [309,42],[324,36],[339,20],marks[6]];
  // Cubic interpolant shared by the line and the filled area.
  const plot = points.slice(1).reduce((d, [x,y], i) => {
    const [px,py] = points[i];
    const [ax,ay] = points[Math.max(0,i-1)];
    const [bx,by] = points[Math.min(points.length-1,i+2)];
    return d+' C'+[px+(x-ax)/6,py+(y-ay)/6,x-(bx-px)/6,y-(by-py)/6,x,y].map(v=>v.toFixed(1)).join(' ');
  }, 'M0 124');
  const dates = daily.map((v,i) => t(`12 月 ${i+13} 日`,`Dec ${i+13}`));
  const gained = [13,23,22,31,20,29,37];
  const readable = daily.map((v,i) => `${dates[i]} · ${v.toLocaleString('en-US')} ${t('蓝 V 曝光','verified views')} · +${gained[i]} ${t('粉丝','followers')}`);
  return `<div class="n-analytics">
    <div class="n-metric-head">
      <span>${t('蓝 V 曝光','Verified views')}</span>
      <span class="n-period">${icon('calendar')}${t('近 7 天','Last 7 days')}</span>
    </div>
    <div class="n-total">${daily.reduce((sum,v)=>sum+v,0).toLocaleString('en-US')}</div>
    <div class="n-curve">
      <svg viewBox="0 0 352 146" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12H352 M0 56H352 M0 100H352 M0 145H352" stroke="#d7d8c9" stroke-dasharray="3,4" stroke-width="1"/>
        <path d="${plot}V146H0Z" fill="#e8edd6" opacity=".8"/>
        <path class="n-ink" d="${plot}" stroke="#586d2d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none" pathLength="1"/>
        <circle cx="352" cy="11" r="5.2" fill="#586d2d" stroke="#fffef8" stroke-width="2"/>
      </svg>
      <div class="n-probes">${readable.map((label,i)=>`<span tabindex="0" role="img" aria-label="${label}" style="--x:${i/6*100}%;--y:${marks[i][1]/146*100}%"><b>${dates[i]}<br>${daily[i].toLocaleString('en-US')} ${t('次曝光','views')}<br>+${gained[i]} ${t('粉丝','followers')}</b></span>`).join('')}</div>
    </div>
    <div class="n-axis"><span>${t('12 月 13 日','Dec 13')}</span><span>${t('12 月 16 日','Dec 16')}</span><span>${t('12 月 19 日','Dec 19')}</span></div>
    <div class="n-bottom">
      <div><span>${t('净涨粉','Net followers')}</span><div class="n-total">+${gained.reduce((sum,v)=>sum+v,0)}</div></div>
      <div class="n-bars" aria-hidden="true">${gained.map((v,i)=>`<i style="--h:${v/37*100}%;--i:${i}"></i>`).join('')}</div>
    </div>
  </div>`;
}

function product(t) {
  const tabs = [t('增长看板','Overview'),t('热点榜','Trends'),t('排期','Schedule')];
  const topics = [
    [t('第一位用户','First users'),401,t('第一位用户在演示帖下留了句话：「能导出成表格吗？」','My first user replied to the demo with “Can I export this to a spreadsheet?”')],
    [t('试用要不要注册','Free trials'),112,t('试个插件也要先收验证码？这次我把注册留到了付款那一步。','An email code just to try an extension? This time I saved sign-up for checkout.')],
    [t('周末做的小工具','Weekend projects'),46,t('周六写了个小工具，把收藏夹里失效的链接挑出来。光是食谱就有 17 个。','I checked my bookmarks for broken links on Saturday. Seventeen of them were recipes.')],
    [t('开源字体','Open source fonts'),38,t('挑了一晚上字体，最后是拿「1、l、I」这三个字符定的。','I spent an evening picking a font. I chose the one where I could tell 1, l and I apart.')],
    [t('定价','Pricing'),32,t('有人问能不能只买一个月。原来我把月卡入口藏在了价格表下面。','Someone asked if they could pay for just one month. I’d put the monthly option below the pricing table.')]
  ];
  const panel = (index,content) => `<div id="n-view-${index}" class="n-view" role="tabpanel" aria-labelledby="n-tab-${index}"${index?' hidden':''}>${content}</div>`;
  const trends=`<div class="n-ranks">
    <div class="n-metric-head"><span>${t('上升最快','Fastest rising')}</span><span>${t('近 6 小时新增帖数','New posts in 6h')}</span></div>
    ${topics.map(([name,count],i)=>`<button type="button" data-topic="${i}" aria-label="${t('查看草稿','Preview draft')} · ${name}"><span>0${i+1}</span><strong>${name}</strong><em>+${count}</em>${icon('chevron')}</button>`).join('')}
    <p>${t('点一个话题，看看草稿。','Pick a topic to read a sample draft.')}</p></div>
    ${topics.map(([name,,draft])=>`<div class="n-draft" hidden>
      <button type="button" class="n-back">${icon('back')}${t('热点榜','Trends')}</button>
      <h3>${name}</h3><p>${draft}</p><small>${icon('pen')} ${t('AI 草稿示例','Sample AI draft')}</small>
    </div>`).join('')}`;
  const schedule=`<div class="n-metric-head"><span>${t('今日排期','Today’s schedule')}</span><span>${t('3 篇帖子','3 posts')}</span></div>
    <div class="n-planner">${['16:10','19:15','22:20'].map((time,i)=>`<div><time>${time}</time><p>${topics[i][2]}</p></div>`).join('')}</div>
    <small class="n-native">${icon('check')}${t('确认后加入 X 原生排期','Review before scheduling on X')}</small>`;
  return `<div class="n-stage" id="hero-deck" role="group" aria-label="${t('XPilot 侧栏体验，数据为示例','XPilot sidebar preview with sample data')}">
      <div class="n-map" aria-hidden="true">${contours()}</div>
      <img class="n-print" width="1122" height="1402" aria-hidden="true" alt="${t('山峰与日出','Sunrise over a mountain ridge')}" fetchpriority="high" src="/assets/field-notes.jpg">
      <div class="n-sheet">
        <div class="n-appbar"><span>${logo}XPilot</span><span>${t('示例数据','Sample data')}</span></div>
        <div class="n-tabs" role="tablist" aria-label="${t('选择侧栏功能','Explore the sidebar')}">
          ${tabs.map((name,i)=>`<button id="n-tab-${i}" type="button" role="tab" aria-selected="${!i}" aria-controls="n-view-${i}" tabindex="${i?-1:0}">${icon(['chart','trend','calendar'][i])}${name}</button>`).join('')}
        </div>
        <div class="n-views">${panel(0,chart(t))}${panel(1,trends)}${panel(2,schedule)}</div>
      </div>
    </div>`;
}

// Thin contour lines on the strip of chart paper behind the foreground window.
function contours(){
  return `<svg viewBox="0 0 260 410" preserveAspectRatio="xMinYMid slice" fill="none" stroke="currentColor" stroke-width=".9">${Array.from({length:31},(_,i)=>
    `<path d="M-10 ${40+i*11}C${106-i*2} ${-80+i*17} ${-54+i*4} ${-70+i*23} 200 ${-90+i*19}S310 120 320 0"/>`
  ).join('')}</svg>`;
}

function hero(lang) {
  const zh = lang === 'zh';
  const t = (a,b) => zh ? a : b;
  const home = zh ? '/' : '/en/';
  const install = `<a class="n-button n-install" href="${esc(cwsUrl('home_hero_'+lang))}">${icon('chrome')}${t('添加到 Chrome','Add to Chrome')}</a>`;
  const brand = `<a class="n-brand" href="${home}">${logo}XPilot</a>`;
  return {
    header:`<header id="site-header" class="xb-fused-header"><div class="bar">
      <div class="xb-brand-pair">
        ${brand}
        <span class="xb-brand-sep" aria-hidden="true"></span>
        <h1 id="xb-headline" class="xb-brand-title">${t('X 实时热榜与全自动运营','Live X Trends & Autopilot')}</h1>
      </div>
      <nav id="nav" aria-label="${t('主导航','Main navigation')}">
        <a href="#boards">${t('实时榜单','Live boards')}</a>
        <a href="#articles-gallery">${t('热门文章','Top articles')}</a>
        <a href="${t('/tools/','/en/tools/')}">${t('免费工具','Free tools')}</a>
        <a href="#engine">${t('演示','Demo')}</a>
        <a href="#pricing">${t('价格','Pricing')}</a>
        <a href="#faq">${t('常见问题','FAQ')}</a>
      </nav>
      <a class="lang-link n-language" href="${t('/en/','/')}" hreflang="${t('en','zh-CN')}">${icon('globe')}${t('EN','中文')}</a>
      <a class="btn xb-nav-cta" href="${esc(cwsUrl('home_nav_'+lang))}">${t('免费装插件','Install free')}${icon('arrow')}</a>
      <button type="button" id="menu" aria-expanded="false" aria-controls="nav" aria-label="${t('菜单','Menu')}">${icon('menu')}</button>
    </div></header>`,
    intro:`<section class="n-hero" aria-labelledby="nova-headline">
      <div class="n-lead">
        <h2 id="nova-headline">${t('装上 XPilot，<br>在 X 里直接看榜与运营','Bring XPilot<br>straight into X')}</h2>
        <p>${t('除了在官网免费看全套榜单，装上 Chrome 插件后，推文旁直接标出每小时浏览量、作者近 7 天爆款榜，还能自动盯大V小铃铛、用分身写稿并排期。','Install the Chrome extension to see views per hour next to every post, inspect any creator’s 7-day top posts, catch VIP Bell alerts and schedule AI drafts natively.')}</p>
        <div class="n-actions">${install}<a href="#engine" class="n-button"><span>${icon('play')}</span>${t('查看 48 秒演示','See 48s tour')}</a></div>
        <small>${t('普通 X 账号就能用。免费试 7 天，无需绑卡。','Works with a free X account. Try it for 7 days, no card needed.')}</small>
      </div>
      ${product(t)}
    </section>`,
    brand
  };
}
module.exports=hero;
