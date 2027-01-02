import test from 'node:test';
import assert from 'node:assert/strict';
import {SpiderPersonalStore} from '../life-reset/js/spider-personal-store.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
test('Habits appear before a slow unrelated calendar; canonical Quest retains its real fields',async()=>{
 let release,seenHabit;const slow=new Promise(r=>release=r),visible=new Promise(r=>seenHabit=r);
 const response=results=>Response.json({ok:true,data:{results,has_more:false}});
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{}},sessionReader:async()=>({connected:true}),onChange:s=>{if(s.data.habits.length)seenHabit();},fetcher:async(url)=>{
  const path=new URL(url,'https://local').searchParams.get('path');
  if(path.includes(DB.masterCalendar))await slow;
  if(path.includes(DB.habits))return response([{id:'a'.repeat(32),properties:{Name:{title:[{plain_text:'Habit thật'}]},Streak:{type:'formula',formula:{number:5}}}}]);
  if(path.includes(DB.quests))return response([{id:'q',properties:{Quest:{title:[{plain_text:'Quest thật'}]},Status:{select:{name:'Active'}},'Reward XP':{number:25},'Quest Brief':{rich_text:[{plain_text:'Nội dung thật'}]}}}]);
  return response([]);
 }});
 const pending=store.refresh();await visible;assert.equal(store.loading,true);assert.equal(store.data.habits[0].streak,5);release();await pending;
 assert.equal(store.data.quests[0].status,'Active');assert.equal(store.data.quests[0].xp,25);assert.equal(store.data.quests[0].description,'Nội dung thật');
 assert.ok(store.readable.has('habitPlans'));assert.ok(store.readable.has('habitHistory'));assert.ok(store.readable.has('masterCalendar'));
 assert.equal(store.writable.has('habitPlans'),false);
});

test('read availability distinguishes failed Planner and Daily reads without promoting cached values',async()=>{
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{}},sessionReader:async()=>({connected:true}),fetcher:async url=>{
  const path=new URL(url,'https://local').searchParams.get('path');
  if(path.includes('272d787636c681228446e717b8137af1')||path.includes('272d787636c681c8b8adc9d6fdada0b7'))return Response.json({ok:false},{status:403});
  return Response.json({ok:true,data:{results:path.includes(DB.habits)?[{id:'a'.repeat(32),properties:{}}]:[],has_more:false}});
 }});
 await store.refresh();
 assert.ok(store.readable.has('habits'));assert.ok(store.readable.has('quests'));
 assert.equal(store.readable.has('habitHistory'),false);assert.equal(store.readable.has('habitPlans'),false);
 store.sessionReader=async()=>({connected:false});await store.refresh();
 assert.equal(store.readable.size,0);
});
