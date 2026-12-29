import {dailyQuestGoals,dailyQuestCorner,dailyRewardBadges} from './quest-daily-view.mjs?build=quest-compact-13';
import {questMetrics} from './quest-metrics.mjs';
const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
export function questObjectiveName(q,data={}){
 const linked=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 const description=linked.length===1?linked[0].description?.trim():'';
 return description||String(q.title||q.name||'').split(/\s+—\s+/)[0]||'Open objective';
}
export function dailyQuestBoard({quests,data,esc,icon,isBusy=()=>false,readOnly=false}){
 const sorted=[...quests].sort((a,b)=>Number(!!a.done)-Number(!!b.done));
 const done=quests.filter(q=>q.done).length;
 const rows=sorted.map(q=>{
  const goals=dailyQuestGoals(q,data);
  const metrics=questMetrics(q,data);
  const measurement=metrics.quantitative||q.focusTarget>0?metrics.quantity:'';
  const status=q.done?'Done':goals.some(g=>g.verified==null)?'Pending':'';
  const name=questObjectiveName(q,data);
  const metadata=[measurement,status].filter(Boolean).join(' · ');
  const action=q.done||readOnly?'data-quest-detail':'data-quest-complete';
  return `<li class="daily-objective-row${q.done?' is-complete':''}" data-quest-id="${esc(q.id)}">
   <button type="button" class="daily-objective-button" ${action}="${esc(q.id)}" ${isBusy(q)?'disabled':''}>
    <span class="daily-objective-name">${esc(name)}</span>
    ${metadata?`<span class="daily-objective-progress">${esc(metadata)}</span>`:''}
    ${dailyRewardBadges(q,esc,icon)}
    <span class="daily-objective-action">${icon(q.done?'check':'right')}</span>
   </button>
  </li>`;
 }).join('');
 return `<article class="quest-66-card quest-daily-card daily-objectives-board" aria-labelledby="daily-objectives-title">
  ${dailyQuestCorner}<header class="daily-board-heading"><h2 id="daily-objectives-title">Daily Quest</h2><span class="daily-board-summary">${done}/${quests.length} Done</span></header>
  <progress class="daily-board-progress" aria-label="Daily quests completed" value="${done}" max="${quests.length}"></progress>
  <ul class="daily-objective-list">${rows}</ul>
 </article>`;
}
