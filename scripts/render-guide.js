'use strict';
// Turn browser checks into a self-contained visual index. Not part of the public site.
const fs = require('node:fs');
const path = require('node:path');
const { logo } = require('./seo-shared');
const { sections, destination } = require('./tour-routes');

function viewer(pages) {
  const $ = s => document.querySelector(s);
  const dialog = $('dialog');
  const cards = [...document.querySelectorAll('article')];
  let lang = 'zh', screen = 'desktop', current = 0;
  function view(i) {
    const page = pages[i];
    return page[lang] || page.zh;
  }
  function refresh() {
    document.body.dataset.size = screen;
    for (const b of document.querySelectorAll('[data-mode]')) {
      b.setAttribute('aria-pressed', [lang,screen].includes(b.dataset.mode));
    }
    cards.forEach((card,i) => {
      card.querySelector('img').src = view(i)[screen];
      card.querySelector('a').href = view(i).url;
    });
  }
  function open(i) {
    current = (i + cards.length) % cards.length;
    const active = view(current);
    $('#zoom').src = active[screen];
    $('#zoom').alt = pages[current].label;
    $('#visit').href = active.url;
    $('#name').textContent = (current+1) + ' / ' + cards.length + '　' + pages[current].label;
    if (!dialog.open) dialog.showModal();
  }
  for (const b of document.querySelectorAll('[data-mode]')) {
    b.onclick = () => {
      const top = cards.find(c=>c.getBoundingClientRect().bottom>120);
      const y = top?.getBoundingClientRect().top;
      if (['zh','en'].includes(b.dataset.mode)) lang = b.dataset.mode;
      else screen = b.dataset.mode;
      refresh();
      if (top && scrollY>220) window.scrollBy(0,top.getBoundingClientRect().top-y);
    };
  }
  cards.forEach((card,i) => card.querySelector('button').onclick=()=>open(i));
  $('#prev').onclick = ()=>open(current-1);
  $('#next').onclick = ()=>open(current+1);
  $('#close').onclick = ()=>dialog.close();
  dialog.onclick = e=>{if(e.target===dialog)dialog.close()};
  dialog.onkeydown = e=>{
    if(e.key==='ArrowRight')open(current+1);
    if(e.key==='ArrowLeft')open(current-1);
  };
  const links = [...document.querySelectorAll('nav a')];
  const groups = [...document.querySelectorAll('section')];
  function activeLink() {
    const index = Math.max(0, groups.findLastIndex(g=>g.getBoundingClientRect().top<165));
    links.forEach((el,i)=>el.classList.toggle('active',i===index));
  }
  document.addEventListener('scroll',activeLink,{passive:true});
  refresh();
  activeLink();
}

