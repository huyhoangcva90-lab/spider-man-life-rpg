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
const supportedEffects=new Set(['Webbed','Shock','Stun','Bleed','Burn','Poison','Regeneration']);
function validateEffects(skills){for(const s of skills){if(s.effects?.length&&!['On Use','On Hit','On Crit',null,''].includes(s.trigger))throw fail('Trigger chưa hỗ trợ: '+s.trigger);for(const e of s.effects||[])if(!supportedEffects.has(e.name))throw fail('Effect cần resolver riêng: '+e.name);}}
function effects(actor){return actor.effects||(actor.effects=[]);}
function dodge(actor){return Math.max(0,actor.stats.dodge-(effects(actor).some(e=>e.name==='Webbed')?25:0));}
function controlled(actor){return effects(actor).some(e=>e.name==='Stun'&&e.remaining>0);}
function strike(attacker,target,skill,raw,rng){
 const hitRoll=rng(),dodgeRoll=rng(),critRoll=rng();
 const outcome=hitRoll*100>=clamp(attacker.stats.accuracy,0,100)?'Miss':dodgeRoll*100<clamp(dodge(target),0,100)?'Dodge':critRoll*100<clamp(attacker.stats.critChance,0,100)?'Crit':'Hit';
 const result=['Hit','Crit'].includes(outcome)?damage({raw,cls:skill.cls,def:target.stats.def,mdef:target.stats.mdef,barrier:target.barrier,hp:target.hp,crit:outcome==='Crit',critDamage:attacker.stats.critDamage,pierce:skill.pierce||0}):{hp:target.hp,barrier:target.barrier,loss:0,absorbed:0};
 target.hp=result.hp;target.barrier=result.barrier;
 return {targetId:target.id,skillId:skill.id,outcome,damage:result.loss,absorbed:result.absorbed,rolls:{hitRoll,dodgeRoll,critRoll}};
}
function applyEffects(target,skill,hit,turn){
 if(skill.trigger==='On Hit'&&!['Hit','Crit'].includes(hit.outcome)||skill.trigger==='On Crit'&&hit.outcome!=='Crit')return;
 for(const definition of skill.effects||[]){
  if(target.immune?.includes(definition.id))continue;
  // Snapshot resist/weak only when the catalog supplies a numeric multiplier.
  if(target.resist?.includes(definition.id)||target.weak?.includes(definition.id))throw fail('Kháng/yếu effect chưa có hệ số được cấu hình: '+definition.name);
  const e={...definition,remaining:number(definition.duration,'effect duration'),born:turn,stacks:1,meter:0};
  number(e.potency,'effect potency');
  const old=effects(target).find(x=>x.id===e.id);
  if(e.name==='Shock'){e.meter=(old?.meter||0)+number(e.buildup,'Shock buildup');e.potency=Math.max(e.potency,old?.potency||0);}
  if(old)Object.assign(old,e);else effects(target).push(e);
 }
}
function endStep(actor,turn){
 let tickDamage=0;
 for(const e of effects(actor)){
  if(e.remaining>0&&['Shock','Bleed','Burn','Poison'].includes(e.name)){
   // DoT catalog potency is HP damage; it does not reroll hit/crit or defense.
   const loss=Math.min(actor.hp,e.potency);actor.hp-=loss;tickDamage+=loss;
   if(e.name==='Shock')e.meter+=e.buildup;
  }
  if(e.remaining>0&&e.name==='Regeneration')actor.hp=Math.min(actor.maxHp,actor.hp+e.potency);
  if(e.name==='Shock'&&e.meter>=100){e.meter=0;effects(actor).push({id:e.stunId,name:'Stun',remaining:1,potency:0,born:turn});}
  // Webbed and newly generated control remain available for the next action.
  if(e.remaining>0&&!(e.born===turn&&['Webbed','Stun'].includes(e.name)))e.remaining--;
 }
 actor.effects=effects(actor).filter(e=>e.remaining>0||e.name==='Shock'&&e.meter>0);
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
 validateEffects([skill,...state.enemies.flatMap(e=>e.skills)]);
 if(!skill.ready)throw fail('Chiêu chưa được cấu hình V4.');
 if(!['Basic','Active','Finisher','Ultimate','Signature'].includes(skill.type))throw fail('Loại chiêu chưa hỗ trợ trong lượt thường.');
 if(!['Single Enemy','Area','Self'].includes(skill.target))throw fail('Target chưa hỗ trợ.');
 if(controlled(hero)&&!wait)throw fail('Hero đang bị khống chế. Chờ lượt để tiếp tục.');
 if((hero.cooldowns[skill.id]||0)>0)throw fail('Chiêu đang hồi: '+hero.cooldowns[skill.id]+' lượt.');
 if(hero.bp<number(skill.bp,'BP Cost')||hero.focus<number(skill.focus,'Focus Cost'))throw fail('Không đủ BP hoặc Focus.');
 if(!wait&&(skill.target==='Self'?input.targetId!==hero.id:!target||target.hp<=0))throw fail('Mục tiêu không hợp lệ.');
 const attribute=skill.scaling==='None'?0:number(state.attributes[skill.scaling],'Attribute '+skill.scaling)*number(skill.scalingRate,'Scaling Rate');
 const raw=number(skill.power,'Power')+attribute;
 hero.bp-=skill.bp;hero.focus-=skill.focus;
 const targets=wait?[]:skill.target==='Self'?[hero]:skill.target==='Area'?state.enemies.filter(e=>e.hp>0):[target];
 const hits=[];
 for(const actor of targets){const hit=skill.target==='Self'?{targetId:hero.id,skillId:skill.id,outcome:'Hit',damage:0}:strike(hero,actor,skill,raw,rng);applyEffects(actor,skill,hit,state.turn);hits.push(hit);}
 const counters=[];
 for(const enemy of state.enemies){
  if(enemy.hp<=0||hero.hp<=0||controlled(enemy))continue;
  const move=enemy.skills.find(s=>(enemy.cooldowns[s.id]||0)===0);
  if(!move)continue;
  const hit=strike(enemy,hero,move,number(enemy.atk,'enemy ATK')*number(move.power,'enemy Power')/100,rng);applyEffects(hero,move,hit,state.turn);counters.push(hit);
  enemy.cooldowns[move.id]=number(move.cooldown,'enemy Cooldown')+1;
 }
 let effectDamage=0;for(const actor of [hero,...state.enemies])effectDamage+=endStep(actor,state.turn);
 for(const actor of [hero,...state.enemies])tickCooldown(actor);
 if(!wait)hero.cooldowns[skill.id]=number(skill.cooldown,'Cooldown');
 state.turn++;
 state.status=hero.hp===0?'Defeat':state.enemies.every(e=>e.hp===0)?'Victory':'Ongoing';
 return {state,result:{hits,counters,effectDamage,status:state.status}};
}
export function convertEnergy(snapshot,amount){
 const state=structuredClone(snapshot);
 if(state.status!=='Ready'||state.closed||state.day!==localDay())throw fail('Chuyển EN thành BP trước trận trong ngày hiện tại.');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>state.hero.energy)throw fail('Số EN cần là số nguyên dương và đủ số dư.');
 const credit=Math.floor(amount*number(state.bpRate,'BP Rate'));
 state.hero.energy-=amount;state.hero.bp+=credit;return {state,result:{energy:-amount,bp:credit}};
}
