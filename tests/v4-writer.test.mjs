import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,localDay,damage,resolveTurn,convertEnergy} from '../server/v4/combat.mjs';
import {V4Writer,command} from '../server/v4/writer.mjs';
import {stateProperties,RUNTIME} from '../server/v4/notion.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB,TECH_SCALING_NODE} from '../js/integrations/notion/NotionRecords.mjs';
import {levelFromExperience,pointGrant} from '../server/v4/progression.mjs';
const skillId='11111111-1111-4111-8111-111111111111',enemyId='22222222-2222-4222-8222-222222222222',actionId='33333333-3333-4333-8333-333333333333',battleId='44444444-4444-4444-8444-444444444444';
const stats={def:20,mdef:18,accuracy:92,dodge:8,critChance:5,critDamage:150};
function fixture(){return {version:VERSION,day:localDay(),status:'Ongoing',battleId,turn:0,attributes:{INT:10},bpRate:2,hero:{id:HERO_PAGE_ID,hp:100,maxHp:100,energy:10,bp:10,focus:100,barrier:0,stats:{...stats},effects:[],cooldowns:{}},skills:[{id:skillId,name:'Shock',type:'Active',target:'Single Enemy',ready:true,power:50,scaling:'INT',scalingRate:1,cls:'Magical',bp:3,focus:2,cooldown:3,trigger:'On Hit',effects:[]}],enemies:[{id:enemyId,name:'Thug',hp:60,maxHp:60,barrier:0,atk:12,stats:{...stats,def:6,mdef:4},effects:[],cooldowns:{},skills:[{id:'enemy-skill',power:45,cls:'Physical',cooldown:1,effects:[]}]}]};}
const input={actionId,skillId,targetId:enemyId,battleId,turn:0};
test('V4 computes defense, crit and barrier before HP; True bypasses defense',()=>{
 assert.deepEqual(damage({raw:100,cls:'Physical',def:100,mdef:0,barrier:10,hp:100}),{hp:60,barrier:0,loss:40,absorbed:10});
 assert.equal(damage({raw:100,cls:'True',def:999,mdef:999,barrier:0,hp:200,crit:true}).loss,150);
});
test('real turn charges BP/Focus once; EN unchanged; counter and cooldown committed',()=>{
 const s=fixture(),r=resolveTurn(s,input,{rng:()=>.5});assert.equal(r.state.hero.bp,7);assert.equal(r.state.hero.focus,98);assert.equal(r.state.hero.energy,10);assert.equal(r.state.hero.hp,96);assert.equal(r.state.enemies[0].hp,3);assert.equal(r.state.turn,1);assert.equal(r.state.hero.cooldowns[skillId],3);assert.equal(s.hero.bp,10);
});
test('killed targets cannot counter; instance HP does not affect another enemy',()=>{
 const s=fixture();s.skills[0].power=100;s.enemies.push({...structuredClone(s.enemies[0]),id:'other',skills:[]});const r=resolveTurn(s,input,{rng:()=>.5});assert.equal(r.result.counters.length,0);assert.equal(r.state.enemies[0].hp,0);assert.equal(r.state.enemies[1].hp,60);assert.equal(r.state.status,'Ongoing');
});
test('insufficient BP, stale turn, cooldown and unequipped skills fail before mutation',()=>{
 for(const mutate of [s=>s.hero.bp=2,s=>s.turn=1,s=>s.hero.cooldowns[skillId]=1,s=>s.skills=[]]){const s=fixture();mutate(s);const before=structuredClone(s);assert.throws(()=>resolveTurn(s,input));assert.deepEqual(s,before);}
});
test('a miss spends resources but does not deal damage or apply On Hit',()=>{
 const s=fixture();s.skills[0].effects=[{id:'web',name:'Webbed',duration:1,potency:25}];const r=resolveTurn(s,input,{rng:()=>.99});assert.equal(r.result.hits[0].outcome,'Miss');assert.equal(r.state.hero.bp,7);assert.equal(r.state.enemies[0].hp,60);assert.equal(r.state.enemies[0].effects.length,0);
});
test('Shock ticks once and retains its meter after duration expires',()=>{
 const s=fixture();s.skills[0].power=0;s.skills[0].scaling='None';s.skills[0].effects=[{id:'shock',name:'Shock',duration:2,potency:8,buildup:25,stunId:'stun'}];let r=resolveTurn(s,input,{rng:()=>.5});assert.equal(r.state.enemies[0].hp,52);assert.equal(r.state.enemies[0].effects[0].meter,50);r=resolveTurn(r.state,{battleId,turn:1},{wait:true,rng:()=>.5});assert.equal(r.state.enemies[0].hp,44);assert.equal(r.state.enemies[0].effects[0].remaining,0);assert.equal(r.state.enemies[0].effects[0].meter,75);
});
test('Webbed remains through the next hero action and does not skip enemy counter',()=>{
 const s=fixture();s.skills[0].effects=[{id:'web',name:'Webbed',duration:1,potency:25}];s.skills[0].power=0;s.skills[0].scaling='None';const r=resolveTurn(s,input,{rng:()=>.5});assert.equal(r.state.enemies[0].effects[0].remaining,1);assert.equal(r.result.counters.length,1);
});
test('waiting advances cooldowns and allows controlled hero to consume a turn',()=>{
 const s=fixture();s.hero.cooldowns[skillId]=2;s.hero.effects=[{id:'stun',name:'Stun',remaining:1,born:-1}];const r=resolveTurn(s,{battleId,turn:0},{wait:true,rng:()=>.5});assert.equal(r.state.hero.cooldowns[skillId],1);assert.equal(r.state.hero.effects.length,0);assert.equal(r.state.hero.bp,10);assert.equal(r.state.hero.hp,96);
});
test('EN conversion only before battle; closed and cross-day states cannot refill',()=>{
 const s=fixture();assert.throws(()=>convertEnergy(s,1));s.status='Ready';const r=convertEnergy(s,2);assert.equal(r.state.hero.energy,8);assert.equal(r.state.hero.bp,14);assert.throws(()=>convertEnergy(s,.5));s.closed=true;assert.throws(()=>convertEnergy(s,1));s.closed=false;s.day='2000-01-01';assert.throws(()=>convertEnergy(s,1));
});
test('unknown effects and unknown resistance coefficients fail closed',()=>{
 const s=fixture();s.skills[0].effects=[{id:'effect',name:'Unimplemented',duration:1,potency:1}];assert.throws(()=>resolveTurn(s,input),/resolver/);s.skills[0].effects[0].name='Webbed';s.enemies[0].resist=['effect'];assert.throws(()=>resolveTurn(s,input,{rng:()=>.5}),/hệ số/);
});
function typed(value){return {type:Object.keys(value)[0],...structuredClone(value)};}
class MemoryStorage{
 constructor(){this.data=new Map();this.tail=Promise.resolve();}
 async get(k){return structuredClone(this.data.get(k));}async put(k,v){this.data.set(k,structuredClone(v));}async delete(k){this.data.delete(k);}async setAlarm(){}
 transaction(fn){const job=this.tail.then(()=>fn(this));this.tail=job.catch(()=>{});return job;}
}
function backend(){
 const state=fixture(),hero={id:HERO_PAGE_ID,parent:{database_id:DB.heroProfile},properties:Object.fromEntries(Object.entries(stateProperties(state)).map(([k,v])=>[k,typed(v)]))};hero.properties['Skill Slot 1']={type:'relation',relation:[{id:skillId}]};
 const skill={id:skillId,parent:{database_id:DB.combatSkills},properties:Object.fromEntries(Object.entries({Skill:{title:[{text:{content:'Shock'}}]},'Skill Type':{select:{name:'Active'}},Target:{select:{name:'Single Enemy'}},'Damage Class':{select:{name:'Magical'}},Power:{number:50},'Scaling Stat':{select:{name:'INT'}},'Scaling Rate':{number:1},'BP Cost':{number:3},'Focus Cost':{number:2},Cooldown:{number:3},'Cost Ready':{checkbox:true},'Combat Effects':{relation:[]}}).map(([k,v])=>[k,typed(v)]))};
 const logs=[],pages=new Map([[HERO_PAGE_ID,hero],[skillId,skill]]),io={heroWrites:0,logCreates:0,loseHeroResponse:false,loseLogResponse:false,loseInventoryResponse:false,failApplied:false};
 pages.set(enemyId,{id:enemyId,parent:{database_id:DB.enemies},properties:{Skills:{type:'relation',relation:[{id:'enemy-skill'}]}}});
 const enemySkill=structuredClone(skill);enemySkill.id='enemy-skill';enemySkill.properties.Power.number=45;enemySkill.properties['Damage Class'].select.name='Physical';enemySkill.properties.Cooldown.number=1;pages.set('enemy-skill',enemySkill);
 const request=async(path,options={})=>{
  const body=options.body?JSON.parse(options.body):{},method=options.method||'GET';let data;
  if(path==='/v1/databases/'+DB.inventory+'/query'){
   const gadget=body.filter.and.find(f=>f.property==='Gadget').relation.contains;
   data={results:[...pages.values()].filter(p=>p.parent?.database_id===DB.inventory&&p.properties.Gadget.relation.some(r=>r.id===gadget)),has_more:false};
  }else if(path.endsWith('/query')){
   const exact=body.filter?.rich_text?.equals,battle=body.filter?.and?.find(row=>row.property==='Battle ID')?.rich_text.equals;
   data={results:logs.filter(p=>exact?p.properties['Source Event Key'].rich_text[0].text.content===exact:
    battle&&p.properties['Battle ID']?.rich_text[0]?.text.content===battle&&p.properties['Resolution Status'].select.name==='Applied'),has_more:false};
  }
  else if(path==='/v1/pages'&&method==='POST'){
   data={id:crypto.randomUUID(),parent:body.parent,properties:Object.fromEntries(Object.entries(body.properties).map(([k,v])=>[k,typed(v)]))};pages.set(data.id,data);
   if(body.parent.database_id===DB.inventory){if(io.loseInventoryResponse){io.loseInventoryResponse=false;throw Error('lost Inventory response');}}
   else{io.logCreates++;logs.push(data);if(io.loseLogResponse){io.loseLogResponse=false;throw Error('lost create response');}}
  }
  else {const id=path.slice('/v1/pages/'.length);data=pages.get(id);if(!data)throw Error('Unknown test page '+path);if(method==='PATCH'){
   if(io.failApplied&&body.properties['Resolution Status']?.select?.name==='Applied'){io.failApplied=false;throw Error('lost receipt write');}
   for(const [k,v]of Object.entries(body.properties))data.properties[k]=typed(v);
   if(id===HERO_PAGE_ID){io.heroWrites++;if(io.loseHeroResponse){io.loseHeroResponse=false;throw Error('lost HP response');}}
  }}
  return {ok:true,status:200,json:async()=>structuredClone(data)};
 };
 return {request,io,hero,logs,pages};
}
test('Gadget purchase recovers a lost create response and stock is spent outside the turn at most twice',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const state={...fixture(),status:'Ready',attributes:{INT:120}};
 for(const [key,value]of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 const relation=ids=>typed({relation:ids.map(id=>({id}))}),n=value=>typed({number:value}),select=name=>typed({select:{name}});
 const gadgetId='e'.repeat(32),productId='f'.repeat(32),effectId='a'.repeat(32),nodeId='b'.repeat(32),attributeId='c'.repeat(32);
 Object.assign(b.hero.properties,{
  Gold:n(50),'Tech Parts':n(3),Exp:n(0),Level:n(1),'Learned Nodes':relation([]),Attributes:relation([attributeId]),
  'Skill Points':n(null),'Last AP Granted Level':n(null),
  'Gadgets Slot 1':relation([]),'Gadgets Slot 2':relation([]),'Gadget Uses Today':n(0),
  'Energy Reset Date':typed({date:{start:localDay()}}),'Gadget Usage Date':typed({date:{start:localDay()}})
 });
 b.pages.set(gadgetId,{id:gadgetId,parent:{database_id:DB.gadgets},properties:{
  Gadget:typed({title:[{text:{content:'Test Web'}}]}),'Level Req':n(5),'Required Skill Node':relation([nodeId]),
  'Rules Ready':typed({checkbox:true}),'Off-turn':typed({checkbox:true}),'Gadget Use':select('Active'),
  'Combat Target':select('Single Enemy'),Cooldown:n(0),'Combat Effects':relation([effectId]),'Inventory':relation([]),
  'Effect Parameters':typed({rich_text:[{text:{content:effectId+'|||||35|On Hit|Target'}}]})
 }});
 b.pages.set(effectId,{id:effectId,properties:{Effect:typed({title:[{text:{content:'Web Buildup'}}]}),'Default Potency':n(20),'Default Duration':n(0)}});
 b.pages.set(nodeId,{id:nodeId,parent:{database_id:DB.skillTree},properties:{
  'Rules Ready':typed({checkbox:true}),'Unlock Type':select('Gadget Unlock'),Requires:relation([TECH_SCALING_NODE]),
  'Required Attribute':relation([attributeId]),'Attribute Min':n(15),'Level Req':n(5),'SP Cost':n(2),Gadget:relation([gadgetId])
 }});
 b.pages.set(TECH_SCALING_NODE,{id:TECH_SCALING_NODE,parent:{database_id:DB.skillTree},properties:{
  'Rules Ready':typed({checkbox:true}),'Unlock Type':select('Passive'),'Node Type':select('Formula'),
  Requires:relation([]),'Required Attribute':relation([]),'Level Req':n(1),'SP Cost':n(1)
 }});
 b.pages.set(attributeId,{id:attributeId,properties:{Point:n(14)}});
 b.pages.set(productId,{id:productId,parent:{database_id:DB.shop},properties:{
  'Store Type':select('Gadget'),'Rules Ready':typed({checkbox:true}),'Game Enabled':typed({checkbox:true}),
  'Check Hero':relation([HERO_PAGE_ID]),Gadget:relation([gadgetId]),Price:n(20),'Tech Parts Cost':n(1),'Quantity per Purchase':n(3)
 }});
 const act=async(action,fields={})=>{
  const draft={action,actionId:crypto.randomUUID(),...fields};
  await w.accept(draft);await w.run();return draft.actionId;
 };
 const status=async id=>(await w.receipt(id)).operation.status;
 const quote={quantity:3,costs:{Gold:20,Gem:0,'Tech Parts':1,'Hero Token':0,'Spider Token':0}};
 assert.equal(await status(await act('sync-ap')),'Applied');
 b.hero.properties.Exp.number=184;
 assert.equal(await status(await act('sync-ap')),'Applied');
 assert.equal(b.hero.properties['Skill Points'].number,4);
 assert.equal(await status(await act('sync-ap')),'Rejected');
 assert.equal(await status(await act('learn-node',{nodeId})),'Rejected');
 assert.equal(await status(await act('learn-node',{nodeId:TECH_SCALING_NODE})),'Applied');
 assert.equal(await status(await act('learn-node',{nodeId})),'Rejected');
 b.pages.get(attributeId).properties.Point.number=15;
 assert.equal(await status(await act('buy-gadget',{productId,quote})),'Rejected');
 b.io.loseHeroResponse=true;
 const learn=await act('learn-node',{nodeId});
 assert.equal(await status(learn),'Error');
 await w.run();
 assert.equal(await status(learn),'Applied',(await w.receipt(learn)).operation.error);
 assert.equal(b.hero.properties['Skill Points'].number,1);
 const lesson=b.logs.find(log=>log.properties['Action ID']?.rich_text[0]?.text.content===learn);
 assert.deepEqual(lesson.properties['Skill Node'].relation,[{id:nodeId}]);
 assert.equal(lesson.properties['AP Δ'].number,-2);
 assert.equal(await status(await act('learn-node',{nodeId})),'Rejected');
 assert.equal(await status(await act('buy-gadget',{productId,quote:{...quote,quantity:4}})),'Rejected');
 b.io.loseInventoryResponse=true;
 const purchase=await act('buy-gadget',{productId,quote});
 assert.equal(await status(purchase),'Error',(await w.receipt(purchase)).operation.error);
 assert.equal(b.hero.properties.Gold.number,50);
 await w.run();
 assert.equal(await status(purchase),'Applied',(await w.receipt(purchase)).operation.error);
 const inventory=[...b.pages.values()].filter(p=>p.parent?.database_id===DB.inventory);
 assert.equal(inventory.length,1);
 const item=inventory[0];
 assert.equal(item.properties.Quantity.number,3);
 assert.equal(b.hero.properties.Gold.number,30);
 assert.equal(b.hero.properties['Tech Parts'].number,2);
 assert.equal(await status(await act('equip-gadget',{itemId:item.id,slot:1})),'Applied');
 assert.equal(await status(await act('start')),'Applied');
 const use={gadgetId,targetId:enemyId,battleId,turn:0};
 for(let i=0;i<2;i++){
  const result=(await w.receipt(await act('use-gadget',use))).operation;
  assert.equal(result.status,'Applied',result.error);
 }
 assert.equal(await status(await act('use-gadget',use)),'Rejected');
 assert.equal(item.properties.Quantity.number,1);
 assert.equal(b.hero.properties['Gadget Uses Today'].number,2);
 assert.equal(b.hero.properties['Combat Turn'].number,0);
 assert.equal(b.hero.properties['Battle Point'].number,state.hero.bp);
 assert.equal(b.hero.properties.HP.number,state.hero.hp);
 assert.equal(b.logs.at(-1).properties['Item Quantity Δ'].number,-1);
 const runtime=JSON.parse(b.hero.properties[RUNTIME].rich_text.map(chunk=>chunk.text.content).join(''));
 assert.equal(runtime.enemies[0].effects[0].meter,84);
 assert.equal(runtime.enemies[0].effects[0].remaining,0);
});
test('final mission reward uses the mode at battle start and applies Gold and XP only once',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const missionId='d'.repeat(32),state={...fixture(),status:'Ready',missionId,wave:1};
 for(const [key,value]of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 Object.assign(b.hero.properties,{
  Mode:typed({select:{name:'Hard'}}),'Mission Reward Multiplier':typed({formula:{number:1.25}}),
  Exp:typed({number:100}),Gold:typed({number:10}),'Skill Points':typed({number:2}),'Last AP Granted Level':typed({number:3})
 });
 const mission={id:missionId,parent:{database_id:DB.missions},properties:{
  Status:typed({select:{name:'Available'}}),'Wave 1':typed({relation:[{id:enemyId}]}),
  'Reward Ready':typed({checkbox:true}),'Reward Gold':typed({number:25}),'Reward XP':typed({number:50})
 }};
 b.pages.set(missionId,mission);
 b.pages.get(skillId).properties.Power.number=100;
 const act=async(action,fields={})=>{
  const draft={action,actionId:crypto.randomUUID(),...fields};
  await w.accept(draft);await w.run();return (await w.receipt(draft.actionId)).operation.status;
 };
 assert.equal(await act('start'),'Applied');
 assert.equal(await act('claim-mission',{battleId,turn:0}),'Rejected');
 await w.accept(input);await w.run();
 assert.equal((await w.receipt(actionId)).operation.status,'Applied');
 b.hero.properties.Mode.select.name='Ultimate';b.hero.properties['Mission Reward Multiplier'].formula.number=2;
 assert.equal(await act('claim-mission',{battleId,turn:1}),'Applied');
 assert.equal(await act('claim-mission',{battleId,turn:1}),'Rejected');
 assert.equal(b.hero.properties.Exp.number,163);
 assert.equal(b.hero.properties['Skill Points'].number,3);
 assert.equal(b.hero.properties['Last AP Granted Level'].number,4);
 assert.equal(b.logs.at(-1).properties['AP Δ'].number,1);
 assert.equal(b.hero.properties.Gold.number,41);
 assert.equal(mission.properties.Status.select.name,'Completed');
 assert.equal(b.logs.at(-1).properties['Gold Δ'].number,31);
 assert.equal(b.logs.at(-1).properties['Source Event Key'].rich_text[0].text.content,'mission:'+missionId+':claim');
});
test('AP crosses multiple milestones, respects the level cap and does not presume a migration checkpoint',()=>{
 const expFor=level=>2*(level-1)**2+38*(level-1);
 const hero={properties:{Exp:typed({number:expFor(9)}),'Skill Points':typed({number:4}),'Last AP Granted Level':typed({number:9})}};
 assert.deepEqual([39,40,183,184,expFor(130)-1,expFor(130),Number.MAX_SAFE_INTEGER].map(levelFromExperience),[1,2,4,5,129,130,130]);
 assert.equal(pointGrant(hero,expFor(25)).delta,23);
 hero.properties['Last AP Granted Level'].number=null;
 assert.equal(pointGrant(hero,expFor(25)),null);
});
test('daily reset grants EN once, clears BP/Gadget uses and funds a later exchange',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request);
 const state={...fixture(),status:'Ready'};
 state.hero.energy=2;
 for(const [key,value]of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 Object.assign(b.hero.properties,{
  'Daily Energy':typed({number:8}),'Energy Reset Date':typed({date:{start:'2020-01-01'}}),
  'Gadget Usage Date':typed({date:{start:'2020-01-01'}}),'Gadget Uses Today':typed({number:2})
 });
 const spend={action:'convert',actionId:crypto.randomUUID(),amount:1};
 await w.accept(spend);await w.run();
 assert.equal((await w.receipt(spend.actionId)).operation.status,'Rejected');
 const day=localDay();
 const reset={action:'daily-reset',actionId:crypto.randomUUID(),day,sleep:'average'};
 await w.accept(reset);await w.run();
 assert.equal((await w.receipt(reset.actionId)).operation.status,'Applied');
 assert.equal(b.hero.properties.Energy.number,9);
 assert.equal(b.hero.properties['Battle Point'].number,0);
 assert.equal(b.hero.properties['Gadget Uses Today'].number,0);
 assert.equal(b.hero.properties['Energy Reset Date'].date.start,day);
 assert.equal(b.hero.properties.HP.number,state.hero.hp);
 assert.equal(b.logs[0].properties['Energy Δ'].number,7);
 const convert={...spend,actionId:crypto.randomUUID()};
 await w.accept(convert);await w.run();
 assert.equal((await w.receipt(convert.actionId)).operation.status,'Applied');
 assert.equal(b.hero.properties.Energy.number,8);
 assert.equal(b.hero.properties['Daily Energy'].number,9);
 assert.equal(b.hero.properties['Battle Point'].number,2);
 await w.accept(reset);await w.run();
 assert.equal((await w.receipt(reset.actionId)).operation.status,'Applied');
 const duplicate={...reset,actionId:crypto.randomUUID(),sleep:'good'};
 await w.accept(duplicate);await w.run();
 assert.equal((await w.receipt(duplicate.actionId)).operation.status,'Rejected');
 assert.equal(b.hero.properties.Energy.number,8);
 assert.equal(b.logs.length,2);
 assert.equal(b.io.heroWrites,2);
});
test('Spider Form is unlocked once, selected outside combat, and its skill stays fixed in the battle',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const state={...fixture(),status:'Ready'};
 for(const [key,value] of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 const formId='a'.repeat(32),formSkillId='b'.repeat(32);
 const relation=ids=>typed({relation:ids.map(id=>({id}))});
 Object.assign(b.hero.properties,{'Owned Spider Forms':relation([]),'Active Spider Form':relation([]),'Spider Token':typed({number:9}),Aura:typed({number:10})});
 const form={id:formId,parent:{database_id:DB.spiderVerse},properties:{
  'Check Hero':relation([HERO_PAGE_ID]),'Rules Ready':typed({checkbox:true}),Skills:relation([formSkillId]),
  'Evolution Level Req':typed({number:6}),'Hero Level':typed({rollup:{type:'number',number:5}}),
  'Aura Req':typed({number:10}),'Spider Token Cost':typed({number:4})
 }};
 b.pages.set(formId,form);
 const formSkill=structuredClone(b.pages.get(skillId));formSkill.id=formSkillId;
 b.pages.set(formSkillId,formSkill);
 const act=async(action,fields={})=>{
  const draft={action,actionId:crypto.randomUUID(),...fields};
  await w.accept(draft);await w.run();return (await w.receipt(draft.actionId)).operation.status;
 };
 assert.equal(await act('select-form',{formId}),'Rejected');
 assert.equal(await act('unlock-form',{formId}),'Rejected');
 form.properties['Hero Level'].rollup.number=6;
 assert.equal(await act('unlock-form',{formId}),'Applied');
 assert.equal(await act('unlock-form',{formId}),'Rejected');
 assert.equal(b.hero.properties['Spider Token'].number,5);
 assert.equal(b.logs[0].properties['Spider Token Δ'].number,-4);
 assert.equal(await act('select-form',{formId}),'Applied');
 assert.equal(await act('start'),'Applied');
 assert.equal(await act('select-form',{formId:null}),'Rejected');
 formSkill.properties['BP Cost'].number=99;
 assert.equal(await act('use',{skillId:formSkillId,targetId:enemyId,battleId,turn:0}),'Applied');
 assert.equal(b.hero.properties['Battle Point'].number,7);
 const after=JSON.parse(b.hero.properties[RUNTIME].rich_text.map(row=>row.text.content).join(''));
 assert.equal(after.formId,formId);
 assert.equal(after.formSkills[0].bp,3);
});
test('closing an expired battle checks the exact turn and preserves current resources',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request);
 const state=fixture();
 state.day='2020-01-01';
 for(const [key,value] of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 b.hero.properties.Energy.number=7;
 b.hero.properties['Battle Point'].number=2;
 const close={action:'close-expired',actionId:crypto.randomUUID(),battleId:state.battleId,turn:state.turn};
 const stale={...close,actionId:crypto.randomUUID(),turn:state.turn+1};
 await w.accept(stale);await w.run();
 assert.equal((await w.receipt(stale.actionId)).operation.status,'Rejected');
 assert.equal(b.io.heroWrites,0);
 await w.accept(close);await w.run();
 assert.equal((await w.receipt(close.actionId)).operation.status,'Applied');
 assert.equal(b.hero.properties['Battle Status'].select.name,'Ready');
 assert.equal(b.hero.properties.Energy.number,7);
 assert.equal(b.hero.properties['Battle Point'].number,2);
 assert.equal(b.hero.properties.HP.number,state.hero.hp);
 assert.equal(b.io.heroWrites,1);
});
test('an explicitly free starter form does not initialize or write a blank token balance',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request);
 const state={...fixture(),status:'Ready'};
 for(const [key,value] of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 const formId='c'.repeat(32);
 const relation=ids=>typed({relation:ids.map(id=>({id}))});
 Object.assign(b.hero.properties,{'Owned Spider Forms':relation([]),'Active Spider Form':relation([]),'Spider Token':typed({number:null})});
 b.pages.set(formId,{id:formId,parent:{database_id:DB.spiderVerse},properties:{
  'Check Hero':relation([HERO_PAGE_ID]),'Rules Ready':typed({checkbox:true}),
  'Evolution Level Req':typed({number:1}),'Hero Level':typed({rollup:{type:'number',number:1}}),
  'Aura Req':typed({number:0}),'Spider Token Cost':typed({number:0})
 }});
 const input={action:'unlock-form',actionId:crypto.randomUUID(),formId};
 await w.accept(input);await w.run();
 assert.equal((await w.receipt(input.actionId)).operation.status,'Applied');
 assert.deepEqual(b.hero.properties['Owned Spider Forms'].relation,[{id:formId}]);
 assert.equal(b.hero.properties['Spider Token'].number,null);
 assert.equal(b.logs[0].properties['Spider Token Δ'].number,0);
});
test('next wave uses confirmed Notion roster, retains resources and rejects replay',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const state=fixture(),missionId=crypto.randomUUID(),nextId=crypto.randomUUID();
 state.wave=1;state.missionId=missionId;state.status='Victory';state.enemies[0].hp=0;
 state.missionMode={name:'Hard',enemyHp:1.25,enemyDamage:1.2,multiplier:1.25};
 for(const [key,value] of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 const relation=ids=>typed({relation:ids.map(id=>({id}))});
 b.hero.properties['🚨 Missions']=relation([missionId]);
 b.pages.set(missionId,{id:missionId,properties:{Status:typed({select:{name:'Available'}}),'Wave 1':relation([enemyId]),'Wave 2':relation([nextId])}});
 const properties={Skills:relation(['enemy-skill']),Boss:typed({title:[{text:{content:'Gunner'}}]})};
 for(const [key,value] of Object.entries({'Max HP':110,'Current HP':440,ATK:12,DEF:5,'Magic DEF':5,'Base Accuracy %':90,'Base Dodge %':5,'Base Crit Chance %':8,'Base Crit Damage %':150}))properties[key]=typed({number:value});
 b.pages.set(nextId,{id:nextId,parent:{database_id:DB.enemies},properties});
 const next={action:'next-wave',actionId:crypto.randomUUID(),battleId:state.battleId,turn:state.turn};
 await w.accept(next);await w.run();
 assert.equal((await w.receipt(next.actionId)).operation.status,'Applied');
 const actual=JSON.parse(b.hero.properties['Battle State'].rich_text.map(x=>x.text.content).join(''));
 assert.equal(actual.enemies[0].id,nextId);
 assert.equal(actual.enemies[0].hp,138);
 assert.ok(Math.abs(actual.enemies[0].atk-14.4)<1e-9);
 assert.equal(b.pages.get(nextId).properties['Current HP'].number,440);
 assert.deepEqual(actual.hero,state.hero);
 assert.equal(b.hero.properties['Current Wave'].number,2);
 const replay={...next,actionId:crypto.randomUUID()};
 await w.accept(replay);await w.run();
 assert.equal((await w.receipt(replay.actionId)).operation.status,'Rejected');
 assert.equal(b.io.heroWrites,1);
});
test('durable duplicate commands share one receipt; competing commands are rejected',async()=>{
 const b=backend(),store=new MemoryStorage(),w=new V4Writer(store,b.request,{rng:()=>.5});
 await w.accept(input);await w.accept(input);await assert.rejects(w.accept({...input,targetId:HERO_PAGE_ID}),/Action ID/);await assert.rejects(w.accept({...input,actionId:crypto.randomUUID()}),/đang xử lý/);
 await w.run();assert.equal((await w.receipt(actionId)).operation.status,'Applied');assert.equal(b.io.heroWrites,1);assert.equal(b.io.logCreates,1);await w.accept(input);await w.run();assert.equal(b.io.heroWrites,1);
});
test('live turn uses EN and BP updated in Notion before the action',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 b.hero.properties.Energy.number=8;
 b.hero.properties['Battle Point'].number=14;
 await w.accept(input);await w.run();
 const receipt=await w.receipt(actionId);
 assert.equal(receipt.operation.status,'Applied');
 assert.equal(b.hero.properties.Energy.number,8);
 assert.equal(b.hero.properties['Battle Point'].number,11);
 assert.equal(receipt.log.combat.counters[0].attackerId,enemyId);
});
test('restart after lost HP response reconciles absolute values, never charges twice or rerolls',async()=>{
 const b=backend(),store=new MemoryStorage();let rolls=0,w=new V4Writer(store,b.request,{rng:()=>{rolls++;return .5;}});b.io.loseHeroResponse=true;await w.accept(input);await w.run();assert.equal((await w.receipt(actionId)).operation.status,'Error');assert.equal(b.io.heroWrites,1);assert.equal(rolls,6);
 w=new V4Writer(store,b.request,{rng:()=>{throw Error('rerolled');}});await w.run();assert.equal((await w.receipt(actionId)).operation.status,'Applied');assert.equal(b.io.heroWrites,1);assert.equal(b.hero.properties['Battle Point'].number,7);assert.equal(b.logs.length,1);
});
test('lost create response is recovered by Source Event Key without duplicate logs',async()=>{
 const b=backend(),store=new MemoryStorage(),w=new V4Writer(store,b.request,{rng:()=>.5});b.io.loseLogResponse=true;await w.accept(input);await w.run();await new V4Writer(store,b.request).run();assert.equal(b.io.logCreates,1);assert.equal(b.io.heroWrites,1);assert.equal((await w.receipt(actionId)).operation.status,'Applied');
});
test('receipt write failure resumes after restart and leaves HP/resources unchanged',async()=>{
 const b=backend(),store=new MemoryStorage(),w=new V4Writer(store,b.request,{rng:()=>.5});b.io.failApplied=true;await w.accept(input);await w.run();await new V4Writer(store,b.request).run();assert.equal(b.io.heroWrites,1);assert.equal((await w.receipt(actionId)).operation.status,'Applied');
});
test('external changes during partial commit block the writer; never overwrite or rollback',async()=>{
 const b=backend(),store=new MemoryStorage(),w=new V4Writer(store,b.request,{rng:()=>.5});b.io.loseHeroResponse=true;await w.accept(input);await w.run();b.hero.properties.HP.number=80;await new V4Writer(store,b.request).run();assert.match((await w.receipt(actionId)).operation.error,/Reconcile/);assert.equal(b.hero.properties.HP.number,80);assert.equal(b.io.heroWrites,1);await assert.rejects(w.accept({...input,actionId:crypto.randomUUID()}));
});
test('command accepts only intent; ignores client damage, costs and supplied hero IDs',()=>{
 const c=command({...input,damage:999999,bp:999,heroId:'attacker'});assert.equal(c.damage,undefined);assert.equal(c.bp,undefined);assert.equal(c.heroId,undefined);assert.throws(()=>command({...input,turn:NaN}));
});
test('Freeze Capsules (Chill Gadget) + Attack chain through V4Writer persists in Effect State and triggers Chilled -> Frozen -> Crit',async()=>{
 const n=number=>typed({number}),relation=ids=>typed({relation:ids.map(id=>({id}))}),select=name=>typed({select:{name}});
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const chillId='11'.repeat(16),chilledId='22'.repeat(16),frozenId='33'.repeat(16),freezeId='44'.repeat(16),invId='55'.repeat(16),nodeId='66'.repeat(16);
 b.pages.set(chillId,{id:chillId,properties:{Effect:typed({title:[{text:{content:'Chill'}}]}),'Default Duration':n(0),'Default Potency':n(null),'Default Buildup':n(25),'Threshold 1':n(75),'Threshold 2':n(100),'Threshold Effect 1':relation([chilledId]),'Threshold Effect 2':relation([frozenId])}});
 b.pages.set(chilledId,{id:chilledId,properties:{Effect:typed({title:[{text:{content:'Chilled'}}]}),'Default Duration':n(2),'Default Potency':n(15)}});
 b.pages.set(frozenId,{id:frozenId,properties:{Effect:typed({title:[{text:{content:'Frozen'}}]}),'Default Duration':n(1),'Default Potency':n(null)}});
 b.pages.set(nodeId,{id:nodeId,properties:{'Unlock Type':select('Gadget Unlock'),Gadget:relation([freezeId])}});
 b.pages.set(freezeId,{id:freezeId,parent:{database_id:DB.gadgets},properties:{Gadget:typed({title:[{text:{content:'Freeze Capsules'}}]}),'Level Req':n(1),'Required Skill Node':relation([nodeId]),'Rules Ready':typed({checkbox:true}),'Off-turn':typed({checkbox:true}),'Gadget Use':select('Active'),Cooldown:n(0),'Combat Target':select('Single Enemy'),'Combat Effects':relation([chillId])}});
 b.pages.set(invId,{id:invId,parent:{database_id:DB.inventory},properties:{Hero:relation([HERO_PAGE_ID]),Gadget:relation([freezeId]),Quantity:n(3),State:select('Owned')}});
 b.hero.properties.Level=n(5);
 b.hero.properties['Learned Nodes']=relation([nodeId]);
 b.hero.properties['Gadgets Slot 1']=relation([freezeId]);
 b.hero.properties['Gadgets Slot 2']=relation([]);
 b.hero.properties['Energy Reset Date']=typed({date:{start:localDay()}});
 b.pages.set(DB.heroProfile,{id:DB.heroProfile,properties:{}});
 b.hero.properties['Gadget Usage Date']=typed({date:{start:localDay()}});
 b.hero.properties['Gadget Uses Today']=n(0);
 Object.assign(b.pages.get(skillId).properties,{Power:n(10),Cooldown:n(0),'Scaling Stat':select('None'),Trigger:select('On Hit'),'Combat Effects':relation([chillId])});
 const runtime=()=>JSON.parse(b.hero.properties[RUNTIME].rich_text.map(x=>x.text.content).join(''));

 const act=async payload=>{const id=crypto.randomUUID();await w.accept({...payload,actionId:id});await w.run();const receipt=await w.receipt(id);assert.equal(receipt.operation.status,'Applied',receipt.operation.error);return receipt;};
 for(const meter of [25,50]){
  await act({action:'use-gadget',gadgetId:freezeId,targetId:enemyId,battleId,turn:0});
  assert.equal(runtime().enemies[0].effects.find(e=>e.name==='Chill').meter,meter);
  assert.equal(runtime().turn,0);
 }
 assert.equal(b.pages.get(invId).properties.Quantity.number,1);

 await act({skillId,targetId:enemyId,battleId,turn:0});
 assert.equal(runtime().enemies[0].effects.find(e=>e.name==='Chilled').remaining,2);
 const frozen=await act({skillId,targetId:enemyId,battleId,turn:1});
 assert.deepEqual(frozen.log.combat.skipped,[{targetId:enemyId,reason:'Frozen'}]);
 assert.equal(runtime().enemies[0].effects.some(e=>e.name==='Chilled'),false);
 assert.equal(runtime().enemies[0].effects.find(e=>e.name==='Frozen').critPending,true);

 const critical=await act({skillId,targetId:enemyId,battleId,turn:2});
 assert.equal(critical.log.combat.hits[0].outcome,'Crit');
 assert.equal(runtime().enemies[0].effects.some(e=>e.name==='Frozen'),false);
});
