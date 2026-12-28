import {HERO_PAGE_ID,cleanId,propertyValue,sameId} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES} from '../../js/integrations/notion/NotionRecords.mjs';
import {fail} from './combat.mjs';
import {relation} from './quest.mjs';

const OWNED='Owned Spider Forms';
const ACTIVE='Active Spider Form';
const TOKENS='Spider Token';
const value=(page,field)=>propertyValue(page.properties?.[field]);
const relationWrite=ids=>({relation:ids.map(id=>({id}))});
const sameSet=(a,b)=>a.length===b.length&&a.every(id=>b.includes(id));
const validNumber=n=>Number.isSafeInteger(n)&&n>=0;

async function formPage(call,id){
 const form=await call('/v1/pages/'+id);
 if(form.archived||form.in_trash||!sameId(form.parent?.database_id,NOTION_GAME_DATABASES.spiderVerse))throw fail('Form không thuộc danh mục Spider-Verse.');
 return form;
}

export async function selectedForm(call,hero){
 // Earlier deployments and test data can have no form fields.
 if(!hero.properties?.[ACTIVE])return null;
 const active=await relation(call,hero,ACTIVE);
 if(!active.length)return null;
 const owned=await relation(call,hero,OWNED);
 if(active.length!==1||!owned.includes(active[0]))throw fail('Hãy chọn một form đã sở hữu trước khi vào trận.');
 const form=await formPage(call,active[0]);
 return {id:active[0],skillIds:await relation(call,form,'Skills')};
}

async function snapshot(call,hero){
 const status=value(hero,'Battle Status');
 if(!['Ready','Victory','Defeat'].includes(status))throw fail('Chỉ đổi hoặc mở form ngoài trận.');
 return {status,owned:await relation(call,hero,OWNED),active:await relation(call,hero,ACTIVE),tokens:value(hero,TOKENS)};
}

export async function makeFormPlan(call,hero,input){
 const before=await snapshot(call,hero);
 const formId=input.formId?cleanId(input.formId):null;
 const after={...before};
 const result={formId,action:input.action};
 if(input.action==='unlock-form'){
  const form=await formPage(call,formId);
  if(before.owned.includes(formId))throw fail('Form đã được mở khóa.');
  const check=await relation(call,form,'Check Hero');
  const [level,aura,cost]=['Evolution Level Req','Aura Req','Spider Token Cost'].map(key=>value(form,key));
  if(value(form,'Rules Ready')!==true||check.length!==1||!sameId(check[0],hero.id)||![level,aura,cost].every(validNumber))throw fail('Form chưa có cấu hình mở khóa đầy đủ.');
  const heroLevel=value(form,'Hero Level'),heroAura=value(hero,'Aura');
  if(!validNumber(heroLevel)||heroLevel<level||
     (aura>0&&(!validNumber(heroAura)||heroAura<aura))||
     (cost>0&&(!validNumber(before.tokens)||before.tokens<cost)))throw fail('Chưa đủ cấp, Aura hoặc Spider Token.');
  after.owned=[...before.owned,formId];
  if(cost>0)after.tokens=before.tokens-cost;
 }else if(formId){
  if(!before.owned.includes(formId))throw fail('Form chưa được sở hữu.');
  await formPage(call,formId);
  if(sameSet(before.active,[formId]))throw fail('Form này đang được chọn.');
  after.active=[formId];
 }else{
  if(!before.active.length)throw fail('Chưa chọn form.');
  after.active=[];
 }
 return {kind:'spider-form',before,after,result};
}

export async function commitFormPlan(call,plan){
 const hero=await call('/v1/pages/'+HERO_PAGE_ID);
 const live=await snapshot(call,hero),{before,after}=plan;
 const equals=(a,b)=>a.status===b.status&&a.tokens===b.tokens&&sameSet(a.owned,b.owned)&&sameSet(a.active,b.active);
 if(equals(live,after))return;
 if(!equals(live,before))throw fail('Reconcile: trạng thái form, trận hoặc Spider Token đã thay đổi.');
 const properties=plan.result.action==='unlock-form'?{
  [OWNED]:relationWrite(after.owned),...(after.tokens!==before.tokens?{[TOKENS]:{number:after.tokens}}:{})
 }:{[ACTIVE]:relationWrite(after.active)};
 await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties});
 if(!equals(await snapshot(call,await call('/v1/pages/'+HERO_PAGE_ID)),after))throw fail('Reconcile: chưa xác nhận thay đổi Spider Form.');
}
