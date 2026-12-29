import test from 'node:test';
import assert from 'node:assert/strict';
import {questFocusView} from '../life-reset/personal/quest-focus-view.mjs';
import {dailyQuestBoard} from '../life-reset/personal/quest-daily-board.mjs';

const quest={id:'daily-one',title:'Phiên tập trung',type:'Daily',status:'Active',done:false};
const esc=value=>String(value??'');
const icon=()=>'<svg></svg>';
test('read-only Quest screen exposes a working detail action for unfinished Daily objectives',()=>{
  const html=questFocusView({store:{readOnly:true,data:{quests:[quest]},busy:new Set(),connected:false},state:{bucket:'today'},esc,icon,category:()=> 'daily',art:()=>''});
  assert.match(html,/data-quest-detail="daily-one"/);
  assert.doesNotMatch(html,/data-quest-complete/);
});
test('writable Daily boards retain completion and completed records retain details',()=>{
  const render=q=>dailyQuestBoard({quests:[q],data:{},esc,icon});
  assert.match(render(quest),/data-quest-complete="daily-one"/);
  assert.match(render({...quest,done:true}),/data-quest-detail="daily-one"/);
});
