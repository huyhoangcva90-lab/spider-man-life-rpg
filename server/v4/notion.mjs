import {makeQuestPlan,commitQuestPlan,createQuestLog,questLogProperties,questPublicLog,makeQuestProgressPlan,commitQuestProgressPlan} from './quest.mjs';
import {makeStreakPlan} from './habit-streak.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID,propertyValue,skillIds,sameId,publicGameRecord} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../../js/integrations/notion/NotionRecords.mjs';
import {VERSION,fail,number,localDay,resolveTurn,convertEnergy,resolveGadget,validateEffects} from './combat.mjs';
import {encounterWaves,nextEncounterWave} from './encounter.mjs';
import {makeFormPlan,commitFormPlan,selectedForm} from './spider-form.mjs';
import {dailyResetPlan} from './daily-energy.mjs';
import {makeMissionRewardPlan,missionRewardAmounts,snapshotMissionMode,applyMissionMode} from './mission-reward.mjs';
import {makePurchasePlan,preparePurchaseStock,confirmGadgetStock,makeEquipGadgetPlan,planGadgetUse,preflightGadgetUseStock,linkPurchaseStock} from './gadget-inventory.mjs';
import {SHOP_CURRENCIES} from '../../js/game/ShopQuote.mjs';
import {makePointSyncPlan,makeLearnNodePlan,commitLearnNode,learnedTechScaling,scaleGadgetEffects} from './skill-tree.mjs';
export const RUNTIME='Battle State',INSTANCE='Battle Instance ID',OWNER='Writer Owner';
export const rich=value=>({rich_text:String(value).match(/[\s\S]{1,1900}/g)?.map(content=>({text:{content}}))||[]});
const n=value=>({number:value}),sel=name=>({select:{name}}),rel=ids=>({relation:ids.map(id=>({id}))});
export const fields=page=>Object.fromEntries(Object.entries(page.properties||{}).map(([k,v])=>[k,propertyValue(v)]));
export function notionClient(request){let tail=Promise.resolve(),next=0;return (path,method='GET',body)=>{const job=tail.catch(()=>{}).then(async()=>{await new Promise(r=>setTimeout(r,Math.max(0,next-Date.now())));next=Date.now()+350;const response=await request(path,{method,...(body?{body:JSON.stringify(body)}:{})});const result=await response.json();if(!response.ok)throw Object.assign(Error('Notion HTTP '+response.status+': '+(result.message||result.error||'không xác nhận được')), {status:response.status>=500?502:409});return result;});tail=job;return job;};}
async function page(call,id){const p=await call('/v1/pages/'+id);if(p.archived||p.in_trash)throw fail('Bản ghi đã được lưu trữ.');return p;}
async function effectDefinitions(call,s){
  const effects=[],name=s.Skill||s.Gadget;
  let parameters={};
  if(s['Effect Parameters']?.trim()){
   let parsed;try{parsed=JSON.parse(s['Effect Parameters']);}catch{throw fail('Effect Parameters sai JSON: '+name);}
   if(parsed?.version!==1||!parsed.effects||Array.isArray(parsed.effects)||Object.keys(parsed).some(k=>!['version','effects'].includes(k)))throw fail('Effect Parameters cần version 1 và effects: '+name);
   parameters=parsed.effects;
   for(const [key,overrides]of Object.entries(parameters)){
    if(!(s['Combat Effects']||[]).some(id=>sameId(id,key))||!overrides||typeof overrides!=='object'||Array.isArray(overrides)||Object.keys(overrides).some(k=>!['potency','duration','buildup','applyStacks'].includes(k)))throw fail('Effect override không hợp lệ: '+name);
    for(const [name,value]of Object.entries(overrides)){number(value,'effect '+name);if(['duration','applyStacks'].includes(name)&&!Number.isSafeInteger(value))throw fail('Effect '+name+' phải nguyên.');}
   }
  }
  for(const effectId of s['Combat Effects']||[]){
   const e=fields(await page(call,effectId)),override=Object.entries(parameters).find(([key])=>sameId(key,effectId))?.[1]||{};
   const definition={id:effectId,name:e.Effect==='☠️ Poison'?'Poison':e.Effect,duration:e['Default Duration'],potency:e['Default Potency'],secondary:e['Secondary Potency'],buildup:e['Default Buildup'],maxStacks:e['Max Stacks'],stunId:e['Threshold Effect 2']?.[0],...override};
   const thresholdId=e['Threshold Effect 2']?.[0]||e['Threshold Effect 1']?.[0];
   if(['Shock','Web Buildup','Break Buildup','Chill'].includes(definition.name)){
    const t1Id=e['Threshold Effect 1']?.[0],t2Id=e['Threshold Effect 2']?.[0];
    if(t1Id){const t1=fields(await page(call,t1Id));definition.thresholdEffect1={id:t1Id,name:t1.Effect,duration:t1['Default Duration'],potency:t1['Default Potency']};}
    if(t2Id){const t2=fields(await page(call,t2Id));definition.thresholdEffect2={id:t2Id,name:t2.Effect,duration:t2['Default Duration'],potency:t2['Default Potency']};}
    definition.thresholdEffect=definition.thresholdEffect2||definition.thresholdEffect1;
    if(definition.name==='Chill'){
     if(e['Threshold 1']!=null)definition.threshold1=number(e['Threshold 1'],'Chill Threshold 1');
     if(e['Threshold 2']!=null)definition.threshold2=number(e['Threshold 2'],'Chill Threshold 2');
    }
   }
   effects.push(definition);
  }
  return effects;
}
async function skills(call,ids,{enemy=false}={}){
 const result=[];
 for(const id of [...new Set(ids)]){
  const p=await page(call,id);if(!sameId(p.parent?.database_id,DB.combatSkills))throw fail('Chiêu không thuộc Combat Skills.');
  const s=fields(p),effects=await effectDefinitions(call,s);
  result.push({id:p.id,name:s.Skill,type:s['Skill Type'],target:s.Target==='All Enemies'?'Area':s.Target,cls:s['Damage Class'],power:s.Power,scaling:s['Scaling Stat']||'None',scalingRate:s['Scaling Rate'],bp:s['BP Cost'],focus:s['Focus Cost'],cooldown:s.Cooldown,trigger:s.Trigger,ready:enemy||s['Cost Ready']===true,effects});
 }
 return result;
}
async function gadgetAction(call,page){
 const config=fields(page),target=config['Combat Target']==='All Enemies'?'Area':config['Combat Target'];
 if(!['Self','Single Enemy','Area'].includes(target)||config['Combat Skill']?.length||!config['Combat Effects']?.length)throw fail('Cấu hình hành động Gadget chưa được hỗ trợ.');
 if(!Number.isSafeInteger(config.Cooldown)||config.Cooldown<0)throw fail('Gadget chưa có cooldown hợp lệ.');
 const legacy=config['Effect Parameters']?.match(/^([a-f0-9-]{32,36})\|{5}(\d+)\|On Hit\|Target$/i);
 const effects=await effectDefinitions(call,legacy?{...config,'Effect Parameters':''}:config);
 if(legacy){
  const match=effects.find(effect=>sameId(effect.id,legacy[1])&&effect.name==='Web Buildup');
  const meter=Number(legacy[2]);
  if(!match||target==='Self'||!Number.isSafeInteger(meter)||meter<=0)throw fail('Chưa xác nhận được override Web Meter cũ.');
  match.potency=meter;
 }
 const action={id:page.id,target,cls:'None',cooldown:config.Cooldown,trigger:target==='Self'?'On Use':'On Hit',effects};
 validateEffects([action]);
 for(const effect of action.effects){
  if(!['Break Buildup','Chill'].includes(effect.name)){
   number(effect.potency,'Gadget Effect Potency');
   number(effect.duration,'Gadget Effect Duration');
  }
  if(['Break Buildup','Shock','Chill'].includes(effect.name))number(effect.buildup??effect.potency,'Gadget Effect Buildup');
 }
 return action;
}
const required=(p,key)=>number(p[key],key);
function stats(p,{enemy=false}={}){return {def:required(p,enemy?'DEF':'Base Physical DEF'),mdef:required(p,enemy?'Magic DEF':'Base Magic DEF'),accuracy:required(p,'Base Accuracy %'),dodge:required(p,'Base Dodge %'),critChance:required(p,'Base Crit Chance %'),critDamage:required(p,'Base Crit Damage %')};}
async function attributes(call,p){const out={};for(const id of p.Attributes||[]){const a=fields(await page(call,id)),match=String(a['Combat Stat Key']||'').match(/^(STR|AGI|VIT|INT|DISC|CHA):([0-9]+(?:\.[0-9]+)?)$/);if(match)out[match[1]]=Number(match[2]);}return out;}
const breakMax=p=>/\bBoss$/.test(p['Enemy Class']??'')&&Number.isFinite(p['Break Max'])&&p['Break Max']>0?p['Break Max']:0;
async function loadEnemies(call,ids){
 const enemies=[];
 for(const id of [...new Set(ids)]){
  const raw=await page(call,id);
  if(!sameId(raw.parent?.database_id,DB.enemies))throw fail('Mục tiêu không thuộc kho quái.');
  const e=fields(raw),maxHp=required(e,'Max HP');
  // A new instance starts at its configured maximum. Current HP belongs to the legacy catalog flow.
  enemies.push({id:raw.id,name:e.Boss,hp:maxHp,maxHp,barrier:e.Barrier??0,breakMax:breakMax(e),breakMeter:0,atk:required(e,'ATK'),stats:stats(e,{enemy:true}),effects:[],cooldowns:{},immune:e['Immune Effects']||[],resist:e['Resist Effects']||[],weak:e['Weak Effects']||[],skills:await skills(call,e.Skills||[],{enemy:true})});
 }
 if(!enemies.some(enemy=>enemy.hp>0))throw fail('Không có mục tiêu còn HP.');
 return enemies;
}
export async function loadState(call,heroPage,{fresh=false}={}){
 const p=fields(heroPage);let saved;try{saved=JSON.parse(p[RUNTIME]||'null');}catch{throw fail('V4 Battle State sai JSON, cần đối chiếu.');}
 if(saved&&!fresh){
  if(saved.version!==VERSION||p[OWNER]!==VERSION)throw fail('Trận thuộc writer khác.');
  for(const [key,value]of Object.entries({HP:saved.hero.hp,Focus:saved.hero.focus,Barrier:saved.hero.barrier,'Combat Turn':saved.turn}))if(p[key]!==value)throw fail('Notion đã thay đổi '+key+' ngoài writer; cần đối chiếu.');
  if(p['Battle Status']!==saved.status||p[INSTANCE]!==saved.battleId)throw fail('Trạng thái trận ngoài writer đã thay đổi.');
  if(saved.wave&&p['Current Wave']!==saved.wave)throw fail('Wave trong Notion đã đổi ngoài writer; cần đối chiếu.');
  // Notion can exchange EN and BP between actions. Commit still checks for
  // competing changes against the exact properties read for this action.
  saved.hero.energy=required(p,'Energy');
  saved.hero.bp=required(p,'Battle Point');
  // Recheck equipped skills and current definitions on every action.
  const baseSkills=await skills(call,skillIds(p));
  saved.skills=[...(saved.formSkills||[]),...baseSkills.filter(skill=>!saved.formSkills?.some(formSkill=>sameId(formSkill.id,skill.id)))];
  for(const enemy of saved.enemies){const template=await page(call,enemy.id);if(!sameId(template.parent?.database_id,DB.enemies))throw fail('Mục tiêu không còn thuộc kho quái.');const config=fields(template);enemy.breakMax??=breakMax(config);enemy.breakMeter??=0;enemy.skills=await skills(call,config.Skills||[],{enemy:true});}
  return saved;
 }
 if(fresh&&saved?.status==='Ongoing')throw fail('Hãy kết thúc trận hiện tại trước khi chuẩn bị trận mới.');
 if(!saved&&p['Battle Status']==='Ongoing'&&(p['Combat Turn']||0)>0)throw fail('Trận cũ đã có lượt, cần kết thúc trước khi chuyển writer.');
 if((p['Effect State']||'').trim()&&!saved)throw fail('Trận cũ còn Effect State; cần đối chiếu trước khi chuyển.');
 const attr=await attributes(call,p),missionIds=p['🚨 Missions']||[];
 let ids=p['👹 Bosses & Minion']||[],missionId,wave;
 if(missionIds.length===1){
  const mission=fields(await page(call,missionIds[0]));
  const first=encounterWaves(mission).find(entry=>entry.number===1);
  if(first&&['Available','In Progress'].includes(mission.Status)){
   ids=first.enemyIds;missionId=missionIds[0];wave=first.number;
  }else if(!ids.length&&mission.Status!=='Locked')ids=mission['Bosses & Minions']||[];
 }
 if(!ids.length)throw fail('Chọn quái hoặc Mission có thể chơi trong Hero trước.');
 const enemies=await loadEnemies(call,ids);
 // The source's existing formulas are used when present; repair happens in setup.
 return {version:VERSION,battleId:crypto.randomUUID(),day:localDay(),status:'Ready',turn:0,...(missionId?{missionId,wave}:{}),attributes:attr,bpRate:required(p,'BP Rate'),hero:{id:HERO_PAGE_ID,hp:required(p,'HP'),maxHp:required(p,'Max HP'),energy:required(p,'Energy'),bp:p['Battle Point']??0,focus:required(p,'Focus'),barrier:p.Barrier??0,stats:stats(p),effects:[],cooldowns:{}},enemies,skills:await skills(call,skillIds(p))};
}
export function stateProperties(state){return {[RUNTIME]:rich(JSON.stringify(state)),[INSTANCE]:rich(state.battleId),[OWNER]:rich(VERSION),'Engine Enabled':{checkbox:true},HP:n(state.hero.hp),Energy:n(state.hero.energy),'Battle Point':n(state.hero.bp),Focus:n(state.hero.focus),Barrier:n(state.hero.barrier),'Battle Status':sel(state.status),'Combat Turn':n(state.turn),...(state.wave?{'Current Wave':n(state.wave)}:{}),'Effect State':rich(JSON.stringify(state.hero.effects)),'Cooldown State':rich(JSON.stringify(state.hero.cooldowns))};}
export async function makePlan(call,input,{rng=Math.random}={}){
 if(input.action==='record-streak')return makeStreakPlan(call,input,async key=>{
  const receipt=await findLog(call,key);if(!receipt)return null;
  const p=fields(receipt);
  if(p['Resolution Status']!=='Applied'||p.Mode!=='Live'||!p.Hero?.some(id=>sameId(id,HERO_PAGE_ID))||
   !p.Habit?.some(id=>sameId(id,input.habitId)))throw fail('Reconcile: biên nhận streak đang chờ hoặc sai liên kết.');
  return publicLog(receipt);
 });
 if(input.action==='claim-quest')return makeQuestPlan(call,input);
 if(input.action==='progress-quest')return makeQuestProgressPlan(call,input);
 const heroPage=await page(call,HERO_PAGE_ID),p=fields(heroPage);
 if(input.action==='sync-ap')return makePointSyncPlan(heroPage);
 if(input.action==='learn-node')return makeLearnNodePlan(call,heroPage,input,gadgetAction);
 if(input.action==='buy-gadget')return makePurchasePlan(call,heroPage,input,gadgetAction);
 if(input.action==='equip-gadget')return makeEquipGadgetPlan(call,heroPage,input);
 if(input.action==='daily-reset')return dailyResetPlan(heroPage,p,input);
 if(input.action==='claim-mission'){
  let state;try{state=JSON.parse(p[RUNTIME]||'null');}catch{throw fail('Trạng thái trận cần đối chiếu.');}
  return makeMissionRewardPlan(call,heroPage,p,state,input,{fields,findLog});
 }
 if(['unlock-form','select-form'].includes(input.action))return makeFormPlan(call,heroPage,input);
 if(['initialize','start','convert'].includes(input.action)&&heroPage.properties['Energy Reset Date']&&p['Energy Reset Date']!==localDay())throw fail('Đánh giá giấc ngủ để reset EN và BP hôm nay trước.');
 if(input.action==='initialize'){
  const pending=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:1,filter:{and:[{property:'Hero',relation:{contains:HERO_PAGE_ID}},{property:'Mode',select:{does_not_equal:'QA'}},{or:[{property:'Combat Skill',relation:{is_not_empty:true}},{property:'Boss Skill',relation:{is_not_empty:true}},{property:'Source Event Key',rich_text:{starts_with:'combat-v4:'}}]},{or:['Draft','Processing','Error'].map(name=>({property:'Resolution Status',select:{equals:name}}))}]}});
  if(pending.results?.length)throw fail('Game Log còn lệnh chưa đối chiếu. Chưa chuyển writer.');
 }
 if(input.action!=='initialize'&&p['Engine Enabled']!==true)throw fail('Chuẩn bị V4 trước khi dùng chiêu.');
 const before=await loadState(call,heroPage,{fresh:input.action==='initialize'});
 if(input.action==='use-gadget'){
  const {device,uses,gadgetId,itemId,stockBefore,stockAfter}=await planGadgetUse(call,heroPage,input);
  const action=await gadgetAction(call,device);
  const scaled=before.techScaling?scaleGadgetEffects(action,before.attributes?.INT):action;
  const {state:after,result}=resolveGadget(before,input,scaled,{rng});
  const writes={...stateProperties(after),'Gadget Uses Today':n(uses+1)};
  return {kind:'gadget-use',gadgetId,itemId,stockBefore,stockAfter,before,after,result,writes,
   expected:Object.fromEntries(Object.keys(writes).map(key=>[key,heroPage.properties[key]??null])),
   guards:Object.fromEntries(['Gadget Usage Date','Energy Reset Date','Gadgets Slot 1','Gadgets Slot 2'].map(key=>[key,heroPage.properties[key]]))};
 }
 let resolved;
 if(input.action==='initialize')resolved={state:before,result:{initialized:true}};
 else if(input.action==='convert')resolved=convertEnergy(before,input.amount);
 else if(input.action==='start'){
  if(before.status!=='Ready'||before.closed||before.hero.hp<=0||before.day!==localDay())throw fail('Trận chưa sẵn sàng.');
  const form=await selectedForm(call,heroPage);
  const formSkills=form?(await skills(call,form.skillIds)).filter(skill=>skill.ready&&['Basic','Active','Finisher','Ultimate','Signature'].includes(skill.type)):[];
  const missionMode=snapshotMissionMode(p);
  const techScaling=await learnedTechScaling(call,heroPage);
  resolved={state:{...before,status:'Ongoing',formId:form?.id??null,formSkills,missionMode,techScaling,
    enemies:applyMissionMode(before.enemies,missionMode)},result:{started:true,formId:form?.id??null}};
 }
 else if(input.action==='close'||input.action==='close-expired'){
  if(before.status!=='Ongoing')throw fail('Không có trận đang diễn ra.');
  if(input.action==='close-expired'&&(before.battleId!==input.battleId||before.turn!==input.turn||!/^\d{4}-\d{2}-\d{2}$/.test(before.day??'')||before.day>=localDay()))throw fail('Trận chưa qua ngày hoặc đã thay đổi. Đọc lại Notion.');
  resolved={state:{...before,status:'Ready',closed:true},result:{closed:true}};
 }
 else if(input.action==='wait')resolved=resolveTurn(before,input,{rng,wait:true});
 else if(input.action==='next-wave'){
  if(before.status!=='Victory'||before.day!==localDay()||before.battleId!==input.battleId||before.turn!==input.turn||before.enemies.some(enemy=>enemy.hp>0))throw fail('Đợt hiện tại chưa hoàn tất hoặc đã đổi.');
  const missionIds=p['🚨 Missions']||[];
  if(missionIds.length!==1||(before.missionId&&!sameId(before.missionId,missionIds[0])))throw fail('Mission trong Hero đã thay đổi.');
  const missionId=missionIds[0],mission=fields(await page(call,missionId));
  const next=nextEncounterWave(mission,before.wave??p['Current Wave'],before.enemies);
  if(!next)throw fail('Mission không có đợt tiếp theo.');
  const enemies=applyMissionMode(await loadEnemies(call,next.enemyIds),before.missionMode);
  resolved={state:{...before,missionId,wave:next.number,enemies,status:'Ongoing'},result:{nextWave:next.number}};
 }
 else{
  if(!skillIds(p).some(id=>sameId(id,input.skillId))&&!before.formSkills?.some(skill=>sameId(skill.id,input.skillId)))throw fail('Chiêu không còn được trang bị.');
  const equipped=before.skills.find(skill=>sameId(skill.id,input.skillId));
  if(equipped)input={...input,skillId:equipped.id};
  resolved=resolveTurn(before,input,{rng});
 }
 const after=resolved.state,writes=stateProperties(after),readKeys=Object.keys(writes),expected=Object.fromEntries(readKeys.map(k=>[k,heroPage.properties[k]??null]));
 return {before,after,result:resolved.result,writes,expected,heroId:HERO_PAGE_ID};
}
const comparable=p=>JSON.stringify(propertyValue(p));
export async function commitPlan(call,plan,logId,persist=async()=>{}){
 if(plan.kind==='habit-streak')return; // The dated proof was captured before the receipt. No resource changes.
 if(plan.kind==='spider-form')return commitFormPlan(call,plan);
 if(plan.kind==='learn-node')return commitLearnNode(call,plan,gadgetAction);
 if(plan.kind==='quest')return commitQuestPlan(call,plan,logId);
 if(plan.kind==='quest-progress')return commitQuestProgressPlan(call,plan,logId);
 const live=await page(call,HERO_PAGE_ID),pending={};
 if(plan.kind==='mission-reward'){
  const mission=fields(await page(call,plan.missionId));
  if(![plan.missionStatus,'Completed'].includes(mission.Status)||
     JSON.stringify(missionRewardAmounts(mission,plan))!==JSON.stringify(plan.rewards))throw fail('Reconcile: điều kiện thưởng Mission đã thay đổi.');
 }
 for(const [key,expected]of Object.entries(plan.guards??{}))if(comparable(live.properties[key])!==comparable(expected))throw fail('Reconcile: '+key+' đã thay đổi ngoài lệnh.');
 for(const [key,after]of Object.entries(plan.writes)){
  const desired={type:Object.keys(after)[0],...after},actual=live.properties[key];
  if(comparable(actual)===comparable(desired))continue;
  if(comparable(actual)!==comparable(plan.expected[key]))throw fail('Reconcile: '+key+' đã đổi ngoài lệnh. Không ghi đè.');
  pending[key]=after;
 }
 if(plan.kind==='gadget-purchase')await preparePurchaseStock(call,plan,persist);
 if(plan.kind==='gadget-use'){
  if(plan.before.day!==localDay()&&Object.keys(pending).length)throw fail('Reconcile: lượt Gadget đã qua ngày trước khi ghi.');
  await preflightGadgetUseStock(call,plan);
 }
 if(Object.keys(pending).length){
  if(plan.kind==='daily-reset'&&plan.after.day!==localDay())throw fail('Reconcile: lệnh reset đã qua ngày trước khi ghi.');
  await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties:pending});
 }
 const confirmed=await page(call,HERO_PAGE_ID);
 for(const [key,after]of Object.entries(plan.writes))if(comparable(confirmed.properties[key])!==comparable({type:Object.keys(after)[0],...after}))throw fail('Reconcile: chưa xác nhận '+key);
 if(plan.kind==='gadget-purchase'){
  await confirmGadgetStock(call,plan);
  await linkPurchaseStock(call,plan);
 }
 if(plan.kind==='gadget-use')await confirmGadgetStock(call,{...plan,before:plan.stockBefore,after:plan.stockAfter});
 if(plan.kind==='mission-reward'){
  const mission=await page(call,plan.missionId);
  if(fields(mission).Status!=='Completed'){
   if(fields(mission).Status!==plan.missionStatus)throw fail('Reconcile: trạng thái Mission đã thay đổi.');
   await call('/v1/pages/'+plan.missionId,'PATCH',{properties:{Status:sel('Completed')}});
   if(fields(await page(call,plan.missionId)).Status!=='Completed')throw fail('Reconcile: chưa xác nhận hoàn thành Mission.');
  }
 }
}
export async function findLog(call,key){const q=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:2,filter:{property:'Source Event Key',rich_text:{equals:key}}});if(q.has_more||q.results.length>1)throw fail('Trùng Source Event Key; cần đối chiếu.');return q.results[0];}
export function logProperties(op,status){
 if(op.plan.kind==='habit-streak')return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),
  'After':rich(JSON.stringify({habitId:op.plan.habitId,day:op.plan.day,streakDays:op.plan.days})),
  'Streak Days':n(op.plan.days),'Error':rich(op.error||'')};
 if(op.plan.kind?.startsWith('quest'))return questLogProperties(op,status);
 if(['point-sync','learn-node'].includes(op.plan.kind)){
  const {before,after,delta,nodeId}=op.plan;
  return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),'Before':rich(JSON.stringify(before)),
   'After':rich(JSON.stringify({...after,...(nodeId?{nodeId}:{})})),'Error':rich(op.error||''),'AP Δ':n(delta),
   ...(nodeId?{'Skill Node':rel([nodeId])}:{})};
 }
 if(['gadget-purchase','gadget-equip'].includes(op.plan.kind)){
  const {before,after,quote,balances,itemId}=op.plan;
  return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),
   'Before':rich(JSON.stringify(quote?{stock:before,balances}:before)),
   'After':rich(JSON.stringify(quote?{stock:after,costs:quote.costs}:after)),
   'Error':rich(op.error||''),...(itemId?{'Inventory Item':rel([itemId])}:{}),
   ...(quote?{'Item Quantity Δ':n(quote.quantity),...Object.fromEntries(SHOP_CURRENCIES.map(([,currency,delta])=>[delta,n(quote.costs[currency]?-quote.costs[currency]:0)]))}:{})};
 }
 if(op.plan.kind==='mission-reward'){
  const {before,after,rewards,missionMode,points}=op.plan;
  return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),'Before':rich(JSON.stringify({...before,...points?.before})),
   'After':rich(JSON.stringify({...after,...points?.after,missionMode})),'Error':rich(op.error||''),
   'EXP Δ':n(rewards.xp),'Gold Δ':n(rewards.gold),...(points?{'AP Δ':n(points.delta)}:{})};
 }
 if(op.plan.kind==='daily-reset'){
  const {before,after}=op.plan;
  return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),
   'Before':rich(JSON.stringify(before)),'After':rich(JSON.stringify(after)),'Error':rich(op.error||''),
   'Energy Δ':n(after.energy-before.energy),'Battle Point Δ':n(after.bp-before.bp),
   'Daily Energy Δ':n(after.dailyEnergy-(before.dailyEnergy??0))};
 }
 if(op.plan.kind==='spider-form'){
  const {before,after,result}=op.plan;
  return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),
   'Before':rich(JSON.stringify(before)),'After':rich(JSON.stringify(after)),
   'Spider Form':rel(result.formId?[result.formId]:[]),
   'Spider Token Δ':n(result.action==='unlock-form'?after.tokens-before.tokens:0),'Error':rich(op.error||'')};
 }
 const plan=op.plan,r=plan.result,hits=r.hits||[],counters=r.counters||[];
 return {'Resolution Status':sel(status),'Payload':rich(op.fingerprint),'Before':rich(JSON.stringify({state:plan.before,notion:plan.expected})),'After':rich(JSON.stringify(plan.after)),'Combat Result':rich(JSON.stringify(r)),'Error':rich(op.error||''),
  'HP Δ':n(plan.after.hero.hp-plan.before.hero.hp),'Enemy HP Δ':n(plan.after.enemies.reduce((sum,e)=>sum+e.hp,0)-plan.before.enemies.reduce((sum,e)=>sum+e.hp,0)),
  'Energy Δ':n(plan.after.hero.energy-plan.before.hero.energy),'Battle Point Δ':n(plan.after.hero.bp-plan.before.hero.bp),'Focus Δ':n(plan.after.hero.focus-plan.before.hero.focus),'Barrier Δ':n(plan.after.hero.barrier-plan.before.hero.barrier),
  'Direct Damage':n(hits.reduce((sum,h)=>sum+h.damage,0)),'Boss Direct Damage':n(counters.reduce((sum,h)=>sum+h.damage,0)),'Effect Tick Damage':n(r.effectDamage||0),Outcome:sel(hits[0]?.outcome||'Applied'),
  ...(plan.kind==='gadget-use'?{Gadget:rel([plan.gadgetId]),'Inventory Item':rel([plan.itemId]),'Item Quantity Δ':n(-1)}:{})};
}
export async function createLog(call,op){
 if(op.plan.kind?.startsWith('quest'))return createQuestLog(call,op);
 const input=op.input;
 if(op.plan.kind==='habit-streak')return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{
  Event:{title:[{text:{content:'Mốc streak '+op.plan.days+' ngày'}}]},Hero:rel([HERO_PAGE_ID]),Habit:rel([op.plan.habitId]),
  'Source Event Key':rich(op.plan.sourceKey),'Action ID':rich(input.actionId),Date:{date:{start:op.plan.day}},
  Mode:sel('Live'),'Event Key':sel('Other'),...logProperties(op,'Processing')
 }});
 if(['gadget-purchase','gadget-equip'].includes(op.plan.kind))return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{
  Event:{title:[{text:{content:input.action==='buy-gadget'?'V4 · Gadget purchased':'V4 · Gadget loadout'}}]},
  Hero:rel([HERO_PAGE_ID]),Gadget:rel([op.plan.gadgetId]),...(op.plan.productId?{'Reward Item':rel([op.plan.productId])}:{}),
  'Source Event Key':rich(op.plan.sourceKey??op.key),'Action ID':rich(input.actionId),
  'Mode':sel('Live'),'Event Key':sel('Other'),...logProperties(op,'Processing')
 }});
 if(op.plan.kind==='mission-reward')return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{
  Event:{title:[{text:{content:'V4 · Mission reward'}}]},Hero:rel([HERO_PAGE_ID]),Mission:rel([op.plan.missionId]),
  'Source Event Key':rich(op.plan.sourceKey),'Action ID':rich(input.actionId),'Battle ID':rich(op.plan.battleId),
  'Mode':sel('Live'),'Event Key':sel('Other'),...logProperties(op,'Processing')
 }});
 if(['spider-form','daily-reset','point-sync','learn-node'].includes(op.plan.kind))return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{
  Event:{title:[{text:{content:({
   'daily-reset':'V4 · Daily reset','unlock-form':'V4 · Spider Form unlocked','select-form':'V4 · Spider Form selection',
   'sync-ap':'V4 · Action points','learn-node':'V4 · Skill Tree node learned'
  })[input.action]}}]},
  Hero:rel([HERO_PAGE_ID]),'Source Event Key':rich(op.key),'Action ID':rich(input.actionId),
  'Mode':sel('Live'),'Event Key':sel('Other'),...logProperties(op,'Processing')
 }});
 return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{Event:{title:[{text:{content:'V4 · '+(input.action||'skill')}}]},Hero:rel([HERO_PAGE_ID]),'Combat Skill':rel(input.skillId?[input.skillId]:[]),'Boss Skill':rel(op.plan.result.counters?.[0]?.skillId?[op.plan.result.counters[0].skillId]:[]),'👹 Bosses & Minion':rel(op.plan.result.hits?.map(h=>h.targetId).filter(id=>!sameId(id,HERO_PAGE_ID))||[]),'Battle ID':rich(op.plan.after.battleId),'Source Event Key':rich(op.key),'Action ID':rich(input.actionId),'Mode':sel('Live'),'Event Key':sel('Other'),Turn:n(op.plan.before.turn),...logProperties(op,'Processing')}});
}
export async function setupSchema(call){
 const hero=await page(call,HERO_PAGE_ID),db=await call('/v1/databases/'+hero.parent.database_id),changes={};
 for(const name of [RUNTIME,INSTANCE,OWNER]){if(db.properties[name]&&db.properties[name].type!=='rich_text')throw fail('Sai kiểu property '+name);if(!db.properties[name])changes[name]={rich_text:{}};}
 if(Object.keys(changes).length)await call('/v1/databases/'+hero.parent.database_id,'PATCH',{properties:changes});
 // Fix the unstable now()-based identifier and broken legacy block references.
 const p=fields(hero),attr=await attributes(call,p),formulas={'Battle ID':{formula:{expression:'prop("'+INSTANCE+'")'}}};
 const source=Object.keys(attr).map(k=>'"'+k+':" + format('+attr[k]+')').join(' + "," + ');
 // Bind formulas to the live Attributes relation, not the numbers from migration.
 const get=key=>'toNumber(replace(first(match(format(prop("Attributes").map(current.prop("Combat Stat Key"))), "'+key+':[0-9]+[.]?[0-9]*")), "'+key+':", ""))';
 for(const [key,expression]of Object.entries({'Base Physical DEF':'round(20 + 1.25 * '+get('VIT')+')','Base Magic DEF':'round(18 + 0.75 * '+get('VIT')+' + 0.75 * '+get('INT')+')','Base Accuracy %':'min(98, 92 + round(0.15 * '+get('DISC')+'))','Base Dodge %':'min(30, 8 + round(0.25 * '+get('AGI')+'))','Base Crit Damage %':'min(200, 150 + round(0.25 * '+get('STR')+'))'}))if(fields(hero)[key]===null)formulas[key]={formula:{expression}};
 await call('/v1/databases/'+hero.parent.database_id,'PATCH',{properties:formulas});
 const schema=await call('/v1/databases/'+DB.combatSkills);
 if(!schema.properties['Scaling Rate'])await call('/v1/databases/'+DB.combatSkills,'PATCH',{properties:{'Scaling Rate':{number:{format:'number'}}}});
 for(const id of skillIds(p)){const raw=await page(call,id),s=fields(raw),patch={};if(s['BP Cost']===null&&Number.isFinite(s['Suggested BP Cost']))patch['BP Cost']=n(s['Suggested BP Cost']);if(s['Focus Cost']===null)patch['Focus Cost']=n(0);
  // V4 initial scaling: one attribute point per point, stored explicitly in Notion.
  if(s['Scaling Rate']==null)patch['Scaling Rate']=n(1);
  if(Number.isFinite(s.Power)&&Number.isFinite(s.Cooldown)&&(Number.isFinite(s['BP Cost'])||patch['BP Cost']))patch['Cost Ready']={checkbox:true};
  if(Object.keys(patch).length)await call('/v1/pages/'+id,'PATCH',{properties:patch});
 }
 return {formulaSource:source,version:VERSION};
}
export const publicLog=page=>page.properties?.Quest?.relation?.length?questPublicLog(page):publicGameRecord(page,'logs');
export {skills as loadCombatSkills};