const css = `
*{box-sizing:border-box}
:root{--lime:#c3f83b;--ink:#151614;--paper:#f8f8f4;--line:#dadbd5}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif}
a{color:inherit;text-decoration:none}
button{border:0;background:none;color:inherit;cursor:pointer;font:inherit}
a:focus-visible,button:focus-visible{outline:3px solid #7347dd;outline-offset:2px}
.wrap{max-width:1320px;margin:auto;width:92%}
header{background:white;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:3}
.bar,.brand,nav,.switch,.row,.hero,.actions{display:flex;align-items:center}
.bar{min-height:68px;gap:16px}
.brand{font-size:26px;letter-spacing:-1px;font-weight:900;gap:7px;margin-right:auto}
.brand svg{width:31px}
.switch{border-radius:11px;padding:3px;border:1px solid var(--line);gap:3px}
.switch button{padding:6px 13px;font-size:14px;font-weight:680;border-radius:8px}
.switch button[aria-pressed=true],.active{background:var(--lime)}
.switch button:hover:not([aria-pressed=true]),nav a:not(.active):hover{background:#eee}
.hero{justify-content:space-between;gap:10px;padding:28px 0 22px}
.hero img{mix-blend-mode:multiply;width:33%;height:clamp(145px,15vw,205px);object-fit:contain}
h1{margin:0;font-size:clamp(40px,4.6vw,66px);letter-spacing:-.055em;font-weight:900;line-height:1.25}
em{font-style:normal;background:linear-gradient(transparent 64%,var(--lime) 64% 93%,transparent 93%)}
p{color:#545650;margin:13px 0 0;line-height:1.8}
nav{gap:6px;overflow:auto;white-space:nowrap;padding:8px 0 12px;background:var(--paper);position:sticky;top:69px;z-index:2;border-bottom:1px solid var(--line);scrollbar-width:thin}
nav a{padding:7px 12px;font-weight:680;border-radius:9px;font-size:14px}
section{scroll-margin-top:140px;margin:26px auto 40px}
h2{display:flex;align-items:center;gap:12px;margin:0 0 16px;font-size:23px;letter-spacing:-.035em}
h2 small{background:#c6afff;font:800 13px/1 monospace;padding:6px 8px;border:1.5px solid;border-radius:6px;box-shadow:1.5px 1.5px;transform:rotate(-6deg)}
section:nth-of-type(4n+1) small{background:var(--lime)}
section:nth-of-type(4n+2) small{background:#8fd8ff}
section:nth-of-type(4n+3) small{background:#ffa271}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:23px}
article{border-radius:17px;border:1px solid #d1d2cc;background:#fff;box-shadow:0 2px 0 #e7e7e1;overflow:hidden;transition:box-shadow .15s,border-color .15s}
article:is(:hover,:focus-within){border-color:var(--ink);box-shadow:3px 3px 0 var(--ink)}
.frame{cursor:zoom-in;display:block;width:100%;padding:0;background:var(--paper);position:relative}
.frame img{display:block;width:100%;aspect-ratio:1440/915;object-fit:cover;object-position:top}
.frame span{position:absolute;right:10px;bottom:10px;font-weight:600;font-size:12px;border-radius:8px;background:#151614ee;padding:6px 11px;color:white;opacity:0}
.frame:is(:focus-visible,:hover) span{opacity:1}
.row{padding:13px 16px;justify-content:space-between;gap:6px;font-weight:750;font-size:17px;border-top:1px solid #e3e3dc}
.row b,#visit{border-radius:9px;background:#f3f3ed;white-space:nowrap;font-size:13px;line-height:1.5;padding:7px 12px;font-weight:700}
#visit,.row:hover b,section:first-of-type b{background:var(--lime)}
.row:hover b,#visit:hover{box-shadow:1px 1px 0;border:1px solid;padding:6px 11px}
[data-size=phone] .frame{padding:12px;background:repeating-linear-gradient(-45deg,#efefe9,#efefe9 1px,#f6f6f2 1px,#f6f6f2 8px)}
[data-size=phone] .frame img{aspect-ratio:390/844;max-width:235px;margin:auto;border-radius:15px;border:1px solid}
dialog{width:fit-content;max-width:96vw;padding:10px;background:#fff;border:2px solid;border-radius:16px;box-shadow:5px 5px}
dialog::backdrop{background:#141510bd}
body:has(dialog[open]){overflow:hidden}
#zoom{display:block;max-height:76vh;max-width:100%;border-radius:9px;margin:auto}
.actions{gap:10px;flex-wrap:wrap;padding:4px 6px 12px}
#name{margin-right:auto}
.actions button{font-size:19px;border-radius:8px;border:1px solid var(--line);height:34px;min-width:34px}
.actions button:hover{background:#eee}
footer{display:flex;justify-content:space-between;border-top:1px solid var(--line);padding:24px 0 50px;font-size:14px;gap:20px}
footer a{white-space:nowrap;font-weight:700}
@media(max-width:960px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.row{font-size:16px;padding:11px}}
@media(max-width:640px){
.wrap{width:92%}.bar{min-height:58px;gap:5px}.brand{font-size:19px;gap:3px}.brand svg{width:23px}
.switch button{padding:6px 7px;font-size:12px}.switch{padding:2px;gap:2px}
nav{top:59px;gap:2px}nav a{padding:6px 9px;font-size:13px}
.hero{position:relative;padding:26px 0 8px}.hero img{position:absolute;width:28%;height:auto;right:0;top:20px}
h1{font-size:clamp(27px,7.8vw,40px)}p{font-size:13px;margin-top:19px}
h2{font-size:21px}.grid{grid-template-columns:1fr}section{margin:20px auto 32px}
.actions{gap:7px}#name{flex:0 0 100%}#visit{margin-right:auto}
}
@media(prefers-reduced-motion:reduce){article{transition:none}}`;

