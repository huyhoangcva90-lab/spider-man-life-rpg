import {questMetrics} from './quest-metrics.mjs';
import {dailyQuestPanel} from './quest-daily-view.mjs?build=quest-art-15';
import {dailyQuestBoard} from './quest-daily-board.mjs?build=quest-art-15';
import {habitArt} from '../js/habit-art.mjs';
import {questFlowBucket,compareQuestPriority,isQuestSample} from './quest-flow.mjs?build=quest-art-15';
import {vietnamDay} from '../js/personal-progress.mjs';
const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
export function questLinkedArt(q,data,art){
 const linked=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 return !q.imageUrl&&!q.scene&&linked.length===1?habitArt(linked[0]):art(q);
}
const views=[
 ['today','Today'],['available','Available'],['upcoming','Upcoming'],['done','Done'],
 ['past-daily','Past Daily'],['locked','Locked'],['review','Review'],['samples','Samples']
];
const lanes=[['main','Main Quest','quest'],['side','Side Quest','tasks']];
export function questFocusView({store,state,esc,icon,category,art}){
 const all=store.data.quests||[],selected=state.bucket==='todo'?'today':state.bucket||'today';
 const isToday=selected==='today',day=vietnamDay();
 const matching=q=>!state.overdue||q.dueDate&&q.dueDate.slice(0,10)<day&&!q.done;
 const inBucket=q=>questFlowBucket(q,day)===selected;
 const list=all.filter(q=>inBucket(q)&&matching(q)).sort((a,b)=>compareQuestPriority(a,b,day));

 const counts=new Map();
 for(const q of all){
  const key=questFlowBucket(q,day);
  counts.set(key,(counts.get(key)||0)+1);
 }
 const viewLabel=views.find(([key])=>key===selected)?.[1]||'Today';
 const filters=`<details class="quest-view-picker"><summary aria-label="Quest filters, ${esc(viewLabel)}">${icon('settings')}<span>${esc(viewLabel)}</span></summary>
  <div class="quest-view-options">
   <nav aria-label="Quest status">${views.filter(([key])=>key==='today'||key===selected||counts.has(key)).map(([key,label])=>`<button type="button" data-bucket="${key}" aria-pressed="${selected===key}">${label}<small>${counts.get(key)||0}</small></button>`).join('')}</nav>
  </div></details>`;
 const busy=q=>store.busy.has('quest:'+q.id.replaceAll('-',''));
 const action=(q,daily=false)=>store.readOnly?`<button type="button" class="${daily?'daily-action':'quest-check quest-66-open'} ${q.done?'done':''}" data-quest-detail="${esc(q.id)}" aria-label="Xem ${esc(q.title)}">${icon(q.done?'check':'right')}${daily?'<span>Chi tiết</span>':''}</button>`:q.status==='Available'&&!q.done?`<button class="${daily?'daily-action':'quest-check quest-66-accept'}" data-quest-accept="${esc(q.id)}" aria-label="Accept ${esc(q.title)}" ${!store.writable.has('quests')||busy(q)?'disabled':''}>${icon('plus')}<span>Accept</span></button>`:`<button class="${daily?'daily-action':'quest-check quest-66-open'} ${q.done?'done':''}" ${selected!=='past-daily'&&q.status==='Active'&&!q.done?'data-quest-complete':'data-quest-detail'}="${esc(q.id)}" aria-label="${q.done||selected==='past-daily'?'Details':'Record progress'} ${esc(q.title)}" ${busy(q)?'disabled':''}>${icon('check')}${daily?'<span>'+(q.done||selected==='past-daily'?'Details':'Complete')+'</span>':''}</button>`;
 const card=q=>{const m=questMetrics(q,store.data),image=questLinkedArt(q,store.data,art),status=q.done?'Completed':q.status||'Unknown';
  const meta=[m.repeat?{key:'refresh',label:m.repeat}:null,m.difficulty?{key:'stats',label:m.difficulty}:null,m.quantity?{key:'timer',label:m.quantity}:null].filter(Boolean);
  return `<article class="quest-art quest-card-wide quest-66-card ${q.done?'is-complete':''}" data-quest-id="${esc(q.id)}" data-status="${esc(q.status)}"><img class="quest-66-scene" src="${esc(image)}" data-quest-fallback="${esc(art({...q,imageUrl:null}))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><div class="quest-66-shade"></div><div class="quest-66-badges">${m.streak>0?`<span class="quest-streak">${icon('fire')}${m.streak}d</span>`:''}${['Active','Available'].includes(status)?'':`<span>${esc(status)}</span>`}${q.xp>0?`<b>+${q.xp} XP</b>`:''}</div><div class="quest-info"><button class="quest-name" data-quest-detail="${esc(q.id)}">${esc(q.title)}</button>${meta.length?`<div class="quest-meta">${meta.map(v=>`<span>${icon(v.key)}${esc(v.label)}</span>`).join('')}</div>`:''}${m.quantitative?`<progress class="quest-row-progress" aria-label="Quest progress" value="${Math.min(m.current,q.targetAmount)}" max="${q.targetAmount}"></progress>`:''}</div>${action(q)}</article>`;
 };
 const daily=list.filter(q=>category(q)==='daily');
 const completed=isToday?all.filter(q=>!isQuestSample(q)&&q.done&&q.completedAt&&Number.isFinite(Date.parse(q.completedAt))&&vietnamDay(new Date(q.completedAt))===day&&matching(q)):[];
 const dailyDone=completed.filter(q=>category(q)==='daily'),boardQuests=[...daily,...dailyDone],useBoard=isToday&&boardQuests.length>0;
 const dailyContent=useBoard?dailyQuestBoard({quests:boardQuests,data:store.data,esc,icon,isBusy:busy,readOnly:store.readOnly}):daily.map(q=>`<article class="quest-66-card quest-daily-card" data-quest-id="${esc(q.id)}">${dailyQuestPanel({q,data:store.data,esc,icon,art:questLinkedArt(q,store.data,art),fallback:art({...q,imageUrl:null}),action:action(q,true)})}</article>`).join('');
 const connection=store.loading&&!store.writable.has('quests')?'<p class="quest-source-status" role="status">Reading Quests…</p>':!store.connected?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Saved view · connect to update progress')}</p><button data-connect>Kết nối</button></div>`:!store.writable.has('quests')?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Quest read unavailable')}</p><button data-refresh>Retry</button></div>`:'';
 const row=q=>{
  const quantity=q.done?'Done':questMetrics(q,store.data).quantity;
  return `<li class="quest-track-row${q.done?' is-complete':''}" data-quest-id="${esc(q.id)}"><button type="button" class="daily-objective-button" data-quest-detail="${esc(q.id)}" ${busy(q)?'disabled':''}><span class="daily-objective-name">${esc(q.title)}</span>${quantity?`<span class="daily-objective-progress">${esc(quantity)}</span>`:''}<span class="daily-objective-action">${icon(q.done?'check':'right')}</span></button></li>`;
 };
 const tracks=lanes.map(([key,label,glyph])=>{
  const quests=[...list,...completed].filter(q=>category(q)===key);
  if(!quests.length)return '';
  const content=isToday
   ?`<ul class="quest-today-list">${quests.map(row).join('')}</ul>`
   :`<div class="quest-grid quest-restored-cards">${quests.map(card).join('')}</div>`;
  return `<section class="quest-track" data-quest-track="${key}" aria-labelledby="quest-track-${key}"><div class="daily-section-label">${icon(glyph)}<h2 id="quest-track-${key}">${label}</h2></div>${content}</section>`;
 }).join('');
 const dailySection=dailyContent?`<section class="daily-quest-section" aria-label="Daily Quests">${useBoard?'':`<div class="daily-section-label">${icon('quest')}<h2>Daily Quest</h2></div>`}<div class="quest-grid">${dailyContent}</div></section>`:'';
 const dateLabel=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'numeric',month:'long'}).format(new Date());
 return `<div class="reset-app quest-layout quest-66-layout quest-restored-layout"><main><header class="quest-page-heading"><div><p class="quest-66-date">${esc(dateLabel)}</p><h1>Nhiệm vụ</h1></div>${filters}</header>${connection}<div class="quest-board-content${dailySection?' with-daily':''}">${dailySection}${tracks?`<div class="quest-tracks">${tracks}</div>`:''}</div>${!list.length&&!completed.length?`<div class="empty-state"><strong>${store.loading?'Reading Quests…':isToday?'No active quests for today.':'No quests in this view'}</strong>${!store.loading&&isToday&&counts.has('available')?'<button class="quest-browse-available" data-bucket="available">Browse available quests</button>':''}</div>`:''}</main></div>`;
}
