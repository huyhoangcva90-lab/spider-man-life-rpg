import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200',day='2026-12-19',results=[];
await fs.mkdir('output/time-activity-feedback',{recursive:true});
try{for(const width of [330,390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},timezoneId:'Asia/Ho_Chi_Minh',hasTouch:width<500});
 await context.addInitScript(()=>{window.audioTrace=[];window.audioCreated=0;const Audio=window.AudioContext;window.AudioContext=class extends Audio{constructor(...args){super(...args);audioCreated++;}createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source);source.start=(...args)=>{audioTrace.push({duration:Math.round(source.buffer.duration*1000),peak:Math.max(...source.buffer.getChannelData(0)),at:Date.now()});return start(...args);};return source;}};});
 const page=await context.newPage(),errors=[],writes=[];
 page.on('pageerror',e=>errors.push(e.message));await page.clock.install({time:new Date(day+'T09:59:00+07:00')});
 await page.route('**/api/**',r=>{const u=new URL(r.request().url()),send=body=>r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
 if(r.request().method()!=='GET'&&!u.searchParams.get('path')?.endsWith('/query'))writes.push(u.pathname);
 if(u.pathname==='/api/google/status')return send({connected:true});
 if(u.pathname==='/api/google/calendars')return send({items:[{id:'c',summary:'Daily'}]});
 if(u.pathname==='/api/google/events')return send({calendars:[{calendar:{id:'c'},items:[['past','Read','08:00','09:00'],['a','Study','09:00','10:00'],['b','Piano','10:00','10:01'],['c','Run','10:05','10:06']].map(([id,summary,a,b])=>({id,summary,start:{dateTime:day+'T'+a+':00+07:00'},end:{dateTime:day+'T'+b+':00+07:00'}}))}]});
 if(u.pathname==='/api/routine')return send({routines:[]});return send({ok:true,data:{results:[],has_more:false}});
 });
 await page.goto(base+'/life-reset/time/index.html?appearance=tva');await page.locator('.mm-ready[data-status=ready]').waitFor();
 const geometry=()=>page.locator('.sg-clock-wrap').evaluate(el=>{const b=el.getBoundingClientRect(),p=el.closest('.sg-dial-pane').getBoundingClientRect();return [b.x-p.x,b.y-p.y,b.width,b.height];});const before=await geometry();
 assert.equal(await page.evaluate(()=>audioCreated),0);assert.match(await page.locator('.tva-operator-copy p').innerText(),/Active · Study/);
 const options=async()=>{await page.getByRole('button',{name:'More options'}).click();await page.getByRole('button',{name:'TVA appearance & sound',exact:true}).click();};
 await options();await page.locator('[name=tvaSound]').check();await page.getByRole('button',{name:'Save',exact:true}).click();
 async function open(name,phase,motion,cue){
   await page.waitForTimeout(90);const count=await page.evaluate(()=>audioTrace.length);
   await page.locator('.sg-event .event-copy').filter({has:page.locator('strong',{hasText:name})}).click();
   await page.waitForFunction(({count,cue})=>audioTrace.length===count+1&&audioTrace.at(-1).duration===cue,{count,cue});
   assert.equal(await page.locator('[data-companion-detail]').getAttribute('data-phase'),phase);assert.equal(await page.locator('.mm-companion').getAttribute('data-motion'),motion);assert.equal(await page.locator('.mm-companion').count(),1);
 }
 async function close(){await page.waitForTimeout(90);await page.getByRole('button',{name:'Close details sự kiện'}).click();await page.locator('.tva-operator .mm-companion').waitFor();}
 await open('Read','ended','review',140);await close();
 await open('Study','active','running',360);await close();
 await open('Piano','upcoming','waiting',280);
 await page.clock.pauseAt(new Date(day+'T09:59:58+07:00'));const n=await page.evaluate(()=>audioTrace.length);
 await page.clock.runFor(2050);
 assert.equal(await page.locator('[data-companion-detail]').getAttribute('data-phase'),'active');assert.equal(await page.locator('.mm-companion').getAttribute('data-motion'),'running');
 assert.deepEqual(await page.evaluate(n=>audioTrace.slice(n).map(x=>x.duration),n),[360],'One synchronized start cue while detail is open');
 await close();const afterClose=await page.evaluate(()=>audioTrace.length);await page.clock.runFor(61000);
 assert.deepEqual(await page.evaluate(n=>audioTrace.slice(n).map(x=>x.duration),afterClose),[140],'One end cue, no duplicate timer sounds');
 assert.match(await page.locator('.tva-operator-copy p').innerText(),/Next · Run/);
 await page.clock.pauseAt(new Date(day+'T10:04:58+07:00'));const beforeRun=await page.evaluate(()=>audioTrace.length);await page.clock.runFor(2050);
 assert.match(await page.locator('.tva-operator-copy p').innerText(),/Active · Run/);assert.equal(await page.locator('.mm-companion').getAttribute('data-motion'),'running');
 assert.deepEqual(await page.evaluate(n=>audioTrace.slice(n).map(x=>x.duration),beforeRun),[360]);
 assert.deepEqual(await geometry(),before,'Clock coordinates must not change');
 await page.screenshot({path:`output/time-activity-feedback/time-${width}.png`});
 // Mute is also honored by automatic boundary feedback.
 await options();await page.locator('[name=tvaSound]').uncheck();await page.getByRole('button',{name:'Save',exact:true}).click();const muted=await page.evaluate(()=>audioTrace.length);
 await page.clock.runFor(61000);assert.equal(await page.evaluate(()=>audioTrace.length),muted);
 assert.equal(await page.locator('.hour-label').count(),24);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.equal(await page.evaluate(()=>audioTrace.every(x=>x.peak>0)),true);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 results.push({width,phases:3,detailBoundary:true,automaticStartEnd:true,mute:true,geometryUnchanged:true,writes:0});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
