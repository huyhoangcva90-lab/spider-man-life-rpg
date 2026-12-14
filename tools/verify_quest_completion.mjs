import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {HABIT_PLANNER_DATABASE_ID} from '../js/integrations/notion/NotionHabitHistory.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const id='11111111111141118111111111111111',habit='22222222222242228222222222222222',planner='33333333333343338333333333333333',day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
const n=number=>({type:'number',number}),s=name=>({type:'select',select:{name}}),rel=ids=>({type:'relation',relation:ids.map(id=>({id}))});
const results=[];
try{for(const width of [1280,390,330]){
 const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Ho_Chi_Minh'});const page=await context.newPage();const errors=[],writes=[];let current=8,status='Active',applied=false,action=null;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.route('**/api/**',async r=>{const req=r.request(),url=new URL(req.url()),send=p=>r.fulfill({contentType:'application/json',body:JSON.stringify(p)});
  if(url.pathname==='/api/notion-session')return send({ok:true,connected:true,configured:true});
  if(url.pathname==='/api/quest'){
   if(req.method()==='POST'){writes.push(JSON.parse(req.postData()));action=writes.at(-1);applied=false;return send({ok:true,operation:{status:'Queued',actionId:action.actionId}});}
   if(url.searchParams.has('operation')){current=action.amount;if(action.action==='claim-quest')status='Complete';applied=true;return send({ok:true,operation:{status:'Applied'}});}
   return send({ok:true,quantity:{target:20,current,unit:'pages'},eligible:current>=20,checks:[{key:'quantity',verified:current>=20,detail:current+' / 20 pages'}]});
  }
  if(url.pathname==='/api/notion'){
   const path=url.searchParams.get('path')||'';let rows=[];
   if(path.includes(DB.quests))rows=[{id,parent:{database_id:DB.quests},properties:{Quest:{type:'title',title:[{plain_text:'Đọc 20 trang'}]},Status:s(status),Type:s('Main'),'Target Amount':n(20),'Current Amount':n(current),'Progress Unit':s('pages'),Difficulty:s('Easy'),Habits:rel([habit]),'Habit Planner':rel([planner]),'Completed At':{type:'date',date:status==='Complete'?{start:day+'T09:00:00+07:00'}:null}}}];
   if(path.includes(DB.habits))rows=[{id:habit,properties:{Name:{type:'title',title:[{plain_text:'Đọc sách'}]},Streak:{type:'formula',formula:{string:'Curr:7🔥 Long:19🔥'}}}}];
   if(path.includes(HABIT_PLANNER_DATABASE_ID))rows=[{id:planner,properties:{Name:{type:'title',title:[{plain_text:'Đọc sách 3×/week'}]},Frequency:n(3),Unit:s('Week'),Habits:rel([habit])}}];
   return send({ok:true,data:{results:rows,has_more:false}});
  }return send({ok:true});
 });
 await page.goto((process.env.SPIDER_BASE_URL||'http://127.0.0.1:4196')+'/life-reset/personal/index.html?tab=quests');
 await page.getByText('3×/week',{exact:true}).waitFor();assert.equal(await page.locator('.quest-streak').innerText(),'7d');assert.match(await page.locator('.quest-meta').innerText(),/8 \/ 20 pages/);
 await page.locator('[data-quest-complete]').click();await page.locator('[name=amount]').waitFor();const sheetBox=await page.locator('#quest-completion').boundingBox();console.log({width,sheetBox,height:await page.evaluate(()=>innerHeight)});assert.ok(sheetBox.y>=0&&sheetBox.y+sheetBox.height<=901);await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(writes.length,0);
 await page.locator('[data-quest-complete]').click();await page.locator('[name=amount]').fill('12');await page.getByRole('button',{name:'Save progress',exact:true}).click();await page.waitForFunction(()=>!document.getElementById('quest-completion').open);assert.equal(writes[0].action,'progress-quest');assert.equal(status,'Active');assert.match(await page.locator('.quest-meta').innerText(),/12 \/ 20 pages/);
 await page.locator('[data-quest-complete]').click();await page.locator('[name=amount]').fill('20');await page.getByRole('button',{name:'Complete',exact:true}).click();assert.equal(await page.locator('.quest-check.done').count(),0);
 await page.locator('.quest-completed-below .quest-check.done').waitFor();assert.equal(applied,true);assert.equal(status,'Complete');assert.equal(writes.length,2);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'output/quest-complete-'+width+'.png'});results.push({width,cancelWrites:0,partial:12,completed:20,errors});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
