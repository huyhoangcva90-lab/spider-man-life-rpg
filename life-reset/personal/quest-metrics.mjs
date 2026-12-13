const clean=id=>String(id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
export const unitLabel=unit=>({pages:'pages',reps:'reps',km:'km',minutes:'min',times:'times',sessions:'sessions',Day:'day',Week:'week',Month:'month',Year:'year'})[unit]||unit;
export function questMetrics(q,data={}){
 const habits=(data.habits||[]).filter(h=>(q.habitIds||[]).some(id=>clean(id)===clean(h.rawId||h.id)));
 const plans=(data.habitPlans||[]).filter(p=>!p.archived&&(q.plannerIds||[]).some(id=>clean(id)===clean(p.id)));
 const plan=plans.length===1?plans[0]:null;
 const frequency=q.repeatFrequency??plan?.frequency,unit=q.repeatUnit||plan?.unit;
 const repeat=frequency>0&&unit?(frequency===1&&unit==='Day'?'Daily':frequency+'×/'+unitLabel(unit)):q.type==='Daily'?'Daily':null;
 const streak=habits.length&&(habits.every(h=>Number.isFinite(h.streak)))?Math.min(...habits.map(h=>h.streak)):null;
 const quantitative=Number.isFinite(q.targetAmount)&&q.targetAmount>0&&!!q.progressUnit;
 const current=Number.isFinite(q.currentAmount)?q.currentAmount:0;
 const quantity=quantitative?current+' / '+q.targetAmount+' '+unitLabel(q.progressUnit):q.focusTarget>0?q.focusTarget+' min':null;
 const progress=quantitative?Math.min(1,Math.max(0,current/q.targetAmount)):q.done?1:null;
 return {repeat,streak,quantity,progress,quantitative,current,difficulty:({Easy:'Easy',Medium:'Medium',Hard:'Hard'})[q.difficulty]||q.difficulty||null};
}
