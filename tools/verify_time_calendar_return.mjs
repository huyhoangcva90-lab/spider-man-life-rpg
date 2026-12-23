import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {createPreviewServer} from './preview_server.mjs';

const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
const server=createPreviewServer().listen(0,'127.0.0.1');
await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const date='2026-12-23',qa='[QA] Calendar return';
let eventPresent=false,googleReads=0,notionReads=0;
const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh'});
try{
 await page.clock.setFixedTime(new Date(date+'T14:12:00+07:00'));
 await page.addInitScript(()=>{
  window.open=()=>({
   opener:window,
   get closed(){return document.body.dataset.calendarClosed==='true';},
   location:{replace(url){document.body.dataset.openedCalendar=url;}}
  });
 });
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),send=json=>route.fulfill({json});
  if(url.origin!==base)return route.abort();
  if(url.pathname==='/api/google/status')return send({connected:true});
  if(url.pathname==='/api/google/calendars')return send({items:[{id:'main',summary:'Main'}]});
  if(url.pathname==='/api/google/events'){
   if(url.searchParams.get('date')===date)googleReads++;
   const items=eventPresent&&url.searchParams.get('date')===date?[{
    id:'qa',summary:qa,start:{dateTime:date+'T14:15:00+07:00'},end:{dateTime:date+'T15:15:00+07:00'}
   }]:[];
   return send({calendars:[{calendar:{id:'main'},items}]});
  }
  if(url.pathname==='/api/routine')return send({routines:[]});
  if(url.pathname==='/api/notion'){notionReads++;return send({ok:true,data:{results:[],has_more:false}});}
  if(url.pathname.startsWith('/api/'))return send({ok:true,data:{results:[]}});
  return route.continue();
 });
 await page.goto(base+'/?game=FIELD&tab=SYSTEMS&spiderApp=timetable',{waitUntil:'domcontentloaded'});
 const frame=page.frameLocator('[data-field-app-frame]');
 await frame.locator('.sg-agenda-source').filter({hasText:'Google Calendar'}).waitFor();
 const initial={google:googleReads,notion:notionReads};
 await frame.getByRole('button',{name:'Thêm sự kiện',exact:true}).click();
 assert.match(await frame.locator('body').getAttribute('data-opened-calendar'),/20261223T071500Z/);
 const returnToTime=()=>page.evaluate(()=>{
  window.dispatchEvent(new Event('blur'));
  window.dispatchEvent(new Event('focus'));
  document.querySelector('[data-field-app-frame]').contentWindow.dispatchEvent(new Event('focus'));
 });
 eventPresent=true;
 await frame.locator('body').evaluate(body=>{body.dataset.calendarClosed='true';});
 const row=frame.locator('.sg-event').filter({hasText:qa});
 await row.waitFor();
 assert.match(await row.innerText(),/14:15 – 15:15/);
 eventPresent=false;
 await returnToTime();
 await row.waitFor({state:'hidden'});
 assert.equal(googleReads,initial.google+2,'Closing the popup and returning by focus both refresh once');
 assert.equal(notionReads,initial.notion,'Returning from Calendar does not refetch Daily');
 assert.match(await frame.locator('link[href*="tva.css"]').getAttribute('href'),/time-copper-13/);
 console.log(JSON.stringify({passed:true,viewport:[390,844],createdEventAppears:true,deletedEventDisappears:true,calendarRefreshes:2}));
}finally{
 await browser.close();
 server.close();
}
