import {makeQuestPlan,commitQuestPlan,createQuestLog,questLogProperties,questPublicLog,makeQuestProgressPlan,commitQuestProgressPlan} from './quest.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID,propertyValue,skillIds,sameId,publicGameRecord} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../../js/integrations/notion/NotionRecords.mjs';
import {VERSION,fail,number,localDay,resolveTurn,convertEnergy} from './combat.mjs';
import {encounterWaves,nextEncounterWave} from './encounter.mjs';
export const RUNTIME='V4 Battle State',INSTANCE='V4 Battle Instance ID',OWNER='V4 Writer Owner';
export const rich=value=>({rich_text:String(value).match(/[\s\S]{1,1900}/g)?.map(content=>({text:{content}}))||[]});
const n=value=>({number:value}),sel=name=>({select:{name}}),rel=ids=>({relation:ids.map(id=>({id}))});
export const fields=page=>Object.fromEntries(Object.entries(page.properties||{}).map(([k,v])=>[k,propertyValue(v)]));
export function notionClient(request){let tail=Promise.resolve(),next=0;return (path,method='GET',body)=>{const job=tail.catch(()=>{}).then(async()=>{await new Promise(r=>setTimeout(r,Math.max(0,next-Date.now())));next=Date.now()+350;const response=await request(path,{method,...(body?{body:JSON.stringify(body)}:{})});const result=await response.json();if(!response.ok)throw Object.assign(Error('Notion HTTP '+response.status+': '+(result.message||result.error||'không xác nhận được')), {status:response.status>=500?502:409});return result;});tail=job;return job;};}
async function page(call,id){const p=await call('/v1/pages/'+id);if(p.archived||p.in_trash)throw fail('Bản ghi đã được lưu trữ.');return p;}
async function skills(call,ids,{enemy=false}={}){
 const result=[];
 for(const id of [...new Set(ids)]){
  const p=await page(call,id);if(!sameId(p.parent?.database_id,DB.combatSkills))throw fail('Chiêu không thuộc Combat Skills.');const s=fields(p),effects=[];
  let parameters={};
  if(s['Effect Parameters']?.trim()){
   let parsed;try{parsed=JSON.parse(s['Effect Parameters']);}catch{throw fail('Effect Parameters sai JSON: '+s.Skill);}
   if(parsed.version!==1||!parsed.effects||Array.isArray(parsed.effects)||Object.keys(parsed).some(k=>!['version','effects'].includes(k)))throw fail('Effect Parameters cần version 1 và effects: '+s.Skill);
   parameters=parsed.effects;
   for(const [key,overrides]of Object.entries(parameters)){
    if(!(s['Combat Effects']||[]).some(id=>sameId(id,key))||!overrides||Array.isArray(overrides)||Object.keys(overrides).some(k=>!['potency','duration','buildup','applyStacks'].includes(k)))throw fail('Effect override không hợp lệ: '+s.Skill);
    for(const [name,value]of Object.entries(overrides)){number(value,'effect '+name);if(['duration','applyStacks'].includes(name)&&!Number.isSafeInteger(value))throw fail('Effect '+name+' phải nguyên.');}
   }
  }
  for(const effectId of s['Combat Effects']||[]){
   const e=fields(await page(call,effectId)),override=Object.entries(parameters).find(([key])=>sameId(key,effectId))?.[1]||{};
   const definition={id:effectId,name:e.Effect==='☠️ Poison'?'Poison':e.Effect,duration:e['Default Duration'],potency:e['Default Potency'],secondary:e['Secondary Potency'],buildup:e['Default Buildup'],maxStacks:e['Max Stacks'],stunId:e['Threshold Effect 2']?.[0],...override};
   const thresholdId=e['Threshold Effect 2']?.[0]||e['Threshold Effect 1']?.[0];
   if(['Shock','Web Buildup'].includes(definition.name)&&thresholdId){const threshold=fields(await page(call,thresholdId));definition.thresholdEffect={id:thresholdId,name:threshold.Effect,duration:threshold['Default Duration'],potency:threshold['Default Potency']};}
   effects.push(definition);
  }
  result.push({id:p.id,name:s.Skill,type:s['Skill Type'],target:s.Target==='All Enemies'?'Area':s.Target,cls:s['Damage Class'],power:s.Power,scaling:s['Scaling Stat']||'None',scalingRate:s['V4 Scaling Rate'],bp:s['BP Cost'],focus:s['Focus Cost'],cooldown:s.Cooldown,trigger:s.Trigger,ready:enemy||s['V4 Cost Ready']===true,effects});
 }
 return result;
}
const required=(p,key)=>number(p[key],key);
function stats(p,{enemy=false}={}){return {def:required(p,enemy?'DEF':'Base Physical DEF'),mdef:required(p,enemy?'Magic DEF':'Base Magic DEF'),accuracy:required(p,'Base Accuracy %'),dodge:required(p,'Base Dodge %'),critChance:required(p,'Base Crit Chance %'),critDamage:required(p,'Base Crit Damage %')};}
async function attributes(call,p){const out={};for(const id of p.Attributes||[]){const a=fields(await page(call,id)),match=String(a['Combat Stat Key']||'').match(/^(STR|AGI|VIT|INT|DISC|CHA):([0-9]+(?:\.[0-9]+)?)$/);if(match)out[match[1]]=Number(match[2]);}return out;}
async function loadEnemies(call,ids){
 const enemies=[];
 for(const id of [...new Set(ids)]){
  const raw=await page(call,id);
  if(!sameId(raw.parent?.database_id,DB.enemies))throw fail('Mục tiêu không thuộc kho quái.');
  const e=fields(raw),maxHp=required(e,'Max HP'),hp=required({...e,'Current HP':e['Current HP']??maxHp},'Current HP');
  if(hp>maxHp)throw fail('HP quái vượt Max HP.');
  enemies.push({id:raw.id,name:e.Boss,hp,maxHp,barrier:e.Barrier??0,atk:required(e,'ATK'),stats:stats(e,{enemy:true}),effects:[],cooldowns:{},immune:e['Immune Effects']||[],resist:e['Resist Effects']||[],weak:e['Weak Effects']||[],skills:await skills(call,e.Skills||[],{enemy:true})});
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
  saved.skills=await skills(call,skillIds(p));
  for(const enemy of saved.enemies){const template=await page(call,enemy.id);if(!sameId(template.parent?.database_id,DB.enemies))throw fail('Mục tiêu không còn thuộc kho quái.');enemy.skills=await skills(call,fields(template).Skills||[],{enemy:true});}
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
 return {version:VERSION,battleId:crypto.randomUUID(),day:localDay(),status:'Ready',turn:0,...(missionId?{missionId,wave}:{}),attributes:attr,bpRate:required(p,'BP Rate V4'),hero:{id:HERO_PAGE_ID,hp:required(p,'HP'),maxHp:required(p,'Max HP'),energy:required(p,'Energy'),bp:p['Battle Point']??0,focus:required(p,'Focus'),barrier:p.Barrier??0,stats:stats(p),effects:[],cooldowns:{}},enemies,skills:await skills(call,skillIds(p))};
}
export function stateProperties(state){return {[RUNTIME]:rich(JSON.stringify(state)),[INSTANCE]:rich(state.battleId),[OWNER]:rich(VERSION),'V4 Engine Enabled':{checkbox:true},HP:n(state.hero.hp),Energy:n(state.hero.energy),'Battle Point':n(state.hero.bp),Focus:n(state.hero.focus),Barrier:n(state.hero.barrier),'Battle Status':sel(state.status),'Combat Turn':n(state.turn),...(state.wave?{'Current Wave':n(state.wave)}:{}),'Effect State':rich(JSON.stringify(state.hero.effects)),'Cooldown State':rich(JSON.stringify(state.hero.cooldowns))};}
export async function makePlan(call,input,{rng=Math.random}={}){
 if(input.action==='claim-quest')return makeQuestPlan(call,input);
 if(input.action==='progress-quest')return makeQuestProgressPlan(call,input);
 const heroPage=await page(call,HERO_PAGE_ID),p=fields(heroPage);
 if(input.action==='initialize'){
  const pending=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:1,filter:{and:[{property:'Hero',relation:{contains:HERO_PAGE_ID}},{property:'V4 Mode',select:{does_not_equal:'QA'}},{or:[{property:'Combat Skill',relation:{is_not_empty:true}},{property:'Boss Skill',relation:{is_not_empty:true}},{property:'Source Event Key',rich_text:{starts_with:'combat-v4:'}}]},{or:['Draft','Processing','Error'].map(name=>({property:'Resolution Status',select:{equals:name}}))}]}});
  if(pending.results?.length)throw fail('Game Log còn lệnh chưa đối chiếu. Chưa chuyển writer.');
 }
 if(input.action!=='initialize'&&p['V4 Engine Enabled']!==true)throw fail('Chuẩn bị V4 trước khi dùng chiêu.');
 const before=await loadState(call,heroPage,{fresh:input.action==='initialize'});
 let resolved;
 if(input.action==='initialize')resolved={state:before,result:{initialized:true}};
 else if(input.action==='convert')resolved=convertEnergy(before,input.amount);
 else if(input.action==='start'){if(before.status!=='Ready'||before.closed||before.hero.hp<=0||before.day!==localDay())throw fail('Trận chưa sẵn sàng.');resolved={state:{...before,status:'Ongoing'},result:{started:true}};}
 else if(input.action==='close'){if(before.status!=='Ongoing')throw fail('Không có trận đang diễn ra.');resolved={state:{...before,status:'Ready',closed:true},result:{closed:true}};}
 else if(input.action==='wait')resolved=resolveTurn(before,input,{rng,wait:true});
 else if(input.action==='next-wave'){
  if(before.status!=='Victory'||before.day!==localDay()||before.battleId!==input.battleId||before.turn!==input.turn||before.enemies.some(enemy=>enemy.hp>0))throw fail('Đợt hiện tại chưa hoàn tất hoặc đã đổi.');
  const missionIds=p['🚨 Missions']||[];
  if(missionIds.length!==1||(before.missionId&&!sameId(before.missionId,missionIds[0])))throw fail('Mission trong Hero đã thay đổi.');
  const missionId=missionIds[0],mission=fields(await page(call,missionId));
  const next=nextEncounterWave(mission,before.wave??p['Current Wave'],before.enemies);
  if(!next)throw fail('Mission không có đợt tiếp theo.');
  const enemies=await loadEnemies(call,next.enemyIds);
  resolved={state:{...before,missionId,wave:next.number,enemies,status:'Ongoing'},result:{nextWave:next.number}};
 }
 else{
  if(!skillIds(p).some(id=>sameId(id,input.skillId)))throw fail('Chiêu không còn được trang bị.');
  resolved=resolveTurn(before,input,{rng});
 }
 const after=resolved.state,writes=stateProperties(after),readKeys=Object.keys(writes),expected=Object.fromEntries(readKeys.map(k=>[k,heroPage.properties[k]??null]));
 return {before,after,result:resolved.result,writes,expected,heroId:HERO_PAGE_ID};
}
const comparable=p=>JSON.stringify(propertyValue(p));
export async function commitPlan(call,plan,logId){
 if(plan.kind==='quest')return commitQuestPlan(call,plan,logId);
 if(plan.kind==='quest-progress')return commitQuestProgressPlan(call,plan,logId);
 const live=await page(call,HERO_PAGE_ID),pending={};
 for(const [key,after]of Object.entries(plan.writes)){
  const desired={type:Object.keys(after)[0],...after},actual=live.properties[key];
  if(comparable(actual)===comparable(desired))continue;
  if(comparable(actual)!==comparable(plan.expected[key]))throw fail('Reconcile: '+key+' đã đổi ngoài lệnh. Không ghi đè.');
  pending[key]=after;
 }
 if(Object.keys(pending).length)await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties:pending});
 const confirmed=await page(call,HERO_PAGE_ID);
 for(const [key,after]of Object.entries(plan.writes))if(comparable(confirmed.properties[key])!==comparable({type:Object.keys(after)[0],...after}))throw fail('Reconcile: chưa xác nhận '+key);
}
export async function findLog(call,key){const q=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:2,filter:{property:'Source Event Key',rich_text:{equals:key}}});if(q.has_more||q.results.length>1)throw fail('Trùng Source Event Key; cần đối chiếu.');return q.results[0];}
export function logProperties(op,status){
 if(op.plan.kind?.startsWith('quest'))return questLogProperties(op,status);
 const plan=op.plan,r=plan.result,hits=r.hits||[],counters=r.counters||[];
 return {'Resolution Status':sel(status),'V4 Payload':rich(op.fingerprint),'V4 Before':rich(JSON.stringify({state:plan.before,notion:plan.expected})),'V4 After':rich(JSON.stringify(plan.after)),'Combat Result':rich(JSON.stringify(r)),'V4 Error':rich(op.error||''),
  'HP Δ':n(plan.after.hero.hp-plan.before.hero.hp),'Enemy HP Δ':n(plan.after.enemies.reduce((sum,e)=>sum+e.hp,0)-plan.before.enemies.reduce((sum,e)=>sum+e.hp,0)),
  'Energy Δ':n(plan.after.hero.energy-plan.before.hero.energy),'Battle Point Δ':n(plan.after.hero.bp-plan.before.hero.bp),'Focus Δ':n(plan.after.hero.focus-plan.before.hero.focus),'Barrier Δ':n(plan.after.hero.barrier-plan.before.hero.barrier),
  'Direct Damage':n(hits.reduce((sum,h)=>sum+h.damage,0)),'Boss Direct Damage':n(counters.reduce((sum,h)=>sum+h.damage,0)),'Effect Tick Damage':n(r.effectDamage||0),Outcome:sel(hits[0]?.outcome||'Applied')};
}
export async function createLog(call,op){
 if(op.plan.kind?.startsWith('quest'))return createQuestLog(call,op);
 const input=op.input;
 return call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{Event:{title:[{text:{content:'V4 · '+(input.action||'skill')}}]},Hero:rel([HERO_PAGE_ID]),'Combat Skill':rel(input.skillId?[input.skillId]:[]),'Boss Skill':rel(op.plan.result.counters?.[0]?.skillId?[op.plan.result.counters[0].skillId]:[]),'👹 Bosses & Minion':rel(op.plan.result.hits?.map(h=>h.targetId).filter(id=>!sameId(id,HERO_PAGE_ID))||[]),'Battle ID':rich(op.plan.after.battleId),'Source Event Key':rich(op.key),'Action ID':rich(input.actionId),'V4 Mode':sel('Live'),'Event Key':sel('Other'),Turn:n(op.plan.before.turn),...logProperties(op,'Processing')}});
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
 if(!schema.properties['V4 Scaling Rate'])await call('/v1/databases/'+DB.combatSkills,'PATCH',{properties:{'V4 Scaling Rate':{number:{format:'number'}}}});
 for(const id of skillIds(p)){const raw=await page(call,id),s=fields(raw),patch={};if(s['BP Cost']===null&&Number.isFinite(s['Suggested BP Cost V4']))patch['BP Cost']=n(s['Suggested BP Cost V4']);if(s['Focus Cost']===null)patch['Focus Cost']=n(0);
  // V4 initial scaling: one attribute point per point, stored explicitly in Notion.
  if(s['V4 Scaling Rate']==null)patch['V4 Scaling Rate']=n(1);
  if(Number.isFinite(s.Power)&&Number.isFinite(s.Cooldown)&&(Number.isFinite(s['BP Cost'])||patch['BP Cost']))patch['V4 Cost Ready']={checkbox:true};
  if(Object.keys(patch).length)await call('/v1/pages/'+id,'PATCH',{properties:patch});
 }
 return {formulaSource:source,version:VERSION};
}
export const publicLog=page=>page.properties?.Quest?.relation?.length?questPublicLog(page):publicGameRecord(page,'logs');
export {skills as loadCombatSkills};
