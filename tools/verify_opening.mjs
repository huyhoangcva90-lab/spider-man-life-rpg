// Browser checks use an isolated session and block API writes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const results=[];
await fs.mkdir('output/opening',{recursive:true});
async function setup(options={}){
 const context=await browser.newContext(options);
 await context.route('**/api/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"connected":false}'}));
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.openingPhases=[];new MutationObserver(()=>{const p=document.querySelector('.spider-opening')?.dataset.phase;if(p&&!window.openingPhases.includes(p))window.openingPhases.push(p);}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-phase']});});
 return {context,page,errors};
}
async function capture(page,name){
 // Capture the animation immediately; waiting for web fonts can miss a short phase.
 const cdp=await page.context().newCDPSession(page);
 const {data}=await cdp.send('Page.captureScreenshot',{format:'png'});
 await fs.writeFile('output/opening/'+name+'.png',Buffer.from(data,'base64'));
 await cdp.detach();
}
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const {context,page,errors}=await setup({viewport});
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.locator('.spider-opening[data-phase="swing"]').waitFor();
  await page.waitForTimeout(550);await capture(page,'swing-'+viewport.width);
  await page.locator('.spider-opening[data-phase="reveal"]').waitFor();await capture(page,'web-'+viewport.width);
  await page.locator('.spider-opening').waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>window.openingPhases),['swing','shoot','reveal']);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.reload({waitUntil:'domcontentloaded'});assert.equal(await page.locator('.spider-opening').count(),0);
  await page.goto(base+'/?intro=1',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Bỏ qua'}).click();assert.equal(await page.locator('.spider-opening').count(),0);
  await page.goto(base+'/?intro=1',{waitUntil:'domcontentloaded'});
  await page.locator('.spider-opening').waitFor();await page.keyboard.press('Escape');assert.equal(await page.locator('.spider-opening').count(),0);
  assert.deepEqual(errors,[]);results.push({viewport,fullSequence:true,skip:true,escape:true,oncePerSession:true});await context.close();
 }
 for(const reducedMotion of ['reduce','no-preference']){
  const {context,page,errors}=await setup({reducedMotion});
  if(reducedMotion==='no-preference')await context.route('**/assets/spideytracker/SpiderMan_web.png',r=>r.fulfill({status:503,body:'unavailable'}));
  await page.goto(base+'/?intro=1',{waitUntil:'domcontentloaded'});
  await page.locator('.game-primary-nav').waitFor();
  await page.waitForFunction(()=>!document.querySelector('.spider-opening'));
  assert.deepEqual(errors,[]);results.push({check:reducedMotion==='reduce'?'reduced-motion':'asset-failure',appAccessible:true});await context.close();
 }
 console.log(JSON.stringify({passed:true,results}));
}finally{await browser.close();}
