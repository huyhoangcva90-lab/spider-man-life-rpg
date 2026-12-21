import {ensureQuestHero} from './quest-hero-link.mjs';
import {questMetrics,unitLabel} from './quest-metrics.mjs';
// A persistent UUID survives timeouts/reloads. Never issue a second claim while its outcome is unknown.
export function questCompletion({store,esc,icon,storage=localStorage,fetcher=fetch}){
 const key=id=>'spider_quest_action_v1:'+id.replaceAll('-','');
 async function request(url,options){const response=await fetcher(url,options),p=await response.json();if(!response.ok||!p.ok)throw Object.assign(Error(p.error||'Chưa xác nhận lưu Quest.'),{accepted:p.accepted});return p;}
 async function send(id,input){
  let pending;try{pending=JSON.parse(storage.getItem(key(id))||'null');}catch{throw Error('Chưa đọc được lệnh đang lưu trên thiết bị.');}
  if(!pending){pending={...input,questId:id,actionId:crypto.randomUUID()};storage.setItem(key(id),JSON.stringify(pending));}
  let receipt;
  try{receipt=pending.resumeOnly?await request('/api/quest?operation='+pending.actionId,{cache:'no-store'}):await request('/api/quest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});}catch(error){if(error.accepted===false)storage.removeItem(key(id));throw error;}
  for(let n=0;n<90;n++){
   const status=receipt.operation?.status;
   if(status==='Applied'){storage.removeItem(key(id));return receipt;}
   if(status==='Rejected'){storage.removeItem(key(id));throw Error(receipt.operation.error||'Quest chưa đạt mục tiêu.');}
   if(status==='Error')throw Error(receipt.operation.error||'Lệnh cần đối chiếu; chưa gửi thêm lần hai.');
   await new Promise(r=>setTimeout(r,1500));receipt=await request('/api/quest?operation='+pending.actionId,{cache:'no-store'});
  }
  throw Error('Lệnh vẫn đang xử lý. Mở lại để kiểm tra, không bấm tạo lệnh khác.');
 }
 return async function open(id,options={}){
  const q=store.data.quests.find(q=>q.id===id);if(!q)return;
  let dialog=options.dialog||document.getElementById('quest-completion');if(!dialog){dialog=document.createElement('dialog');dialog.id='quest-completion';document.body.append(dialog);}
  const root=options.host||dialog;
  if(!options.host)dialog.setAttribute('aria-label','Hoàn thành '+q.title);root.innerHTML=`<form class="quest-completion-sheet">${options.host?'<h3 class="quest-progress-heading">Objectives & progress</h3>':`<span class="sheet-grip" aria-hidden="true"></span><p class="sheet-kicker">QUEST LOG</p><h2>${esc(q.title)}</h2>`}<div data-sheet-body role="status">Checking progress…</div><p class="error" role="alert"></p><footer><button type="button" data-cancel>Cancel</button><button type="submit" disabled data-submit>Complete ${icon('check')}</button></footer></form>`;
  const form=root.querySelector('form');
  let busy=false;dialog.oncancel=e=>{if(busy)e.preventDefault();};root.querySelector('[data-cancel]').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal();
  try{
   const proof=await request('/api/quest?id='+encodeURIComponent(id),{cache:'no-store'});if(!dialog.open||!root.isConnected||root.querySelector('form')!==form)return;
   const metrics=questMetrics(q,store.data),quant=proof.quantity;
   if(proof.pending&&proof.actionId&&!storage.getItem(key(id)))storage.setItem(key(id),JSON.stringify({actionId:proof.actionId,resumeOnly:true}));
   const resumable=!!storage.getItem(key(id));
   const body=root.querySelector('[data-sheet-body]');
   body.innerHTML=proof.claimed?'<p>Completed and rewards saved in Notion.</p>':proof.legacyComplete?'<p>Quest is already completed in Notion.</p>':`${quant?`<label class="quest-amount-label">Completed amount <span>/${esc(quant.target)} ${esc(unitLabel(quant.unit))}</span><div class="quest-amount-control"><button type="button" data-minus aria-label="Decrease progress">−</button><input aria-label="Completed amount" name="amount" type="number" min="0" max="1000000000" step="any" required value="${esc(quant.current??0)}"><button type="button" data-plus aria-label="Increase progress">+</button></div></label><progress max="${esc(quant.target)}" value="${esc(quant.current??0)}"></progress>`:''}<ul class="quest-proof-list">${(proof.checks||[]).map(c=>`<li data-proof="${esc(c.key)}" class="${c.verified?'verified':''}">${icon(c.verified?'check':'right')}<span>${esc(c.key==='quantity'&&quant?`${quant.current??0} / ${quant.target} ${unitLabel(quant.unit)}`:c.key==='focus'?`${q.focusTarget} min focus · ${c.verified?'Verified':'Confirm completed time'}`:({habit:'Habit records in Daily',streak:'Required streak',planner:'Linked Planner target',mission:'Final mission wave',task:'Linked tasks',date:'Quest date',manual:'Objective verification'})[c.key]+' · '+(c.verified?'Verified':'Pending'))}</span></li>`).join('')}</ul>${proof.habitAttestationAllowed?'<label class="quest-attestation"><input type="checkbox" name="habit">I completed this Habit today — record in Daily</label>':''}${proof.manualFocusAllowed?'<label class="quest-attestation"><input type="checkbox" name="focus">I confirm this focus time was completed</label>':''}${proof.acceptRequired?'<p>Accept this quest before recording progress.</p>':''}${resumable?'<p>An operation is awaiting confirmation. Check its receipt before submitting again.</p>':''}`;
   const submit=root.querySelector('[data-submit]'),amount=root.querySelector('[name=amount]');
   function update(){const n=amount?amount.valueAsNumber:null,partial=quant&&Number.isFinite(n)&&n<quant.target;const canCheck=(proof.checks||[]).every(c=>c.verified||c.key==='quantity'&&quant||c.key==='habit'&&root.querySelector('[name=habit]')?.checked||c.key==='focus'&&root.querySelector('[name=focus]')?.checked);
    submit.disabled=!store.writable.has('quests')||proof.claimed||proof.legacyComplete||proof.blocked||proof.acceptRequired||!(resumable||partial||canCheck)||amount&&!amount.validity.valid;
    submit.innerHTML=resumable?'Check receipt':partial?'Save progress':`Complete ${icon('check')}`;
    if(amount)root.querySelector('progress').value=Number.isFinite(n)?n:0;
   }
   body.oninput=update;body.onchange=update;
   for(const [selector,delta]of [['[data-minus]',-1],['[data-plus]',1]])body.querySelector(selector)?.addEventListener('click',()=>{amount.value=String(Math.max(0,(amount.valueAsNumber||0)+delta));update();});
   update();
   root.querySelector('form').onsubmit=async event=>{event.preventDefault();if(busy||submit.disabled)return;busy=true;dialog.setAttribute('aria-busy','true');submit.disabled=true;root.querySelector('[data-cancel]').disabled=true;dialog.querySelector('.quest-66-detail-close')?.setAttribute('disabled','');
    const lock='quest:'+id.replaceAll('-','');store.busy.add(lock);store.revision++;store.notify();
    try{
     const n=amount?.valueAsNumber,partial=quant&&n<quant.target;
     if(!resumable&&proof.heroLinkRequired)await ensureQuestHero(id,fetcher);
     if(!resumable&&!partial&&root.querySelector('[name=habit]')?.checked){const habit=store.data.habits.find(h=>h.rawId?.replaceAll('-','')===proof.habitId?.replaceAll('-',''));if(!habit)throw Error('Chưa đọc được Habit hiện tại; tải lại trước khi xác nhận.');await request('/api/habit-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),habitId:habit.rawId,day:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),checked:true,expectedEditedAt:habit.editedAt})});}
     await send(id,{action:partial?'progress-quest':'claim-quest',...(quant?{amount:n}:{}),...(root.querySelector('[name=focus]')?.checked?{attestFocus:true}:{})});
     await store.refresh({force:true});store.onSaved({kind:'quests',id});dialog.close();
    }catch(error){root.querySelector('.error').textContent=error.message;}
    finally{busy=false;store.busy.delete(lock);store.notify();dialog.removeAttribute('aria-busy');root.querySelector('[data-cancel]').disabled=false;dialog.querySelector('.quest-66-detail-close')?.removeAttribute('disabled');if(dialog.open){submit.disabled=false;submit.textContent='Check and retry';}}
   };
  }catch(error){if(dialog.open&&root.isConnected&&root.querySelector('form')===form)root.querySelector('.error').textContent=error.message;}
 };
}
