import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeNotionPage} from '../js/integrations/notion/NotionRecords.mjs';
import {quest66Bucket,quest66Objectives,quest66Art,questBrief,isSampleQuest,quest66View} from '../life-reset/personal/quest-66-view.mjs';
import {questLinkedArt} from '../life-reset/personal/quest-focus-view.mjs';
test('Quest 66 uses actual Notion objectives and statuses instead of cloned habit counters',()=>{
 const q=normalizeNotionPage({properties:{Quest:{title:[{plain_text:'Phòng lab'}]},'Focus Target':{number:25},'Streak Target':{number:0},'Focus Scene':{select:{name:'Peter Science Lab'}},Status:{select:{name:'Available'}}}},'quests');
 assert.equal(q.focusTarget,25);assert.deepEqual(quest66Objectives(q),[{icon:'timer',label:'25 min'}]);assert.equal(quest66Bucket(q),'todo');assert.equal(quest66Bucket({...q,status:'Locked'}),'locked');assert.equal(quest66Bucket({...q,done:true}),'done');assert.match(quest66Art(q),/quest-art-v2\/science-lab\.webp/);
});
test('Sample markers stay out of visible briefs and missing targets never become invented progress',()=>{
 const q={description:'[SPIDER_QUEST_SAMPLE_V1:LAB]\nViệc cần làm'};assert.equal(isSampleQuest(q),true);assert.equal(questBrief(q),'Việc cần làm');assert.deepEqual(quest66Objectives(q),[]);
 assert.equal(quest66Art({imageUrl:'https://spider.huykl.id.vn/life-reset/assets/images/read_bg_men_2025.webp'}),'/life-reset/assets/quest-art-v2/queens-patrol.webp');
});
test('All quest categories are visible by default and technical connection controls remain absent',()=>{
 const data={quests:[
  {id:'a',title:'Một việc chính',type:'Main',status:'Active'},
  {id:'b',title:'Việc mỗi ngày',type:'Daily',status:'Active'},
  {id:'c',title:'Một việc phụ',type:'Side',status:'Active'},
  {id:'d',title:'Việc từ NPC',type:'NPC',status:'Active'},
  {id:'e',title:'Một thử thách',type:'Challenge',status:'Available'},
  {id:'f',title:'[TEST] Việc mẫu',type:'Side',status:'Active'},
 ]};
 const args={store:{data,busy:new Set(),writable:new Set(['quests']),connected:true},esc:s=>String(s??''),icon:()=>''};
 const today=quest66View({...args,state:{bucket:'todo'}});
 assert.match(today,/Daily Quest[\s\S]*Việc mỗi ngày[\s\S]*Main Quest[\s\S]*Một việc chính[\s\S]*Side Quest[\s\S]*Việc từ NPC/);
 assert.match(today,/data-quest-detail="a"/);
 assert.doesNotMatch(today,/data-refresh|data-connect|data-quest-group|<img|Một thử thách|Việc mẫu/);
 const available=quest66View({...args,state:{bucket:'available'}});
 assert.match(available,/Side Quest[\s\S]*<img[\s\S]*Một thử thách/);
 assert.match(available,/data-quest-accept="e"/);
 assert.equal(data.quests[3].type,'NPC');
 assert.equal(data.quests[4].type,'Challenge');
});

test('Quest scenes use dedicated activity art from one Peter pack and preserve custom external covers',()=>{
 const scenes=[
  {scene:'ESU Study Room'}, {scene:'Peter Science Lab'}, {scene:'Queens Home'},
  {scene:'Spider Training'}, {scene:'Rooftop Patrol',title:'Chinatown — Patrol & Defend'},
  {scene:'Rooftop Patrol',title:'Ca tuần tra đầu tiên ở Queens'}
 ];
 assert.equal(new Set(scenes.map(quest66Art)).size,6);
 assert.match(quest66Art(scenes[0]),/quest-art-v2\/esu-study\.webp/);
 const cover='https://files.example.org/quest.webp';
 assert.equal(quest66Art({...scenes[0],imageUrl:cover}),cover);
});
test('Habit records supply linked Quest art only; they never become extra Quest cards or change types',()=>{
 const habit={id:'notion_272d787636c68197995ad2e1239495de',title:'Skincare'},data={habits:[habit],quests:['Main','Side','Daily','Challenge'].map((type,i)=>({id:String(i),title:'Agent task '+i,type,status:'Active',habitIds:i===0?['272d787636c68197995ad2e1239495de']:[]}))};
 assert.match(questLinkedArt(data.quests[0],data,quest66Art),/skincare-card/);const html=quest66View({store:{data,busy:new Set(),writable:new Set(['quests']),connected:true},state:{},esc:String,icon:()=>''});assert.equal((html.match(/data-quest-id=/g)||[]).length,4);assert.equal((html.match(/class="quest-66-card quest-daily-card(?: [^"]*)?"/g)||[]).length,1);assert.doesNotMatch(html,/>Skincare</);assert.deepEqual(data.quests.map(q=>q.type),['Main','Side','Daily','Challenge']);
});
