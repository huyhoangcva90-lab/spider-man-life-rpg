import {questMetrics} from './quest-metrics.mjs';
import {dailyQuestPanel} from './quest-daily-view.mjs?build=quest-art-15';
import {dailyQuestBoard} from './quest-daily-board.mjs?build=quest-art-15';
import {habitArt} from '../js/habit-art.mjs';
import {questFlowBucket,compareQuestPriority,isQuestSample} from './quest-flow.mjs?build=quest-art-15';
const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
export function questLinkedArt(q,data,art){
 const linked=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 return !q.imageUrl&&!q.scene&&linked.length===1?habitArt(linked[0]):art(q);
}
export function questFocusView({store,state,esc,icon,category,bucket,art}){
 const all=store.data.quests||[],selected=state.bucket==='todo'?'today':state.bucket||'today',group=state.questGroup||'all';
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
 const matching=q=>(group==='all'||category(q)===group)&&(!state.overdue||q.dueDate&&q.dueDate.slice(0,10)<day&&!q.done);
 const inBucket=q=>questFlowBucket(q,day)===selected;
 const list=all.filter(q=>inBucket(q)&&matching(q)).sort((a,b)=>compareQuestPriority(a,b,day));
 const categories=[['all','Tất cả'],['main','Chính'],['side','Phụ'],['daily','Hằng ngày'],['npc','NPC'],['challenge','Thử thách']].filter(([key])=>key==='all'||all.some(q=>inBucket(q)&&category(q)===key));
 const buckets=[['today','Today'],['available','Available'],['done','Done'],['samples','Samples'],...(['upcoming','past-daily','locked','review'].filter(key=>all.some(q=>questFlowBucket(q,day)===key)).map(key=>[key,{upcoming:'Upcoming','past-daily':'Past Daily',locked:'Locked',review:'Review'}[key]]))];

 const counts=new Map();
 for(const q of all){
  const key=questFlowBucket(q,day);
  counts.set(key,(counts.get(key)||0)+1);
 }
 const viewLabel=buckets.find(([key])=>key===selected)?.[1]||'Today';
 const filterLabel=group==='all'?viewLabel:categories.find(([key])=>key===group)?.[1]||viewLabel;
 const filters=`<details class="quest-view-picker"><summary aria-label="Quest filters, ${esc(viewLabel)}${group==='all'?'':', '+esc(filterLabel)}">${icon('settings')}<span>${esc(filterLabel)}</span></summary>
  <div class="quest-view-options">
   <nav aria-label="Quest status">${buckets.map(([key,label])=>`<button type="button" data-bucket="${key}" aria-pressed="${selected===key}">${label}<small>${counts.get(key)||0}</small></button>`).join('')}</nav>
   ${categories.length>1?`<nav aria-label="Loại nhiệm vụ">${categories.map(([key,label])=>`<button type="button" data-quest-group="${key}" aria-pressed="${group===key}">${label}</button>`).join('')}</nav>`:''}
  </div></details>`;
 const busy=q=>store.busy.has('quest:'+q.id.replaceAll('-',''));
 const action=(q,daily=false,compact=false)=>q.status==='Available'&&!q.done?`<button class="${daily?'daily-action':'quest-check quest-66-accept'}" data-quest-accept="${esc(q.id)}" aria-label="Accept ${esc(q.title)}" ${!store.writable.has('quests')||busy(q)?'disabled':''}>${icon('plus')}<span>Accept</span></button>`:`<button class="${daily?'daily-action':'quest-check quest-66-open'} ${q.done?'done':''}" ${selected!=='past-daily'&&q.status==='Active'&&!q.done?'data-quest-complete':'data-quest-detail'}="${esc(q.id)}" aria-label="${q.done||selected==='past-daily'?'Details':'Record progress'} ${esc(q.title)}" ${busy(q)?'disabled':''}>${icon('check')}${daily&&!compact?'<span>'+(q.done||selected==='past-daily'?'Details':'Complete')+'</span>':''}</button>`;
 const card=q=>{const m=questMetrics(q,store.data),image=questLinkedArt(q,store.data,art),status=q.done?'Completed':q.status||'Unknown';
  const meta=[m.repeat?{key:'refresh',label:m.repeat}:null,m.difficulty?{key:'stats',label:m.difficulty}:null,m.quantity?{key:'timer',label:m.quantity}:null].filter(Boolean);
  return `<article class="quest-art quest-card-wide quest-66-card ${q.done?'is-complete':''}" data-quest-id="${esc(q.id)}" data-status="${esc(q.status)}"><img class="quest-66-scene" src="${esc(image)}" data-quest-fallback="${esc(art({...q,imageUrl:null}))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><div class="quest-66-shade"></div><div class="quest-66-badges">${m.streak>0?`<span class="quest-streak">${icon('fire')}${m.streak}d</span>`:''}${['Active','Available'].includes(status)?'':`<span>${esc(status)}</span>`}${q.xp>0?`<b>+${q.xp} XP</b>`:''}</div><div class="quest-info"><button class="quest-name" data-quest-detail="${esc(q.id)}">${esc(q.title)}</button>${meta.length?`<div class="quest-meta">${meta.map(v=>`<span>${icon(v.key)}${esc(v.label)}</span>`).join('')}</div>`:''}${m.quantitative?`<progress class="quest-row-progress" aria-label="Quest progress" value="${Math.min(m.current,q.targetAmount)}" max="${q.targetAmount}"></progress>`:''}</div>${action(q)}</article>`;
 };
 const daily=list.filter(q=>category(q)==='daily'),others=list.filter(q=>category(q)!=='daily');
 const completed=selected==='today'?all.filter(q=>!isQuestSample(q)&&q.done&&q.completedAt&&new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(q.completedAt))===day&&matching(q)):[];
 const dailyDone=completed.filter(q=>category(q)==='daily'),boardQuests=[...daily,...dailyDone],useBoard=selected==='today'&&boardQuests.length>0;
 const completedCards=useBoard?completed.filter(q=>category(q)!=='daily'):completed;
 const dailyContent=useBoard?dailyQuestBoard({quests:boardQuests,data:store.data,esc,icon,isBusy:busy}):daily.map(q=>`<article class="quest-66-card quest-daily-card" data-quest-id="${esc(q.id)}">${dailyQuestPanel({q,data:store.data,esc,icon,art:questLinkedArt(q,store.data,art),fallback:art({...q,imageUrl:null}),action:action(q,true)})}</article>`).join('');
 const connection=store.loading&&!store.writable.has('quests')?'<p class="quest-source-status" role="status">Reading Quests…</p>':!store.connected?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Saved view · connect to update progress')}</p><button data-connect>Kết nối</button></div>`:!store.writable.has('quests')?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Quest read unavailable')}</p><button data-refresh>Retry</button></div>`:'';
 return `<div class="reset-app quest-layout quest-66-layout quest-restored-layout"><main><header class="quest-page-heading"><div><p class="quest-66-date">${esc(new Intl.DateTimeFormat('en-US',{weekday:'long',day:'numeric',month:'long'}).format(new Date()))}</p><h1>Nhiệm vụ</h1></div>${filters}</header>${connection}<div class="quest-board-content ${(daily.length||useBoard)?'with-daily':''}">${(daily.length||useBoard)?`<section class="daily-quest-section" aria-label="Daily Quests">${useBoard?'':`<div class="daily-section-label">${icon('quest')}<h2>Daily Quest</h2></div>`}<div class="quest-grid">${dailyContent}</div></section>`:''}${others.length?`<section class="quest-grid quest-restored-cards" aria-label="Quests">${others.map(card).join('')}</section>`:''}</div>${completedCards.length?`<section class="quest-completed-below"><h2>Completed today · ${completedCards.length}</h2><div class="quest-grid">${completedCards.map(card).join('')}</div></section>`:''}${!list.length&&!completed.length?`<div class="empty-state"><strong>${store.loading?'Reading Quests…':selected==='today'?'No active quests for today.':'No quests in this view'}</strong>${!store.loading&&selected==='today'&&all.some(q=>questFlowBucket(q,day)==='available')?'<button class="quest-browse-available" data-bucket="available">Browse available quests</button>':''}</div>`:''}</main></div>`;
}
