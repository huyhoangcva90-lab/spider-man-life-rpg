import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
await fs.mkdir('output/comic-effects',{recursive:true});const results=[];
try{for(const [width,reduced] of [[1280,false],[390,false],[390,true]]){
 const context=await browser.newContext({viewport:{width,height:700},reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage(),errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',r=>{api.push(r.request().method());return r.abort();});
 await page.route('**/comic-harness',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="/css/battle-lab-home.css"><style>body{margin:0;background:#07121e}#arena{position:relative;width:calc(100vw - 24px);height:420px;margin:12px;background:#102538;overflow:hidden}#foe{position:absolute;left:70%;top:65%;width:50px;height:80px;border:2px solid #d88358}</style><div id="arena"><div id="foe" data-notion-enemy="target" data-hp="77"></div></div><script type="module">import {NotionArenaCanvas} from "/js/ui/NotionArenaCanvas.mjs";window.arena=new NotionArenaCanvas(document.getElementById("arena"));await arena.ready;window.ready=true;</script>'}));
 await page.goto('http://127.0.0.1:4187/comic-harness',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ready);
 for(const [key,category] of [['native-web1','web'],['native-attack1','impact'],['native-attack3','kick'],['native-dodge-perfect','dodge'],['native-combo','barrage']]){
  await page.evaluate(key=>{void arena.play({'Animation Key':key,'Skill Type':'Active'},'target');},key);
  const burst=page.locator(`.comic-combat-burst[data-category="${category}"]`).first();await burst.waitFor();
  assert.ok(await page.locator('.comic-combat-burst').count()<=3);
  const box=await burst.boundingBox(),stage=await page.locator('#arena').boundingBox();assert.ok(box.x>=stage.x-1&&box.x+box.width<=stage.x+stage.width+1);
  if(reduced)assert.equal(await burst.evaluate(n=>n.getAnimations()[0].effect.getKeyframes().some(k=>'transform' in k)),false);
  if(category==='web'||category==='impact'){const cdp=await context.newCDPSession(page);const shot=await cdp.send('Page.captureScreenshot',{format:'png'});await fs.writeFile(`output/comic-effects/${category}-${width}-${reduced?'reduced':'motion'}.png`,Buffer.from(shot.data,'base64'));await cdp.detach();}
 }
 await page.evaluate(()=>{void arena.play({'Animation Key':'native-attack1'},'target',{impact:false});});await page.locator('.comic-combat-burst[data-category="dodge"]').waitFor();assert.doesNotMatch(await page.locator('.comic-combat-burst').innerText(),/POW|BAM|KRAK/);
 await page.waitForFunction(()=>!arena.action&&document.querySelectorAll('.comic-combat-burst').length===0,{timeout:10000});
 assert.equal(await page.locator('#foe').getAttribute('data-hp'),'77');assert.deepEqual(api,[]);assert.deepEqual(errors,[]);results.push({width,reduced,categories:5,noFalseHit:true,noApiWrites:true,errors});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close()}
