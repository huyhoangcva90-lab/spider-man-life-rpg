import { questBoardItems, safeQuestArt } from "./quest-board.mjs?build=canonical-quests-2";
import { questBucket } from '../js/personal-progress.mjs';
import {activityIcon,activityStyle} from '../time/activity-style.mjs?build=habits-time-4';
import {habitColor} from './habit-color.mjs?build=habits-time-4';
export {habitColor};
// Preserve the study layouts; only source adapters and Spider artwork differ.
export function questCategory(q) {
 const value=[q.type,q.category,q.frequency].filter(Boolean).join(' ').toLowerCase();
 if(/daily|hằng ngày|hang ngay|routine/.test(value))return 'daily';
 if(/main|chính|chinh/.test(value))return 'main';
 if(/npc/.test(value))return 'npc';
 if(/challenge/.test(value))return 'challenge';
 return 'side';
}
export function dayView({store,state,esc,icon,flavor,status}) {
 const all=questBoardItems(store),groups=[['main','Main Quest'],['side','Side Quest'],['daily','Daily'],['npc','NPC'],['challenge','Challenge']];
 const selected=groups.some(([id])=>id===state.questGroup)?state.questGroup:groups.find(([id])=>all.some(q=>questCategory(q)===id))?.[0]||'main';
 const list=all.filter(q=>questCategory(q)===selected).sort((a,b)=>Number(a.done)-Number(b.done));
 const card=q=>{const type=flavor(q),title=q.title||q.name,art=safeQuestArt(q.imageUrl,`../../assets/spideytracker/${type==="study"?"lab":type==="recover"?"subway":"rooftop"}-arena.svg`);const busy=store.busy.has((q.kind==="habits"?"habit:":"quest:")+String(q.rawId||q.id).replace(/^notion_/,"").replaceAll("-",""));return `<article class="quest-art quest-card-wide ${type} ${q.done?'is-complete':''}" style="--art:url(&quot;${esc(art)}&quot;)"><span class="spider-pose ${type}" aria-hidden="true"></span><div class="quest-info"><span class="quest-kind">${q.done?'Completed':selected==='daily'?'Nhiệm vụ hằng ngày':selected==='main'?'Nhiệm vụ chính':'Nhiệm vụ phụ'}</span><button class="quest-name" ${q.kind==='habits'?`data-habit="${esc(q.id)}" aria-label="Details ${esc(title)}"`:`data-source="${esc(q.sourceUrl||'')}" aria-label="Mở ${esc(title)} trong Notion"`}>${esc(title)}</button><div class="quest-meta">${q.xp>0?'<span>+'+Number(q.xp)+' EXP</span>':''}${q.dueDate?'<span>'+esc(q.dueDate.slice(0,10))+'</span>':''}</div></div>${q.status==='Available'?`<button class="quest-check quest-accept" data-quest-accept="${esc(q.id)}" aria-label="Accept ${esc(title)}" ${!store.writable.has('quests')||busy?'disabled':''}>Nhận</button>`:`<span class="quest-state" role="status">${q.done?'Done':q.status==='Active'?'Active':q.status==='Locked'?'Locked':q.status==='Failed'?'Chưa đạt':esc(q.status||'Unknown')}</span>`}</article>`;};
 const tabs=groups.map(([id,label])=>'<button data-quest-group="'+id+'" aria-pressed="'+(selected===id)+'"><span>'+label+'</span><small>'+all.filter(q=>questCategory(q)===id&&!q.done).length+'</small></button>').join('');
 return `<div class="reset-app quest-layout"><main><header class="quest-page-heading"><div><h1>Nhiệm vụ</h1><p>${all.filter(q=>!q.done).length} nhiệm vụ đang mở</p></div></header><nav class="quest-category-tabs" aria-label="Loại nhiệm vụ">${tabs}</nav><section class="quest-grid" aria-label="${groups.find(([id])=>id===selected)[1]}">${list.map(card).join('')||'<div class="empty-state">'+icon('quest')+'<strong>'+(store.loading?'Đang tải nhiệm vụ…':store.connected?'Chưa có nhiệm vụ':'Nhiệm vụ chưa sẵn sàng')+'</strong></div>'}</section></main></div>`;
}

