import test from 'node:test';import assert from 'node:assert/strict';
import {gameTickerLines,tickerSummarySegments} from '../js/ui/GameTicker.mjs';
test('ticker shows only confirmed actual deltas and preserves skill names',()=>{
 const data={skills:[{id:'aa-bb',Skill:'Spider Shock'}],logs:[{'Resolution Status':'Processing',Event:'Pending'},{'Resolution Status':'Applied','Mode':'QA',Event:'Test'},{'Resolution Status':'Applied','Combat Skill':['aabb'],'Enemy HP Δ':-20,'Battle Point Δ':-3,Outcome:'Hit'}]};
 assert.deepEqual(gameTickerLines(data),['Spider Shock · Enemy HP -20 · BP -3 · Hit']);
 assert.deepEqual(gameTickerLines({}),[]);
});
test('tickerSummarySegments reports latest log, active/upcoming missions, and upcoming Time event',()=>{
 const now=Date.parse('2026-12-28T19:00:00+07:00');
 const segments=tickerSummarySegments({
  skills:[{id:'s1',Skill:'Web Shot'}],
  logs:[{'Resolution Status':'Applied','Combat Skill':['s1'],'Enemy HP Δ':-15,Outcome:'Hit'}],
  missions:[{Encounter:'Patrol Chinatown',Status:'Ongoing'},{Encounter:'Dock Raid',Status:'Ready'}]
 },{
  activeQuests:[{title:'Dọn bàn học',done:false}],
  timeSummary:{day:'2026-12-28',current:null,next:{name:'night routine',start:'20:30',end:'21:30',a:now+5400000}}
 ,now});
 assert.deepEqual(segments,[
  'LOG MỚI: Web Shot · Enemy HP -15 · Hit',
  'NV ĐANG CÓ: Patrol Chinatown · Dọn bàn học',
  'NV SẮP: Dock Raid',
  'TIME SẮP: night routine (20:30–21:30)'
 ]);
});
