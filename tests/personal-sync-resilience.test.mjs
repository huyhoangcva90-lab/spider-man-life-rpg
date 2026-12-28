import test from 'node:test';import assert from 'node:assert/strict';
import {SpiderPersonalStore,PERSONAL_CACHE_KEY} from '../life-reset/js/spider-personal-store.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {DAILY_DATABASE_ID} from '../js/integrations/notion/NotionHabitHistory.mjs';
import {vietnamDay} from '../life-reset/js/personal-progress.mjs';
const id='a'.repeat(32),response=rows=>Response.json({ok:true,data:{results:rows,has_more:false}});
const habit=()=>({id,properties:{Name:{type:'title',title:[{plain_text:'Habit'}]}}});
test('overlapping refresh calls share the same Notion read instead of starting duplicate queries',async()=>{
 let release,calls=0;const gate=new Promise(r=>release=r);
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{}},sessionReader:async()=>{calls++;await gate;return {connected:true};},fetcher:async()=>response([])});
 const first=store.refresh(),second=store.refresh();release();await Promise.all([first,second]);assert.equal(calls,1);
});
test('a mutation during an old read queues a fresh read after it, without restoring stale values',async()=>{
 let release,started,reads=0;const gate=new Promise(r=>release=r),began=new Promise(r=>started=r);
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{}},sessionReader:async()=>({connected:true}),fetcher:async url=>{if(url.includes(DB.habits)){reads++;if(reads===1){started();await gate;}return response([habit()]);}return response([]);}});
 const old=store.refresh();await began;store.revision++;const fresh=store.refresh();release();await Promise.all([old,fresh]);assert.equal(reads,2);assert.equal(store.data.habits.length,1);assert.ok(store.writable.has('habits'));
});
test('a full cache does not turn a confirmed live read into an offline failure',async()=>{
 const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{throw new Error('QuotaExceededError');}},sessionReader:async()=>({connected:true}),fetcher:async url=>response(url.includes(DB.habits)?[habit()]:[])});
 await store.refresh();assert.equal(store.connected,true);assert.equal(store.data.habits.length,1);assert.ok(store.writable.has('habits'));assert.match(store.status,/^Notion updated/);assert.match(store.status,/Chưa lưu được bản ngoại tuyến/);
});
test('malformed cached collection types do not crash the personal views',()=>{
 const store=new SpiderPersonalStore({storage:{getItem:key=>key===PERSONAL_CACHE_KEY?JSON.stringify({habits:'wrong',tasks:{},activeQuests:null,habitPlans:[null],quests:4}):null,setItem:()=>{}}});
 for(const key of ['habits','tasks','activeQuests','habitPlans','quests'])assert.deepEqual(store.data[key],[]);assert.deepEqual(store.quests(),[]);
});
test('a confirmed Habit save remains successful when only the read cache is full',async()=>{
 const map=new Map(),saved=[];let checked=false,writes=0;
 const storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>{if(k===PERSONAL_CACHE_KEY)throw Error('QuotaExceededError');map.set(k,v);}};
 const store=new SpiderPersonalStore({storage,sessionReader:async()=>({connected:true}),onSaved:v=>saved.push(v),fetcher:async(url,options={})=>{
  if(url==='/api/habit-check'){writes++;checked=JSON.parse(options.body).checked;return Response.json({ok:true,data:{editedAt:'confirmed'}});}
  if(url.includes(DB.habits))return response([habit()]);
  if(url.includes(DAILY_DATABASE_ID)&&checked)return response([{properties:{Date:{date:{start:vietnamDay()}},Habits:{relation:[{id}]}}}]);
  return response([]);
 }});
 await store.refresh();assert.equal(await store.setHabit(store.data.habits[0],true),true);assert.equal(writes,1);assert.equal(saved.length,1);assert.equal(store.checked(store.data.habits[0]),true);assert.equal(store.pending().length,0);
});
test('when the durable Habit action cannot be stored, no write is sent to Notion',async()=>{
 let writes=0;const store=new SpiderPersonalStore({storage:{getItem:()=>null,setItem:()=>{throw Error('Denied');}},sessionReader:async()=>({connected:true}),fetcher:async url=>{if(url==='/api/habit-check')writes++;return response(url.includes(DB.habits)?[habit()]:[]);}});
 await store.refresh();assert.equal(await store.setHabit(store.data.habits[0],true),false);assert.equal(writes,0);assert.match(store.status,/Chưa gửi thay đổi tới Notion/);
});
