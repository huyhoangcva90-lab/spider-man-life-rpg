// Authoritative V4 turn resolver. Inputs are server snapshots, never browser stats.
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
const supportedEffects=new Set(['Webbed','Web Buildup','Shock','Stun','Bleed','Burn','Poison','Regeneration','Spider-Sense','Smoke','Guarded','Barrier','Airborne']);
function validateEffects(skills){for(const s of skills){if(s.effects?.length&&!['On Use','On Hit','On Crit',null,''].includes(s.trigger))throw fail('Trigger chưa hỗ trợ: '+s.trigger);for(const e of s.effects||[])if(!supportedEffects.has(e.name))throw fail('Effect cần resolver riêng: '+e.name);}}
function effects(actor){return actor.effects||(actor.effects=[]);}
const active=(actor,name)=>effects(actor).find(e=>e.name===name&&e.remaining>0);
function dodge(actor){return clamp(actor.stats.dodge-(active(actor,'Webbed')?.potency||0)+(active(actor,'Spider-Sense')?.potency||0)+(active(actor,'Smoke')?.potency||0),0,100);}
function consumeStun(actor,{hero=false}={}){const stun=active(actor,'Stun');if(!stun)return false;actor.effects=effects(actor).filter(e=>e!==stun);if(hero)actor.energy=Math.max(0,actor.energy-(stun.potency||10));return true;}
function strike(attacker,target,skill,raw,rng){
 const hitRoll=rng(),dodgeRoll=rng(),critRoll=rng(),accuracy=clamp(attacker.stats.accuracy-(active(target,'Smoke')?.secondary||0),0,100),dodgeChance=dodge(target);
 const outcome=hitRoll*100>=accuracy?'Miss':dodgeRoll*100<dodgeChance?'Dodge':critRoll*100<clamp(attacker.stats.critChance,0,100)?'Crit':'Hit';
 const burn=active(attacker,'Burn'),outgoing=burn?Math.max(0,1-(burn.secondary??10)/100):1;
 const result=['Hit','Crit'].includes(outcome)?damage({raw:raw*outgoing,cls:skill.cls,def:target.stats.def*(active(target,'Guarded')?.potency||1),mdef:target.stats.mdef,barrier:target.barrier,hp:target.hp,crit:outcome==='Crit',critDamage:attacker.stats.critDamage,pierce:skill.pierce||0}):{hp:target.hp,barrier:target.barrier,loss:0,absorbed:0};
 target.hp=result.hp;target.barrier=result.barrier;
 return {targetId:target.id,skillId:skill.id,outcome,damage:result.loss,absorbed:result.absorbed,accuracy,dodgeChance,rolls:{hitRoll,dodgeRoll,critRoll}};
}
function applyEffects(target,skill,hit,turn,events){
 if(skill.trigger==='On Hit'&&!['Hit','Crit'].includes(hit.outcome)||skill.trigger==='On Crit'&&hit.outcome!=='Crit')return;
 for(const definition of skill.effects||[]){
  if(target.immune?.includes(definition.id))continue;
  // Snapshot resist/weak only when the catalog supplies a numeric multiplier.
  if(target.resist?.includes(definition.id)||target.weak?.includes(definition.id))throw fail('Kháng/yếu effect chưa có hệ số được cấu hình: '+definition.name);
  if(definition.name==='Web Buildup'&&!['Hit','Crit'].includes(hit.outcome))continue;
  const e={...definition,remaining:number(definition.duration,'effect duration'),born:turn,stacks:1,meter:0};
  number(e.potency,'effect potency');
  const old=effects(target).find(x=>x.id===e.id);
  if(e.name==='Shock'){e.meter=(old?.meter||0)+(['Hit','Crit'].includes(hit.outcome)?number(e.buildup,'Shock buildup'):0);e.potency=Math.max(e.potency,old?.potency||0);}
  if(e.name==='Web Buildup')e.meter=(old?.meter||0)+e.potency;
  if(['Bleed','Poison'].includes(e.name)){e.stacks=Math.min(e.maxStacks|| (e.name==='Bleed'?5:99),(old?.stacks||0)+(e.applyStacks||1));e.potency=Math.max(e.potency,old?.potency||0);}
  if(e.name==='Regeneration'){e.remaining+=(old?.remaining||0);e.potency=Math.max(e.potency,old?.potency||0);}
  if(e.name==='Burn')e.potency=Math.max(e.potency,old?.potency||0);
  if(e.name==='Barrier')target.barrier=Math.max(target.barrier,e.potency);
  if(old)Object.assign(old,e);else effects(target).push(e);
  events.push({targetId:target.id,name:e.name,potency:e.potency,remaining:e.remaining,stacks:e.stacks,meter:e.meter});
  threshold(target,old||e,turn,events);
 }
}
function threshold(actor,e,turn,events){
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
  if(actor.hp>0&&(e.remaining>0&&['Shock','Bleed','Burn'].includes(e.name)||e.name==='Poison'&&e.stacks>0)){
   // DoT catalog potency is HP damage; it does not reroll hit/crit or defense.
   const loss=Math.min(actor.hp,e.potency*(['Bleed','Poison'].includes(e.name)?e.stacks||1:1));actor.hp-=loss;tickDamage+=loss;ticks.push({targetId:actor.id,name:e.name,damage:loss});
   if(e.name==='Shock')e.meter+=e.buildup;
   if(e.name==='Poison')e.stacks--;
  }
  if(actor.hp>0&&e.remaining>0&&e.name==='Regeneration'){const healing=Math.min(actor.maxHp-actor.hp,e.potency);actor.hp+=healing;ticks.push({targetId:actor.id,name:e.name,healing});}
  threshold(actor,e,turn,events);
  // Webbed and newly generated control remain available for the next action.
  if(e.remaining>0&&!(e.born===turn&&['Webbed','Stun'].includes(e.name)))e.remaining--;
  if(e.name==='Barrier'&&(e.remaining===0||actor.barrier===0)){actor.barrier=0;e.remaining=0;}
 }
 actor.effects=effects(actor).filter(e=>e.remaining>0||['Shock','Web Buildup'].includes(e.name)&&e.meter>0||e.name==='Poison'&&e.stacks>0);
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
 for(const actor of targets){const hit=skill.target==='Self'?{targetId:hero.id,skillId:skill.id,outcome:'Hit',damage:0}:strike(hero,actor,skill,raw,rng);applyEffects(actor,skill,hit,state.turn,effectEvents);hits.push(hit);}
 const counters=[];
 for(const enemy of state.enemies){
  if(enemy.hp<=0||hero.hp<=0)continue;
  if(consumeStun(enemy)){skipped.push({targetId:enemy.id,reason:'Stun'});continue;}
  const move=enemy.skills.find(s=>(enemy.cooldowns[s.id]||0)===0);
  if(!move)continue;
  validateEffects([move]);
  const hit=strike(enemy,hero,move,number(enemy.atk,'enemy ATK')*number(move.power,'enemy Power')/100,rng);applyEffects(hero,move,hit,state.turn,effectEvents);counters.push({...hit,attackerId:enemy.id});
  enemy.cooldowns[move.id]=number(move.cooldown,'enemy Cooldown')+1;
 }
 let effectDamage=0;for(const actor of [hero,...state.enemies])effectDamage+=endStep(actor,state.turn,effectEvents,ticks);
 for(const actor of [hero,...state.enemies])tickCooldown(actor);
 if(!wait)hero.cooldowns[skill.id]=number(skill.cooldown,'Cooldown');
 state.turn++;
 state.status=hero.hp===0?'Defeat':state.enemies.every(e=>e.hp===0)?'Victory':'Ongoing';
 if(state.status!=='Ongoing')for(const actor of [hero,...state.enemies]){if(active(actor,'Barrier'))actor.barrier=0;actor.effects=[];actor.cooldowns={};}
 return {state,result:{hits,counters,effectDamage,effectEvents,ticks,skipped,status:state.status}};
}
export function convertEnergy(snapshot,amount){
 const state=structuredClone(snapshot);
 if(state.status!=='Ready'||state.closed||state.day!==localDay())throw fail('Chuyển EN thành BP trước trận trong ngày hiện tại.');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>state.hero.energy)throw fail('Số EN cần là số nguyên dương và đủ số dư.');
 const credit=Math.floor(amount*number(state.bpRate,'BP Rate'));
 state.hero.energy-=amount;state.hero.bp+=credit;return {state,result:{energy:-amount,bp:credit}};
}
