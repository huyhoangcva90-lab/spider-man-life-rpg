import {selectedGameView,linkedRecords} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {notionCombatVisual} from '../js/game/NotionCombatVisuals.mjs';
import {enemyHp} from '../js/game/NotionEnemyVitals.mjs';
import {combatResolution} from '../js/game/CombatLogPlayback.mjs';
import {resolveEnemyAsset} from './enemy-asset-resolver.mjs';
import {linkGambitSession} from '../js/integrations/GambitSessionLink.mjs';
const KEY='spider_live_battle_request_v1';
function parseJsonField(raw, fallback) {
 if (Array.isArray(raw) || (raw && typeof raw === 'object')) return raw;
 if (typeof raw !== 'string' || !raw.trim()) return fallback;
 try { return JSON.parse(raw); } catch { return fallback; }
}
function enemyEffects(enemy, notionEnemy){
 const effects=enemy?.effects||parseJsonField(notionEnemy?.['Effect State'],[]);
 return enemy?.breakMax>0?[...effects,{name:'Break',meter:enemy.breakMeter,maxMeter:enemy.breakMax}]:effects;
}
function publishedProxy(url, expected){
 try{
  const file=new URL(url);
  return file.origin==='https://spider.huykl.id.vn'&&file.pathname===expected?file.pathname:null;
 }catch{return null;}
}
function enemyArt(enemy,registry){
 const asset=resolveEnemyAsset(registry.records,{pageId:enemy.id,actorCode:enemy.actorCode,name:enemy.Boss});
 if(['spider-original-proxy','cosmic-original-extracted'].includes(asset?.sourceKind)){
  const strip=publishedProxy(enemy['Spider Battle Idle'],asset.animated.path);
  return {
   code:asset.actorCode,
   sprite:publishedProxy(enemy['Spider Battle Sprite'],asset.sprite)||asset.sprite,
   idle:{...asset.animated,path:strip||asset.animated.path}
  };
 }
 return {code:asset?.actorCode,sprite:asset?.sprite||enemy['Idle Pose']||enemy.Image||'missing',idle:asset?.animated||null};
}
export function liveBattleView(data,registry){
 const view=selectedGameView(data),p=view.profile;
 if(!Number.isFinite(p.HP)||!Number.isFinite(p['Max HP']))throw Error('Chưa xác nhận được HP Hero trong Notion.');
 const runtime=data.runtime?.battleId===p['Battle ID']?data.runtime:null;
  const budget=data.dailyEnergy?.day===data.dailyEnergy?.resetDay?data.dailyEnergy?.budget:null;
  const heroEffects = runtime?.hero?.effects || parseJsonField(p['Effect State'], []);
  const heroCooldowns = runtime?.hero?.cooldowns || parseJsonField(p['Cooldown State'], {});
  return {profile:p,runtime,dailyEnergy:data.dailyEnergy,hero:{hp:p.HP,maxHp:p['Max HP'],energy:p.Energy,maxEnergy:budget??p['Max Energy'],bp:p['Battle Point'],maxBp:p['Max BP']??p['Max Battle Point']??10,focus:p.Focus,maxFocus:p['Max Focus']??100,barrier:p.Barrier??runtime?.hero?.barrier??0,cooldowns:heroCooldowns,effects:heroEffects},round:p['Combat Turn']??0,
  skills:[...view.skills,...linkedRecords(data.skills,runtime?.formSkillIds).filter(skill=>!view.skills.some(base=>base.id===skill.id))].filter(skill=>!['Passive','Modifier','Formula','Keystone'].includes(skill['Skill Type'])).map(skill=>({...skill,visual:notionCombatVisual(skill)})),
  enemies:view.enemies.map(enemy=>{
   const {sprite,idle,code=enemy.Boss||''}=enemyArt(enemy,registry);
   const actor=runtime?.enemies?.find(item=>item.id===enemy.id);
   const tags=value=>Array.isArray(value)?value.filter(item=>typeof item==='string'):[];
   const modifiers=Object.entries(enemy).filter(([key,value])=>key.endsWith(' Resist')&&Number.isFinite(value)&&value!==0);
   const elemental=entries=>entries.map(([key,value])=>key.slice(0,-7)+' '+(value>0?'+':'')+value+'%');
   return {id:/AIMRifle|Gunner/i.test(code)?'aim':/Venom/i.test(code)?'venom':'bug',rawId:enemy.id,name:enemy.Boss,maxHp:enemy['Max HP'],hp:enemyHp(enemy),
    effects:enemyEffects(actor,enemy),armor:enemy.DEF,barrier:actor?.barrier??enemy.Barrier,
    breakMax:actor?.breakMax,breakMeter:actor?.breakMeter,stagger:actor?.stagger??enemy.Stagger,staggerMax:actor?.staggerMax??enemy['Max Stagger'],
    weaknesses:[...tags(actor?.weak??enemy['Weak Effects']),...elemental(modifiers.filter(([,value])=>value<0))],
    resistances:[...tags(actor?.resist??enemy['Resist Effects']),...elemental(modifiers.filter(([,value])=>value>0))],
    immunities:tags(actor?.immune??enemy['Immune Effects']),bound:0,airborne:0,live:true,idle,sprite};
  }),
  gadgets:[1,2].map(slot=>linkedRecords(data.gadgets,p[`Gadgets Slot ${slot}`])[0]||null),
  map:view.map,mission:view.missions.length===1?view.missions[0]:null,result:p['Battle Status']==='Victory'?'victory':p['Battle Status']==='Defeat'?'defeat':null,
  writerKnown:typeof p['Engine Enabled']==='boolean',writerEnabled:p['Engine Enabled']===true};
}
export function commandDeck(profile, skills, gadgets, formSkillIds=[]){
 const formSkills=linkedRecords(skills,formSkillIds).filter(skill=>skill.visual);
 const ultimate=formSkills.find(skill=>skill['Skill Type']==='Ultimate')||skills.find(skill=>skill['Skill Type']==='Ultimate')||null;
 const regular=skills.filter(skill=>skill['Skill Type']!=='Ultimate');
 const special=formSkills.filter(skill=>skill['Skill Type']!=='Ultimate').slice(0,4);
 const base=[1,2,3,4].map(slot=>linkedRecords(regular,profile[`Skill Slot ${slot}`])[0]||null);
 const assigned=special.length?[...special,...base.filter(skill=>skill&&!special.includes(skill))].slice(0,4):base;
 while(assigned.length<4)assigned.push(null);
 const extras=regular.filter(skill=>!assigned.includes(skill));
 return [
  ...assigned.map((skill,index)=>({slot:'skill',index:index+1,skill:skill||extras.shift()||null})),
  ...[0,1].map(index=>({slot:'gadget',index:index+1,gadget:gadgets[index]})),
  {slot:'ultimate',index:1,skill:ultimate}
 ];
}
export function liveSkillReason(profile,hero,skill){
 if(profile['Engine Enabled']!==true)return 'Chuẩn bị V4 trước.';
 if(profile['Battle Status']!=='Ongoing')return 'Vào trận trước.';
 if(skill?.['Cost Ready']===false)return 'Chiêu chưa cấu hình V4.';
 if(!skill?.visual)return 'Chưa liên kết hoạt ảnh.';
 if((hero.cooldowns?.[skill.id]||0)>0)return 'Hồi chiêu · '+hero.cooldowns[skill.id]+' lượt';
 if(Number.isFinite(skill['BP Cost'])&&hero.bp<skill['BP Cost'])return 'Thiếu BP.';
 if(Number.isFinite(skill['Focus Cost'])&&hero.focus<skill['Focus Cost'])return 'Thiếu Focus.';
 return null;
}
export function liveGadgetReason(view,gadget){
 if(view.profile['Battle Status']!=='Ongoing'||!view.writerEnabled)return 'Vào trận trước.';
 if(gadget['Rules Ready']!==true||gadget['Gadget Use']!=='Active'||gadget['Off-turn']!==true)return 'Gadget chưa cấu hình V4.';
 if(!(gadget['Stock']>0))return 'Không còn Gadget.';
 if(!Number.isInteger(view.dailyEnergy?.gadgetUses))return 'Chưa reset Gadget hôm nay.';
 if(view.dailyEnergy.gadgetUses>=2)return 'Đã dùng 2 Gadget hôm nay.';
 const cooldown=view.hero.cooldowns?.['gadget:'+gadget.id]??0;
 if(cooldown>0)return 'Hồi Gadget · '+cooldown+' lượt';
 return null;
}
export const liveEffectLabel=effects=>(effects||[]).map(e=>e.name+(e.remaining>0?' '+e.remaining+' lượt':'')+(e.meter>0||e.maxMeter>0?' · '+e.meter+'/'+(e.maxMeter??100):'')+(e.stacks>1?' ×'+e.stacks:'')).join(' · ');
export function expiredOngoingBattle(view,now=Date.now()){
 const day=new Date(now+7*3600000).toISOString().slice(0,10);
 return view.writerEnabled&&view.profile['Battle Status']==='Ongoing'&&
  /^\d{4}-\d{2}-\d{2}$/.test(view.runtime?.day??'')&&view.runtime.day<day;
}
export function needsPatrolSetup(view,now=Date.now()){
 const day=new Date(now+7*3600000).toISOString().slice(0,10);
 return view.profile['Battle Status']!=='Ready'||!view.writerEnabled||!view.runtime||view.runtime.closed||view.runtime.day!==day;
}
export class LiveNotionBattle{
 constructor({onState,onMessage,onApplied,fetcher=globalThis.fetch.bind(globalThis),storage=localStorage}={}){this.onState=onState;this.onMessage=onMessage;this.onApplied=onApplied;this.fetcher=fetcher;this.storage=storage;this.pending=null;try{const value=JSON.parse(storage.getItem(KEY)||'null');if(/^[a-f0-9-]{36}$/i.test(value?.input?.actionId||''))this.pending=value;}catch{}this.loading=null;}
 async json(url,options){
  const response=await this.fetcher(url,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(30000),...options});
  const text=await response.text();
  let body=null;
  try{body=text?JSON.parse(text):null;}catch{body=null;}
  if(!response.ok||!body?.ok){
   const fallback=response.status===404?'API Battle chưa sẵn sàng trên máy chủ này (HTTP 404).':'Chưa xác nhận được Notion.';
   throw Object.assign(Error(body?.error||fallback),{status:response.status,accepted:body?.accepted});
  }
  return body;
 }
 async connect(){if(!await linkGambitSession({interactive:true}))throw Error('Chưa nối được phiên. Mở Gambit bằng tài khoản đang dùng rồi thử lại.');await this.refresh({fresh:true});if(parent!==window)parent.postMessage({type:'spider:battle-connected'},location.origin);}
 async init(){
  try{
   await this.refresh();
  }catch(error){
   const linked=await linkGambitSession().catch(()=>false);
   if(!linked)throw error;
   await this.refresh();
  }
  this.timer=setInterval(()=>{if(!document.hidden&&!this.busy)void this.refresh().catch(error=>this.onMessage(error.message));},20000);
 }
 async refresh({fresh=false}={}){if(this.loading){if(!fresh)return this.loading;await this.loading.catch(()=>{});}this.loading=(async()=>{const result=await this.json('/api/battle'+(fresh?'?fresh=1':''));this.data=result.data;
   if(this.pending?.input){const input=this.pending.input,key=this.pending.writer==='v4'?`combat-v4:${input.actionId}`:`combat:${input.battleId}:${input.actionId}`,log=(result.data.logs||[]).find(log=>log.id===this.pending.logId||log['Source Event Key']===key);if(log){const state=combatResolution(log);if(['applied','rejected'].includes(state)){this.storage.removeItem(KEY);this.pending=null;}else if(!this.pending.logId)this.remember({...this.pending,logId:log.id});}}
   await this.onState(result.data);return result.data;})();try{return await this.loading;}finally{this.loading=null;}}
 remember(value){this.storage.setItem(KEY,JSON.stringify(value));this.pending=value;}
 async use(skillId,targetId){
  if(this.pending)throw Error('Có chiêu chưa xác nhận. Chờ kết quả hoặc kiểm tra Game Log trong Notion.');
  const p=this.data?.profile;if(p?.['Engine Enabled']!==true)throw Error('Bộ xử lý chiến đấu Notion đang tắt. Chưa gửi chiêu; HP được giữ nguyên.');
  const skill=this.data.skills?.find(skill=>skill.id===skillId);
  const input={actionId:crypto.randomUUID(),skillId,targetId:skill?.Target==='Self'?p.id:targetId,battleId:p['Battle ID'],turn:p['Combat Turn']};
  return this.send(input);
 }
 async control(action,amount){return this.send({action,actionId:crypto.randomUUID(),...(['wait','next-wave','close-expired','claim-mission'].includes(action)?{battleId:this.data.profile['Battle ID'],turn:this.data.profile['Combat Turn']}:{}),...(amount!==undefined?{amount}:{})});}
 async resetDailyEnergy(sleep){return this.send({action:'daily-reset',actionId:crypto.randomUUID(),day:this.data?.dailyEnergy?.day,sleep});}
 async useGadget(gadget,targetId){
  const p=this.data.profile;
  return this.send({action:'use-gadget',actionId:crypto.randomUUID(),gadgetId:gadget.id,
   targetId:gadget['Combat Target']==='Self'?p.id:targetId,battleId:p['Battle ID'],turn:p['Combat Turn']});
 }
 async send(input){
  if(this.pending)throw Error('Còn một lệnh chưa được xác nhận.');
  this.remember({input,writer:'v4'});this.busy=true;
  try{const result=await this.json('/api/battle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});if(result.operation){return await this.waitForOperation(input.actionId);}this.remember({input,logId:result.log.id});return await this.waitForResult(result.log.id);}
  catch(error){if(error.accepted===false){this.storage.removeItem(KEY);this.pending=null;}throw error;}
  finally{this.busy=false;}
 }
 async waitForOperation(id){
  for(let attempt=0;attempt<40;attempt++){
   let response;
   try{response=await this.json('/api/battle?operation='+encodeURIComponent(id));}
   catch(error){if(error.status!==404||!this.pending?.input)throw error;response=await this.json('/api/battle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(this.pending.input)});}
   const op=response.operation;
   if(op.status==='Applied'){this.storage.removeItem(KEY);this.pending=null;await this.refresh({fresh:true});if(globalThis.parent&&parent!==window)parent.postMessage({type:'spider:combat-applied',logId:response.log?.id},location.origin);return response.log;}
   if(op.status==='Rejected'){this.storage.removeItem(KEY);this.pending=null;throw Error(op.error||'Lệnh không hợp lệ; chưa đổi HP/tài nguyên.');}
   if(op.status==='Error')throw Error(op.error||'Lệnh cần đối chiếu. Chưa gửi thêm.');
   this.onMessage('Đang xử lý lượt V4 và xác nhận kết quả Notion…');await new Promise(resolve=>setTimeout(resolve,1500));
  }
  throw Error('Lượt vẫn đang xử lý. Có thể tải lại trang; mã lệnh đã được giữ để không trừ hai lần.');
 }
 async waitForResult(id){
  for(let attempt=0;attempt<12;attempt++){
   const result=await this.json('/api/battle?receipt='+encodeURIComponent(id)),state=combatResolution(result.log);
   if(state==='applied'){this.storage.removeItem(KEY);this.pending=null;await this.refresh({fresh:true});if(globalThis.parent&&parent!==window)parent.postMessage({type:'spider:combat-applied',logId:id},location.origin);await this.onApplied?.(result.log);return result.log;}
   if(state==='rejected'){this.storage.removeItem(KEY);this.pending=null;throw Error('Notion đã từ chối chiêu. Không có đòn đánh được áp dụng.');}
   if(state==='error'||state==='qa')throw Error('Lệnh cần đối chiếu trong Notion; chưa gửi lại hoặc trừ thêm tài nguyên.');
   this.onMessage('Chiêu đã lưu vào Game Log · đang chờ Notion xử lý…');await new Promise(resolve=>setTimeout(resolve,1500));
  }
  throw Error('Yêu cầu đã lưu trong Notion nhưng chưa có kết quả. Không bấm gửi lại; kiểm tra Game Log.');
 }
}
