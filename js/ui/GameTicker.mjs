const TIME_TICKER_KEY='spider_time_ticker_v1';
export function gameTickerLines(data={}){
 const skills=new Map((data.skills||[]).map(s=>[String(s.id).replaceAll('-',''),s.Skill||s.Name]));
 return (data.logs||[]).filter(log=>log['Resolution Status']==='Applied'&&log['Mode']!=='QA').slice(0,5).map(log=>{
  const ids=log['Combat Skill']||[],skill=skills.get(String(ids[0]||'').replaceAll('-',''));
  const details=[skill||log.Event||'Battle resolved'];
  for(const [field,label]of [['Enemy HP Δ','Enemy HP'],['HP Δ','HP'],['Battle Point Δ','BP'],['EXP Δ','XP'],['Gold Δ','Gold']]){const n=log[field];if(Number.isFinite(n)&&n!==0)details.push(label+' '+(n>0?'+':'')+n);}
  if(log.Outcome)details.push(log.Outcome);
  return details.join(' · ');
 });
}
function readStoredTimeSummary(){
 try{
  const raw=globalThis.localStorage?.getItem(TIME_TICKER_KEY);
  return raw?JSON.parse(raw):null;
 }catch{return null;}
}
function localTodayKey(now=Date.now()){
 return new Date(now+7*3600000).toISOString().slice(0,10);
}
export function tickerSummarySegments(data={}, {activeQuests=[],tasks=[],timeSummary=null,now=Date.now()}={}){
 const segments=[];
 const logs=gameTickerLines(data);
 segments.push(logs.length?'LOG MỚI: '+logs[0]:'LOG MỚI: Chưa có lượt mới');

 const missions=Array.isArray(data.missions)?data.missions:[];
 const activeMissions=missions.filter(m=>/ongoing|active|in progress/i.test(m.Status||''));
 const upcomingMissions=missions.filter(m=>/ready|not started|upcoming|locked/i.test(m.Status||''));
 const pendingQuests=(activeQuests||[]).filter(q=>!q.done);
 const pendingTasks=(tasks||[]).filter(t=>!t.done);

 const currentNames=[...activeMissions.map(m=>m.Encounter),...pendingQuests.slice(0,2).map(q=>q.title)].filter(Boolean);
 segments.push('NV ĐANG CÓ: '+(currentNames.length?currentNames.slice(0,2).join(' · '):'Không có'));

 const nextNames=[...upcomingMissions.map(m=>m.Encounter),...pendingQuests.slice(2,4).map(q=>q.title),...pendingTasks.slice(0,2).map(t=>t.title)].filter(Boolean);
 segments.push('NV SẮP: '+(nextNames.length?nextNames.slice(0,2).join(' · '):'Trống'));

 const summary=timeSummary||readStoredTimeSummary();
 const today=localTodayKey(now);
 if(summary&&summary.day===today){
  if(summary.current&&summary.current.b>now){
   segments.push(`TIME ĐANG: ${summary.current.name} (${summary.current.start}–${summary.current.end})`);
  }
  if(summary.next&&summary.next.a>now){
   segments.push(`TIME SẮP: ${summary.next.name} (${summary.next.start}–${summary.next.end})`);
  }else if(!summary.current||summary.current.b<=now){
   segments.push('TIME SẮP: Hết sự kiện hôm nay');
  }
 }else{
  segments.push('TIME SẮP: Mở Thời gian để đồng bộ');
 }
 return segments;
}
export function renderGameTicker(data,{live=false,activeQuests=[],tasks=[],timeSummary=null}={}){
 const ticker=document.querySelector('.ticker-content');if(!ticker)return;
 const segments=tickerSummarySegments(data,{activeQuests,tasks,timeSummary});
 const label=live?'SPIDEY FEED':'SAVED FEED';
 const message=label+'  //  '+segments.join('     ◆     ');
 if(ticker.dataset.message===message)return;ticker.dataset.message=message;
 const first=document.createElement('span');first.className='game-log-ticker-copy';first.textContent=message;
 const copy=first.cloneNode(true);copy.setAttribute('aria-hidden','true');ticker.replaceChildren(first,copy);
 ticker.style.setProperty('--ticker-seconds',Math.max(28,message.length*.11)+'s');
 ticker.closest('.ticker-wrap')?.setAttribute('aria-label','Game Log · Nhiệm vụ · Sự kiện Time');
}
