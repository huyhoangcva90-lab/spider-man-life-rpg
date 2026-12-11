import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,localDay,resolveTurn} from '../server/v4/combat.mjs';
import {liveSkillReason,liveEffectLabel} from '../battle-lab/live-notion.mjs';
import {loadCombatSkills} from '../server/v4/notion.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {publicGameRecord} from '../js/integrations/notion/NotionGameAuthority.mjs';
const stats={def:0,mdef:0,accuracy:100,dodge:0,critChance:0,critDamage:150};
const move={id:'skill',type:'Active',target:'Single Enemy',ready:true,power:0,scaling:'None',cls:'None',bp:1,focus:0,cooldown:0,trigger:'On Use',effects:[]};
function state(){return {version:VERSION,day:localDay(),battleId:'battle',status:'Ongoing',turn:0,attributes:{},hero:{id:'hero',hp:200,maxHp:200,bp:100,energy:10,focus:100,barrier:0,stats:{...stats},effects:[],cooldowns:{}},skills:[structuredClone(move)],enemies:[{id:'enemy',hp:500,maxHp:500,atk:10,barrier:0,stats:{...stats},effects:[],cooldowns:{},skills:[{id:'primary',power:100,cls:'Physical',cooldown:0,effects:[]}]}]};}
const use=(s,opts={})=>resolveTurn(s,{battleId:s.battleId,turn:s.turn,skillId:'skill',targetId:s.skills[0].target==='Self'?'hero':'enemy'},{rng:()=>.5,...opts});
const wait=s=>resolveTurn(s,{battleId:s.battleId,turn:s.turn},{wait:true,rng:()=>.5});
test('cooldown blocks exactly three other turns without charging a rejected action',()=>{
 let s=state();s.skills[0].cooldown=3;s=use(s).state;
 for(const remaining of [3,2,1]){assert.equal(s.hero.cooldowns.skill,remaining);const bp=s.hero.bp;assert.throws(()=>use(s),/đang hồi/);assert.equal(s.hero.bp,bp);s=wait(s).state;}
 assert.equal(s.hero.cooldowns.skill,0);assert.equal(use(s).state.hero.bp,98);
});
test('a cooling primary attack falls back to the linked basic skill; no free enemy turn',()=>{
 let s=state();s.enemies[0].skills[0].cooldown=1;s.enemies[0].skills.push({id:'basic',power:50,cls:'Physical',cooldown:0,effects:[]});
 const moves=[];for(let i=0;i<3;i++){const r=wait(s);moves.push(r.result.counters[0].skillId);s=r.state;}assert.deepEqual(moves,['primary','basic','primary']);assert.equal(s.hero.hp,175);
});
test('enemy Stun consumes exactly one action, including when applied in current hero turn',()=>{
 const s=state();s.skills[0].effects=[{id:'stun',name:'Stun',duration:1,potency:10}];const r=use(s);assert.equal(r.result.counters.length,0);assert.equal(r.result.skipped[0].reason,'Stun');assert.equal(r.state.enemies[0].effects.length,0);assert.equal(wait(r.state).result.counters.length,1);
});
test('hero Stun costs 10 EN once, allows a funded BP action, and does not double charge',()=>{
 const s=state();s.hero.effects=[{id:'stun',name:'Stun',remaining:1,potency:10,born:-1}];const r=use(s);assert.equal(r.state.hero.energy,0);assert.equal(r.state.hero.bp,99);assert.equal(r.result.effectEvents[0].energyLoss,10);assert.equal(use(r.state).state.hero.energy,0);
});
test('Webbed reduces dodge, never cancels counter, and expires after the next hero action',()=>{
 const s=state();s.enemies[0].stats.dodge=30;s.skills[0].effects=[{id:'web',name:'Webbed',duration:1,potency:25}];const r=use(s);assert.equal(r.result.counters.length,1);const next=wait(r.state);assert.equal(next.state.enemies[0].effects.length,0);
 r.state.skills[0].effects=[];assert.equal(use(r.state).result.hits[0].dodgeChance,5);
});
test('Shock threshold creates one Stun, resets meter, and preserves the DoT record',()=>{
 const s=state(),effect={id:'shock',name:'Shock',duration:2,potency:8,buildup:25,stunId:'stun'};s.enemies[0].effects=[{...effect,remaining:1,meter:75,stacks:1,born:-1}];s.skills[0].effects=[effect];const r=use(s);assert.equal(r.result.counters.length,0);assert.equal(r.state.enemies[0].effects.find(e=>e.name==='Shock').meter,25);assert.equal(r.result.skipped.length,1);assert.equal(wait(r.state).result.counters.length,1);
});
test('missed Shock does not grant its on-hit meter; the genuine DoT tick still grants meter',()=>{
 const s=state();s.hero.stats.accuracy=0;s.skills[0].effects=[{id:'shock',name:'Shock',duration:2,potency:8,buildup:25,stunId:'stun'}];const r=use(s);assert.equal(r.result.hits[0].outcome,'Miss');assert.equal(r.state.enemies[0].effects[0].meter,25);assert.equal(r.result.effectDamage,8);
});
test('Web meter only builds on hit and turns 100 into Webbed without inventing damage',()=>{
 const s=state(),effect={id:'meter',name:'Web Buildup',duration:0,potency:20,thresholdEffect:{id:'web',name:'Webbed',duration:1,potency:25}};s.skills[0].effects=[effect];s.enemies[0].effects=[{...effect,remaining:0,meter:80,stacks:1,born:-1}];const r=use(s);assert.equal(r.state.enemies[0].hp,500);assert.ok(r.state.enemies[0].effects.some(e=>e.name==='Webbed'));assert.equal(r.result.counters.length,1);
 s.hero.stats.accuracy=0;s.enemies[0].effects=[];assert.equal(use(s).state.enemies[0].effects.length,0);
});
test('Bleed stacks cap at five and tick once at potency times stacks',()=>{
 const s=state(),e={id:'bleed',name:'Bleed',duration:3,potency:6,maxStacks:5};s.skills[0].effects=[e];s.enemies[0].effects=[{...e,remaining:1,stacks:5,born:-1}];const r=use(s);assert.equal(r.result.effectDamage,30);assert.equal(r.state.enemies[0].hp,470);assert.equal(r.state.enemies[0].effects[0].stacks,5);
});
test('Poison decays one stack per tick independently of duration',()=>{
 const s=state();s.enemies[0].effects=[{id:'poison',name:'Poison',remaining:0,potency:1,stacks:3,born:-1}];const r=wait(s);assert.equal(r.state.enemies[0].hp,497);assert.equal(r.state.enemies[0].effects[0].stacks,2);
});
test('Burn reduces outgoing direct damage without altering base ATK or double scaling DoT',()=>{
 const s=state();s.enemies[0].atk=20;s.enemies[0].effects=[{id:'burn',name:'Burn',remaining:3,potency:10,secondary:10,born:-1}];const r=wait(s);assert.equal(r.result.counters[0].damage,18);assert.equal(r.result.effectDamage,10);assert.equal(r.state.enemies[0].atk,20);
});
test('Regeneration adds duration, keeps stronger potency and cannot revive a dead actor',()=>{
 const s=state();s.hero.hp=50;s.enemies[0].skills=[];s.skills[0].target='Self';s.skills[0].effects=[{id:'regen',name:'Regeneration',duration:3,potency:12}];s.hero.effects=[{id:'regen',name:'Regeneration',remaining:2,potency:8,born:-1}];const r=use(s);assert.equal(r.state.hero.hp,62);assert.equal(r.state.hero.effects[0].remaining,4);
 s.enemies[0].hp=0;s.enemies[0].effects=[{id:'regen',name:'Regeneration',remaining:3,potency:12}];assert.equal(wait(s).state.enemies[0].hp,0);
});
test('Barrier absorbs only actual damage and expires without adding real HP',()=>{
 let s=state();s.hero.hp=50;s.enemies[0].atk=15;s.skills[0].target='Self';s.skills[0].effects=[{id:'barrier',name:'Barrier',duration:3,potency:40}];s=use(s).state;assert.equal(s.hero.barrier,25);assert.equal(s.hero.hp,50);s=wait(s).state;assert.equal(s.hero.barrier,10);s=wait(s).state;assert.equal(s.hero.barrier,0);assert.equal(s.hero.hp,45);
});
test('self Reaction changes the actual dodge roll, costs BP, and records its effect',()=>{
 const s=state();s.skills[0]={...s.skills[0],type:'Reaction',target:'Self',effects:[{id:'sense',name:'Spider-Sense',duration:1,potency:50}]};const r=use(s,{rng:()=>.4});assert.equal(r.result.counters[0].outcome,'Dodge');assert.equal(r.result.counters[0].dodgeChance,50);assert.equal(r.state.hero.hp,200);assert.equal(r.state.hero.bp,99);assert.equal(r.result.effectEvents[0].name,'Spider-Sense');assert.equal(r.state.hero.effects.length,0);
});
test('live UI shows authoritative cooldown before resource shortage, never enables an unmapped skill',()=>{
 const p={'V4 Engine Enabled':true,'Battle Status':'Ongoing'},h={bp:0,focus:100,cooldowns:{skill:2}},s={id:'skill',visual:{key:'native-combo'},'V4 Cost Ready':true,'BP Cost':1};assert.match(liveSkillReason(p,h,s),/2 lượt/);h.cooldowns.skill=0;assert.equal(liveSkillReason(p,h,s),'Thiếu BP.');s.visual=null;assert.equal(liveSkillReason(p,h,s),'Chưa liên kết hoạt ảnh.');assert.equal(liveEffectLabel([{name:'Shock',remaining:1,meter:50}]),'Shock 1 lượt · 50/100');
});
test('Notion loader normalizes All Enemies and accepts only scoped numeric effect overrides',async()=>{
 const rich=content=>({type:'rich_text',rich_text:[{text:{content}}]}),select=name=>({type:'select',select:{name}}),num=number=>({type:'number',number});
 const skill={id:'skill',parent:{database_id:DB.combatSkills},properties:{Skill:{type:'title',title:[{text:{content:'Defense'}}]},Target:select('All Enemies'),'Combat Effects':{type:'relation',relation:[{id:'sense'}]},'Effect Parameters':rich(JSON.stringify({version:1,effects:{sense:{potency:50,duration:1}}}))}};
 const effect={id:'sense',properties:{Effect:{type:'title',title:[{text:{content:'Spider-Sense'}}]},'Default Duration':num(1),'Default Potency':num(null)}};
 const call=async path=>path.endsWith('/skill')?skill:effect;
 const [loaded]=await loadCombatSkills(call,['skill']);assert.equal(loaded.target,'Area');assert.equal(loaded.effects[0].potency,50);
 skill.properties['Effect Parameters']=rich(JSON.stringify({version:1,effects:{other:{potency:999}}}));await assert.rejects(loadCombatSkills(call,['skill']),/override/);
 skill.properties['Effect Parameters']=rich(JSON.stringify({version:1,effects:{sense:{duration:1.5}}}));await assert.rejects(loadCombatSkills(call,['skill']),/nguyên/);
});
test('public Game Log shows verified combat events without exposing arbitrary JSON fields',()=>{
 const rich=content=>({type:'rich_text',rich_text:[{text:{content}}]});
 const record=publicGameRecord({id:'log',properties:{'Source Event Key':rich('combat-v4:action'),'Combat Result':rich(JSON.stringify({notes:'private',effectEvents:[{targetId:'hero',name:'Spider-Sense',potency:50,secret:'private'}],counters:[{outcome:'Dodge',damage:0,dodgeChance:58,notes:'private'}]}))}},'logs');
 assert.equal(record.combat.effectEvents[0].potency,50);assert.equal(record.combat.counters[0].dodgeChance,58);assert.doesNotMatch(JSON.stringify(record),/private|secret|notes/);
});
