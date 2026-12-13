import {questMetrics} from './quest-metrics.mjs';
import {questBoardItems,safeQuestArt} from './quest-board.mjs?build=quest-progress-3';
import {dailyQuestGoals} from './quest-daily-view.mjs?build=quest-progress-3';
import {activityArt,questArtKey} from '../js/habit-art.mjs?build=quest-progress-3';
const GROUPS=[['all','Tất cả'],['main','Main'],['side','Side'],['daily','Daily'],['npc','NPC'],['challenge','Thử thách']];
const SAMPLE=/^\[SPIDER_QUEST_SAMPLE_V1:[A-Z]+\]\s*/;
export const questBrief=q=>String(q.description||'').replace(SAMPLE,'');
export const isSampleQuest=q=>SAMPLE.test(String(q.description||''));
export function quest66Category(q){return ({Main:'main',Side:'side',Daily:'daily',NPC:'npc',Challenge:'challenge'})[q.type]||'side';}
export function quest66Bucket(q){return q.done?'done':q.status==='Locked'?'locked':q.status==='Failed'?'review':'todo';}
export function quest66Art(q){
 const cover=safeQuestArt(q.imageUrl,'');
 const fallback=activityArt(questArtKey(q));
 if(!cover)return fallback;
 const url=new URL(cover);
 const legacyCover=url.hostname==='spider.huykl.id.vn'&&(/^\/life-reset\/assets\/images\/\w+_bg_(?:men|women)_2025\.webp$/.test(url.pathname)||url.pathname==='/assets/spider_suits/renders/vintage_comic_book_suit_render.png');
 return legacyCover?fallback:cover;
}
export function quest66Objectives(q){return [q.focusTarget>0?{icon:'timer',label:`${q.focusTarget} phút`}:null,q.streakTarget>0?{icon:'fire',label:`Streak ${q.streakTarget} ngày`}:null,(q.habitIds||[]).length?{icon:'habit',label:`${q.habitIds.length} thói quen`}:null,(q.taskIds||[]).length?{icon:'tasks',label:`${q.taskIds.length} công việc`}:null].filter(Boolean);}
export function quest66View({store,state,esc,icon}){
 const all=questBoardItems(store),bucket=state.bucket||'todo',group=state.questGroup||'all';
 const buckets=[['todo','Cần làm'],['done','Đã xong'],['locked','Chưa mở'],...(all.some(q=>quest66Bucket(q)==='review')?[['review','Cần xem lại']]:[])];
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
 const overdue=q=>!!q.dueDate&&String(q.dueDate).slice(0,10)<day&&!q.done;
 const inBucket=all.filter(q=>quest66Bucket(q)===bucket);
 const list=inBucket.filter(q=>(group==='all'||quest66Category(q)===group)&&(!state.overdue||overdue(q)));
 if(bucket==='todo')list.sort((a,b)=>Number(b.status==='Active')-Number(a.status==='Active')
  ||String(a.dueDate||'9999').localeCompare(String(b.dueDate||'9999')));
 const heading=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'numeric',month:'long'}).format(new Date());
 const tabs=buckets.map(([id,label])=>`<button data-bucket="${id}" aria-pressed="${bucket===id}">${label}<small>${all.filter(q=>quest66Bucket(q)===id).length}</small></button>`).join('');
 const categories=GROUPS.filter(([id])=>id==='all'||all.some(q=>quest66Category(q)===id)).map(([id,label])=>`<button data-quest-group="${id}" aria-pressed="${group===id}">${label}${id==='all'?'':`<small>${inBucket.filter(q=>quest66Category(q)===id).length}</small>`}</button>`).join('');
 const card=q=>{
  const title=q.title||q.name||'Nhiệm vụ',busy=store.busy.has('quest:'+String(q.rawId||q.id).replaceAll('-',''));
  const metrics=questMetrics(q,store.data);
  const objectives=quest66Objectives(q),reward=[q.xp>0?`+${q.xp} XP`:null,q.gold>0?`+${q.gold} Gold`:null,q.gems>0?`+${q.gems} Gem`:null].filter(Boolean);
  const detailed=[metrics.repeat?{icon:'refresh',label:metrics.repeat}:null,metrics.difficulty?{icon:'stats',label:metrics.difficulty}:null,metrics.quantity?{icon:'habit',label:metrics.quantity}:null].filter(Boolean);
  const meta=detailed.length?detailed:objectives.length?objectives: q.dueDate?[{icon:'calendar',label:new Intl.DateTimeFormat('vi-VN',{day:'numeric',month:'short'}).format(new Date(q.dueDate))}]:[{icon:'quest',label:GROUPS.find(([id])=>id===quest66Category(q))?.[1]||'Quest'}];
  const status=q.done?'Đã xong':q.status==='Active'?'Đang làm':q.status==='Available'?'Sẵn sàng':q.status==='Locked'?'Chưa mở':q.status==='Failed'?'Cần xem lại':q.status||'Chưa rõ';
  const checks=dailyQuestGoals(q);
  const confirmed=checks.filter(goal=>goal.verified===true).length;
  const meter=metrics.progress!==null?`<div class="quest-quantity-track" role="progressbar" aria-label="Tiến độ nhiệm vụ" aria-valuenow="${metrics.current}" aria-valuemin="0" aria-valuemax="${q.targetAmount||1}"><i style="width:${metrics.progress*100}%"></i></div>`:checks.some(goal=>typeof goal.verified==='boolean')
   ? `<div class="quest-card-progress"><div class="quest-segments" aria-hidden="true">${checks.map(goal=>`<i class="${goal.verified===true?'verified':''}"></i>`).join('')}</div><small>${confirmed}/${checks.length} mục tiêu xác nhận</small></div>`
   : '';
  return `<article class="quest-art quest-card-wide quest-66-card ${quest66Category(q)==='daily'?'quest-daily-teaser':''} ${q.done?'is-complete':''}" data-status="${esc(q.status||'')}" data-quest-id="${esc(q.id)}"><img class="quest-66-scene" data-quest-fallback="${esc(quest66Art({...q,imageUrl:null}))}" src="${esc(quest66Art(q))}" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async"><div class="quest-66-shade"></div><div class="quest-66-badges">${metrics.streak!==null?`<span class="quest-streak" aria-label="Streak ${metrics.streak} ngày">${icon('fire')}${metrics.streak}d</span>`:''}${quest66Category(q)==='daily'?'<i>DAILY QUEST</i>':''}<span>${esc(status)}</span>${isSampleQuest(q)?'<em>MẪU</em>':''}${reward.length?`<b>${esc(reward.join(' · '))}</b>`:''}</div><div class="quest-info"><button class="quest-name" data-quest-detail="${esc(q.id)}">${esc(title)}</button><div class="quest-meta">${meta.slice(0,3).map(m=>`<span>${icon(m.icon)}${esc(m.label)}</span>`).join('')}</div>${meter}</div>${q.status==='Available'&&!q.done?`<button class="quest-check quest-66-accept" data-quest-accept="${esc(q.id)}" aria-label="Nhận ${esc(title)}" ${!store.writable.has('quests')||busy?'disabled':''}>${icon('plus')}<span>Nhận</span></button>`:`<button class="quest-check quest-66-open ${q.done?'done':''}" ${q.status==='Active'&&!q.done?'data-quest-complete':'data-quest-detail'}="${esc(q.id)}" aria-label="${q.done?'Chi tiết':'Ghi nhận tiến độ'} ${esc(title)}" ${busy?'disabled':''}>${icon('check')}</button>`}</article>`;
 };
 const completedBelow=bucket==='todo'?all.filter(q=>quest66Bucket(q)==='done'&&q.completedAt&&new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(q.completedAt))===day&&(group==='all'||quest66Category(q)===group)):[];
 const overdueCount=all.filter(q=>quest66Bucket(q)===bucket&&overdue(q)).length;
 const overdueControl=state.overdue||overdueCount?`<button data-quest-overdue aria-pressed="${state.overdue}">Quá hạn<small>${overdueCount}</small></button>`:'';
 const empty=store.loading?'Đang tải nhiệm vụ…':!store.connected&&!all.length?'Nhiệm vụ chưa sẵn sàng':state.overdue?'Không có nhiệm vụ quá hạn trong mục này':bucket==='done'?'Chưa có nhiệm vụ hoàn thành':bucket==='locked'?'Không có nhiệm vụ bị khóa':'Chưa có nhiệm vụ trong mục này';
 const sourceStatus=store.loading&&!store.writable.has('quests')?'<p class="quest-source-status" role="status">Đang đọc DB Quest trong Notion…</p>':!store.connected?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Chưa nối được phiên Notion.')}${all.length?' · Đang xem bản lưu, chưa thể ghi thay đổi.':''}</p><button data-connect>Dùng kết nối Gambit hiện có</button></div>`:!store.writable.has('quests')?`<div class="quest-source-status" role="alert"><p>${esc(store.status||'Chưa đọc được DB Quest.')}</p><button data-refresh>Thử đọc lại Quest</button></div>`:'';
 return `<div class="reset-app quest-layout quest-66-layout"><main><header class="quest-page-heading"><div><p class="quest-66-date">${esc(heading)}</p><h1>Nhiệm vụ</h1></div><div class="quest-66-count" aria-label="${all.filter(q=>q.status==='Active'&&!q.done).length} nhiệm vụ đang làm">${icon('quest')}<strong>${all.filter(q=>q.status==='Active'&&!q.done).length}</strong><span>đang làm</span></div></header><nav class="quest-66-buckets" aria-label="Trạng thái nhiệm vụ">${tabs}</nav>${sourceStatus}<nav class="quest-category-tabs" aria-label="Loại nhiệm vụ">${categories}${overdueControl}</nav><section class="quest-grid quest-board-content" aria-label="Danh sách nhiệm vụ">${list.map(card).join('')}</section>${completedBelow.length?`<section class="quest-completed-below" aria-label="Đã hoàn thành hôm nay"><h2>Đã hoàn thành hôm nay · ${completedBelow.length}</h2><div class="quest-grid">${completedBelow.map(card).join('')}</div></section>`:''}${!list.length&&!completedBelow.length?`<div class="empty-state">${icon('quest')}<strong>${esc(empty)}</strong></div>`:''}</main></div>`;
}
