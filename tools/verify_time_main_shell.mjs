import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200',day='2026-12-19',results=[];
await fs.mkdir('output/time-main-shell',{recursive:true});
try{for(const [width,height] of [[330,700],[390,844],[320,568],[844,390]]){
 const context=await browser.newContext({viewport:{width,height},timezoneId:'Asia/Ho_Chi_Minh',hasTouch:true,isMobile:true});
 await context.addInitScript(()=>{window.audioTrace=[];window.audioCreated=0;window.audioStopped=0;const Audio=window.AudioContext;window.AudioContext=class extends Audio{constructor(...args){super(...args);audioCreated++;}createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source),stop=source.stop.bind(source);source.start=(...args)=>{audioTrace.push(Math.round(source.buffer.duration*1000));return start(...args);};source.stop=(...args)=>{audioStopped++;return stop(...args);};return source;}};});
 const page=await context.newPage(),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(15000);
 await page.clock.install({time:new Date(day+'T09:59:00+07:00')});
 await page.route('**/api/**',r=>{const u=new URL(r.request().url()),send=body=>r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
  if(r.request().method()!=='GET'&&!u.searchParams.get('path')?.endsWith('/query')){writes.push(u.pathname);return r.fulfill({status:403,body:'{}'});}
  if(u.pathname==='/api/google/status')return send({connected:true});
  if(u.pathname==='/api/google/calendars')return send({items:[{id:'c',summary:'Daily'}]});
  if(u.pathname==='/api/google/events')return send({calendars:[{calendar:{id:'c'},items:[['a','Study — a long activity title to check narrow screens','09:00','10:00'],['b','Piano','10:00','10:01']].map(([id,summary,a,b])=>({id,summary,start:{dateTime:day+'T'+a+':00+07:00'},end:{dateTime:day+'T'+b+':00+07:00'}}))}]});
  if(u.pathname==='/api/routine')return send({routines:[]});
  return send({ok:true,data:{results:[],has_more:false},results:[],items:[],connected:false});
 });
 await page.goto(base+'/?spiderApp=timetable&game=FIELD&tab=SYSTEMS');
 const skip=page.getByRole('button',{name:'Bỏ qua',exact:true});if(await skip.isVisible())await skip.click();
 const frameHost=page.locator('iframe[data-field-app-frame]');await frameHost.waitFor();
 const time=page.frameLocator('iframe[data-field-app-frame]');await time.locator('.mm-ready[data-status=ready]').waitFor();
 const frame=page.frames().find(f=>f.url().includes('/life-reset/time/index.html'));
 assert.ok(frame);assert.equal(await frame.evaluate(()=>audioCreated),0);
 const measure=()=>frame.evaluate(()=>{const clock=document.querySelector('.sg-clock-wrap').getBoundingClientRect(),pane=document.querySelector('.sg-dial-pane').getBoundingClientRect();return {clock:[clock.width,clock.height,clock.x-pane.x,clock.y-pane.y],hours:document.querySelectorAll('.hour-label').length,overflow:document.documentElement.scrollWidth>innerWidth,sleepFits:document.querySelector('.sg-sleep-card').scrollHeight<=document.querySelector('.sg-sleep-card').clientHeight+2};});
 const before=await measure();assert.equal(before.hours,24);assert.equal(before.overflow,false);assert.equal(before.sleepFits,true);
 const controlsFit=await time.locator('.sg-dial-controls').evaluate(el=>{
  const dial=el.previousElementSibling.getBoundingClientRect(),row=el.getBoundingClientRect();
  return row.top>=dial.bottom&&[...el.querySelectorAll('button')].every(button=>{
   const rect=button.getBoundingClientRect();return rect.left>=row.left&&rect.right<=row.right;
  });
 });
 assert.ok(controlsFit,'Clock controls stay below the hour ring and inside the panel');
 const dateFits=await time.locator('.sg-date-bar').evaluate(el=>{const p=el.getBoundingClientRect();return [...el.querySelectorAll('button,input')].every(e=>{const r=e.getBoundingClientRect();return r.left>=p.left&&r.right<=p.right;});});assert.ok(dateFits,'Date field and both day arrows must fit the schedule screen');
 const nav=await page.locator('.game-primary-nav').evaluate(el=>{const p=el.getBoundingClientRect();return [...el.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {fits:r.left>=p.left-1&&r.right<=p.right+1,width:r.width,height:r.height};});});
 assert.equal(nav.length,5);assert.ok(nav.every(x=>x.fits&&x.width>=44&&x.height>=44),'Five usable navigation buttons fit inside their dock');
 const titleFits=await time.locator('.sg-toolbar h1').evaluate(el=>{const h=el.getBoundingClientRect(),brand=el.querySelector('.tva-brand strong').getBoundingClientRect(),next=el.nextElementSibling.getBoundingClientRect();return brand.right<=next.left&&brand.left>=h.left-1;});assert.ok(titleFits,'TVA title must not overlap calendar control');
 await page.screenshot({path:`output/time-main-shell/${width}-${height}.png`});
 await time.getByRole('button',{name:'My calendars',exact:true}).click();
 const secondaryFits=await time.locator('.sg-toolbar h1').evaluate(e=>{const h=e.getBoundingClientRect(),pet=e.querySelector('.mm-companion').getBoundingClientRect(),next=e.nextElementSibling;const buttons=[...e.parentElement.querySelectorAll(':scope>button')].filter(b=>b.getClientRects().length);return pet.right<=h.right+1&&e.scrollWidth<=e.clientWidth+1&&buttons.every(b=>b.getBoundingClientRect().width>=44);});
 assert.ok(secondaryFits,'Secondary title and Miss Minutes must fit between toolbar controls');
 await time.getByRole('button',{name:'Back',exact:true}).click();
 assert.ok((await measure()).clock.every((value,i)=>Math.abs(value-before.clock[i])<.1),'Secondary screens preserve the main clock');
 if(process.env.SPIDER_SHELL_HEADER_ONLY==='1'){assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);results.push({width,height,secondaryFits,clockUnchanged:true});await context.close();continue;}
 await time.getByRole('button',{name:'More options'}).click();await time.getByRole('button',{name:'TVA appearance & sound',exact:true}).click();
 await time.locator('[name=tvaSound]').check();await time.getByRole('button',{name:'Save',exact:true}).click();
 await time.getByRole('button',{name:'Say hello to Miss Minutes'}).click();assert.equal(await time.locator('.mm-companion').getAttribute('data-motion'),'waving');
 await frame.waitForFunction(()=>audioTrace.includes(90),null,{timeout:10000});await page.waitForTimeout(90);
 await time.locator('.sg-event .event-copy').filter({hasText:'Study'}).click();
 assert.equal(await time.locator('.mm-companion').getAttribute('data-motion'),'running');
 try{await frame.waitForFunction(()=>audioTrace.includes(360),null,{timeout:10000});}catch(e){console.log('Audio diagnostics',await frame.evaluate(()=>({trace:audioTrace,stopped:audioStopped,hidden:document.hidden,frameVisible:window.frameElement.getClientRects().length,blocked:!!window.frameElement.closest('[inert],[hidden]'),time:new Date().toISOString()})));throw e;}
 const dialogFits=await time.locator('#sg-event-detail').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;});assert.ok(dialogFits,'Activity dialog fits the actual iframe viewport');
 await time.getByRole('button',{name:'Close details sự kiện'}).click();await time.locator('.tva-operator .mm-companion').waitFor();
 await page.clock.pauseAt(new Date(day+'T09:59:58+07:00'));const count=await frame.evaluate(()=>audioTrace.length);await page.clock.runFor(2050);
 assert.equal(await time.locator('.mm-companion').getAttribute('data-motion'),'running');assert.deepEqual(await frame.evaluate(n=>audioTrace.slice(n),count),[360]);
 // Keep the same iframe alive but CSS-hide it through the actual outer navigation.
 await page.getByRole('button',{name:'CHIẾN ĐẤU',exact:true}).click();await frameHost.waitFor({state:'hidden'});
 const hiddenCount=await frame.evaluate(()=>audioTrace.length);await page.clock.runFor(61000);assert.equal(await frame.evaluate(()=>audioTrace.length),hiddenCount,'No Time SFX while another destination is active');
 await page.getByRole('button',{name:'Mở Time',exact:true}).click();await frameHost.waitFor();
 await time.locator('.mm-ready').waitFor();assert.equal(await time.locator('.mm-companion').count(),1);
 assert.ok((await measure()).clock.every((value,i)=>Math.abs(value-before.clock[i])<.1),'Preserve clock layout after leaving and returning');
 await time.getByRole('button',{name:'More options'}).click();await time.getByRole('button',{name:'TVA appearance & sound',exact:true}).click();await time.locator('[name=tvaSound]').uncheck();await time.getByRole('button',{name:'Save',exact:true}).click();
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);results.push({width,height,frameViewport:await frame.evaluate(()=>[innerWidth,innerHeight]),dockFits:true,dialogFits,clockUnchanged:true,boundaryCue:true,hiddenAudioSilent:true});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
