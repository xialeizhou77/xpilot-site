'use strict';
// Run with npm run preview:tour active. Optionally keep screenshots for the visual guide.
const {chromium} = require('playwright');
const {sections, origin, destination} = require('./tour-routes');
const {RETIRED_REDIRECTS} = require('./build-seo');
const fs = require('node:fs');
const path = require('node:path');
const shots = process.env.XPILOT_SCREENSHOTS;
if (shots) fs.mkdirSync(shots,{recursive:true});
const widths = [320,390,768,1061,1181,1440];
const routes = sections.flatMap(([,links]) => links.flatMap(([id,,route]) =>
  (id === 'missing' ? ['zh'] : ['zh','en']).map(lang=>({id,lang,url:destination(route,lang)}))));
const errors = new Set();
const results = [];
async function check(browser) {
  const context = await browser.newContext({reducedMotion:'reduce',locale:'zh-CN',serviceWorkers:'block',deviceScaleFactor:0.75});
  await context.route('**/*',route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  // The gallery opens each entry in its own tab. Never carry a previous role across captures.
  await context.addInitScript(()=>{sessionStorage.removeItem('xp_tour_role')});
  const page = await context.newPage();
  page.on('pageerror', e=>errors.add(page.url()+' '+e.message));
  page.on('response',r=>{if (r.status()>=400) errors.add(r.url()+' '+r.status());});
  for(let item=routes.shift();item;item=routes.shift()) {
    const {id,lang,url}=item;
    try {
      await page.goto(url,{waitUntil:'load',timeout:30000});
      if (url.includes('/admin/') && url.includes('role=admin')) {
        await page.waitForSelector('.adm-kpi-val',{timeout:5000});
        if (new URL(url).hash) {
          await page.waitForFunction(()=>{
            const top=document.getElementById(location.hash.slice(1))?.getBoundingClientRect().top;
            return top>=0 && top<innerHeight;
          },null,{timeout:5000});
        }
      }
      if (id==='account') await page.waitForSelector('.acc-hero',{timeout:5000});
      if (id==='login') await page.waitForSelector('#acc-auth-form',{timeout:5000});
      if (id==='admin-login'||id==='denied') await page.waitForSelector('.adm-gate',{timeout:5000});
      if (url.includes('tab=')) await page.waitForSelector('[data-tab="'+id+'"][aria-current=page]',{timeout:5000});
      if (url.includes('/studio/')) await page.waitForSelector('#'+id+':not([hidden])',{timeout:5000});
      const start=await page.evaluate(()=>[document.documentElement.lang,document.querySelector('main')?.innerText?.trim().length,document.querySelectorAll('h1').length]);
      if(!start[0].startsWith(lang)||!start[1]||start[2]!==1)errors.add(url+' unexpected main '+start);
      for(const width of widths){
        await page.setViewportSize({width,height:width<500?844:915});
        const issues=await page.evaluate(()=>{
          const bad=[];
          for(const el of [document.documentElement,...document.querySelectorAll('main,footer,.br-summary,.br-nav,.xb-banner,.seo-hero,.bar,.st-switch,.pricing-intro,.tiers,.acc-shell,.adm-header,.adm-panel,.acc-hero,.console-title,.adm-grid,.tool-shell,.td-grid,.td-card,.br-row,#xp-tour,.clg-meta-strip,.install-id,.prose,.missing-page,.flight-tools,.st-top')]){
            const css=getComputedStyle(el);
            if(!el.clientWidth || css.overflowX==='auto' || css.overflowX==='scroll') continue;
            if(el.scrollWidth>el.clientWidth+2)bad.push([el.id||el.className||el.tagName,el.scrollWidth-el.clientWidth]);
          }
          const art=document.querySelector('.spot-art');
          if (art) {
            const r=art.querySelector('g').getBoundingClientRect();
            const range=document.createRange();
            for(const node of art.parentElement.querySelectorAll('h1, .seo-kicker, .prose-meta, .seo-hero > p')) {
              range.selectNodeContents(node);
              for (const rect of range.getClientRects()) if (rect.left<r.right && rect.right>r.left && rect.bottom>r.top && rect.top<r.bottom) {
                bad.push(['illustration overlaps '+node.tagName]);break;
              }
            }
          }
          return bad;
        });
        if(issues.length)errors.add(url+' '+width+' '+JSON.stringify(issues));
        if(shots && [390,1440].includes(width)){
          await page.evaluate(()=>{
            const target=location.hash && !location.pathname.includes('/studio/') ? document.getElementById(location.hash.slice(1)) : null;
            if (target) target.scrollIntoView(); else window.scrollTo(0,0);
          });
          await page.screenshot({type:'jpeg',quality:84,style:'#xp-tour{visibility:hidden!important}',path:path.join(shots,[id,lang,width].join('-')+'.jpg')});
        }
        results.push({id,lang,url,width,issues});
      }
      console.log('Checked',id,lang);
    } catch (error) {errors.add(url+' '+error.message.slice(0,200));}
  }
  await context.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    await Promise.all([check(browser),check(browser)]);
    const page=await browser.newPage();
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    for (const r of RETIRED_REDIRECTS) for(const lang of ['zh','en']){
      const target=new URL(destination(r.targetBasePath,lang));
      await page.goto(destination(r.basePath,lang),{waitUntil:'commit'});
      await page.waitForURL(url=>url.origin===origin && url.pathname===target.pathname,{timeout:8000});
      console.log('Redirected',r.basePath,lang);
    }
    console.log(results.length,'views,',new Set(results.map(r=>new URL(r.url).pathname)).size,'active pages +',RETIRED_REDIRECTS.length*2,'redirects');
    if(shots)fs.writeFileSync(path.join(shots,'checks.json'),JSON.stringify({errors:[...errors],results},null,2));
    console.log('Issues:',errors.size,...errors);
    if(errors.size)process.exitCode=1;
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
