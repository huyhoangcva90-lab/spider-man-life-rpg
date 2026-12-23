import test from 'node:test';import assert from 'node:assert/strict';
import {dailyQuestBoard,questObjectiveName} from '../life-reset/personal/quest-daily-board.mjs';
import {questBrief} from '../life-reset/personal/quest-66-view.mjs';
import {dailyQuestPanel} from '../life-reset/personal/quest-daily-view.mjs';
const h='1'.repeat(32),q={id:'q',title:'Ngủ sớm — nhiệm vụ của Peter',habitIds:[h],objectiveChecks:{habit:false},status:'Active',repeatFrequency:6,repeatUnit:'Week'};
const data={habits:[{id:'notion_'+h,title:'Sleep early',description:'Ngủ sớm trước 10h30'}]};
test('Daily reads the actual linked objective and preserves its repeat quota',()=>{
 assert.equal(questObjectiveName(q,data),'Ngủ sớm trước 10h30');
 const html=dailyQuestBoard({quests:[q],data,esc:String,icon:()=>'',action:()=>'<button>Details</button>'});
 assert.match(html,/Ngủ sớm trước 10h30/);assert.doesNotMatch(html,/6×\/week|0 \/ 1|1 habit|100|22:30/);
 assert.match(dailyQuestPanel({q,data,esc:String,icon:()=>'',detail:true}),/6×\/week/);
});
test('Six objectives share one panel and unknown verification is never invented as zero',()=>{
 const quests=Array.from({length:6},(_,i)=>({...q,id:String(i),title:'Việc '+i}));quests[5]={...quests[5],objectiveChecks:{habit:null}};
 const html=dailyQuestBoard({quests,data,esc:String,icon:()=>'',action:()=>''});
 assert.equal((html.match(/<h2[^>]*>Daily Quest/g)||[]).length,1);assert.equal((html.match(/data-quest-id=/g)||[]).length,6);assert.match(html,/Pending/);
});
test('Completed objectives stay at the bottom and still count toward today total',()=>{
 const html=dailyQuestBoard({quests:[{...q,id:'done',done:true},q],data,esc:String,icon:()=>'',action:()=>''});
 assert.match(html,/1\/2 Done/);assert.ok(html.indexOf('data-quest-id="q"')<html.indexOf('data-quest-id="done"'));
});
test('Reward badges use positive Notion amounts and have accessible names',()=>{
 const html=dailyQuestBoard({quests:[{...q,xp:12,gold:3,gems:0}],data,esc:String,icon:name=>name});
 assert.match(html,/aria-label="\+12 XP"/);assert.match(html,/aria-label="\+3 Gold"/);assert.doesNotMatch(html,/daily-reward-gem|<img/);
});
test('Display hides machine provenance while the original Quest description remains intact',()=>{
 const original=`Mục tiêu: Yoga. Nguồn Habit: ${h}. Planner hiện tại: ${h}; ${'2'.repeat(32)}. [HERMES_DAILY_V1:2026-12-22:${h}]`;
 const source={description:original};assert.equal(questBrief(source),'Mục tiêu: Yoga.');assert.equal(source.description,original);
});
