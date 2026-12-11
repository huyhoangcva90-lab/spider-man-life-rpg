import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeNotionPage} from '../js/integrations/notion/NotionRecords.mjs';
import {dailyQuestGoals,dailyQuestPanel,questDeadline} from '../life-reset/personal/quest-daily-view.mjs';
test('Daily goals preserve unknown, false and verified canonical checks without inventing measured progress',()=>{
 const q=normalizeNotionPage({properties:{Type:{select:{name:'Daily'}},'Focus Target':{number:10},'Streak Target':{number:3},'Focus Done':{formula:{boolean:false}},'Habit Done':{formula:{boolean:true}},Habits:{type:'relation',relation:[{id:'habit'}]},Tasks:{type:'relation',relation:[{id:'task'}]}}},'quests');
 const goals=dailyQuestGoals(q);assert.deepEqual(goals.map(g=>g.verified),[false,true,true,null]);assert.deepEqual(goals.map(g=>g.target),['10 phút','3 ngày / habit','1 habit','1 việc']);
 const html=dailyQuestPanel({q,esc:String,icon:()=>'',art:'old.webp',fallback:'old.webp'});assert.match(html,/Chưa đạt/);assert.match(html,/Đã xác nhận/);assert.match(html,/Chưa xác nhận/);assert.doesNotMatch(html,/0\/10|100|penalt|phạt|data-quest-accept/);
});
test('Planner and Mission verification use their own formula booleans; an empty quest has no fabricated goals',()=>{
 const q=normalizeNotionPage({properties:{'Habit Planner':{type:'relation',relation:[{id:'p'}]},Mission:{type:'relation',relation:[{id:'m'}]},'Planner Done':{formula:{boolean:true}},'Mission Done':{formula:{boolean:false}}}},'quests');
 assert.deepEqual(dailyQuestGoals(q).map(g=>g.verified),[true,false]);assert.deepEqual(dailyQuestGoals({}),[]);
});
test('Daily deadline is optional and invalid dates do not crash the panel',()=>{
 assert.equal(questDeadline({}),'');assert.equal(questDeadline({dueDate:'broken'}),'');assert.match(questDeadline({dueDate:'2026-12-11'}),/11[/-]12/);assert.match(questDeadline({dueDate:'2026-12-11T23:30:00Z'}),/12[/-]12/);
});
