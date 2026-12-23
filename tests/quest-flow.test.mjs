import test from 'node:test';
import assert from 'node:assert/strict';
import {questFlowBucket,compareQuestPriority,isQuestSample} from '../life-reset/personal/quest-flow.mjs';
import {normalizeNotionPage} from '../js/integrations/notion/NotionRecords.mjs';
import {quest66View} from '../life-reset/personal/quest-66-view.mjs';
const day='2026-12-21',active={status:'Active',title:'Read'};
test('Dated Daily assignments from yesterday do not duplicate today’s objectives',()=>{
 const yesterday={...active,type:'Daily',scheduledDate:'2026-12-20'};
 assert.equal(questFlowBucket(yesterday,day),'past-daily');
 assert.equal(questFlowBucket({...yesterday,scheduledDate:day},day),'today');
 assert.equal(questFlowBucket({...yesterday,done:true},day),'done');
 assert.equal(questFlowBucket({...yesterday,type:'Main'},day),'today');
});
test('Today only includes accepted work due, overdue, or without a date',()=>{
 for(const q of [active,{...active,dueDate:day},{...active,dueDate:'2026-12-20'},{...active,scheduledDate:day,dueDate:'2026-12-25'}])assert.equal(questFlowBucket(q,day),'today');
 assert.equal(questFlowBucket({...active,scheduledDate:'2026-12-22'},day),'upcoming');
 assert.equal(questFlowBucket({...active,dueDate:'2026-12-22'},day),'upcoming');
 assert.equal(questFlowBucket({...active,dueDate:'2026-12-21T18:00:00Z'},day),'upcoming');
 for(const [status,bucket]of [['Available','available'],['Complete','done'],['Locked','locked'],['Failed','review']])assert.equal(questFlowBucket({status},day),bucket);
});
test('Explicit samples stay separate, including completed and available samples',()=>{
 for(const status of ['Active','Available','Complete'])assert.equal(questFlowBucket({status,title:'[TEST] Patrol'},day),'samples');
 assert.equal(isQuestSample({description:'[SPIDER_QUEST_SAMPLE_V1:LAB]\nStudy'}),true);
 assert.equal(isQuestSample({title:'English test preparation'}),false);
});
test('Real Hermes assignments enter Today without being classified as samples',()=>{
 const q=normalizeNotionPage({id:'1'.repeat(32),properties:{Quest:{title:[{plain_text:'Đọc chương sách hôm nay'}]},Type:{select:{name:'Daily'}},Status:{select:{name:'Active'}},Date:{date:{start:day}},'Quest Brief':{rich_text:[{plain_text:`[HERMES_DAILY_V1:${day}:${'2'.repeat(32)}]\nComplete the real source objective.`}]}}},'quests');
 assert.equal(isQuestSample(q),false);assert.equal(questFlowBucket(q,day),'today');
 assert.equal(questFlowBucket({...q,scheduledDate:'2026-12-22'},day),'upcoming');
 assert.equal(questFlowBucket({...q,status:'Available'},day),'available');
 for(const marker of ['[TEST]','[QA]','[SAMPLE]','[DEMO]'])assert.equal(questFlowBucket({...q,title:marker+' Example'},day),'samples');
 assert.equal(questFlowBucket({...q,description:'[SPIDER_QUEST_SAMPLE_V1:LAB]\nExample'},day),'samples');
});
test('Overdue comes first and original Notion Date survives alongside Deadline',()=>{
 const rows=[{...active,id:'later',dueDate:day},{...active,id:'old',dueDate:'2026-12-20'}];
 assert.equal(rows.sort((a,b)=>compareQuestPriority(a,b,day))[0].id,'old');
 const q=normalizeNotionPage({properties:{Date:{date:{start:day}},Deadline:{date:{start:'2026-12-25'}}}},'quests');
 assert.equal(q.scheduledDate,day);assert.equal(q.dueDate,'2026-12-25');
});
test('Empty Today offers Available without rendering sample or unaccepted quest cards',()=>{
 const quests=[{id:'a',status:'Available',title:'Real available'},{id:'b',status:'Active',title:'[TEST] Patrol'}];
 const render=state=>quest66View({store:{data:{quests},busy:new Set(),writable:new Set(['quests']),connected:true},state,esc:String,icon:()=>''});
 const html=render({});assert.match(html,/No active quests for today/);assert.match(html,/Browse available quests/);assert.doesNotMatch(html,/data-quest-id=/);
 assert.match(render({bucket:'available'}),/Real available/);assert.doesNotMatch(render({bucket:'available'}),/\[TEST\] Patrol/);
 assert.match(render({bucket:'samples'}),/\[TEST\] Patrol/);
});
