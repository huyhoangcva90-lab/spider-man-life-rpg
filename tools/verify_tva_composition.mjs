import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200',day='2026-12-13',results=[];
await fs.mkdir('output/tva-composition',{recursive:true});
try{for(const width of [330,390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},timezoneId:'Asia/Ho_Chi_Minh'});
 await context.addInitScript(()=>{window.played=[];window.createdAudio=0;const Audio=window.AudioContext;window.AudioContext=class extends Audio{constructor(...args){super(...args);createdAudio++;}createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source);source.start=(...args)=>{played.push(Math.round(source.buffer.duration*1000));return start(...args);};return source;}};});
 const page=await context.newPage(),errors=[],writes=[];let fail=false;
 page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(day+'T09:15:00+07:00'));
 await page.route('**/api/**',async r=>{
  const u=new URL(r.request().url()),send=body=>r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
  if(r.request().method()!=='GET'&&!u.searchParams.get('path')?.endsWith('/query'))writes.push(u.pathname);
  if(u.pathname==='/api/google/status')return send({connected:true});
  if(u.pathname==='/api/google/calendars')return send({items:[{id:'c',summary:'Daily'}]});
  if(u.pathname==='/api/google/events'){await new Promise(resolve=>setTimeout(resolve,180));if(fail)return r.fulfill({status:503,body:'{}'});return send({calendars:[{calendar:{id:'c'},items:[{id:'study',summary:'Study English',start:{dateTime:day+'T09:00:00+07:00'},end:{dateTime:day+'T10:00:00+07:00'}}]}]});}
  if(u.pathname==='/api/routine')return send({routines:[{id:'r',name:'Morning',time:'06:00–08:00'}]});
  return send({ok:true,data:{results:[{id:'d',properties:{Date:{date:{start:day}},'start (raw)':{date:{start:'2026-12-12T23:00:00+07:00'}},'end (raw)':{date:{start:day+'T07:00:00+07:00'}}}}],has_more:false}});
 });
 const boxes=()=>page.evaluate(()=>Object.fromEntries(['.sg-clock-wrap','.sg-dial-pane','.sg-agenda-pane','.sg-date-bar','.sg-date-center input','.sg-date-center small'].map(q=>{const b=document.querySelector(q).getBoundingClientRect();return [q,[b.x,b.y,b.width,b.height]];})));
 await page.goto(base+'/life-reset/time/index.html?appearance=classic');await page.locator('.mm-ready[data-status=ready]').waitFor();const original=await boxes();
 await page.goto(base+'/life-reset/time/index.html?appearance=tva');await page.locator('.mm-ready[data-status=ready]').waitFor();const combined=await boxes();let delta=0;
 for(const q of Object.keys(original))for(let i=0;i<4;i++)delta=Math.max(delta,Math.abs(original[q][i]-combined[q][i]));
 assert.ok(delta>1,'TVA device housing must have its own composition');assert.equal(await page.locator('.hour-label').count(),24);assert.equal(await page.evaluate(()=>createdAudio),0);
 assert.equal(await page.locator('.mm-companion').count(),1);
 assert.ok(await page.locator('.tva-operator .mm-companion').evaluate(el=>el.getBoundingClientRect().width)>=74,'Prominent operator portrait');
 assert.ok(await page.locator('.sg-clock-wrap').evaluate(el=>Math.abs(el.clientWidth-el.clientHeight))<=1,'Preserve circular dial');
 await page.getByRole('button',{name:'More options'}).click();await page.getByRole('button',{name:'TVA appearance & sound',exact:true}).click();await page.locator('[name=tvaSound]').check();await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.getByRole('button',{name:'Say hello to Miss Minutes'}).click();await page.waitForFunction(()=>played.includes(90));assert.equal(await page.locator('.mm-companion').getAttribute('data-motion'),'waving');
 await page.locator('.sector[aria-label*="Study English"]').hover();assert.match(await page.locator('#preview-label').innerText(),/09:00–10:00 · Study English/);assert.equal(await page.locator('#sg-dial-tooltip').count(),0);await page.locator('.sector[aria-label*="Study English"]').click();await page.locator('#sg-event-detail[open]').waitFor();assert.equal(await page.locator('.mm-companion').getAttribute('data-motion'),'running');await page.waitForFunction(()=>played.includes(360));await page.waitForTimeout(90);await page.getByRole('button',{name:'Close details sự kiện'}).click();await page.waitForFunction(()=>document.querySelector('.mm-companion').dataset.motion==='review');
 await page.screenshot({path:`output/tva-composition/time-${width}.png`});
 const operator=page.locator('.tva-operator .mm-companion');assert.equal(await operator.count(),1);
 await page.locator('.sector[aria-label*="Study English"]').click();
 assert.equal(await page.locator('#sg-event-detail .mm-companion').count(),1);
 assert.equal(await page.locator('.mm-companion').count(),1,'Reuse the same portrait inside details');
 await page.getByRole('button',{name:'Close details sự kiện'}).click();
 await operator.waitFor();
 assert.equal(await operator.count(),1,'Restore operator after details close');
 await page.getByRole('button',{name:'My calendars'}).click();await page.locator('[data-action=source-refresh]').click();await page.waitForFunction(()=>played.includes(360));
 fail=true;await page.locator('[data-action=source-refresh]').click();await page.waitForFunction(()=>played.includes(400));
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);results.push({width,geometryDelta:delta,greeting:true,eventReaction:true,refreshConfirm:true,refreshWarning:true,writes:0});await context.close();
}console.log(JSON.stringify({passed:true,results}));}finally{await browser.close();}
