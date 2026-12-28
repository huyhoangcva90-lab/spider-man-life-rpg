import {cleanId,propertyValue,sameId,HERO_PAGE_ID} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB,TECH_SCALING_NODE} from '../../js/integrations/notion/NotionRecords.mjs';
import {fail} from './combat.mjs';
import {relation} from './quest.mjs';
import {POINTS,GRANTED_LEVEL,levelFromExperience,pointGrant} from './progression.mjs';

const LEARNED='Learned Nodes';
const value=(page,key)=>propertyValue(page.properties?.[key]);
const nonNegative=n=>Number.isSafeInteger(n)&&n>=0;
const writes=changes=>Object.fromEntries(Object.entries(changes).map(([key,number])=>[key,{number}]));

export function makePointSyncPlan(hero){
 let grant=pointGrant(hero);
 if(!grant&&hero.properties?.[GRANTED_LEVEL]?.type==='number'&&hero.properties?.[POINTS]?.type==='number'&&
    levelFromExperience(value(hero,'Exp'))===1&&value(hero,GRANTED_LEVEL)===null&&(value(hero,POINTS)??0)===0){
  grant={before:{[GRANTED_LEVEL]:null},after:{[GRANTED_LEVEL]:1},delta:0};
 }
 if(!grant)throw fail('Chưa có AP mới hoặc cần xác nhận mốc đã cấp trước đó.');
 return {kind:'point-sync',...grant,writes:writes(grant.after),
  expected:Object.fromEntries(Object.keys(grant.after).map(key=>[key,hero.properties[key]])),guards:{Exp:hero.properties.Exp}};
}

export async function makeLearnNodePlan(call,hero,input,validateGadget){
 if(!['Ready','Victory','Defeat'].includes(value(hero,'Battle Status')))throw fail('Chỉ học node ngoài trận.');
 const id=cleanId(input.nodeId),node=await call('/v1/pages/'+id);
 const type=value(node,'Unlock Type');
 const techScaling=id===TECH_SCALING_NODE&&type==='Passive'&&value(node,'Node Type')==='Formula';
 if(node.archived||node.in_trash||!sameId(node.parent?.database_id,DB.skillTree)||
    value(node,'Rules Ready')!==true||type!=='Gadget Unlock'&&!techScaling)throw fail('Node chưa có cơ chế mở khóa đã xác nhận.');
 const current=await relation(call,hero,LEARNED);
 if(current.includes(id))throw fail('Hero đã học node này.');
 const requires=await relation(call,node,'Requires');
 if(!requires.every(prerequisite=>current.includes(prerequisite)))throw fail('Hero chưa học đủ node trước đó.');
 const level=levelFromExperience(value(hero,'Exp')),min=value(node,'Level Req'),cost=value(node,'SP Cost'),balance=value(hero,POINTS);
 if(hero.properties?.[POINTS]?.type!=='number'||level===null||!nonNegative(min)||min<1||level<min||
    !nonNegative(cost)||!nonNegative(balance??0)||(balance??0)<cost)throw fail('Hero chưa đủ cấp hoặc AP.');
 const attributes=await relation(call,node,'Required Attribute'),threshold=value(node,'Attribute Min');
 const ownedAttributes=attributes.length?await relation(call,hero,'Attributes'):[];
 if(attributes.length>1||(attributes.length===0&&(threshold??0)!==0)||
    (attributes.length===1&&(!ownedAttributes.includes(attributes[0])||!nonNegative(threshold))))throw fail('Cấu hình Attribute của node chưa đầy đủ.');
 if(attributes.length){
  const attribute=await call('/v1/pages/'+attributes[0]);
  const points=value(attribute,'Point');
  if(attribute.archived||attribute.in_trash||!Number.isFinite(points)||points<threshold)throw fail('Hero chưa đạt chỉ số yêu cầu.');
 }
 if(!techScaling){
  const gadgets=await relation(call,node,'Gadget');
  if(gadgets.length!==1)throw fail('Node cần đúng một Gadget.');
  const gadget=await call('/v1/pages/'+gadgets[0]);
  if(gadget.archived||gadget.in_trash||!sameId(gadget.parent?.database_id,DB.gadgets)||value(gadget,'Rules Ready')!==true||
     value(gadget,'Gadget Use')!=='Active'||value(gadget,'Off-turn')!==true||!(await relation(call,gadget,'Required Skill Node')).includes(id))throw fail('Gadget chưa được xác nhận cho node này.');
  await validateGadget(call,gadget);
 }
 if(current.length>=100)throw fail('Danh sách node cần đối chiếu trước khi thêm.');
 return {kind:'learn-node',nodeId:id,delta:-cost,before:{learned:current,balance},after:{learned:[...current,id],balance:(balance??0)-cost}};
}

export async function learnedTechScaling(call,hero){
 if(!hero.properties?.[LEARNED])return false;
 return (await relation(call,hero,LEARNED)).includes(TECH_SCALING_NODE);
}

export function scaleGadgetEffects(action,intelligence){
 if(!Number.isFinite(intelligence)||intelligence<5)return action;
 const multiplier=1+Math.min(20,Math.floor(intelligence/5))/100;
 const potency=['Web Buildup','Barrier','Shock','Bleed','Burn','Poison','Regeneration','Corrosion'];
 return {...action,effects:action.effects.map(effect=>({...effect,
  ...(potency.includes(effect.name)?{potency:effect.potency*multiplier}:{}),
  ...(['Shock','Break Buildup'].includes(effect.name)?{buildup:effect.buildup*multiplier}:{})
 }))};
}

export async function commitLearnNode(call,plan,validateGadget){
 const snapshot=async hero=>({learned:await relation(call,hero,LEARNED),balance:value(hero,POINTS)});
 const matches=(a,b)=>a.balance===b.balance&&a.learned.length===b.learned.length&&b.learned.every(id=>a.learned.includes(id));
 const hero=await call('/v1/pages/'+HERO_PAGE_ID);
 if(hero.archived||hero.in_trash)throw fail('Reconcile: hồ sơ Hero đã đổi.');
 const current=await snapshot(hero);
 if(matches(current,plan.after))return;
 if(!matches(current,plan.before))throw fail('Reconcile: số dư AP hoặc node đã thay đổi.');
 let currentPlan;
 try{currentPlan=await makeLearnNodePlan(call,hero,{nodeId:plan.nodeId},validateGadget);}
 catch(error){if(error.status!==409)throw error;throw fail('Reconcile: điều kiện học node đã thay đổi. '+error.message);}
 if(!matches(currentPlan.after,plan.after))throw fail('Reconcile: giá AP của node đã thay đổi.');
 await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties:{[POINTS]:{number:plan.after.balance},
  [LEARNED]:{relation:plan.after.learned.map(id=>({id}))}}});
 if(!matches(await snapshot(await call('/v1/pages/'+HERO_PAGE_ID)),plan.after))throw fail('Reconcile: chưa xác nhận được AP và node đã học.');
}
