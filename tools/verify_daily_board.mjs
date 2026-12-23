import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200',day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
const title=s=>({type:'title',title:[{plain_text:s}]}),text=s=>({type:'rich_text',rich_text:[{plain_text:s}]}),select=name=>({type:'select',select:{name}}),relation=id=>({type:'relation',relation:[{id}]});
const names=['Chăm da','Chọn trang phục','Ngủ sớm','Rà soát kinh tế','Tập thẳng lưng & gym','Yoga'];
const habits=names.map((name,i)=>({id:(i+10).toString(16).repeat(32),properties:{Name:title(name),Description:text(i===2?'Ngủ sớm trước 10h30':'' )}}));
const quests=names.map((name,i)=>({id:String(i+1).repeat(32),parent:{database_id:DB.quests},properties:{Quest:title(name+' — nhiệm vụ của Peter'),Type:select('Daily'),Status:select(i===5?'Complete':'Active'),Habits:relation(habits[i].id),'Habit Done':i===4?{type:'formula',formula:{string:'Not configured'}}:{type:'formula',formula:{boolean:i===5}},'Reward State':{type:'formula',formula:{string:i===5?'Claimed':'Unclaimed'}},Date:{type:'date',date:{start:day}},'Completed At':{type:'date',date:i===5?{start:day+'T09:00:00+07:00'}:null},'Repeat Frequency':{number:i===2?6:3},'Repeat Unit':select('Week'),'Quest Brief':text(`Mục tiêu: ${name}. Nguồn Habit: ${habits[i].id}. [HERMES_DAILY_V1:${day}:${habits[i].id}]`)}}));
quests.push(...[
 ['7','Main','Điều tra sự cố ở Queens — nhiệm vụ chính có tên dài'],
 ['8','NPC','Giúp người dân ở FEAST']
].map(([id,type,name])=>({id:id.repeat(32),parent:{database_id:DB.quests},properties:{
 Quest:title(name),Type:select(type),Status:select('Active')
}})));
const results=[];await fs.mkdir('output/daily-board',{recursive:true});
try{for(const [width,height]of [[1280,900],[390,844],[330,700],[320,568]]){
 const context=await browser.newContext({viewport:{width,height},timezoneId:'Asia/Ho_Chi_Minh'}),page=await context.newPage(),writes=[],errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.route('**/api/**',r=>{const req=r.request(),url=new URL(req.url()),path=url.searchParams.get('path')||'',send=p=>r.fulfill({contentType:'application/json',body:JSON.stringify(p)});
  if(req.method()!=='GET'&&!path.endsWith('/query')){writes.push(url.pathname);return r.fulfill({status:403,body:'{}'});}
  if(url.pathname==='/api/notion-session')return send({ok:true,connected:true,configured:true});
  if(url.pathname==='/api/quest')return send({ok:true,checks:[{key:'habit',verified:false}],habitAttestationAllowed:true,habitId:habits[0].id});
  if(url.pathname==='/api/notion')return send({ok:true,data:{results:path.includes(DB.quests)?quests:path.includes(DB.habits)?habits:[],has_more:false}});
  return send({ok:true,connected:false,data:{results:[],has_more:false},items:[]});
 });
 await page.goto(base+'/?intro=0');await page.getByRole('button',{name:'NHIỆM VỤ',exact:true}).click();const f=page.frameLocator('.habit-app-frame');await f.locator('.daily-objective-row').nth(5).waitFor();
 const daily=f.locator('.daily-objectives-board');
 assert.equal(await daily.count(),1);assert.equal(await daily.locator('img').count(),0);assert.equal(await f.getByRole('button',{name:'Samples'}).isVisible(),false);assert.equal(await daily.locator('[data-quest-id]').count(),6);assert.equal(await f.locator('.daily-board-heading').count(),1);
 assert.equal(await f.locator('.daily-board-summary').innerText(),'1/6 Done');assert.equal(await daily.locator('.daily-objective-row').last().getAttribute('data-quest-id'),quests[5].id);
 assert.match(await f.locator('[data-quest-track="main"]').innerText(),/Main Quest[\s\S]*Điều tra/);
 assert.match(await f.locator('[data-quest-track="side"]').innerText(),/Side Quest[\s\S]*FEAST/);
 assert.equal(await f.locator('.quest-tracks img').count(),0);
 assert.match(await f.locator('.daily-objective-list').innerText(),/Ngủ sớm trước 10h30/);assert.match(await f.locator('.daily-objective-list').innerText(),/Pending/);assert.doesNotMatch(await f.locator('.daily-objective-list').innerText(),/1 habit|HERMES|Nguồn Habit/);
 for(const b of await f.locator('[data-quest-complete]').all()){
  await b.scrollIntoViewIfNeeded();assert.ok(await b.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.x>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(hit);}));
 }
 await page.screenshot({path:`output/daily-board/main-${width}.png`});
 await f.getByRole('button',{name:'Ngủ sớm trước 10h30',exact:true}).click();await f.locator('.quest-attestation').waitFor();
 assert.match(await f.locator('#detail .daily-goal-label').innerText(),/Ngủ sớm trước 10h30/);assert.doesNotMatch(await f.locator('#detail').innerText(),/HERMES_DAILY_V1|Nguồn Habit:/);
 await f.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await f.locator('#detail[open]').count(),0,'Cancel closes inline Daily details');
 const frame=page.frames().find(f=>f.url().includes('/life-reset/personal/index.html'));assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 results.push({width,height,singlePanel:true,goals:6,mainAndSide:true,realLabels:true,doneRetained:true,cancelWrites:0});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
