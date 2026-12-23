import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {DAILY_DATABASE_ID} from '../js/integrations/notion/NotionHabitHistory.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200',day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),qid='1'.repeat(32),results=[];
const title=s=>({type:'title',title:[{plain_text:s}]}),rel=()=>({type:'relation',relation:[]}),num=n=>({type:'number',number:n}),select=name=>({type:'select',select:{name}});
await fs.mkdir('output/personal-main-shell',{recursive:true});
try{for(const [width,height]of [[330,700],[390,844],[320,568],[844,390]]){
 const context=await browser.newContext({viewport:{width,height},timezoneId:'Asia/Ho_Chi_Minh',hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[],writes=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 const names=['Read a chapter and take notes after every evening study session','Game','Wake up early','Sleep early','Youtube','Deep work','Tiếng Anh','Straight & Gym','Fashion','Economy','Facebook','Skincare','Yoga'];
 const habits=names.map((name,i)=>({id:String(i+2).padStart(32,'a'),parent:{database_id:DB.habits},last_edited_time:'v1',properties:{Name:title(name),Today:{type:'checkbox',checkbox:false},Days:rel(),Streak:{type:'formula',formula:{string:'Curr:7🔥 Long:19🔥'}}}}));
 const quests=[{id:qid,parent:{database_id:DB.quests},properties:{Quest:title('Read and reflect — a long daily objective for the narrow phone frame'),Type:select('Daily'),Status:select('Active'),'Target Amount':num(10),'Current Amount':num(0),'Progress Unit':select('minutes'),'Focus Target':num(10),'Reward XP':num(0),Hero:rel(),Habits:rel(),'Habit Planner':rel(),'Game Logs':rel()}},{id:'2'.repeat(32),parent:{database_id:DB.quests},properties:{Quest:title('Study a chapter and write a clear summary for the next session'),Type:select('Main'),Status:select('Active'),'Target Amount':num(20),'Current Amount':num(0),'Progress Unit':select('pages')}}];
 await page.route('**/api/**',r=>{const u=new URL(r.request().url()),send=p=>r.fulfill({contentType:'application/json',body:JSON.stringify(p)}),path=u.searchParams.get('path')||'';
  if(r.request().method()!=='GET'&&!path.endsWith('/query')){writes.push(u.pathname);return r.fulfill({status:403,body:'{}'});}
  if(u.pathname==='/api/notion-session')return send({ok:true,connected:true,configured:true});
  if(u.pathname==='/api/quest')return send({ok:true,quantity:{target:10,current:0,unit:'minutes'},checks:[{key:'quantity',verified:false},{key:'focus',verified:false}],manualFocusAllowed:true});
  if(u.pathname==='/api/notion'){let rows=[];if(path.includes(DB.habits))rows=habits;if(path.includes(DB.quests))rows=quests;if(path.includes(DAILY_DATABASE_ID))rows=[{id:'d'.repeat(32),properties:{Name:title(day),Date:{type:'date',date:{start:day}},Habits:rel()}}];return send({ok:true,data:{results:rows,has_more:false}});}
  return send({ok:true,connected:false,data:{results:[],has_more:false},results:[],items:[]});
 });
 await page.goto(base+'/?intro=0');const skip=page.getByRole('button',{name:'Bỏ qua',exact:true});if(await skip.isVisible())await skip.click();
 await page.getByRole('button',{name:'Mở Habits',exact:true}).click();const personal=page.frameLocator('.habit-app-frame');await personal.locator('.habit-row').nth(12).waitFor();
 const frame=()=>page.frames().find(f=>f.url().includes('/life-reset/personal/index.html'));
 const visibleHit=locator=>locator.evaluate(el=>{const r=el.getBoundingClientRect(),hit=el.ownerDocument.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {fits:r.x>=-1&&r.right<=innerWidth+1&&r.y>=-1&&r.bottom<=innerHeight+1,hit:!!hit&&el.contains(hit),rect:r.toJSON(),viewport:[innerWidth,innerHeight],target:hit?.outerHTML.slice(0,250),label:el.getAttribute('aria-label')};});
 assert.equal(await frame().evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 for(const button of await personal.locator('.habit-row .complete').all()){await button.scrollIntoViewIfNeeded();const b=await visibleHit(button);if(!b.fits||!b.hit){console.log({width,height,habit:b});await page.screenshot({path:'output/personal-main-shell/habit-failure.png'});}assert.ok(b.fits&&b.hit,'Every Habit check is reachable, unobscured and inside the iframe');}
 await personal.getByRole('button',{name:names[0],exact:true}).click();await personal.getByRole('button',{name:'Stats',exact:true}).click();await personal.getByRole('button',{name:'Activity Log',exact:true}).click();await personal.getByRole('button',{name:'Back',exact:true}).click();
 for(const [label,selector]of [['Tháng','.habit-heatmap'],['Năm','.habit-heatmap']]){
  await personal.getByRole('button',{name:'Hiển thị',exact:true}).click();await personal.getByRole('button',{name:label,exact:true}).click();assert.equal(await frame().evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Heatmap scroll stays inside its viewport');
 }
 await personal.getByRole('button',{name:'Hiển thị',exact:true}).click();await personal.getByRole('button',{name:'Danh sách',exact:true}).click();
 await page.screenshot({path:`output/personal-main-shell/habits-${width}-${height}.png`});
 await page.getByRole('button',{name:'NHIỆM VỤ',exact:true}).click();await personal.locator('.quest-daily-card').waitFor();
 // Categories may scroll horizontally, but each remains reachable.
 await personal.locator('.quest-view-picker summary').click();await personal.getByRole('button',{name:'Chính',exact:true}).click();await personal.locator('.quest-view-picker summary').click();await personal.getByRole('button',{name:'Tất cả',exact:true}).click();
 for(const button of await personal.locator('[data-quest-complete]').all()){await button.scrollIntoViewIfNeeded();const b=await visibleHit(button);assert.ok(b.fits&&b.hit,'Every Quest action is reachable above the outer dock');}
 await personal.locator(`[data-quest-complete="${qid}"]`).click();await personal.locator('[name=amount]').waitFor();
 for(const button of await personal.locator('#detail footer button').all()){await button.scrollIntoViewIfNeeded();const b=await visibleHit(button);assert.ok(b.fits&&b.hit,'Inline progress actions remain reachable inside Quest details');}
 await personal.locator('[name=amount]').fill('10');await personal.locator('[name=focus]').check();assert.equal(await personal.getByRole('button',{name:'Complete',exact:true}).isEnabled(),true);
 await page.screenshot({path:`output/personal-main-shell/quest-sheet-${width}-${height}.png`});await personal.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.equal(await frame().evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 results.push({width,height,habitChecks:13,habitDetailTabs:true,heatmaps:true,questActions:true,sheetFooterVisible:true,cancelWrites:0});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
