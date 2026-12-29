// Authoritative V4 turn resolver. Inputs are server snapshots, never browser stats.
import {sameId} from '../../js/integrations/notion/NotionGameAuthority.mjs';
export const VERSION='spider-v4.1';
export const fail=message=>Object.assign(Error(message),{status:409});
export function number(value,label){if(!Number.isFinite(value)||value<0)throw fail('Chưa cấu hình '+label);return value;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const localDay=(now=Date.now())=>new Date(now+7*3600000).toISOString().slice(0,10);
export function damage({raw,cls,def,mdef,barrier,hp,crit=false,critDamage=150,pierce=0,bonus=0}){
 for(const [k,v]of Object.entries({raw,def,mdef,barrier,hp,critDamage,pierce,bonus}))number(v,k);
 const mult=d=>Math.max(.2,100/(100+d*(1-clamp(pierce,0,100)/100)));
 const m={Physical:mult(def),Magical:mult(mdef),Hybrid:(mult(def)+mult(mdef))/2,True:1,None:0}[cls];
 if(m===undefined)throw fail('Damage Class chưa hỗ trợ.');
 const total=Math.floor(raw*m*(crit?critDamage/100:1)*(1+bonus/100)),absorbed=Math.min(barrier,total),loss=Math.min(hp,total-absorbed);
 return {hp:hp-loss,barrier:barrier-absorbed,loss,absorbed};
}
const supportedEffects=new Set([
 'Webbed','Web Buildup','Shock','Stun','Bleed','Burn','Poison','Regeneration',
 'Spider-Sense','Smoke','Guarded','Barrier','Airborne','Strengthened','Weakened',
 'Vulnerable','Armor Break','Corrosion','Marked / Spider-Tracer','Exposed',
 'Anti-Heal','Healing Amplification','Break Buildup','Chill','Chilled','Frozen',
 'Cleanse'
]);
const cleanseDebuffs=new Set(['Burn','Poison','Bleed','Corrosion','Weakened','Vulnerable','Armor Break','Chilled','Webbed','Web Buildup','Shock']);
export function validateEffects(skills){for(const s of skills){if(s.effects?.length&&!['On Use','On Hit','On Crit','On Dodge','On Hit Taken',null,''].includes(s.trigger))throw fail('Trigger chưa hỗ trợ: '+s.trigger);for(const e of s.effects||[])if(!supportedEffects.has(e.name))throw fail('Effect cần resolver riêng: '+e.name);}}
function effects(actor){return actor.effects||(actor.effects=[]);}
const active=(actor,name)=>effects(actor).find(e=>e.name===name&&e.remaining>0);
const potency=(actor,name)=>active(actor,name)?.potency??0;
const percentFactor=modifier=>Math.max(0,1+modifier/100);
const stackedDamage=['Bleed','Poison','Corrosion'];
function dodge(actor){return clamp(actor.stats.dodge-(active(actor,'Webbed')?.potency||0)+(active(actor,'Spider-Sense')?.potency||0)+(active(actor,'Smoke')?.potency||0),0,100);}
function consumeStun(actor,{hero=false}={}){const stun=active(actor,'Stun');if(!stun)return false;actor.effects=effects(actor).filter(e=>e!==stun);if(hero)actor.energy=Math.max(0,actor.energy-(stun.potency||10));return true;}
function consumeFrozenSkip(actor){const frozen=effects(actor).find(e=>e.name==='Frozen'&&e.skipPending);if(!frozen)return false;frozen.skipPending=false;if(!frozen.critPending)actor.effects=effects(actor).filter(e=>e!==frozen);return true;}
function strike(attacker,target,skill,raw,rng){
 const hitRoll=rng(),dodgeRoll=rng(),critRoll=rng();
 const accuracy=clamp(attacker.stats.accuracy+potency(target,'Marked / Spider-Tracer')-(active(target,'Smoke')?.secondary??0),0,100);
 const dodgeChance=dodge(target),exposed=active(target,'Exposed');
 const critChance=clamp(attacker.stats.critChance+(exposed?.potency??0),0,100);
 const burn=active(attacker,'Burn');
 const outgoing=percentFactor(potency(attacker,'Strengthened')-potency(attacker,'Weakened')-(burn?burn.secondary??10:0));
 const frozenCrit=raw*outgoing>0&&skill.cls!=='None'?effects(target).find(e=>e.name==='Frozen'&&e.critPending):null;
 const outcome=frozenCrit?'Crit':hitRoll*100>=accuracy?'Miss':dodgeRoll*100<dodgeChance?'Dodge':critRoll*100<critChance?'Crit':'Hit';
 const corrosion=active(target,'Corrosion'),corrosionPenalty=corrosion?(corrosion.secondary??0)*corrosion.stacks:0;
 const physicalDef=target.stats.def*(active(target,'Guarded')?.potency||1)*percentFactor(-potency(target,'Armor Break')-corrosionPenalty);
 const isAntiSymbiote=Boolean(skill.antiSymbiote||(skill.effects||[]).some(e=>e.name==='Cleanse'||e.name==='Anti-Heal'))&&Boolean(target.symbiote||/symbiote|venom|carnage|knull/i.test(target.name||''));
 const effectiveRaw=raw*(isAntiSymbiote?1.5:1);
 const result=['Hit','Crit'].includes(outcome)?damage({
  raw:effectiveRaw*outgoing,cls:skill.cls,def:physicalDef,mdef:target.stats.mdef,
  barrier:target.barrier,hp:target.hp,crit:outcome==='Crit',
  critDamage:attacker.stats.critDamage+(exposed?.secondary??0),pierce:skill.pierce||0,bonus:potency(target,'Vulnerable')
 }):{hp:target.hp,barrier:target.barrier,loss:0,absorbed:0};
 target.hp=result.hp;target.barrier=result.barrier;
 if(frozenCrit&&result.loss>0){frozenCrit.critPending=false;if(!frozenCrit.skipPending)target.effects=effects(target).filter(e=>e!==frozenCrit);}
 return {targetId:target.id,skillId:skill.id,outcome,damage:result.loss,absorbed:result.absorbed,accuracy,dodgeChance,rolls:{hitRoll,dodgeRoll,critRoll}};
}
function applyEffects(target,skill,hit,turn,events,{isHero=false}={}){
 if(skill.trigger==='On Hit'&&!['Hit','Crit'].includes(hit.outcome)||skill.trigger==='On Crit'&&hit.outcome!=='Crit')return;
 for(const definition of skill.effects||[]){
  if(definition.name==='Cleanse'){
   const before=effects(target).length;
   target.effects=effects(target).filter(x=>!cleanseDebuffs.has(x.name));
   const removed=before-target.effects.length;
   events.push({targetId:target.id,name:'Cleanse',removed});
   continue;
  }
  if(definition.name==='Break Buildup'&&(!target.breakMax||target.hp<=0||!['Hit','Crit'].includes(hit.outcome)))continue;
  if(target.immune?.includes(definition.id))continue;
  // Snapshot resist/weak only when the catalog supplies a numeric multiplier.
  if(target.resist?.includes(definition.id)||target.weak?.includes(definition.id))throw fail('Kháng/yếu effect chưa có hệ số được cấu hình: '+definition.name);
  if(definition.name==='Break Buildup'){
   const isAntiSymbiote=Boolean(skill.antiSymbiote||(skill.effects||[]).some(e=>e.name==='Cleanse'||e.name==='Anti-Heal'))&&Boolean(target.symbiote||/symbiote|venom|carnage|knull/i.test(target.name||''));
   const breakDef=isAntiSymbiote?{...definition,buildup:number(definition.buildup,'Break buildup')*2}:definition;
   applyBreak(target,breakDef,turn,events);
   continue;
  }
  if(['Web Buildup','Chill'].includes(definition.name)&&!['Hit','Crit'].includes(hit.outcome))continue;
  const e={...definition,remaining:number(definition.duration??(definition.name==='Chill'?0:undefined),'effect duration'),born:turn,stacks:1,meter:0};
  if(e.name==='Chill'){e.buildup=number(e.buildup??e.potency,'Chill buildup');e.potency=e.potency??0;}
  else if(e.name==='Frozen'){e.potency=e.potency??0;e.skipPending=!isHero;e.critPending=true;}
  else number(e.potency,'effect potency');
  if(e.secondary!=null)number(e.secondary,'secondary effect potency');
  const old=effects(target).find(x=>x.id===e.id);
  const previousMeter=old?.meter??0;
  if(e.name==='Shock'){e.meter=(old?.meter||0)+(['Hit','Crit'].includes(hit.outcome)?number(e.buildup,'Shock buildup'):0);e.potency=Math.max(e.potency,old?.potency||0);}
  if(e.name==='Web Buildup')e.meter=(old?.meter||0)+e.potency;
  if(e.name==='Chill'){e.meter=previousMeter+e.buildup;e.threshold1=e.threshold1??75;e.threshold2=e.threshold2??100;}
  if(stackedDamage.includes(e.name)){e.stacks=Math.min(e.maxStacks||(e.name==='Poison'?99:5),(old?.stacks||0)+(e.applyStacks||1));e.potency=Math.max(e.potency,old?.potency||0);}
  if(e.name==='Regeneration'){e.remaining+=(old?.remaining||0);e.potency=Math.max(e.potency,old?.potency||0);}
  if(['Burn','Strengthened'].includes(e.name))e.potency=Math.max(e.potency,old?.potency||0);
  if(e.name==='Burn'&&old)e.secondary=Math.max(e.secondary??10,old.secondary??10);
  if(e.name==='Corrosion'&&old)e.secondary=Math.max(e.secondary??0,old.secondary??0);
  if(e.name==='Frozen'&&old){e.skipPending=Boolean(old.skipPending||!isHero);e.critPending=true;e.remaining=Math.max(old.remaining||0,e.remaining);}
  if(e.name==='Barrier')target.barrier=Math.max(target.barrier,e.potency);
  if(old)Object.assign(old,e);else effects(target).push(e);
  events.push({targetId:target.id,name:e.name,potency:e.potency,remaining:e.remaining,stacks:e.stacks,meter:e.meter});
  threshold(target,old||e,turn,events,{isHero,previousMeter});
 }
}
function applyBreak(target,definition,turn,events){
 const maxMeter=target.breakMax;
 const meter=(target.breakMeter??0)+number(definition.buildup,'Break buildup');
 target.breakMeter=meter>=maxMeter?0:meter;
 events.push({targetId:target.id,name:definition.name,meter:target.breakMeter,maxMeter});
 if(meter<maxMeter)return;
 const broken=definition.thresholdEffect;
 if(!broken?.id||broken.name!=='Broken'||broken.duration!==1)throw fail('Chưa cấu hình Broken sau khi đầy Break.');
 if(target.immune?.includes(broken.id))return;
 target.effects=effects(target).filter(effect=>effect.name!=='Broken');
 target.effects.push({id:broken.id,name:broken.name,remaining:broken.duration,born:turn});
 events.push({targetId:target.id,name:broken.name,remaining:broken.duration,threshold:true});
}
function threshold(actor,e,turn,events,{isHero=false,previousMeter}={}){
 if(e.name==='Chill'){
  if(previousMeter===undefined)return;
  const t1=e.threshold1??75,t2=e.threshold2??100;
  if(e.meter>=t2){
   e.meter=0;
   actor.effects=effects(actor).filter(x=>x!==e&&x.name!=='Chilled');
   const def=e.thresholdEffect2||e.thresholdEffect;
   if(!def?.id)throw fail('Thiếu effect ngưỡng Frozen của Chill.');
   if(actor.immune?.includes(def.id))return;
   if(actor.resist?.includes(def.id)||actor.weak?.includes(def.id))throw fail('Kháng/yếu effect ngưỡng chưa có hệ số: '+def.name);
   const existing=effects(actor).find(x=>x.name==='Frozen');
   const duration=number(def.duration??1,'Frozen duration');
   const applied={id:def.id,name:'Frozen',potency:def.potency??0,duration,remaining:duration,born:turn,stacks:1,meter:0,skipPending:Boolean(existing?.skipPending||!isHero),critPending:true};
   if(existing)Object.assign(existing,applied);else effects(actor).push(applied);
   events.push({targetId:actor.id,name:'Frozen',remaining:applied.remaining,skipPending:applied.skipPending,critPending:applied.critPending,threshold:true});
   return;
  }
  if(previousMeter<t1&&e.meter>=t1){
   const def=e.thresholdEffect1;
   if(!def?.id)throw fail('Thiếu effect ngưỡng Chilled của Chill.');
   if(actor.immune?.includes(def.id))return;
   if(actor.resist?.includes(def.id)||actor.weak?.includes(def.id))throw fail('Kháng/yếu effect ngưỡng chưa có hệ số: '+def.name);
   const duration=number(def.duration??2,'Chilled duration');
   const potencyVal=number(def.potency??15,'Chilled potency');
   const existing=effects(actor).find(x=>x.id===def.id||x.name==='Chilled');
   const applied={id:def.id,name:'Chilled',potency:potencyVal,duration,remaining:duration,born:turn,stacks:1,meter:0};
   if(existing)Object.assign(existing,applied);else effects(actor).push(applied);
   events.push({targetId:actor.id,name:'Chilled',potency:potencyVal,remaining:duration,threshold:true});
  }
  return;
 }
 if(!['Shock','Web Buildup'].includes(e.name)||e.meter<100)return;
 e.meter=0;
 const definition=e.thresholdEffect||(e.name==='Shock'?{id:e.stunId,name:'Stun',duration:1,potency:10}:null);
 if(!definition?.id)throw fail('Thiếu effect ngưỡng của '+e.name);
 if(actor.immune?.includes(definition.id))return;
 if(actor.resist?.includes(definition.id)||actor.weak?.includes(definition.id))throw fail('Kháng/yếu effect ngưỡng chưa có hệ số: '+definition.name);
 const applied={...definition,remaining:definition.duration,born:turn,stacks:1,meter:0},old=effects(actor).find(x=>x.id===applied.id);
 if(old)Object.assign(old,applied);else effects(actor).push(applied);
 events.push({targetId:actor.id,name:applied.name,potency:applied.potency,remaining:applied.remaining,threshold:true});
}
function endStep(actor,turn,events,ticks){
 let tickDamage=0;
 for(const e of [...effects(actor)]){
  if(actor.hp>0&&(e.remaining>0&&['Shock','Bleed','Burn','Corrosion'].includes(e.name)||e.name==='Poison'&&e.stacks>0)){
   // DoT catalog potency is HP damage; it does not reroll hit/crit or defense.
   const loss=Math.min(actor.hp,e.potency*(stackedDamage.includes(e.name)?e.stacks||1:1));actor.hp-=loss;tickDamage+=loss;ticks.push({targetId:actor.id,name:e.name,damage:loss});
   if(e.name==='Shock')e.meter+=e.buildup;
   if(e.name==='Poison')e.stacks--;
  }
  if(actor.hp>0&&e.remaining>0&&e.name==='Regeneration'){
   const factor=percentFactor(potency(actor,'Healing Amplification')-potency(actor,'Anti-Heal'));
   const healing=Math.min(actor.maxHp-actor.hp,e.potency*factor);
   actor.hp+=healing;ticks.push({targetId:actor.id,name:e.name,healing});
  }
  threshold(actor,e,turn,events);
 }
 for(const e of effects(actor)){
  // Tick against the full set of effects before expiring any of them.
  if(e.remaining>0&&!(e.born===turn&&['Webbed','Stun','Frozen','Chilled'].includes(e.name)))e.remaining--;
  if(e.name==='Barrier'&&(e.remaining===0||actor.barrier===0)){actor.barrier=0;e.remaining=0;}
 }
 actor.effects=effects(actor).filter(e=>e.name==='Frozen'?(e.skipPending||e.critPending):(e.remaining>0||['Shock','Web Buildup','Chill'].includes(e.name)&&e.meter>0||e.name==='Poison'&&e.stacks>0));
 return tickDamage;
}
function tickCooldown(actor){for(const k of Object.keys(actor.cooldowns||{}))actor.cooldowns[k]=Math.max(0,actor.cooldowns[k]-1);}
export function resolveTurn(snapshot,input,{rng=Math.random,now=Date.now(),wait=false}={}){
 const state=structuredClone(snapshot),hero=state.hero;
 if(state.version!==VERSION||state.status!=='Ongoing'||state.day!==localDay(now))throw fail('Trận chưa sẵn sàng hoặc đã sang ngày mới.');
 if(input.battleId!==state.battleId||input.turn!==state.turn)throw fail('Trận hoặc lượt đã thay đổi. Đọc lại Notion.');
 if(hero.hp<=0)throw fail('Hero đã hết HP.');
 const skill=wait?{id:'wait',type:'Basic',target:'Self',ready:true,power:0,scaling:'None',cls:'None',bp:0,focus:0,cooldown:0,effects:[]}:state.skills.find(s=>s.id===input.skillId),target=state.enemies.find(e=>e.id===input.targetId);
 if(!skill)throw fail('Chiêu chưa được trang bị.');
 validateEffects([skill]);
 if(!skill.ready)throw fail('Chiêu chưa được cấu hình V4.');
 if(!['Basic','Active','Finisher','Ultimate','Signature'].includes(skill.type)&&!(skill.type==='Reaction'&&skill.target==='Self'&&skill.trigger==='On Use'))throw fail('Loại chiêu chưa hỗ trợ trong lượt thường.');
 if(!['Single Enemy','Area','Self'].includes(skill.target))throw fail('Target chưa hỗ trợ.');
 if((hero.cooldowns[skill.id]||0)>0)throw fail('Chiêu đang hồi: '+hero.cooldowns[skill.id]+' lượt.');
 if(hero.bp<number(skill.bp,'BP Cost')||hero.focus<number(skill.focus,'Focus Cost'))throw fail('Không đủ BP hoặc Focus.');
 if(!wait&&(skill.target==='Self'?input.targetId!==hero.id:!target||target.hp<=0))throw fail('Mục tiêu không hợp lệ.');
 const attribute=skill.scaling==='None'?0:number(state.attributes[skill.scaling],'Attribute '+skill.scaling)*number(skill.scalingRate,'Scaling Rate');
 const raw=number(skill.power,'Power')+attribute;
 const effectEvents=[],ticks=[],skipped=[];
 if(consumeStun(hero,{hero:true}))effectEvents.push({targetId:hero.id,name:'Stun',consumed:true,energyLoss:snapshot.hero.energy-hero.energy});
 hero.bp-=skill.bp;hero.focus-=skill.focus;
 const targets=wait?[]:skill.target==='Self'?[hero]:skill.target==='Area'?state.enemies.filter(e=>e.hp>0):[target];
 const hits=[];
 for(const actor of targets){const hit=skill.target==='Self'?{targetId:hero.id,skillId:skill.id,outcome:'Hit',damage:0}:strike(hero,actor,skill,raw,rng);applyEffects(actor,skill,hit,state.turn,effectEvents,{isHero:actor===hero});hits.push(hit);}
 const counters=[];
 for(const enemy of state.enemies){
  if(enemy.hp<=0||hero.hp<=0)continue;
  const broken=active(enemy,'Broken'),stunned=consumeStun(enemy),frozenSkip=consumeFrozenSkip(enemy);
  if(broken)enemy.effects=effects(enemy).filter(effect=>effect!==broken);
  if(stunned||broken||frozenSkip){skipped.push({targetId:enemy.id,reason:broken?'Broken':stunned?'Stun':'Frozen'});continue;}
  const move=enemy.skills.find(s=>(enemy.cooldowns[s.id]||0)===0);
  if(!move)continue;
  validateEffects([move]);
  const hit=strike(enemy,hero,move,number(enemy.atk,'enemy ATK')*number(move.power,'enemy Power')/100,rng);applyEffects(hero,move,hit,state.turn,effectEvents,{isHero:true});counters.push({...hit,attackerId:enemy.id});
  const reactTrigger=hit.outcome==='Dodge'?'On Dodge':['Hit','Crit'].includes(hit.outcome)?'On Hit Taken':null;
  if(reactTrigger&&hero.hp>0){
   for(const reaction of (state.skills||[]).filter(s=>s.ready&&s.type==='Reaction'&&s.trigger===reactTrigger&&(s.bp||0)===0&&(hero.cooldowns[s.id]||0)===0)){
    validateEffects([reaction]);
    const rAttr=reaction.scaling&&reaction.scaling!=='None'?number(state.attributes[reaction.scaling],'Attribute '+reaction.scaling)*number(reaction.scalingRate||0,'Scaling Rate'):0;
    const rRaw=number(reaction.power||0,'Power')+rAttr;
    const rTarget=reaction.target==='Self'?hero:enemy;
    if(rTarget.hp>0){
     const rHit=rTarget===hero?{targetId:hero.id,skillId:reaction.id,outcome:'Hit',damage:0}:strike(hero,enemy,reaction,rRaw,rng);
     applyEffects(rTarget,reaction,rHit,state.turn,effectEvents,{isHero:rTarget===hero});
     if(reaction.focusGain)hero.focus=Math.min(hero.maxFocus||100,(hero.focus||0)+reaction.focusGain);
     hits.push({...rHit,reaction:true,trigger:reactTrigger});
    }
   }
  }
  enemy.cooldowns[move.id]=number(move.cooldown,'enemy Cooldown')+1;
 }
 let effectDamage=0;for(const actor of [hero,...state.enemies])effectDamage+=endStep(actor,state.turn,effectEvents,ticks);
 for(const actor of [hero,...state.enemies])tickCooldown(actor);
 if(!wait)hero.cooldowns[skill.id]=number(skill.cooldown,'Cooldown');
 const intents=[];
 for(const enemy of state.enemies){
  if(enemy.hp<=0){enemy.nextIntent=null;continue;}
  const nextMove=enemy.skills.find(s=>(enemy.cooldowns[s.id]||0)===0)||null;
  enemy.nextIntent=nextMove?{skillId:nextMove.id,name:nextMove.name||nextMove.id,power:Number(nextMove.power||0),type:nextMove.type||'Active',heavy:nextMove.type==='Ultimate'||Number(nextMove.power||0)>=130}:null;
  if(enemy.nextIntent)intents.push({enemyId:enemy.id,...enemy.nextIntent});
 }
 state.turn++;
 state.status=hero.hp===0?'Defeat':state.enemies.every(e=>e.hp===0)?'Victory':'Ongoing';
 if(state.status!=='Ongoing')for(const actor of [hero,...state.enemies]){if(active(actor,'Barrier'))actor.barrier=0;actor.effects=[];actor.cooldowns={};actor.nextIntent=null;}
 return {state,result:{hits,counters,effectDamage,effectEvents,ticks,skipped,intents,status:state.status}};
}
export function convertEnergy(snapshot,amount){
 const state=structuredClone(snapshot);
 if(state.status!=='Ready'||state.closed||state.day!==localDay())throw fail('Chuyển EN thành BP trước trận trong ngày hiện tại.');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>state.hero.energy)throw fail('Số EN cần là số nguyên dương và đủ số dư.');
 const credit=Math.floor(amount*number(state.bpRate,'BP Rate'));
 state.hero.energy-=amount;state.hero.bp+=credit;return {state,result:{energy:-amount,bp:credit}};
}

