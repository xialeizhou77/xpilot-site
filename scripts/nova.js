'use strict';
const { esc, cwsUrl } = require('./seo-shared');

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
const logo = '<svg class="n-mark" viewBox="0 0 100 92" fill="currentColor" aria-hidden="true"><path d="M2 8H31L92 88H64Z M3 88L34 52L44 65L24 88ZM51 32L66 15L56 11L98 1L88 42L81 29L62 46Z"/></svg>';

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
    <div class="n-total">${daily.reduce((sum,v)=>sum+v,0).toLocaleString('en-US')} <small>${icon('trend')}100%</small></div>
    <div class="n-curve">
      <svg viewBox="0 0 352 146" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12H352 M0 56H352 M0 100H352 M0 145H352" stroke="#d7d8c9" stroke-dasharray="3,4" stroke-width="1"/>
        <path d="${plot}V146H0Z" fill="#e8edd6" opacity=".8"/>
        <path class="n-ink" d="${plot}" stroke="#586d2d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none" pathLength="1"/>
        <circle cx="352" cy="11" r="5.2" fill="#586d2d" stroke="#fffef8" stroke-width="2"/>
      </svg>
      <div class="n-probes">${readable.map((label,i)=>`<span tabindex="0" role="img" aria-label="${label}" style="--x:${i/6*100}%;--y:${marks[i][1]/146*100}%"><b>${dates[i]} &nbsp; ${daily[i].toLocaleString('en-US')}</b></span>`).join('')}</div>
    </div>
    <div class="n-axis"><span>${t('12 月 13 日','Dec 13')}</span><span>${t('12 月 16 日','Dec 16')}</span><span>${t('12 月 19 日','Dec 19')}</span></div>
    <div class="n-bottom">
      <div><span>${t('净涨粉','Net followers')}</span><div class="n-total">+${gained.reduce((sum,v)=>sum+v,0)} <small>${icon('trend')}39%</small></div></div>
      <div class="n-bars" aria-hidden="true">${gained.map((v,i)=>`<i style="--h:${v/37*100}%;--i:${i}"></i>`).join('')}</div>
    </div>
  </div>`;
}

function product(t) {
  const tabs = [t('增长看板','Overview'),t('热点榜','Trends'),t('排期','Schedule')];
  const topics = [
    [t('一个人做产品','Building solo'),401,t('做产品第 30 天，我砍掉了一半功能，才等到第一个付费用户。','On day 30, I cut half the features. That’s when my first customer paid.')],
    [t('AI 视频工作流','AI video workflows'),112,t('把剪辑交给 AI 后，我花在脚本上的时间反而翻了一倍。','I handed editing over to AI. Now I spend twice as long writing the script.')],
    [t('开源设计工具','Open design tools'),46,t('这个周末，我用一个开源工具替换了三份订阅。','This weekend I replaced three subscriptions with one open-source tool.')],
    [t('周末上线计划','Weekend launches'),38,t('如果只有一个周末，我会先做一个让人愿意掏钱的按钮。','If I had one weekend, I’d start with the one button people would pay for.')],
    [t('第一位客户','The first customer'),32,t('我的第一位客户，来自一条只有 300 次曝光的帖子。','My first customer came from a post that got just 300 views.')]
  ];
  const panel = (index,content) => `<div id="n-view-${index}" class="n-view" role="tabpanel" aria-labelledby="n-tab-${index}"${index?' hidden':''}>${content}</div>`;
  const trends=`<div class="n-ranks">
    <div class="n-metric-head"><span>${t('上升最快','Fastest rising')}</span><span>${t('近 6 小时新增帖数','New posts in 6h')}</span></div>
    ${topics.map(([name,count],i)=>`<button type="button" data-topic="${i}" aria-label="${t('查看草稿','Preview draft')} · ${name}"><span>0${i+1}</span><strong>${name}</strong><em>+${count}</em>${icon('chevron')}</button>`).join('')}
    <p>${t('点开话题，看看写作分身的初稿。','Select a topic to preview a draft in your voice.')}</p></div>
    ${topics.map(([name,,draft])=>`<div class="n-draft" hidden>
      <button type="button" class="n-back">${icon('back')}${t('热点榜','Trends')}</button>
      <h3>${name}</h3><p>${draft}</p><small>${icon('pen')} ${t('AI 分身初稿 · 仅作演示','AI draft · Sample text')}</small>
    </div>`).join('')}`;
  const schedule=`<div class="n-metric-head"><span>${t('今日排期','Today’s schedule')}</span><span>${t('3 篇帖子','3 posts')}</span></div>
    <div class="n-planner">${['16:10','19:15','22:20'].map((time,i)=>`<div><time>${time}</time><p>${topics[i][2]}</p></div>`).join('')}</div>
    <small class="n-native">${icon('check')}${t('确认后加入 X 原生排期','Review before scheduling on X')}</small>`;
  return `<div class="n-stage" id="hero-deck" role="group" aria-label="${t('XPilot 侧栏体验，数据为示例','XPilot sidebar preview with sample data')}">
      <div class="n-map" aria-hidden="true">${contours()}</div>
      <img class="n-print" width="1122" height="1402" aria-hidden="true" alt="${t('山峰与日出','Sunrise over a mountain ridge')}" fetchpriority="high" src="/assets/field-notes.jpg">
      <div class="n-sheet">
        <div class="n-appbar"><span>${logo}XPilot</span><span><i aria-hidden="true">M</i>@mikabuilds</span></div>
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
  const install = where => `<a class="n-button n-install" href="${esc(cwsUrl('home_'+where+'_'+lang))}">${icon('chrome')}${t('免费添加到 Chrome','Add to Chrome for free')}</a>`;
  const brand = `<a class="n-brand" href="${home}">${logo}XPilot</a>`;
  return {
    header:`<header id="site-header"><div class="bar">
      ${brand}
      <nav id="nav" aria-label="${t('主导航','Main navigation')}">
        <a href="#engine">${t('产品演示','Product')}</a>
        <a href="#tools-hub">${t('免费工具','Free tools')}</a>
        <a href="#pricing">${t('价格方案','Pricing')}</a>
        <a href="#faq">${t('常见问题','FAQ')}</a>
        <a href="/account/">${t('会员中心','Account')}</a>
      </nav>
      <a class="lang-link n-language" href="${t('/en/','/')}" hreflang="${t('en','zh-CN')}">${icon('globe')}${t('EN','中文')}</a>
      <a class="btn" href="${esc(cwsUrl('home_nav_'+lang))}">${t('免费试用','Try free')}${icon('arrow')}</a>
      <button type="button" id="menu" aria-expanded="false" aria-controls="nav" aria-label="${t('菜单','Menu')}">${icon('menu')}</button>
    </div></header>`,
    intro:`<section class="n-hero" aria-labelledby="nova-headline">
      <div class="n-lead">
        <h1 id="nova-headline">${t('捕捉 X 热点，<br>写出你的风格。','Catch the trend.<br>Keep your <em>voice.</em>')}</h1>
        <p>${t('在 X 侧栏发现正在升温的帖子。<br>AI 用你的口吻起草，审阅后直接排期。','Find rising posts on X, draft in your own voice, and schedule right from the sidebar.')}</p>
        <div class="n-actions">${install('hero')}<button id="play-all" type="button" class="n-button"><span>${icon('play')}</span>${t('观看宣传片','Watch film')}</button></div>
        <small>${icon('check')}${t('无需蓝 V 即可看热点 · 免费试用 7 天','Free X accounts welcome · 7 days free')}</small>
      </div>
      ${product(t)}
    </section>`,
    end:`<section class="n-last">${logo}<h2>${t('从下一个选题开始。','Find your next story.')}</h2>
      <p>${t('免费试用 7 天，无需绑卡，到期不自动扣费。','Try XPilot free for 7 days. No card or automatic renewal.')}</p>
      ${install('closing')}</section>`,
    brand
  };
}
module.exports=hero;
