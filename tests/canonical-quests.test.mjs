import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNotionPage, NOTION_GAME_DATABASES as DB } from '../js/integrations/notion/NotionRecords.mjs';
import { SpiderPersonalStore } from '../life-reset/js/spider-personal-store.mjs';
import {questEvidence} from '../life-reset/personal/quest-evidence.mjs';

test('Quest string formulas preserve completion and unconfigured rewards without inventing a claim',()=>{
 const q=normalizeNotionPage({properties:{Status:{select:{name:'Active'}},Done:{formula:{string:'Done'}},'Reward State':{formula:{string:'Not configured'}},'Focus Target':{number:10},'Focus Done':{formula:{string:'Not Done'}},'Game Logs':{type:'relation',relation:[{id:'a'.repeat(32)}]}}},'quests');
 assert.equal(q.done,true);assert.equal(q.objectiveChecks.focus,false);assert.equal(q.rewardState,'Not configured');
 const html=questEvidence({q,esc:String,icon:()=>''});assert.match(html,/Chưa đạt/);assert.match(html,/Thưởng chưa được cấu hình/);assert.match(html,/notion.so\/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/);assert.doesNotMatch(html,/data-claim|Đã nhận thưởng/);
 assert.equal(normalizeNotionPage({properties:{Done:{formula:{string:'Not configured'}}}},'quests').completionVerified,null);
});

test('Accept rejects a Quest already completed by a string formula and does not write',async()=>{
 const id='a'.repeat(32),writes=[];const store=new SpiderPersonalStore({fetcher:async(url,options={})=>{if(options.method==='PATCH')writes.push(options);return Response.json({ok:true,data:{id,parent:{database_id:DB.quests},properties:{Status:{select:{name:'Available'}},Done:{formula:{string:'Done'}}}}});},storage:{getItem:()=>null,setItem:()=>{}}});
 store.data.quests=[{id,status:'Available'}];store.writable.add('quests');assert.equal(await store.acceptQuest(id),false);assert.deepEqual(writes,[]);
});
test('RPG Quest reads schema-backed Type, Status, Done formula and rewards',()=>{
 const q=normalizeNotionPage({id:'q',properties:{Quest:{type:'title',title:[{plain_text:'Quest từ agent'}]},Type:{select:{name:'NPC'}},Status:{select:{name:'Active'}},Done:{formula:{boolean:false}},'Reward XP':{number:12},'Quest Brief':{rich_text:[{plain_text:'Làm việc đã giao'}]}}},'quests');
 assert.equal(q.title,'Quest từ agent');assert.equal(q.type,'NPC');assert.equal(q.status,'Active');assert.equal(q.done,false);assert.equal(q.xp,12);
});
test('Accept only writes Active to a verified Available Quest, never completion or reward',async()=>{
 const id='a'.repeat(32),writes=[];let state='Available';
 const fetcher=async(url,options={})=>{
  if(options.method==='PATCH'){writes.push(JSON.parse(options.body));state='Active';}
  return Response.json({ok:true,data:{id,parent:{database_id:DB.quests},properties:{Status:{select:{name:state}}}}});
 };
 const store=new SpiderPersonalStore({fetcher,storage:{getItem:()=>null,setItem:()=>{}}});
 store.data.quests=[{id,status:'Available'}];store.writable.add('quests');store.refresh=async()=>{};
 assert.equal(await store.acceptQuest(id),true);assert.deepEqual(writes,[{properties:{Status:{select:{name:'Active'}}}}]);
 assert.equal(await store.setQuest({id,kind:'quests'},true),false);assert.equal(writes.length,1);
});
