import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNotionPage, NOTION_GAME_DATABASES as DB } from '../js/integrations/notion/NotionRecords.mjs';
import { SpiderPersonalStore } from '../life-reset/js/spider-personal-store.mjs';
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
