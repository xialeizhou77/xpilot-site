'use strict';

// Rebuild the two link previews from the real hero and render PNG fallbacks
// from the vector mark. Run explicitly with Chrome, never in the SEO build.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const {logo} = require('./seo-shared');
const {renderBoardsHub} = require('./boards-hub');
const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');

async function render() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce',viewport:{width:1200,height:630}});
    const plane = fs.readFileSync(path.join(root,'assets/pilot-cat.webp')).toString('base64');
    for (const lang of ['zh','en']) {
      const hero = renderBoardsHub(lang).match(/<section class="xb-banner"[\s\S]*?<\/section>/)[0];
      await page.setContent(`<!doctype html><html lang="${lang}"><style>
        ${read('editorial.css')} ${read('flight.css')}
        body{padding:55px 60px}
        .brand{font-size:41px;font-weight:800}
        .xb-banner{width:100%;padding:60px 0 0;grid-template-columns:46% 52%}
        #xb-headline{font-size:69px}
        #xb-headline:lang(en){font-size:57px}
        .xb-banner-actions,.xb-install-hint,.flight-trail{display:none}
        .xb-banner-sub{font-size:19px;margin:25px 0 0;max-width:23em}
        .flight-art{width:100%}
        .domain{position:absolute;bottom:52px;font:700 25px/1.3 var(--sans);background:var(--lime);padding:4px 15px;border-radius:9px}
      </style><div class="brand">${logo} XPilot</div>
      ${hero.replace('/assets/pilot-cat.webp','data:image/webp;base64,'+plane)}
      <span class="domain">xpilot.one</span></html>`);
      await page.screenshot({path:path.join(root,'assets/site-'+lang+'.png')});
    }
    for (const [name,width] of Object.entries({favicon:48,brand:128,'apple-touch-icon':180,icon:512})) {
      await page.setViewportSize({width,height:width});
      await page.setContent('<style>body{margin:0}svg{width:100%;height:100%}</style>'+read('assets/favicon.svg'));
      const png = await page.screenshot({path:path.join(root,'assets/'+name+'.png'),omitBackground:true});
      if (name === 'favicon') {
        // One PNG-encoded image in an ICO directory.
        const header = Buffer.from([0,0,1,0,1,0,48,48,0,0,1,0,32,0,0,0,0,0,22,0,0,0]);
        header.writeUInt32LE(png.length,14);
        fs.writeFileSync(path.join(root,'favicon.ico'),Buffer.concat([header,png]));
      }
    }
  } finally { await browser.close(); }
}
render().catch(error => { console.error(error); process.exitCode=1; });
