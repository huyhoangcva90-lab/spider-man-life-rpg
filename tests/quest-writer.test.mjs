import test from 'node:test';
import assert from 'node:assert/strict';
import {makeQuestPlan,commitQuestPlan,makeQuestProgressPlan,commitQuestProgressPlan,inspectQuest,QUEST_REWARDS} from '../server/v4/quest.mjs';
import {command} from '../server/v4/writer.mjs';
import {VERSION,localDay} from '../server/v4/combat.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID,cleanId} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {questMetrics} from '../life-reset/personal/quest-metrics.mjs';
const id='11111111-1111-4111-8111-111111111111',actionId='22222222-2222-4222-8222-222222222222',logId='33333333-3333-4333-8333-333333333333';
const n=number=>({type:'number',number}),s=name=>({type:'select',select:{name}}),rel=ids=>({type:'relation',relation:ids.map(id=>({id}))}),rt=content=>({type:'rich_text',rich_text:[{text:{content}}]});
function fixture(){
 const properties={Status:s('Active'),Type:s('Daily'),Date:{type:'date',date:{start:localDay()}},'Focus Target':n(0),'Streak Target':n(0),'Objective Verified':{type:'checkbox',checkbox:false},'Target Amount':n(20),'Current Amount':n(8),'Progress Unit':s('pages'),'Reward State':{type:'formula',formula:{string:'Unclaimed'}},'Completed At':{type:'date',date:null}};
 for(const field of ['Tasks','Habits','Habit Planner','Mission','Collectible Reward','Game Logs'])properties[field]=rel([]);properties.Hero=rel([HERO_PAGE_ID]);
 const hero={id:HERO_PAGE_ID,parent:{database_id:DB.heroProfile},properties:{'Engine Enabled':{type:'checkbox',checkbox:true},'Writer Owner':rt(VERSION),HP:n(80),Energy:n(2),'Battle Point':n(1)}};
 for(const [reward,balance]of QUEST_REWARDS){properties[reward]=n(reward==='Reward XP'?5:0);hero.properties[balance]=n(100);}
 const quest={id,parent:{database_id:DB.quests},properties},pages=new Map([[cleanId(id),quest],[cleanId(HERO_PAGE_ID),hero]]),writes=[];let receipt=null;
 const call=async(path,method='GET',body)=>{
  if(path.includes('/query'))return {results:receipt?[receipt]:[],has_more:false};
  const page=pages.get(cleanId(path.split('/').at(-1)));if(!page)throw Error('Unexpected page '+path);
  if(method==='PATCH'){writes.push({id:page.id,properties:structuredClone(body.properties)});for(const [key,value]of Object.entries(body.properties))page.properties[key]={type:Object.keys(value)[0],...structuredClone(value)};}
  return structuredClone(page);
 };
 return {call,quest,hero,writes,setReceipt(status='Applied'){receipt={id:logId,parent:{database_id:GAME_LOG_DATABASE_ID},properties:{Hero:rel([HERO_PAGE_ID]),Quest:rel([id]),'Mode':s('Live'),'Resolution Status':s(status)}};}};
}
test('partial quantities persist without completion, reward or combat writes; retry is absolute',async()=>{
 const f=fixture(),plan=await makeQuestProgressPlan(f.call,{questId:id,actionId,amount:12});await commitQuestProgressPlan(f.call,plan,logId);await commitQuestProgressPlan(f.call,plan,logId);
 assert.equal(f.quest.properties['Current Amount'].number,12);assert.equal(f.quest.properties.Status.select.name,'Active');assert.equal(f.hero.properties.Exp.number,100);assert.equal(f.writes.length,1);assert.deepEqual(Object.keys(f.writes[0].properties),['Current Amount']);
});
test('numeric completion awards exactly once on retry and does not touch HP/BP/EN',async()=>{
 const f=fixture();assert.equal((await inspectQuest(f.call,id)).eligible,false);
 Object.assign(f.hero.properties,{Exp:n(35),'Skill Points':n(null),'Last AP Granted Level':n(null)});
 await assert.rejects(makeQuestPlan(f.call,{questId:id,amount:19}),/chưa đạt/);
 const plan=await makeQuestPlan(f.call,{questId:id,amount:20});await commitQuestPlan(f.call,plan,logId);await commitQuestPlan(f.call,plan,logId);
 assert.equal(f.hero.properties.Exp.number,40);assert.equal(f.quest.properties['Current Amount'].number,20);assert.equal(f.quest.properties.Status.select.name,'Complete');
 assert.equal(f.hero.properties['Skill Points'].number,1);assert.equal(f.hero.properties['Last AP Granted Level'].number,2);
 assert.equal(f.hero.properties.HP.number,80);assert.equal(f.hero.properties.Energy.number,2);assert.equal(f.hero.properties['Battle Point'].number,1);
 const heroWrites=f.writes.filter(w=>w.id===HERO_PAGE_ID);assert.equal(heroWrites.length,1);assert.deepEqual(Object.keys(heroWrites[0].properties),['Exp','Skill Points','Last AP Granted Level']);
 f.setReceipt();assert.ok((await makeQuestPlan(f.call,{questId:id,amount:20})).replayedLog);
});
test('changed quantity or reward is reconciled before any mutation',async()=>{
 for(const mutate of [f=>f.quest.properties['Current Amount']=n(13),f=>f.quest.properties['Reward XP']=n(999),f=>f.hero.properties.Exp=n(200)]){
  const f=fixture(),plan=await makeQuestPlan(f.call,{questId:id,amount:20});mutate(f);await assert.rejects(commitQuestPlan(f.call,plan,logId),/Reconcile/);assert.equal(f.writes.length,0);
 }
});
test('the first Quest material reward initializes blank balances and still rejects external credits',async()=>{
 const prepare=()=>{
  const f=fixture();
  f.quest.properties['Reward Tech Parts']=n(2);f.quest.properties['Reward Spider Token']=n(1);
  f.hero.properties['Tech Parts']=n(null);f.hero.properties['Spider Token']=n(null);
  return f;
 };
 const f=prepare(),plan=await makeQuestPlan(f.call,{questId:id,amount:20});
 assert.equal(plan.before.hero['Tech Parts'],null);
 await commitQuestPlan(f.call,plan,logId);await commitQuestPlan(f.call,plan,logId);
 assert.equal(f.hero.properties['Tech Parts'].number,2);
 assert.equal(f.hero.properties['Spider Token'].number,1);
 assert.equal(f.writes.filter(w=>w.id===HERO_PAGE_ID).length,1);
 const conflict=prepare(),pending=await makeQuestPlan(conflict.call,{questId:id,amount:20});
 conflict.hero.properties['Tech Parts']=n(3);
 await assert.rejects(commitQuestPlan(conflict.call,pending,logId),/Reconcile.*Tech Parts/);
 assert.equal(conflict.writes.length,0);
 delete conflict.hero.properties['Tech Parts'];
 await assert.rejects(makeQuestPlan(conflict.call,{questId:id,amount:20}),/Số dư Tech Parts/);
});
test('pending semantic receipt blocks a second claim, including different action UUID',async()=>{
 const f=fixture();f.setReceipt('Processing');await assert.rejects(makeQuestPlan(f.call,{questId:id,amount:20}),/không tạo phần thưởng lần hai/);assert.equal(f.writes.length,0);
});
test('inspection is read-only for an unlinked legacy Quest; writer still requires its fixed Hero link',async()=>{
 const f=fixture();f.quest.properties.Hero=rel([]);const proof=await inspectQuest(f.call,id);assert.equal(proof.heroLinkRequired,true);assert.equal(f.writes.length,0);await assert.rejects(makeQuestPlan(f.call,{questId:id,amount:20}),/liên kết đúng Hero/);
});
test('binary empty objectives cannot be completed by supplying a screenshot quantity',async()=>{
 const f=fixture();f.quest.properties['Target Amount']=n(null);await assert.rejects(makeQuestPlan(f.call,{questId:id,amount:20}),/không có mục tiêu định lượng/);assert.equal(f.writes.length,0);
});
test('commands reject bad quantities and metrics use actual repeat/streak only',()=>{
 for(const amount of [-1,Infinity,NaN,1e10])assert.throws(()=>command({action:'progress-quest',questId:id,actionId,amount}));
 const metrics=questMetrics({type:'Daily',habitIds:[id],plannerIds:[logId],targetAmount:20,currentAmount:8,progressUnit:'pages'}, {habits:[{id,streak:7}],habitPlans:[{id:logId,frequency:3,unit:'Week'}]});
 assert.equal(metrics.repeat,'3×/week');assert.equal(metrics.streak,7);assert.equal(metrics.quantity,'8 / 20 pages');assert.equal(metrics.progress,.4);assert.equal(metrics.difficulty,null);
 assert.equal(questMetrics({type:'Daily'}).streak,null);
});