export function resolveGadget(snapshot,input,gadget,{rng=Math.random,now=Date.now()}={}){
 const state=structuredClone(snapshot),hero=state.hero;
 if(state.version!==VERSION||state.status!=='Ongoing'||state.day!==localDay(now)||
    input.battleId!==state.battleId||input.turn!==state.turn||hero.hp<=0)throw fail('Trận hoặc lượt Gadget đã thay đổi.');
 const cooldownKey='gadget:'+gadget.id;
 if((hero.cooldowns[cooldownKey]||0)>0)throw fail('Gadget đang hồi.');
 validateEffects([gadget]);
 const target=state.enemies.find(enemy=>sameId(enemy.id,input.targetId)&&enemy.hp>0);
 if(gadget.target==='Self'?!sameId(input.targetId,hero.id):!target)throw fail('Mục tiêu Gadget không hợp lệ.');
 const targets=gadget.target==='Self'?[hero]:gadget.target==='Area'?state.enemies.filter(enemy=>enemy.hp>0):[target];
 const effectEvents=[];
 const hits=targets.map(actor=>{
  const hit=actor===hero?{targetId:actor.id,outcome:'Hit',damage:0}:strike(hero,actor,gadget,0,rng);
  applyEffects(actor,gadget,hit,state.turn-1,effectEvents,{isHero:actor===hero});
  return hit;
 });
 hero.cooldowns[cooldownKey]=number(gadget.cooldown,'Gadget Cooldown');
 return {state,result:{gadgetId:gadget.id,hits,effectEvents,status:state.status}};
}
