'use strict';
// Optional integration test. Serve npm run preview on 127.0.0.1:8141 and
// provide Playwright with its bundled Chromium. No live X requests or user profile.
const { chromium } = require('playwright');
const { tmpdir } = require('node:os');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const app='http://127.0.0.1:8141', website=app+'/?lang=zh';
const extension=fs.realpathSync(path.join(__dirname, '../../xpilot'));
const executablePath=chromium.executablePath();
assert.ok(fs.existsSync(executablePath), 'Playwright bundled Chromium required');
const target='example_1', observer='fixtureviewer', parent='fixtureroot';
const createdAt=Date.now()-6*3600000;
const date=i=>new Date(createdAt+i*60000).toISOString();
const id=i=>String(BigInt(createdAt+i*60000-1288834974657)<<22n);
const profile='<div data-testid="UserName"><span>@'+target+'</span></div><div role="tablist">Posts &amp; Replies</div>';
const tweet=(name,n,extra='')=>'<article data-testid="tweet">'+
 '<div data-testid="User-Name"><span>@'+name+'</span></div>'+
 '<a href="/'+name+'/status/'+id(n)+'"><time datetime="'+date(n)+'">Time</time></a>'+
 extra+'<div data-testid="tweetText">fixture body confidential</div></article>';
const originals=tweet(target,2)+tweet(target,1);
const rootPost=tweet(parent,0,'<span>Everyone can reply</span>');
const reply=tweet(target,3,'<span data-testid="replyingTo">Replying to <a href="/'+parent+'">@'+parent+'</a></span>');
const cases=[
 ['/'+target,profile+originals+'<input data-testid="SearchBox_Search_Input"><div role="listbox" id="drop"></div>'+
 '<script>document.querySelector("input").addEventListener("input", e=>{if(e.target.value==="'+target+'")document.querySelector("#drop").innerHTML=\'<div role="option"><span>@'+target+'</span></div>\'})</script>'],
 ['/search','<button role="tab" aria-selected="true">Latest</button>'+originals],
 ['/'+target+'/with_replies',profile+rootPost+reply],
 ['/'+target+'/status/'+id(3),rootPost+reply],
 ['/'+parent+'/status/'+id(0),rootPost+'<button id="ranking" aria-haspopup="menu" onclick="document.querySelector(\'#mp\').hidden=false">Most relevant</button><div role="menu" id="mp" hidden><button role="menuitem" onclick="document.querySelector(\'#ranking\').textContent=\'Latest\';document.querySelector(\'#mp\').hidden=true;console.log(\'SORT_CHANGED\')">Latest</button></div>'+reply]
];
const mockPages=new Map(cases);
let scenario='normal';
function mockX(u){
 let actor=scenario==='self'?target:observer;
 const viewer=scenario==='login'?'<a href="/login">Sign in</a>':'<a data-testid="AppTabBar_Profile_Link" href="/'+actor+'">Profile</a>';
 const html=scenario==='protected'?'<div data-testid="emptyState">Posts are protected</div>':mockPages.get(u.pathname);
 return '<!doctype html><meta charset=utf-8><title>Offline fixture</title>'+viewer+'<main data-testid="primaryColumn">'+html+'</main>';
}
(async()=>{
 const dir=fs.mkdtempSync(path.join(tmpdir(),'xpilot-extension-test-'));
 let ctx, worker, home, step='launch', extensionId, consent;
 const visits=[],errors=[],refused=new Set(),stages=[],sorts=[];
 try{
   ctx=await chromium.launchPersistentContext(dir,{
      executablePath, channel:'chromium',headless:true,locale:'zh-CN', viewport:{width:1366,height:880},
      args:['--disable-extensions-except='+extension,'--load-extension='+extension,
        '--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run',
        '--disable-quic','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
   });
   ctx.setDefaultTimeout(5000);
   await ctx.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.protocol==='chrome-extension:') return route.continue();
      if(req.method()==='GET' && url.origin===app){
        return route.continue();
      }
      if(req.method()==='GET' && req.resourceType()==='document' && url.origin==='https://x.com' &&
         url.searchParams.get('xpilot_visibility')==='1' && mockPages.has(url.pathname)){
        if(url.pathname==='/search' && (url.searchParams.get('f')!=='live'||url.searchParams.get('q')!=='from:'+target))return route.abort();
        visits.push(url.pathname);
        return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:mockX(url)});
      }
      refused.add(url.hostname);
      return route.abort('blockedbyclient');
   });
   ctx.on('page',async p=>{
      // Chrome can commit a DNS-blocked extension-created navigation before
      // Playwright attaches the page. Retry the same URL only once through
      // the installed local route interceptor, with DNS still blocked.
      p.waitForURL(/^chrome-error:/,{waitUntil:'commit',timeout:1500}).then(async()=>{
        const pending=await worker.evaluate(async()=> (await chrome.tabs.query({active:false})).find(t=>t.url?.startsWith('https://x.com/')&&t.url.includes('xpilot_visibility=1'))?.url);
        if(!pending||!mockPages.has(new URL(pending).pathname))return;
        if(process.env.TRACE)console.log('reloading blocked first navigation',pending,p.url());
        await p.goto(pending,{waitUntil:'domcontentloaded'});
      }).catch(err=>{if(!p.isClosed()&&p.url().startsWith('chrome-error:')&&process.env.TRACE)console.log('mock attach',p.url(),err.message.slice(0,95));});
      p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
      p.on('console',msg=>{if(msg.text()==='SORT_CHANGED')sorts.push('latest')});
   });
   step='service worker';
   worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:9500});
   extensionId=new URL(worker.url()).hostname;
   assert.equal(new URL(worker.url()).pathname,'/src/background.js');
   const confirmUrl='chrome-extension://'+extensionId+'/src/visibility-confirm.html';
   home=ctx.pages().find(p=>p.url()==='about:blank')||await ctx.newPage();
   home.on('pageerror',e=>errors.push(e.message.slice(0,100)));
   step='home';
   await home.goto(website,{waitUntil:'domcontentloaded'});
   await home.bringToFront();
   assert.equal(await home.locator('meta[name=xpilot-dev-extension]').getAttribute('content'),extensionId);
   assert.equal(await home.evaluate(()=>typeof window.chrome?.runtime?.sendMessage),'function');
   assert.equal(await home.evaluate(()=>typeof window.XPilotVisibility?.evaluate),'function');
   const ping=await home.evaluate(id=>new Promise(resolve=>chrome.runtime.sendMessage(id,{type:'XPILOT_VISIBILITY_PING'},value=>resolve(chrome.runtime.lastError?{error:chrome.runtime.lastError.message}:value))),extensionId);
   assert.deepEqual(ping,{ok:true,version:1});
   console.log('PASS real external ping',ping);
   const input=home.locator('#xv-handle'), submit=home.locator('#xv-form button[type="submit"]');
   await input.fill('@'+target);
   async function confirm(allow){
     const before=visits.length;
     await home.bringToFront();
     const opening=ctx.waitForEvent('page',{timeout:6500});
     await submit.click();
     consent=await opening;
     await consent.waitForURL(confirmUrl);
     await consent.locator('#allow').waitFor({state:'visible'});
     assert.equal(await consent.locator('#origin').innerText(),app);
     assert.equal(await consent.locator('#target').innerText(),'@'+target);
     assert.ok(await submit.isDisabled());
     assert.equal(visits.length,before,'X observations occurred before confirmation');
     assert.equal(await consent.evaluate(()=>document.visibilityState),'visible');
     await consent.evaluate(()=>{new MutationObserver(()=>console.log('phase:'+document.getElementById('status').textContent)).observe(document.getElementById('status'),{childList:true,subtree:true});});
     consent.on('console',m=>{if(m.text().startsWith('phase:'))stages.push(m.text())});
     const closed=consent.waitForEvent('close',{timeout:85000});
     await consent.locator(allow?'#allow':'#cancel').click();
     await closed;
     await home.waitForFunction(()=>!document.getElementById('xv-form').hasAttribute('aria-busy'));
     assert.ok(await submit.isEnabled());
     assert.equal(await home.locator('#xv-dialog').getAttribute('open'),null);
     return home.locator('#xv-info').textContent();
   }
   step='cancel';
   assert.match(await confirm(false),/已取消/);
   assert.equal(visits.length,0);
   assert.ok(await home.locator('#xv-result').isHidden());
   console.log('PASS real denial, no mock X access');
   step='allow once';
   const info=await confirm(true);
   console.log('real consent result',info,'local mock paths',visits,'phases',stages,'sorts',sorts);
   assert.deepEqual(visits,cases.map(e=>e[0]));
   assert.ok(await home.locator('#xv-result').isVisible());
   assert.match(await home.locator('#xv-origin').innerText(),/浏览器采样.*4\/4/);
   assert.equal(await home.locator('#xv-score').innerText(),'100/100');
   assert.equal(await home.locator('#xv-user').innerText(),'@'+target);
   assert.deepEqual(await home.locator('#xv-details li strong').evaluateAll(nodes=>nodes.map(n=>n.dataset.state)),['clear','clear','clear','clear']);
   assert.equal(sorts.length,1);
   assert.doesNotMatch(await home.locator('#xv-result').innerText(),/fixtureviewer|fixture body confidential/);
   assert.equal(ctx.pages().filter(p=>p.url().startsWith('https://x.com/')).length,0);
   console.log('PASS 4/4 offline sample and tab cleanup');
   for (const [name,pattern] of [['self',/本人视角/],['protected',/受保护/],['login',/登录另一个/]]){
      step=scenario=name;
      const count=visits.length;
      const message=await confirm(true);
      assert.match(message,pattern);
      assert.equal(visits.length,count+1);
      assert.ok(await home.locator('#xv-result').isHidden());
      console.log('PASS',name,message);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS isolated Chromium end-to-end. Blocked external domains:',[...refused]);
 }catch(e){
   console.error('FAILED',step,e.stack?.slice(0,850),errors,stages,visits);
   if(home&&!home.isClosed())console.error('site state',await home.locator('#xv-info').textContent({timeout:1200}).catch(()=>null));
   if(consent&&!consent.isClosed())console.error('confirmation state',await consent.locator('body').innerText({timeout:1200}).catch(()=>null));
   process.exitCode=1;
 }finally{
   await ctx?.close();
   fs.rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
