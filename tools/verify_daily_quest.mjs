import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const id='d'.repeat(32),results=[];await fs.mkdir('output/daily-quest',{recursive:true});
try{for(const width of [1280,390,330]){
 const context=await browser.newContext({viewport:{width,height:1000}}),errors=[],writes=[];let accepted=false;
 const row=(key,title,type,status)=>({id:key,url:'https://www.notion.so/'+key,parent:{database_id:DB.quests},cover:{type:'external',external:{url:'https://spider.huykl.id.vn/life-reset/assets/images/read_bg_men_2025.webp'}},properties:{Quest:{type:'title',title:[{plain_text:title}]},Type:{select:{name:type}},Status:{select:{name:status}},'Focus Target':{number:10},'Streak Target':{number:7},Habits:{type:'relation',relation:[{id:'h'}]},'Focus Done':{formula:{boolean:false}},'Habit Done':{formula:{boolean:true}},Deadline:{date:{start:'2026-12-11'}},'Quest Brief':{rich_text:[{plain_text:'Học một bài ngắn và ôn lại từ mới.'}]}}});
 const records=()=>[row(id,'Học tiếng Anh mỗi ngày — hành trình của người hùng giữa thành phố','Daily',accepted?'Active':'Available'),row('a'.repeat(32),'Phòng lab — nghiên cứu hôm nay','Main','Active')];
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 await context.route('**/api/**',r=>{const req=r.request(),url=new URL(req.url()),path=url.searchParams.get('path')||'',send=b=>r.fulfill({contentType:'application/json',body:JSON.stringify(b)});
  if(url.pathname==='/api/notion-session')return send({connected:true,configured:true});
  if(req.method()==='PATCH'){assert.equal(path,'/v1/pages/'+id);const b=JSON.parse(req.postData());assert.deepEqual(b,{properties:{Status:{select:{name:'Active'}}}});writes.push(b);accepted=true;return send({ok:true});}
  if(url.pathname==='/api/notion')return send({ok:true,data:path.startsWith('/v1/pages/')?records().find(q=>path.endsWith(q.id)):{results:path.includes(DB.quests)?records():[],has_more:false}});
  throw Error('Unexpected endpoint '+url.pathname);
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4187/life-reset/personal/index.html?tab=quests',{waitUntil:'networkidle'});
 await page.locator('.quest-daily-card').waitFor();await page.locator('.quest-66-scene').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
 assert.equal(await page.locator('.quest-66-card').count(),2);await page.getByRole('button',{name:/^Daily/}).click();assert.equal(await page.locator('.quest-66-card').count(),1);
 const card=page.locator('article.quest-daily-card');assert.match(await card.innerText(),/QUEST INFO/);assert.match(await card.innerText(),/Đã xác nhận/);assert.match(await card.innerText(),/Chưa đạt/);assert.doesNotMatch(await card.innerText(),/0\/10|phạt|100/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const boxes=await card.evaluate(el=>{const r=s=>{const b=el.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right}};return {goals:r('.daily-goals'),art:r('.daily-panel-art'),action:r('.daily-action'),title:r('.daily-quest-name')};});assert.ok(boxes.goals.bottom<=boxes.art.top);assert.ok(boxes.art.bottom<=boxes.action.top);assert.ok(boxes.title.bottom<boxes.goals.top);
 await page.screenshot({path:`output/daily-quest/daily-${width}.png`,fullPage:true});await card.locator('[data-quest-detail]').first().click();await page.locator('#detail.is-daily-quest').waitFor();assert.match(await page.locator('#detail').innerText(),/Học một bài/);await page.screenshot({path:`output/daily-quest/detail-${width}.png`});await page.locator('[data-detail-accept]').click();await page.locator('#detail .daily-status').filter({hasText:'Đang làm'}).waitFor();assert.equal(writes.length,1);await page.locator('.quest-66-detail-close').click();assert.equal(await card.getAttribute('data-status'),'Active');
 await page.getByRole('button',{name:'Tất cả',exact:true}).click();assert.equal(await page.locator('.quest-66-card').count(),2);await page.getByRole('button',{name:'Phòng lab — nghiên cứu hôm nay',exact:true}).click();assert.equal(await page.locator('#detail').evaluate(el=>el.classList.contains('is-daily-quest')),false);assert.deepEqual(errors,[]);results.push({width,noOverflow:true,separateArtAndControls:true,statusOnlyAccept:true,errors});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close()}
