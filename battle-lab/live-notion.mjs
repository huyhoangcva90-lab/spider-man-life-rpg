import {selectedGameView} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {notionCombatVisual} from '../js/game/NotionCombatVisuals.mjs';
import {enemyHp} from '../js/game/NotionEnemyVitals.mjs';
import {combatResolution} from '../js/game/CombatLogPlayback.mjs';
import {resolveEnemyAsset} from './enemy-asset-resolver.mjs';
import {linkGambitSession} from '../js/integrations/GambitSessionLink.mjs';
const KEY='spider_live_battle_request_v1';
export function liveBattleView(data,registry){
 const view=selectedGameView(data),p=view.profile;
 if(!Number.isFinite(p.HP)||!Number.isFinite(p['Max HP']))throw Error('Chưa xác nhận được HP Hero trong Notion.');
 return {profile:p,hero:{hp:p.HP,maxHp:p['Max HP'],energy:p.Energy,maxEnergy:p['Max Energy']},round:p['Combat Turn']??0,
  skills:view.skills.filter(skill=>!['Passive','Modifier','Formula','Keystone'].includes(skill['Skill Type'])).map(skill=>({...skill,visual:notionCombatVisual(skill)})),
  enemies:view.enemies.map(enemy=>{const asset=resolveEnemyAsset(registry.records,{pageId:enemy.id,actorCode:enemy.actorCode,name:enemy.Boss});const code=asset?.actorCode||'';return {id:/AIMRifle|Gunner/i.test(code)?'aim':/Venom/i.test(code)?'venom':'bug',rawId:enemy.id,name:enemy.Boss,maxHp:enemy['Max HP'],hp:enemyHp(enemy),bound:0,airborne:0,live:true,sprite:asset?.sprite||enemy['Idle Pose']||enemy.Image||'missing'};}),
  map:view.map,result:p['Battle Status']==='Victory'?'victory':p['Battle Status']==='Defeat'?'defeat':null,
  writerKnown:typeof p['V4 Engine Enabled']==='boolean',writerEnabled:p['V4 Engine Enabled']===true};
}
export class LiveNotionBattle{
 constructor({onState,onMessage,onApplied,fetcher=globalThis.fetch.bind(globalThis),storage=localStorage}={}){this.onState=onState;this.onMessage=onMessage;this.onApplied=onApplied;this.fetcher=fetcher;this.storage=storage;this.pending=null;try{const value=JSON.parse(storage.getItem(KEY)||'null');if(/^[a-f0-9-]{36}$/i.test(value?.input?.actionId||''))this.pending=value;}catch{}this.loading=null;}
 async json(url,options){const response=await this.fetcher(url,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(30000),...options});const body=await response.json();if(!response.ok||!body.ok)throw Object.assign(Error(body.error||'Chưa xác nhận được Notion.'),{status:response.status});return body;}
 async connect(){if(!await linkGambitSession({interactive:true}))throw Error('Chưa nối được phiên. Mở Gambit bằng tài khoản đang dùng rồi thử lại.');await this.refresh({fresh:true});if(parent!==window)parent.postMessage({type:'spider:battle-connected'},location.origin);}
 async init(){
  try{const session=await this.json('/api/notion-session');if(!session.connected)await linkGambitSession();}catch{await linkGambitSession();}
  await this.refresh();
  // Do not delay the first visible state for a catalog scan.
  void this.json('/api/battle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'prepare'})}).catch(error=>this.onMessage(error.message));
  this.timer=setInterval(()=>{if(!document.hidden&&!this.busy)void this.refresh().catch(error=>this.onMessage(error.message));},20000);
  if(this.pending?.logId)void this.waitForResult(this.pending.logId).catch(error=>this.onMessage(error.message));
 }
 async refresh({fresh=false}={}){if(this.loading){if(!fresh)return this.loading;await this.loading.catch(()=>{});}this.loading=(async()=>{const result=await this.json('/api/battle'+(fresh?'?fresh=1':''));this.data=result.data;
   if(this.pending?.input){const input=this.pending.input,key=`combat:${input.battleId}:${input.actionId}`,log=(result.data.logs||[]).find(log=>log.id===this.pending.logId||log['Source Event Key']===key);if(log){const state=combatResolution(log);if(['applied','rejected'].includes(state)){this.storage.removeItem(KEY);this.pending=null;}else if(!this.pending.logId)this.remember({...this.pending,logId:log.id});}}
   await this.onState(result.data);return result.data;})();try{return await this.loading;}finally{this.loading=null;}}
 remember(value){this.storage.setItem(KEY,JSON.stringify(value));this.pending=value;}
 async use(skillId,targetId){
  if(this.pending)throw Error('Có chiêu chưa xác nhận. Chờ kết quả hoặc kiểm tra Game Log trong Notion.');
  const p=this.data?.profile;if(p?.['V4 Engine Enabled']!==true)throw Error('Bộ xử lý chiến đấu Notion đang tắt. Chưa gửi chiêu; HP được giữ nguyên.');
  const skill=this.data.skills?.find(skill=>skill.id===skillId);
  const input={actionId:crypto.randomUUID(),skillId,targetId:skill?.Target==='Self'?p.id:targetId,battleId:p['Battle ID'],turn:p['Combat Turn']};
  this.remember({input});this.busy=true;
  try{const result=await this.json('/api/battle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});this.remember({input,logId:result.log.id});return await this.waitForResult(result.log.id);}
  catch(error){if(error.status&&error.status<500){this.storage.removeItem(KEY);this.pending=null;}throw error;}
  finally{this.busy=false;}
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
