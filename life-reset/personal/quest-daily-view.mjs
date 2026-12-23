import {questMetrics,unitLabel} from './quest-metrics.mjs';

// Targets and verification come from the canonical Quest, never synthetic counters.
export function dailyQuestGoals(q,data={}){
 const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
 const linked=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 const checks=q.objectiveChecks||{},sameFocus=q.targetAmount>0&&q.progressUnit==='minutes'&&q.focusTarget===q.targetAmount;
 return [
  q.targetAmount>0?{label:sameFocus?'Focus':'Progress',target:`${q.currentAmount??0} / ${q.targetAmount} ${unitLabel(q.progressUnit)||''}`,verified:sameFocus?checks.focus===true&&(q.currentAmount??0)>=q.targetAmount:((q.currentAmount??0)>=q.targetAmount)}:null,
  q.focusTarget>0&&!sameFocus?{label:'Focus',target:`${q.focusTarget} min`,verified:checks.focus}:null,
  q.streakTarget>0?{label:'Streak',target:`${q.streakTarget} days / habit`,verified:checks.habit}:null,
  q.habitIds?.length?{label:linked.length===1?(linked[0].description||linked[0].title||'Habit'):q.habitIds.length===1?String(q.title||'Habit').split(/\s+—\s+/)[0]:'Habit',target:`${q.habitIds.length} habit`,verified:checks.habit}:null,
  q.taskIds?.length?{label:'Tasks',target:`${q.taskIds.length} tasks`,verified:checks.task}:null,
  q.plannerIds?.length?{label:'Habit Planner',target:`${q.plannerIds.length} plans`,verified:checks.planner}:null,
  q.missionIds?.length?{label:'Battle Mission',target:`${q.missionIds.length} mission`,verified:checks.mission}:null,
 ].filter(Boolean).map(goal=>q.done&&q.rewardState==='Claimed'?{...goal,verified:true}:goal);
}
export function questDeadline(q){
 if(!q.dueDate)return '';
 const date=new Date(q.dueDate);if(!Number.isFinite(+date))return '';
 return new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',...(/T/.test(q.dueDate)?{hour:'2-digit',minute:'2-digit'}:{})}).format(date);
}
export function dailyRewardBadges(q,esc,icon){
 const rewards=[['star','XP',q.xp],['coin','Gold',q.gold],['gem','Gem',q.gems]]
  .filter(([, ,value])=>Number.isFinite(value)&&value>0);
 if(!rewards.length)return '';
 return `<span class="daily-reward-badges">${rewards.map(([glyph,label,value])=>`<span class="daily-reward daily-reward-${glyph}" role="img" aria-label="+${esc(value)} ${label}" title="+${esc(value)} ${label}">${icon(glyph)}+${esc(value)}</span>`).join('')}</span>`;
}
export const dailyQuestCorner='<svg class="daily-web" viewBox="0 0 64 64" aria-hidden="true"><path d="M2 62V2h60M2 2l48 48M2 2l58 24M2 2l24 58M2 19Q13 19 14 7M2 36Q26 36 26 12M2 54Q40 54 40 18M7 14Q19 13 19 2M12 26Q36 26 36 2M18 40Q54 40 54 2"/></svg>';
export function dailyQuestPanel({q,esc,icon,art,fallback,action,detail=false,data={}}){
 const title=q.title||q.name||'Nhiệm vụ hằng ngày',goals=dailyQuestGoals(q,data),deadline=questDeadline(q);
 const status=q.done?'Completed':q.status==='Active'?'Active':q.status==='Available'?'Available':q.status==='Locked'?'Locked':q.status==='Failed'?'Review':q.status||'Unknown';
 const rows=goals.map(g=>`<li><span class="daily-goal-label">${esc(g.label)}<small>${g.verified===true?'Verified':g.verified===false?'In progress':'Unverified'}</small></span><span class="daily-goal-target ${g.verified===true?'is-verified':''}">${g.verified===true?icon('check'):''}${esc(g.target)}</span></li>`).join('');
 const rewards=dailyRewardBadges(q,esc,icon);
 const repeat=detail?questMetrics(q,data).repeat:null;
 return `${dailyQuestCorner}<div class="daily-panel-heading"><span aria-hidden="true">!</span><p>QUEST INFO</p></div><div class="daily-panel-body"><p class="daily-kicker">DAILY QUEST${String(q.description||'').startsWith('[SPIDER_QUEST_SAMPLE_V1:')?' · SAMPLE':''}</p>${detail?`<h2>${esc(title)}</h2>`:`<button class="daily-quest-name" data-quest-detail="${esc(q.id)}">${esc(title)}</button>`}<h3>GOALS</h3>${goals.length?`<ul class="daily-goals">${rows}</ul>`:'<p class="daily-goals-empty">Open details for objectives.</p>'}${repeat?`<p class="daily-repeat">${esc(repeat)}</p>`:''}${rewards?`<div class="daily-rewards">${rewards}</div>`:''}</div><div class="daily-panel-footer"><div><span class="daily-status">${esc(status)}</span>${deadline?`<span class="daily-deadline">${icon('calendar')}Due ${esc(deadline)}</span>`:''}</div>${action||''}</div><div class="daily-panel-art"><img class="quest-66-scene" src="${esc(art)}" data-quest-fallback="${esc(fallback)}" alt="" referrerpolicy="no-referrer" loading="${detail?'lazy':'eager'}" decoding="async"><span class="daily-clock">${icon('timer')}</span></div>`;
}