export function helloRail(icon){return `<aside class="rail"><div class="logo" title="Spider Habit"><button data-home aria-label="Về Spider Life">${icon('spider')}</button></div><nav aria-label="Habit từ Notion"><button data-route="reports" class="active" aria-label="Habit">${icon('check')}</button><button data-connect aria-label="Kết nối Notion">${icon('settings')}</button></nav><button class="theme-button" data-theme aria-label="Đổi giao diện">◐</button></aside>`;}
export function helloHeader(title,left,right,color='',esc=s=>s){return `<header class="app-header" ${color?`style="background:${color}"`:''}><div class="left">${left}</div><div><h1>${esc(title)}</h1></div><div class="right">${right}</div></header>`;}
const habitBlocks=new Map([['Early morning','Early morning'],['Before work','Before work'],['Night','Night'],['Allday','All day'],['Cả ngày','All day']]);


export function helloList({store,state,esc,icon,shift,pretty,cleanId,status,colors,heatmap}){
  const habits=store.data.habits.map((habit,index)=>({habit,index,checked:store.checked(habit,state.date)}));
  const verified=Boolean(store.data.habitHistorySyncedAt);
  const done=habits.filter(item=>item.checked).length;
  const filter=verified?state.habitFilter:'all';
  const visible=habits.filter(({habit,checked})=>
    (habit.title||habit.name||'').toLocaleLowerCase('vi').includes(state.search.toLocaleLowerCase('vi'))
    &&(filter==='all'||checked===(filter==='done')));
  const groups=new Map();
  for(const item of visible){
    const h=item.habit;
    const label=state.group==='time'?h.timeBlock||'Thói quen':state.group==='category'?h.category||'Habits':'Habits';
    const name=state.group==='time'?habitBlocks.get(label)||label:label;
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(item);
  }
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
  const weekday=new Intl.DateTimeFormat('en-US',{weekday:'short'});
  const dateStrip=Array.from({length:35},(_,i)=>{
    const date=shift(state.date,i-17);
    return `<button data-date="${date}" class="date-chip ${date===state.date?'selected':''}" aria-label="${esc(pretty(date))}" aria-pressed="${date===state.date}"><small>${weekday.format(new Date(date+'T12:00:00'))}</small><strong>${Number(date.slice(-2))}</strong></button>`;
  }).join('');
  const blockOrder=[...habitBlocks.values()];
  const rank=label=>blockOrder.includes(label)?blockOrder.indexOf(label):blockOrder.length;
  const sections=[...groups].sort(([a],[b])=>state.group==='time'?rank(a)-rank(b):0).map(([group,items])=>{
     const checkedCount=items.filter(item=>item.checked).length;
    const showProgress=verified&&filter==='all'&&!state.search.trim();
   const collapsed=!state.search.trim()&&(state.collapsedGroups||[]).includes(group);
   return `<section><h2 class="group-title"><button class="habit-group-toggle" data-habit-group="${esc(group)}" aria-expanded="${!collapsed}">${icon('habit')}<span>${esc(group)}</span><small>${items.length}</small><i class="habit-group-ring" style="--group-progress:${showProgress?checkedCount/items.length*100:0}%" aria-label="${showProgress?checkedCount+' / '+items.length+' completed':'History unverified'}">${icon('right')}</i></button></h2><div class="habit-grid" ${collapsed?'hidden':''}>${items.map(({habit:h,checked,index})=>{
    const title=esc(h.title||h.name);
    const busy=store.busy.has('habit:'+cleanId(h.rawId));
    return `<article class="habit habit-row ${checked?'done':''}" style="--habit:${habitColor(h,index,colors)};--habit-complete:${checked?1:0}"><button class="tag ${checked?'finished':''}" data-habit="${esc(h.id)}"><span class="habit-symbol">${activityIcon(activityStyle(h.title||h.name).icon)}</span><span>${title}</span></button>${h.streak==null?'':`<span class="streak" aria-label="Streak ${h.streak} ngày">${h.streak}${icon('fire')}</span>`}<span class="value">${checked?1:0} / 1 time</span>${store.readOnly?`<span class="complete ${checked?'done':''}" role="img" aria-label="${checked?'Đã ghi nhận':'Chưa ghi nhận'}">${checked?icon('check'):'–'}</span>`:`<button class="complete ${checked?'done':''}" data-check="${esc(h.id)}" aria-label="${checked?'Bỏ ghi nhận':'Ghi nhận'} ${title}" aria-pressed="${checked}" aria-busy="${busy}" ${state.date!==today||!store.writable.has('habits')||busy?'disabled':''}>${icon(checked?'check':'plus')}</button>`}</article>`;
   }).join('')}</div></section>`;
  }).join('');
  const emptyText=habits.length?'No habits in this view':store.loading?'Reading habits…':store.data.habitsLoadedAt?'No habits yet':'Habits unavailable';
  const empty=`<div class="empty"><strong>${emptyText}</strong>${!store.loading&&!store.connected?'<button class="secondary" data-connect>Kết nối habits</button>':''}</div>`;
  const toolbar=`<button class="icon-button" data-views aria-label="Hiển thị">${icon('tasks')}</button><button class="icon-button" data-reports aria-label="Reports">${icon('stats')}</button>`;
  const timer=`<button class="icon-button" data-app="someday" aria-label="Focus timer">${icon('timer')}</button>`;
  const footer=store.pending?.().length||!store.connected||!store.loading&&!store.writable.has('habits')?status():store.loading&&!verified?'<p class="habit-sync" role="status">Reading Daily history…</p>':'';
  return helloHeader(!state.habitView||state.habitView==='list'?'Today':'Reports',toolbar,timer)+`${!state.habitView||state.habitView==='list'?`<div class="strip" id="date-strip">${dateStrip}</div>`:''}<main class="content">${state.habitView&&state.habitView!=='list'&&heatmap?heatmap():sections||empty}${footer}</main>`;

}
export function helloDetails({store,state,esc,icon,colors,cleanId,safeLink,shift}){
 const h=store.data.habits.find(h=>h.id===state.selected);if(!h)return '';
 const color=habitColor(h,store.data.habits.indexOf(h),colors),days=store.days(h),month=state.month;
 const first=new Date(month+'-01T12:00:00'),start=shift(month+'-01',-first.getDay());
 const calendar=`<div class="month">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<small>${d}</small>`).join('')}${Array.from({length:42},(_,i)=>{const d=shift(start,i);return `<button data-date="${d}" class="${d===state.date?'selected':''} ${days.includes(d)?'done':''}">${Number(d.slice(-2))}</button>`;}).join('')}</div>`;
 const disabled=state.date!==new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'})||!store.writable.has('habits')||store.busy.has('habit:'+cleanId(h.rawId));
 const plans=store.data.habitPlans.filter(p=>p.habitIds.includes(cleanId(h.rawId)));
 const log=(list)=>list.length?list.map(d=>`<div class="activity-entry">Checked<small>${esc(d)} · Notion Daily</small></div>`).join(''):'<p class="empty" style="min-height:70px">No Activity</p>';
 let body=calendar+`<div class="activity-controls"><span class="streak">${h.streak??'—'}♨</span><strong>${new Date(state.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</strong><button class="icon-button" data-shift="-1" aria-label="Previous date">${icon('left')}</button><input type="date" aria-label="Tracking date" id="detail-date" value="${state.date}"><button class="icon-button" data-shift="1" aria-label="Next date">${icon('right')}</button></div><div class="quantity">${store.readOnly?'':`<button data-detail-value="false" aria-label="Bỏ check ngày đã chọn" ${disabled?'disabled':''}>−</button>`}<div class="quantity-box"><span>${store.checked(h,state.date)?'Recorded':'Not recorded'}</span><span>From Daily history</span></div>${store.readOnly?'':`<button data-detail-value="true" aria-label="Check ngày đã chọn" ${disabled?'disabled':''}>+</button>`}</div>${store.readOnly?'':`<div class="detail-tools"><button class="primary" data-detail-enter ${disabled?'disabled':''}>Check / Uncheck</button></div>`}${log(days.filter(d=>d===state.date))}`;
 if(state.detailTab==='stats')body=`<div class="stats-grid">${[['Current Streak',h.streak??'—'],['Days with Activity',days.length],['Total Activity',days.length],['Longest Streak',h.bestStreak??'—']].map(([l,n])=>`<div class="stat"><small>${l}</small><strong>${n}</strong></div>`).join('')}</div>${calendar}${plans.map(p=>`<div class="activity-entry">${esc(p.name)}<small>Streak ${h.streak??'—'} ngày · Kỷ lục ${h.bestStreak??'—'} ngày</small></div>`).join('')}`;
 if(state.detailTab==='activity')body=log(days.slice().reverse());
 return helloHeader(h.title||h.name,`<button class="icon-button" data-detail-back aria-label="Back">${icon('left')}</button>`,store.readOnly?'':`<button class="icon-button" data-edit-habit="${esc(h.id)}" aria-label="Chỉnh sửa Habit" ${!store.connected||store.busy.has('habit:'+cleanId(h.rawId))?'disabled':''}>${icon('edit')}</button>`,color,esc)+`<div class="detail-tabs" style="--habit:${color}">${[['track','Track'],['stats','Stats'],['activity','Activity Log']].map(([id,label])=>`<button data-detail-tab="${id}" class="${state.detailTab===id?'active':''}">${label}</button>`).join('')}</div><main class="content panel" style="--habit:${color}">${body}<p class="status">${esc(store.status)}</p>${safeLink(h.sourceUrl,'Mở Habit trong Notion ↗')}</main>`;
}
