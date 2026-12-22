import {dailyQuestGoals,dailyQuestCorner} from './quest-daily-view.mjs?build=daily-goals-12';
import {questMetrics} from './quest-metrics.mjs';
const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
export function questObjectiveName(q,data={}){
 const linked=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 const description=linked.length===1?linked[0].description?.trim():'';
 return description||String(q.title||q.name||'').split(/\s+—\s+/)[0]||'Open objective';
}
export function dailyQuestBoard({quests,data,esc,icon,action}){
 const sorted=[...quests].sort((a,b)=>Number(!!a.done)-Number(!!b.done)),done=quests.filter(q=>q.done).length;
 return `<article class="quest-66-card quest-daily-card daily-objectives-board">${dailyQuestCorner}<div class="daily-panel-heading"><span aria-hidden="true">!</span><p>QUEST INFO</p></div><div class="daily-panel-body"><p class="daily-kicker">DAILY QUEST</p><h2>Today's objectives</h2><p class="daily-board-summary">${done} / ${quests.length} Done</p><progress class="daily-board-progress" aria-label="Daily quests completed" value="${done}" max="${quests.length}"></progress><ul class="daily-objective-list">${sorted.map(q=>{
 const goals=dailyQuestGoals(q,data),m=questMetrics(q,data),verified=q.done||goals.length>0&&goals.every(g=>g.verified===true),pending=goals.some(g=>g.verified==null);
 const progress=m.quantitative||q.focusTarget>0?m.quantity:goals.length===1&&goals[0].verified!=null?(verified?'1 / 1':'0 / 1'):verified?'Done':pending?'Pending':'Open details';
 return `<li class="daily-objective-row ${q.done?'is-complete':''}" data-quest-id="${esc(q.id)}"><div class="daily-objective-copy"><button class="daily-objective-name" data-quest-detail="${esc(q.id)}" aria-label="${esc(q.title)}">${esc(questObjectiveName(q,data))}</button><small>${esc([m.repeat,q.done?'Done':verified?'Ready':null].filter(Boolean).join(' · '))}</small></div><span class="daily-objective-progress">${esc(progress)}</span>${action(q,true,true)}</li>`;
 }).join('')}</ul></div><p class="daily-board-hint">Select an objective to record progress.</p></article>`;
}
