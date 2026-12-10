import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const result=[];await fs.mkdir('output/notion-battle',{recursive:true});
try{for(const width of [1280,390]){
 const context=await browser.newContext({viewport:{width,height:900}});let hp=77,reads=0;const writes=[],errors=[];
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 await context.route('**/api/**',route=>{
  const req=route.request();if(['PATCH','PUT','DELETE'].includes(req.method()))writes.push(req.url());
  if(new URL(req.url()).pathname==='/api/game-state'){
   reads++;
   return route.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,data:{metadata:{source:'Notion',syncedAt:new Date().toISOString()},profile:{id:'hero',Hero:'Spider-Man',Level:3,HP:40,'Max HP':100,Energy:5,'Max Energy':10,'🚨 Missions':['mission'],'👹 Bosses & Minion':['enemy']},missions:[{id:'mission',Encounter:'Mission đang chọn',Status:'Active','Bosses & Minions':['enemy']}],enemies:[{id:'enemy',Boss:'Minion từ Notion','Current HP':hp,'Max HP':500,'Combat Turn':2,'Idle Pose':'/assets/sprites/minions/Street_Thug.png'}],skills:[],maps:[],suits:[],badges:[],logs:[]}})});
  }
  return route.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"connected":false}'});
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187')+'/?intro=0',{waitUntil:'domcontentloaded'});
 await page.locator('.game-primary-nav [data-game-section="ARENA"]').click();
 await page.locator('.arena-foe__value').filter({hasText:'77 / 500'}).waitFor();
 assert.equal(await page.locator('#action-rpg-screen iframe').count(),0);
 assert.doesNotMatch(await page.locator('#action-rpg-screen').innerText(),/Trận mới/);
 const before=reads;hp=0;await page.locator('#action-rpg-screen [data-notion-refresh]').click();
 await page.locator('.arena-foe__value').filter({hasText:'0 / 500'}).waitFor();assert.ok(reads>before);
 await page.screenshot({path:`output/notion-battle/live-${width}.png`});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 result.push({width,notionHp:true,refreshDoesNotReset:true,noDemoIframe:true,writes:0,errors});await context.close();
}console.log(JSON.stringify({passed:true,result}));}finally{await browser.close();}