// Source checkouts can use links immediately, even before taking any screenshots.
function linkIndex() {
  const groups = sections.map(([name,links]) => `<section><h2>${name}</h2><div class="grid">
    ${links.map(([,label,route])=>`<article class="row">${label}
      <div><a href="${destination(route,'zh')}"><b>中文 ↗</b></a>
      <a href="${destination(route,'en')}"><b>EN ↗</b></a></div></article>`).join('')}
    </div></section>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>XPilot · 全站导览</title><style>${css}</style></head><body>
    <main class="wrap"><div class="hero"><div><h1>XPilot <em>全站导览</em></h1>
    <p>本机演示使用示例数据，刷新即可重置。</p></div>
    <img src="/assets/pilot-cat.webp" alt=""></div>${groups}</main></body></html>`;
}
module.exports = { linkIndex };

function generate(dir) {
  const pages = [];
  const encode = file => fs.readFileSync(file).toString('base64');
  const cat = encode(path.resolve(__dirname,'../assets/pilot-cat.webp'));
  const nav = sections.map(([name],i)=>`<a href="#set-${i}">${name}</a>`).join('');
  const content = sections.map(([name,links],i)=>`
  <section id="set-${i}"><h2><small>${String(i+1).padStart(2,'0')}</small>${name}</h2>
    <div class="grid">${links.map(([id,label,route])=>{
      const page = {label};
      for(const lang of id==='missing'?['zh']:['zh','en']) {
        const shot = w=>'data:image/jpeg;base64,' + encode(path.join(dir,[id,lang,w].join('-')+'.jpg'));
        page[lang] = {desktop:shot(1440),phone:shot(390),url:destination(route,lang)};
      }
      pages.push(page);
      return `<article><button class="frame" aria-label="放大查看${label}"><img loading="lazy" alt="${label}截图"><span>放大查看</span></button>
      <a class="row" target="_blank" rel="noopener" href="${page.zh.url}">${label}<b>进入体验 ↗</b></a></article>`;
    }).join('')}</div></section>`).join('');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>XPilot · 全站导览</title><style>${css}</style></head>
<body id="start"><header><div class="wrap bar"><a class="brand" href="#start">${logo}XPilot</a>
<div class="switch" role="group" aria-label="页面语言"><button data-mode="zh">中文</button><button data-mode="en">EN</button></div>
<div class="switch" role="group" aria-label="设备尺寸"><button data-mode="desktop">桌面</button><button data-mode="phone">手机</button></div></div></header>
<main class="wrap">
<div class="hero"><div><h1>XPilot <em>全站导览</em></h1>
<p>${sections.length} 个分区，${pages.length} 种页面与状态。点击图片放大，按左右方向键翻页。<br>选择「进入体验」打开本机演示。会员和后台使用示例数据，刷新即可重置。</p></div>
<img src="data:image/webp;base64,${cat}" alt=""></div>
<nav aria-label="分区">${nav}</nav>
${content}
<footer><span>截图可离线查看。在 xpilot-site 目录运行 <code>npm run preview:tour</code> 可重启本机演示。</span><a href="#start">回到顶部 ↑</a></footer>
</main>
<dialog aria-labelledby="name"><div class="actions"><strong id="name"></strong>
<a id="visit" target="_blank" rel="noopener">进入体验 ↗</a>
<button id="prev" aria-label="上一张">←</button><button id="next" aria-label="下一张">→</button><button id="close" aria-label="关闭">×</button></div>
<img id="zoom" alt=""></dialog>
<script>(${viewer})(${JSON.stringify(pages)});</script></body></html>`;
}
if (require.main === module) {
  const output = path.resolve(__dirname,'../../reports/XPilot-Flight/全站导览.html');
  fs.mkdirSync(path.dirname(output), {recursive:true});
  fs.writeFileSync(output,generate(process.env.XPILOT_SCREENSHOTS || process.argv[2]));
  console.log(output);
}
