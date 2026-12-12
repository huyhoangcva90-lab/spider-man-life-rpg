import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,localDay,damage,resolveTurn,convertEnergy} from '../server/v4/combat.mjs';
import {V4Writer,command} from '../server/v4/writer.mjs';
import {stateProperties,RUNTIME} from '../server/v4/notion.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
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
 const state=fixture(),hero={id:HERO_PAGE_ID,parent:{database_id:'hero-db'},properties:Object.fromEntries(Object.entries(stateProperties(state)).map(([k,v])=>[k,typed(v)]))};hero.properties['Skill Slot 1']={type:'relation',relation:[{id:skillId}]};
 const skill={id:skillId,parent:{database_id:DB.combatSkills},properties:Object.fromEntries(Object.entries({Skill:{title:[{text:{content:'Shock'}}]},'Skill Type':{select:{name:'Active'}},Target:{select:{name:'Single Enemy'}},'Damage Class':{select:{name:'Magical'}},Power:{number:50},'Scaling Stat':{select:{name:'INT'}},'V4 Scaling Rate':{number:1},'BP Cost':{number:3},'Focus Cost':{number:2},Cooldown:{number:3},'V4 Cost Ready':{checkbox:true},'Combat Effects':{relation:[]}}).map(([k,v])=>[k,typed(v)]))};
 const logs=[],pages=new Map([[HERO_PAGE_ID,hero],[skillId,skill]]),io={heroWrites:0,logCreates:0,loseHeroResponse:false,loseLogResponse:false,failApplied:false};
 pages.set(enemyId,{id:enemyId,parent:{database_id:DB.enemies},properties:{Skills:{type:'relation',relation:[{id:'enemy-skill'}]}}});
 const enemySkill=structuredClone(skill);enemySkill.id='enemy-skill';enemySkill.properties.Power.number=45;enemySkill.properties['Damage Class'].select.name='Physical';enemySkill.properties.Cooldown.number=1;pages.set('enemy-skill',enemySkill);
 const request=async(path,options={})=>{
  const body=options.body?JSON.parse(options.body):{},method=options.method||'GET';let data;
  if(path.endsWith('/query'))data={results:logs.filter(p=>p.properties['Source Event Key'].rich_text[0].text.content===body.filter.rich_text.equals),has_more:false};
  else if(path==='/v1/pages'&&method==='POST'){io.logCreates++;data={id:crypto.randomUUID(),parent:{database_id:GAME_LOG_DATABASE_ID},properties:Object.fromEntries(Object.entries(body.properties).map(([k,v])=>[k,typed(v)]))};pages.set(data.id,data);logs.push(data);if(io.loseLogResponse){io.loseLogResponse=false;throw Error('lost create response');}}
  else {const id=path.slice('/v1/pages/'.length);data=pages.get(id);if(!data)throw Error('Unknown test page '+path);if(method==='PATCH'){
   if(io.failApplied&&body.properties['Resolution Status']?.select?.name==='Applied'){io.failApplied=false;throw Error('lost receipt write');}
   for(const [k,v]of Object.entries(body.properties))data.properties[k]=typed(v);
   if(id===HERO_PAGE_ID){io.heroWrites++;if(io.loseHeroResponse){io.loseHeroResponse=false;throw Error('lost HP response');}}
  }}
  return {ok:true,status:200,json:async()=>structuredClone(data)};
 };
 return {request,io,hero,logs,pages};
}
test('next wave uses confirmed Notion roster, retains resources and rejects replay',async()=>{
 const b=backend(),w=new V4Writer(new MemoryStorage(),b.request,{rng:()=>.5});
 const state=fixture(),missionId=crypto.randomUUID(),nextId=crypto.randomUUID();
 state.wave=1;state.missionId=missionId;state.status='Victory';state.enemies[0].hp=0;
 for(const [key,value] of Object.entries(stateProperties(state)))b.hero.properties[key]=typed(value);
 const relation=ids=>typed({relation:ids.map(id=>({id}))});
 b.hero.properties['🚨 Missions']=relation([missionId]);
 b.pages.set(missionId,{id:missionId,properties:{Status:typed({select:{name:'Available'}}),'Wave 1':relation([enemyId]),'Wave 2':relation([nextId])}});
 const properties={Skills:relation(['enemy-skill']),Boss:typed({title:[{text:{content:'Gunner'}}]})};
 for(const [key,value] of Object.entries({'Max HP':110,ATK:12,DEF:5,'Magic DEF':5,'Base Accuracy %':90,'Base Dodge %':5,'Base Crit Chance %':8,'Base Crit Damage %':150}))properties[key]=typed({number:value});
 b.pages.set(nextId,{id:nextId,parent:{database_id:DB.enemies},properties});
 const next={action:'next-wave',actionId:crypto.randomUUID(),battleId:state.battleId,turn:state.turn};
 await w.accept(next);await w.run();
 assert.equal((await w.receipt(next.actionId)).operation.status,'Applied');
 const actual=JSON.parse(b.hero.properties['V4 Battle State'].rich_text.map(x=>x.text.content).join(''));
 assert.equal(actual.enemies[0].id,nextId);
 assert.equal(actual.enemies[0].hp,110);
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
