import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {selectedCalendarIds,calendarDays,readGoogleCalendar,googleCreateUrl} from '../life-reset/time/google-calendar.mjs';
import {SpiderPersonalStore} from '../life-reset/js/spider-personal-store.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {quest66View} from '../life-reset/personal/quest-66-view.mjs';
import {personalAppRoute} from '../js/ui/PersonalAppRoutes.mjs';
const calendars=[{id:'primary'},{id:'work'}];
test('legacy empty Google config is migrated; explicit all-off remains off',()=>{
 assert.deepEqual(selectedCalendarIds({calendarIds:[]},calendars),['primary','work']);
 assert.deepEqual(selectedCalendarIds({calendarIds:[],selectionVersion:2},calendars),[]);
 assert.deepEqual(selectedCalendarIds({calendarIds:['removed']},calendars),['primary','work']);
});
test('Google month covers every actual date, including leap day and Vietnam month boundaries',()=>{
 assert.equal(calendarDays('2028-02-10',true).length,29);assert.equal(calendarDays('2026-12-11',true).length,31);
 assert.deepEqual(calendarDays('2026-12-01'),['2026-11-30','2026-12-01','2026-12-02']);assert.throws(()=>calendarDays('2026-02-31'));
});
test('Time only requests Google, respects backend daily range, bounds concurrency and keeps actual IDs',async()=>{
 let active=0,max=0,days=[];
 const r=await readGoogleCalendar({day:'2026-02-11',month:true,config:{calendarIds:[]},statusReader:async()=>({connected:true}),fetcher:async url=>{
  assert.ok(url.startsWith('/api/google/'));if(url.includes('/calendars'))return Response.json({items:calendars});
  const u=new URL(url,'https://spider.test'),date=u.searchParams.get('date');days.push(date);max=Math.max(max,++active);await new Promise(setImmediate);active--;
  return Response.json({calendars:[{calendar:calendars[0],items:[{id:'real-'+date,summary:'Google actual',start:{date},end:{date},htmlLink:'https://calendar.google.com/real-event'}]}]});
 }});
 assert.equal(days.length,28);assert.equal(new Set(days).size,28);assert.ok(max<=4);assert.equal(r.events.length,28);assert.equal(r.events[0].source,'Google Calendar');assert.equal(r.failed,0);
});
test('Google partial failure is reported, never replaced by fabricated/local events',async()=>{
 const r=await readGoogleCalendar({day:'2026-12-11',statusReader:async()=>({connected:true}),fetcher:async url=>url.includes('/calendars')?Response.json({items:calendars}):Response.json({}, {status:502})});assert.equal(r.failed,3);assert.deepEqual(r.events,[]);
});
test('Time create action points to real Google editor at selected time',()=>{
 const url=new URL(googleCreateUrl('2026-12-11T09:00:00+07:00'));assert.equal(url.hostname,'calendar.google.com');assert.equal(url.searchParams.get('dates'),'20261211T020000Z/20261211T030000Z');
 const source=fs.readFileSync(new URL('../life-reset/time/sectograph.js',import.meta.url),'utf8');assert.doesNotMatch(source,/queryAllNotionPages|connectNotion|ROUTINE_DATABASE|mergeEvents\(s.events/);assert.match(source,/openCalendarTab\(googleCreateUrl\(start\)\)/);assert.match(source,/calendar\.location\.replace\(url\)/);
});
test('Quest reconnects existing session and reads Quest DB rather than displaying Habit as Quest',async()=>{
 let reads=0,links=0;
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem(){}},sessionReader:async()=>({connected:++reads>1}),linkSession:async()=>{links++;return true;},fetcher:async url=>{
  const path=new URL(url,'https://spider.test').searchParams.get('path')||'';
  return Response.json({ok:true,data:{has_more:false,results:path.includes(DB.quests)?[{id:'q',properties:{Quest:{type:'title',title:[{plain_text:'Quest thật'}]},Status:{select:{name:'Available'}}}}]:[]}});
 }});
 await store.refresh();assert.equal(links,1);assert.equal(store.connected,true);assert.equal(store.data.quests[0].title,'Quest thật');assert.equal(store.writable.has('quests'),true);
 for(const tab of ['APP','TODO','MAIN','SIDE','DAILY','UNKNOWN'])assert.equal(personalAppRoute('QUESTS',tab).view,'quests');
});
test('Quest displays connection/read errors with real recovery actions instead of claiming an empty DB',()=>{
 const html=quest66View({store:{data:{quests:[]},connected:false,loading:false,status:'Phiên đã hết hạn',busy:new Set(),writable:new Set()},state:{},esc:String,icon:()=>''});assert.match(html,/Phiên đã hết hạn/);assert.match(html,/data-connect/);assert.doesNotMatch(html,/habit-row|data-check=/);
});
test('a user click upgrades a pending silent Gambit bridge to a popup instead of reusing a blocked iframe',async()=>{
 const source=fs.readFileSync(new URL('../js/integrations/GambitSessionLink.mjs',import.meta.url),'utf8').replace('export function','function');
 const listeners=new Map(),popup={close(){}},opened=[];let removed=0;
 const context={crypto:globalThis.crypto,Event,URL,setTimeout:()=>1,clearTimeout(){},document:{createElement:()=>({contentWindow:{},remove(){removed++;}}),body:{appendChild(){}}},fetch:async()=>Response.json({ok:true})};
 context.window={addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener(){},dispatchEvent(){},open:url=>{opened.push(url);return popup;}};
 vm.createContext(context);vm.runInContext(source,context);
 const silent=context.linkGambitSession();assert.equal(opened.length,0);const interactive=context.linkGambitSession({interactive:true});assert.equal(silent,interactive);assert.equal(opened.length,1);assert.equal(removed,1);
 await listeners.get('message')({origin:'https://gambit-d9b.pages.dev',source:popup,data:{type:'gambit:session-link',state:new URL(opened[0]).searchParams.get('state'),code:'a'.repeat(64)}});
 assert.equal(await interactive,true);
});
