// Reads the owner's real Notion through the local private proxy; no data writes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4193';
const raw=await fetch(base+'/api/notion?path='+encodeURIComponent('/v1/databases/'+DB.quests+'/query'),{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({page_size:100})}).then(r=>r.json());
assert.equal(raw.ok,true);assert.equal(raw.data.has_more,false);
const expected=raw.data.results.filter(p=>!p.archived&&!p.in_trash).map(p=>p.id);
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
await fs.mkdir('output/live-quest-source',{recursive:true});const results=[];
try{for(const width of [1280,390]){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[],writes=[];
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 await context.route('**/api/**',r=>{const req=r.request(),path=new URL(req.url()).searchParams.get('path')||'';if(req.method()!=='GET'&&!(req.method()==='POST'&&path.endsWith('/query'))){writes.push(new URL(req.url()).pathname);return r.abort();}return r.continue();});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/life-reset/personal/index.html?tab=quests',{waitUntil:'domcontentloaded'});
 await page.locator('.quest-66-card').nth(expected.length-1).waitFor({timeout:60000});
 const shown=await page.locator('[data-quest-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questId));assert.deepEqual(shown.sort(),expected.sort());assert.equal(await page.locator('.habit-row').count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:`output/live-quest-source/quest-${width}.png`,fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);results.push({width,realNotionQuests:shown.length,habitRows:0,writes:0});await context.close();
}console.log(JSON.stringify({passed:true,source:'live Notion',results}));}finally{await browser.close();}
