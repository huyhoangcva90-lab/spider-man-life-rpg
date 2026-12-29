import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,localDay,resolveTurn} from '../server/v4/combat.mjs';
import {liveSkillReason,liveEffectLabel,expiredOngoingBattle} from '../battle-lab/live-notion.mjs';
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
test('Break buildup is boss-only, requires a hit, resets at the configured threshold and skips exactly one counter',()=>{
 const s=state(),enemy=s.enemies[0];
 const effect={id:'break',name:'Break Buildup',duration:0,buildup:15,thresholdEffect:{id:'broken',name:'Broken',duration:1}};
 s.skills[0].effects=[effect];
 assert.equal(use(s).result.effectEvents.length,0);
 enemy.breakMax=25;
 s.hero.stats.accuracy=0;
 assert.equal(use(s).result.effectEvents.length,0);
 s.hero.stats.accuracy=100;
 const first=use(s);
 assert.equal(first.state.enemies[0].breakMeter,15);
 assert.equal(first.result.counters.length,1);
 first.state.enemies[0].effects.push({id:'stun',name:'Stun',remaining:1});
 const next=use(first.state);
 assert.equal(next.state.enemies[0].breakMeter,0);
 assert.deepEqual(next.result.skipped,[{targetId:'enemy',reason:'Broken'}]);
 assert.equal(next.result.counters.length,0);
 assert.equal(wait(next.state).result.counters.length,1);
});
test('Burn reduces outgoing direct damage without altering base ATK or double scaling DoT',()=>{
 const s=state();s.enemies[0].atk=20;s.enemies[0].effects=[{id:'burn',name:'Burn',remaining:3,potency:10,secondary:10,born:-1}];const r=wait(s);assert.equal(r.result.counters[0].damage,18);assert.equal(r.result.effectDamage,10);assert.equal(r.state.enemies[0].atk,20);
});
test('outgoing modifiers combine once and Vulnerable modifies the direct hit before Barrier',()=>{
 const s=state();
 s.hero.effects=[
  {name:'Strengthened',potency:30,remaining:2},
  {name:'Weakened',potency:10,remaining:2},
  {name:'Burn',potency:7,secondary:10,remaining:2}
 ];
 s.enemies[0].effects=[{name:'Vulnerable',potency:25,remaining:2}];
 s.enemies[0].barrier=20;
 Object.assign(s.skills[0],{power:80,cls:'Physical'});
 const r=use(s);
 assert.equal(r.result.hits[0].damage,90);
 assert.equal(r.result.hits[0].absorbed,20);
 assert.equal(r.result.effectDamage,7);
 assert.equal(s.enemies[0].barrier,20);
});
test('Corrosion stacks per target and lowers physical defense without altering Magic DEF',()=>{
 const s=state(),corrosion={id:'corrosion',name:'Corrosion',potency:5,secondary:5,duration:4,maxStacks:5};
 Object.assign(s.enemies[0].stats,{def:100,mdef:100});
 s.enemies[0].effects=[
  {...corrosion,remaining:1,stacks:5},
  {name:'Armor Break',potency:20,remaining:2}
 ];
 Object.assign(s.skills[0],{power:100,cls:'Physical',effects:[corrosion]});
 const physical=use(s);
 assert.equal(physical.result.hits[0].damage,64);
 assert.equal(physical.result.effectDamage,25);
 assert.equal(physical.state.enemies[0].effects[0].stacks,5);
 assert.equal(physical.state.enemies[0].effects[0].remaining,3);
 assert.equal(physical.state.enemies[0].stats.def,100);
 s.skills[0].cls='Magical';
 assert.equal(use(s).result.hits[0].damage,50);
});
test('Marked and Exposed improve rolls against their target, including critical damage',()=>{
 const s=state();
 Object.assign(s.hero.stats,{accuracy:45,critChance:45});
 s.enemies[0].effects=[
  {name:'Marked / Spider-Tracer',potency:15,remaining:2},
  {name:'Exposed',potency:10,secondary:20,remaining:2}
 ];
 Object.assign(s.skills[0],{power:100,cls:'Physical'});
 const r=use(s);
 assert.equal(r.result.hits[0].accuracy,60);
 assert.equal(r.result.hits[0].outcome,'Crit');
 assert.equal(r.result.hits[0].damage,170);
 assert.equal(r.result.counters[0].outcome,'Hit');
});
test('healing modifiers apply on their final turn regardless of effect order',()=>{
 const s=state();
 s.hero.hp=100;
 s.enemies[0].skills=[];
 s.hero.effects=[
  {name:'Anti-Heal',potency:40,remaining:1},
  {name:'Healing Amplification',potency:25,remaining:1},
  {name:'Regeneration',potency:20,remaining:2}
 ];
 const first=wait(s);
 assert.equal(first.state.hero.hp,117);
 s.hero.effects.reverse();
 assert.equal(wait(s).state.hero.hp,117);
 assert.equal(wait(first.state).state.hero.hp,137);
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
 const p={'Engine Enabled':true,'Battle Status':'Ongoing'},h={bp:0,focus:100,cooldowns:{skill:2}},s={id:'skill',visual:{key:'native-combo'},'Cost Ready':true,'BP Cost':1};assert.match(liveSkillReason(p,h,s),/2 lượt/);h.cooldowns.skill=0;assert.equal(liveSkillReason(p,h,s),'Thiếu BP.');s.visual=null;assert.equal(liveSkillReason(p,h,s),'Chưa liên kết hoạt ảnh.');assert.equal(liveEffectLabel([{name:'Shock',remaining:1,meter:50}]),'Shock 1 lượt · 50/100');
});
test('expired battle recovery becomes available at Vietnam midnight, only for a confirmed ongoing battle',()=>{
 const view={profile:{'Battle Status':'Ongoing'},writerEnabled:true,runtime:{day:'2026-12-13'}};
 const midnight=Date.parse('2026-12-14T00:00:00+07:00');
 assert.equal(expiredOngoingBattle(view,midnight-1),false);
 assert.equal(expiredOngoingBattle(view,midnight),true);
 assert.equal(expiredOngoingBattle({...view,writerEnabled:false},midnight),false);
 assert.equal(expiredOngoingBattle({...view,runtime:null},midnight),false);
 assert.equal(expiredOngoingBattle({...view,profile:{'Battle Status':'Victory'}},midnight),false);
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
test('Frozen skips one boss action and guarantees Hit + Crit on the next direct damage hit without stacking',()=>{
 const s=state();
 s.skills[0]={...s.skills[0],effects:[{id:'frozen',name:'Frozen',duration:1,potency:null}]};
 const applied=use(s);
 assert.equal(applied.result.skipped.length,1);
 assert.equal(applied.result.skipped[0].reason,'Frozen');
 assert.equal(applied.result.counters.length,0);
 assert.equal(applied.state.enemies[0].effects[0].skipPending,false);
 assert.equal(applied.state.enemies[0].effects[0].critPending,true);
 // 0-damage skill and DoT do not consume Frozen critPending.
 applied.state.skills[0].effects=[];
 const zero=use(applied.state);
 assert.equal(zero.state.enemies[0].effects[0].critPending,true);
 assert.equal(zero.result.counters.length,1);
 // Next direct damage hit forces Hit + Crit even with 0 accuracy and 100 dodge, then removes Frozen.
 zero.state.hero.stats.accuracy=0;
 zero.state.enemies[0].stats.dodge=100;
 Object.assign(zero.state.skills[0],{power:40,cls:'Physical',effects:[]});
 const strikeRes=use(zero.state);
 assert.equal(strikeRes.result.hits[0].outcome,'Crit');
 assert.equal(strikeRes.result.hits[0].damage,60);
 assert.equal(strikeRes.state.enemies[0].effects.length,0);
});
test('Frozen on Hero grants guaranteed Crit against Hero without skipping Hero turn',()=>{
 const s=state();
 s.enemies[0].skills[0]={...s.enemies[0].skills[0],trigger:'On Hit',effects:[{id:'frozen',name:'Frozen',duration:1,potency:null}]};
 const r=wait(s);
 assert.equal(r.state.hero.effects[0].skipPending,false);
 assert.equal(r.state.hero.effects[0].critPending,true);
 r.state.enemies[0].skills[0].effects=[];
 r.state.hero.stats.dodge=100;
 r.state.enemies[0].stats.accuracy=0;
 const next=wait(r.state);
 assert.equal(next.result.counters[0].outcome,'Crit');
 assert.equal(next.state.hero.effects.length,0);
});
test('Chill loader reads Threshold Effect 1/2 and threshold numbers, builds Chilled at >=75 and Frozen at 100 discarding excess',async()=>{
 const num=number=>({type:'number',number}),title=content=>({type:'title',title:[{text:{content}}]}),select=name=>({type:'select',select:{name}}),rel=ids=>({type:'relation',relation:ids.map(id=>({id}))});
 const pages={
  skill:{id:'skill',parent:{database_id:DB.combatSkills},properties:{Skill:title('Cryo Strike'),'Skill Type':select('Active'),Target:select('Single Enemy'),'Damage Class':select('Physical'),Power:num(10),'Scaling Rate':num(0),'BP Cost':num(1),'Focus Cost':num(0),Cooldown:num(0),Trigger:select('On Hit'),'Cost Ready':{type:'checkbox',checkbox:true},'Combat Effects':rel(['chill'])}},
  chill:{id:'chill',properties:{Effect:title('Chill'),'Default Duration':num(0),'Default Potency':num(null),'Default Buildup':num(25),'Threshold 1':num(75),'Threshold 2':num(100),'Threshold Effect 1':rel(['chilled']),'Threshold Effect 2':rel(['frozen'])}},
  chilled:{id:'chilled',properties:{Effect:title('Chilled'),'Default Duration':num(2),'Default Potency':num(15)}},
  frozen:{id:'frozen',properties:{Effect:title('Frozen'),'Default Duration':num(1),'Default Potency':num(null)}}
 };
 const [loaded]=await loadCombatSkills(async path=>pages[path.split('/').pop()],['skill']);
 assert.equal(loaded.effects[0].threshold1,75);
 assert.equal(loaded.effects[0].threshold2,100);
 assert.equal(loaded.effects[0].thresholdEffect1.name,'Chilled');
 assert.equal(loaded.effects[0].thresholdEffect2.name,'Frozen');

 let s=state();
 s.skills=[loaded];
 s=use(s).state; // 25
 s=use(s).state; // 50
 assert.equal(s.enemies[0].effects.some(e=>e.name==='Chilled'),false);
 const at75=use(s); // 75 -> Chilled 2 turns
 const chilled=at75.state.enemies[0].effects.find(e=>e.name==='Chilled');
 assert.ok(chilled);
 assert.equal(chilled.remaining,2);
 assert.equal(chilled.potency,15);
 assert.equal(at75.result.effectEvents.filter(event=>event.name==='Chilled').length,1);
 const next=wait(at75.state);
 assert.equal(next.state.enemies[0].effects.find(effect=>effect.name==='Chilled').remaining,1);
 assert.equal(next.result.effectEvents.some(event=>event.name==='Chilled'),false);
 const expired=wait(next.state);
 assert.equal(expired.state.enemies[0].effects.some(effect=>effect.name==='Chilled'),false);
 assert.equal(expired.state.enemies[0].effects.find(effect=>effect.name==='Chill').meter,75);
 // Next hit with +30 buildup (105 >= 100) triggers Frozen, deletes Chilled, and resets Chill meter to 0 discarding excess.
 at75.state.skills[0].effects[0].buildup=30;
 const at100=use(at75.state);
 assert.equal(at100.state.enemies[0].effects.some(e=>e.name==='Chilled'),false);
 assert.equal(at100.state.enemies[0].effects.some(e=>e.name==='Chill'),false);
 const frozen=at100.state.enemies[0].effects.find(e=>e.name==='Frozen');
 assert.ok(frozen);
 assert.equal(frozen.skipPending,false);
 assert.equal(frozen.critPending,true);
 assert.equal(at100.result.skipped[0].reason,'Frozen');
});
test('Frozen critPending is NOT consumed when rounded damage is 0 or Barrier absorbs all HP loss',()=>{
 const s=state();
 s.enemies[0].effects=[{id:'frozen',name:'Frozen',remaining:1,skipPending:false,critPending:true,born:-1}];
 s.enemies[0].stats.def=10000; // raw 1 -> Math.floor(1 * 0.2 * 1.5) = 0
 Object.assign(s.skills[0],{power:1,cls:'Physical'});
 const zeroRounded=use(s);
 assert.equal(zeroRounded.result.hits[0].damage,0);
 assert.equal(zeroRounded.state.enemies[0].effects[0].critPending,true);

 // Full Barrier absorption (loss === 0, absorbed > 0) also preserves critPending per doc rule.
 zeroRounded.state.enemies[0].stats.def=0;
 zeroRounded.state.enemies[0].barrier=100;
 zeroRounded.state.skills[0].power=40; // Crit = 60, absorbed = 60, loss = 0
 const barrierAbsorbed=use(zeroRounded.state);
 assert.equal(barrierAbsorbed.result.hits[0].absorbed,60);
 assert.equal(barrierAbsorbed.result.hits[0].damage,0);
 assert.equal(barrierAbsorbed.state.enemies[0].barrier,40);
 assert.equal(barrierAbsorbed.state.enemies[0].effects[0].critPending,true);

 // Next direct hit dealing real HP loss consumes critPending.
 barrierAbsorbed.state.enemies[0].barrier=0;
 const hpHit=use(barrierAbsorbed.state);
 assert.equal(hpHit.result.hits[0].outcome,'Crit');
 assert.equal(hpHit.result.hits[0].damage,60);
 assert.equal(hpHit.state.enemies[0].effects.length,0);
});

test('Auto-Dodge triggers 0-BP On Dodge Reaction skills without spending a player turn',()=>{
 const s=state();
 s.hero.stats.dodge=100;
 s.hero.focus=20;
 s.skills.push(
  {id:'perfect-dodge',type:'Reaction',target:'Self',ready:true,power:0,scaling:'None',cls:'None',bp:0,focus:0,cooldown:0,trigger:'On Dodge',focusGain:10,effects:[]},
  {id:'web-counter',type:'Reaction',target:'Single Enemy',ready:true,power:40,scaling:'None',cls:'Physical',bp:0,focus:0,cooldown:0,trigger:'On Dodge',effects:[{id:'web',name:'Webbed',duration:1,potency:25}]}
 );
 const r=wait(s);
 assert.equal(r.result.counters[0].outcome,'Dodge');
 assert.equal(r.state.hero.focus,30);
 const counterHits=r.result.hits.filter(h=>h.reaction&&h.trigger==='On Dodge');
 assert.equal(counterHits.length,2);
 assert.equal(r.state.enemies[0].hp,460);
 assert.ok(r.state.enemies[0].effects.some(e=>e.name==='Webbed'));
});

test('Cleanse removes debuffs and Anti-Venom deals 1.5x damage + 2x Break Buildup vs Symbiote',()=>{
 const s=state();
 s.hero.effects=[{id:'burn',name:'Burn',remaining:2,potency:10,born:0},{id:'poison',name:'Poison',remaining:0,potency:5,stacks:2,born:0}];
 s.skills[0]={id:'skill',type:'Active',target:'Self',ready:true,power:0,scaling:'None',cls:'None',bp:1,focus:0,cooldown:0,trigger:'On Use',effects:[{id:'cleanse',name:'Cleanse',duration:0,potency:0}]};
 const cleansed=use(s);
 assert.equal(cleansed.state.hero.effects.length,0);
 assert.ok(cleansed.result.effectEvents.some(e=>e.name==='Cleanse'&&e.removed===2));

 cleansed.state.enemies[0].name='Symbiote — Brute';
 cleansed.state.enemies[0].breakMax=50;
 cleansed.state.skills[0]={id:'skill',type:'Active',target:'Single Enemy',ready:true,power:100,scaling:'None',cls:'True',bp:1,focus:0,cooldown:0,trigger:'On Hit',antiSymbiote:true,effects:[{id:'brk',name:'Break Buildup',duration:0,buildup:20,thresholdEffect:{id:'broken',name:'Broken',duration:1}}]};
 const struck=use(cleansed.state);
 assert.equal(struck.result.hits[0].damage,150);
 assert.equal(struck.state.enemies[0].breakMeter,40);
});

test('Enemy nextIntent flags heavy Ultimate moves for Spider-Sense warning',()=>{
 const s=state();
 s.enemies[0].skills=[{id:'boss-ult',name:'Maximum Havoc',type:'Ultimate',power:150,cls:'Physical',cooldown:1,effects:[]}];
 const r=wait(s);
 assert.equal(r.state.enemies[0].nextIntent,null);
 s.enemies[0].skills.push({id:'boss-jab',name:'Jab',type:'Basic',power:60,cls:'Physical',cooldown:0,effects:[]});
 const r2=wait(s);
 assert.equal(r2.state.enemies[0].nextIntent.heavy,false);
 assert.equal(r2.state.enemies[0].nextIntent.skillId,'boss-jab');
 const s2=state();
 s2.enemies[0].skills=[{id:'boss-ult',name:'Maximum Havoc',type:'Ultimate',power:150,cls:'Physical',cooldown:0,effects:[]}];
 const r3=wait(s2);
 assert.equal(r3.result.intents[0].heavy,true);
 assert.equal(r3.state.enemies[0].nextIntent.heavy,true);
});
