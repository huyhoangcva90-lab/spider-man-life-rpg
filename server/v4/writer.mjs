import {notionClient,makePlan,commitPlan,findLog,createLog,logProperties,publicLog,setupSchema} from './notion.mjs';
import {VERSION,fail} from './combat.mjs';
import {dailyEnergyFor,validGameDay} from './daily-energy.mjs';
import {SHOP_CURRENCIES,validShopQuote} from '../../js/game/ShopQuote.mjs';
export function command(value){
 if(!/^[a-f0-9-]{36}$/i.test(value?.actionId||''))throw fail('Action ID không hợp lệ.');
 const action=value.action||'use';if(!['use','initialize','convert','start','close','close-expired','wait','next-wave','claim-quest','progress-quest','unlock-form','select-form','daily-reset','claim-mission','buy-gadget','equip-gadget','use-gadget','sync-ap','learn-node','record-streak'].includes(action))throw fail('Lệnh V4 không hợp lệ.');
 const input={action,actionId:value.actionId};
 if(action==='record-streak'){
  if(!/^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value.habitId||'')||!validGameDay(value.day))throw fail('Habit hoặc ngày streak không hợp lệ.');
  input.habitId=value.habitId;input.day=value.day;
 }
 if(action==='learn-node'){
  if(!/^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value.nodeId||''))throw fail('Mã node không hợp lệ.');
  input.nodeId=value.nodeId;
 }
 if(action==='buy-gadget'){
  if(!/^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value.productId||'')||!validShopQuote(value.quote))throw fail('Thiếu giá hoặc mã sản phẩm.');
  input.productId=value.productId;
  input.quote={quantity:value.quote.quantity,costs:Object.fromEntries(SHOP_CURRENCIES.map(([,key])=>[key,value.quote.costs[key]]))};
 }
 if(action==='equip-gadget'){
  if(!/^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value.itemId||'')||![1,2,null].includes(value.slot))throw fail('Mã món hoặc ô Gadget không hợp lệ.');
  input.itemId=value.itemId;input.slot=value.slot;
 }
 if(action==='daily-reset'){
  if(!validGameDay(value.day)||dailyEnergyFor(value.sleep)===null)throw fail('Chọn chất lượng ngủ cho ngày hiện tại.');
  input.day=value.day;input.sleep=value.sleep;
 }
 if(['unlock-form','select-form'].includes(action)){
  if(value.formId===null&&action==='select-form')input.formId=null;
  else if(/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(value.formId||''))input.formId=value.formId;
  else throw fail('Mã Spider Form không hợp lệ.');
 }
 if(action==='use'){for(const key of ['skillId','targetId','battleId']){if(!/^[a-f0-9-]{32,36}$/i.test(value[key]||''))throw fail('Mã '+key+' không hợp lệ.');input[key]=value[key];}if(!Number.isSafeInteger(value.turn)||value.turn<0)throw fail('Turn không hợp lệ.');input.turn=value.turn;}
 if(action==='use-gadget'){
  for(const key of ['gadgetId','targetId','battleId']){if(!/^(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value[key]||''))throw fail('Mã '+key+' không hợp lệ.');input[key]=value[key];}
  if(!Number.isSafeInteger(value.turn)||value.turn<0)throw fail('Turn không hợp lệ.');
  input.turn=value.turn;
 }
 if(action==='convert'){if(!Number.isSafeInteger(value.amount)||value.amount<=0)throw fail('Số EN không hợp lệ.');input.amount=value.amount;}
 if(['wait','next-wave','close-expired','claim-mission'].includes(action)){if(!/^[a-f0-9-]{32,36}$/i.test(value.battleId||'')||!Number.isSafeInteger(value.turn)||value.turn<0)throw fail('Thông tin lượt không hợp lệ.');input.battleId=value.battleId;input.turn=value.turn;}
 if(['claim-quest','progress-quest'].includes(action)){
  if(!/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(value.questId||''))throw fail('Quest ID không hợp lệ.');input.questId=value.questId;
  if(value.amount!==undefined){if(!Number.isFinite(value.amount)||value.amount<0||value.amount>1e9)throw fail('Tiến độ không hợp lệ.');input.amount=value.amount;}
  if(action==='progress-quest'&&input.amount===undefined)throw fail('Cần số tiến độ.');
  if(value.attestFocus===true)input.attestFocus=true;
 }
 return input;
}
// Durable storage, not process memory, owns both the lock and immutable write plan.
// An unresolved operation blocks every different action until reconciled.
export class V4Writer{
 constructor(storage,request,{rng=Math.random}={}){this.storage=storage;this.call=notionClient(request);this.rng=rng;this.running=null;}
 async accept(value){
  const input=command(value),fingerprint=JSON.stringify(input),key='combat-v4:'+input.actionId;
  await this.storage.transaction(async tx=>{
   const existing=await tx.get(key);if(existing){if(existing.fingerprint!==fingerprint)throw fail('Action ID đã dùng cho thao tác khác.');if(['Queued','Processing'].includes(existing.status))await tx.setAlarm(Date.now()+1000);return;}
   const active=await tx.get('active');if(active&&active!==key)throw fail('Còn một lượt đang xử lý hoặc cần đối chiếu.');
   await tx.put(key,{key,input,fingerprint,status:'Queued',attempts:0,createdAt:new Date().toISOString()});await tx.put('active',key);await tx.setAlarm(Date.now()+1000);
  });
  return this.receipt(input.actionId);
 }
 async receipt(id){
  if(!/^[a-f0-9-]{36}$/i.test(id||''))throw fail('Action ID không hợp lệ.');
  const op=await this.storage.get('combat-v4:'+id);if(!op)throw Object.assign(Error('Chưa tìm thấy lệnh V4.'),{status:404});
  return {operation:{actionId:op.input.actionId,status:op.status,error:op.error||null},...(op.log?{log:op.log}:{})};
 }
 async run(){if(this.running)return this.running;this.running=this.process();try{return await this.running;}finally{this.running=null;}}
 async process(){
  const key=await this.storage.get('active');if(!key)return;
  const op=await this.storage.get(key);if(!op)throw Error('Missing durable operation');
  try{
   op.attempts++;
   if(!op.plan){
    if(op.input.action==='initialize')await setupSchema(this.call);
    op.plan=await makePlan(this.call,op.input,{rng:this.rng});
    op.status='Processing';await this.storage.put(key,op); // RNG and absolute deltas durable before mutation.
   }
   if(op.plan.replayedLog){op.log=op.plan.replayedLog;op.status='Applied';await this.storage.transaction(async tx=>{await tx.put(key,op);await tx.delete('active');});return;}
   let log=await findLog(this.call,op.plan.sourceKey||key);
   if(log){
    const payload=(log.properties['Payload']?.rich_text||[]).map(x=>x.plain_text||x.text?.content||'').join('');
    if(payload!==op.fingerprint)throw fail('Reconcile: payload của Game Log khác lệnh.');
   }else{
    if(op.creationStarted)throw fail('Reconcile: chưa xác nhận được lần tạo Game Log trước. Không tạo bản trùng.');
    op.creationStarted=true;await this.storage.put(key,op);
    log=await createLog(this.call,op);
   }
   op.logId=log.id;op.log=publicLog(log);await this.storage.put(key,op);
   await commitPlan(this.call,op.plan,op.logId,()=>this.storage.put(key,op));
   await this.call('/v1/pages/'+op.logId,'PATCH',{properties:logProperties(op,'Applied')});
   const confirmed=await this.call('/v1/pages/'+op.logId);
   if(confirmed.properties['Resolution Status']?.select?.name!=='Applied')throw fail('Reconcile: Game Log chưa Applied.');
   op.log=publicLog(confirmed);op.status='Applied';delete op.error;
   await this.storage.transaction(async tx=>{await tx.put(key,op);await tx.delete('active');});
  }catch(error){
   op.error=error.message;op.status=op.plan?'Error':'Rejected';
   if(op.logId){try{const p=await this.call('/v1/pages/'+op.logId,'PATCH',{properties:logProperties(op,'Error')});op.log=publicLog(p);}catch{/* journal retains the unresolved error even when Notion is unavailable */}}
   await this.storage.transaction(async tx=>{await tx.put(key,op);if(!op.plan)await tx.delete('active');});
   // Transport failures resume the exact plan. Conflict never rolls back or rerolls.
   if(op.plan&&op.attempts<6&&!op.error.startsWith('Reconcile:'))await this.storage.setAlarm(Date.now()+15000);
  }
 }
}
