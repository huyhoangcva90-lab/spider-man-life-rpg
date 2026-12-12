import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4190',a='a'.repeat(32),b='b'.repeat(32),c='c'.repeat(32),d='d'.repeat(32),receipt='e'.repeat(32),results=[];
await fs.mkdir('output/live-battle-bridge',{recursive:true});
try{for(const width of [1280,390,330]){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[],commands=[];let hp=77,turn=3,mayResolve=false,submitted=false,actionId=null;
 const log=()=>({id:receipt,'Resolution Status':mayResolve?'Applied':'Draft','V4 Mode':'Live','Direct Damage':8,Outcome:'Hit',combat:{hits:[{targetId:b,outcome:'Hit',damage:8}],counters:[{attackerId:d,targetId:'hero',outcome:'Dodge',damage:0}]},'Combat Skill':[a],'👹 Bosses & Minion':[b]});
 const data=()=>({metadata:{syncedAt:new Date().toISOString()},profile:{id:'hero',Hero:'Spider',HP:120,'Max HP':200,Energy:5,'Max Energy':10,'Battle Status':'Ongoing','V4 Engine Enabled':true,'V4 Writer Owner':'spider-v4.1','Battle Point':5,Focus:100,'Battle ID':'battle','Combat Turn':turn,'Skill Slot 1':[a,c],'👹 Bosses & Minion':[b,d]},skills:[{id:a,Skill:'Web Pull thật','Skill Type':'Active','Animation Key':'native-pull'},{id:c,Skill:'Punch thật','Skill Type':'Basic','Animation Key':'native-attack1'}],enemies:[{id:b,Boss:'Quái trong Notion','Current HP':hp,'Max HP':100,'Idle Pose':'/assets/sprites/minions/Street_Thug.png'},{id:d,Boss:'Quái thứ hai','Current HP':55,'Max HP':90,'Idle Pose':'/assets/sprites/minions/Street_Thug.png'}],missions:[],maps:[],suits:[],badges:[],logs:submitted?[log()]:[]});
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 await context.route('**/api/**',r=>{const req=r.request(),url=new URL(req.url()),send=value=>r.fulfill({contentType:'application/json',body:JSON.stringify(value)});
  if(url.pathname==='/api/notion-session')return send({ok:true,connected:true,configured:true});
  if(url.pathname==='/api/game-state')return send({ok:true,data:data()});
  if(url.pathname==='/api/battle'){
   if(req.method()==='POST'){const input=JSON.parse(req.postData());if(input.action==='prepare')return send({ok:true,created:[]});commands.push(input);assert.equal(input.skillId,a);assert.equal(input.targetId,b);assert.equal(input.turn,3);assert.equal(input.battleId,'battle');assert.equal('damage' in input,false);submitted=true;actionId=input.actionId;return send({ok:true,operation:{actionId,status:'Queued'}});}
   if(url.searchParams.has('operation')){if(mayResolve){hp=69;turn=4;}return send({ok:true,operation:{actionId,status:mayResolve?'Applied':'Processing'},log:log()});}
   return send({ok:true,data:data(),writerEnabled:true});
  }
  return send({ok:false});
 });
 page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/?intro=0',{waitUntil:'domcontentloaded'});const battle=page.frameLocator('.battle-lab-home__frame');await battle.locator('body[data-live-notion=ready]').waitFor().catch(async error=>{await page.screenshot({path:'output/live-battle-bridge/debug.png'});console.log(JSON.stringify({errors,frames:await Promise.all(page.frames().map(async frame=>({url:frame.url(),body:(await frame.locator('body').innerText().catch(()=>'' )).slice(0,1000)})))}));throw error;});assert.equal(await battle.locator('#native-actions>button').count(),2);assert.equal(await page.locator('.notion-home-preview').count(),0);assert.equal(await page.locator('.today-home:visible').count(),0);assert.equal(await battle.locator('#hero-hp').innerText(),'120 / 200');assert.match(await battle.locator('#foe-plates').innerText(),/77 \/ 100/);
 await battle.getByRole('button',{name:/Web Pull thật/}).click();await page.waitForFunction(()=>true);await battle.getByText(/Đang xử lý lượt V4/).waitFor().catch(async e=>{console.log(JSON.stringify(await battle.locator('#battle-message').evaluate(el=>{const a=[];for(let p=el;p;p=p.parentElement)a.push({tag:p.tagName,id:p.id,display:getComputedStyle(p).display,visibility:getComputedStyle(p).visibility,rect:p.getBoundingClientRect().toJSON()});return a})));await page.screenshot({path:'output/live-battle-bridge/hidden.png'});throw e});assert.equal(commands.length,1);assert.match(await battle.locator('#foe-plates').innerText(),/77 \/ 100/);mayResolve=true;await battle.getByText(/Notion đã xác nhận Hit/).waitFor();assert.match(await battle.locator('#foe-plates').innerText(),/69 \/ 100/);assert.equal(await battle.locator('#hero-hp').innerText(),'120 / 200');assert.equal(await battle.locator('#round').innerText(),'4');assert.equal(commands.length,1);
 await battle.locator('#native-impact [data-tone=enemy]').getByText('NÉ!', {exact:true}).or(battle.locator('#native-impact [data-tone=enemy]').filter({hasText:'NÉ!'})).waitFor({timeout:12000});
 assert.equal(await battle.getByRole('button',{name:'Đổi EN'}).count(),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(await battle.locator('body').evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:`output/live-battle-bridge/battle-${width}.png`});assert.deepEqual(errors,[]);results.push({width,labLayout:true,selectedSkillsOnly:2,commandToNotion:true,noLocalDamage:true,confirmedReadback:true,errors});await context.close();
}
const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();let linked=false,statusReads=0,oauthStarts=0;
await context.route('https://gambit-d9b.pages.dev/spider-link?**',r=>{const state=new URL(r.request().url()).searchParams.get('state');return r.fulfill({contentType:'text/html',body:`<script>parent.postMessage({type:'gambit:session-link',state:${JSON.stringify(state)},code:'${'a'.repeat(64)}'},${JSON.stringify(new URL(base).origin)})</script>`});});
await context.route('https://fonts.googleapis.com/**',r=>r.abort());
await context.route('**/api/**',r=>{const req=r.request(),url=new URL(req.url()),send=value=>r.fulfill({contentType:'application/json',body:JSON.stringify(value)});
 if(url.pathname==='/api/notion-session'&&req.method()==='POST'){linked=true;return send({ok:true});}
 if(url.pathname==='/api/google/status'){statusReads++;return linked?send({connected:true}):r.fulfill({status:401,contentType:'application/json',body:'{}'});}
 if(url.pathname==='/api/google/calendars')return send({items:[{id:'existing',summary:'Lịch đã có ở Gambit'}]});
 if(url.pathname==='/api/google/events'){const day=url.searchParams.get('date');return send({calendars:[{calendar:{id:'existing'},items:[{id:'event',summary:'Cuộc hẹn Google sẵn có',start:{date:day},end:{date:day}}]}]});}
 if(url.pathname==='/api/google/start')oauthStarts++;
 if(url.pathname==='/api/notion')return send({ok:true,data:{results:[],has_more:false}});return send({ok:true,connected:true});
});
await page.goto(base+'/life-reset/time/index.html',{waitUntil:'domcontentloaded'});await page.getByText('Cuộc hẹn Google sẵn có',{exact:true}).first().waitFor();assert.equal(linked,true);assert.equal(statusReads,2);assert.equal(oauthStarts,0);await page.screenshot({path:'output/live-battle-bridge/google-auto.png'});await context.close();console.log(JSON.stringify({passed:true,results,google:{existingSessionReused:true,oauthStarts}}));
}finally{await browser.close()}
