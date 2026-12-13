export function gameTickerLines(data={}){
 const skills=new Map((data.skills||[]).map(s=>[String(s.id).replaceAll('-',''),s.Skill||s.Name]));
 return (data.logs||[]).filter(log=>log['Resolution Status']==='Applied'&&log['V4 Mode']!=='QA').slice(0,5).map(log=>{
  const ids=log['Combat Skill']||[],skill=skills.get(String(ids[0]||'').replaceAll('-',''));
  const details=[skill||log.Event||'Battle resolved'];
  for(const [field,label]of [['Enemy HP Δ','Enemy HP'],['HP Δ','HP'],['Battle Point Δ','BP'],['EXP Δ','XP'],['Gold Δ','Gold']]){const n=log[field];if(Number.isFinite(n)&&n!==0)details.push(label+' '+(n>0?'+':'')+n);}
  if(log.Outcome)details.push(log.Outcome);
  return details.join(' · ');
 });
}
export function renderGameTicker(data,{live=false}={}){
 const ticker=document.querySelector('.ticker-content');if(!ticker)return;
 const lines=gameTickerLines(data),label=live?'GAME LOG':'SAVED LOG';
 const message=lines.length?label+'  //  '+lines.join('     ◆     '):'GAME LOG  //  No confirmed events';
 if(ticker.dataset.message===message)return;ticker.dataset.message=message;
 const first=document.createElement('span');first.className='game-log-ticker-copy';first.textContent=message;
 const copy=first.cloneNode(true);copy.setAttribute('aria-hidden','true');ticker.replaceChildren(first,copy);
 ticker.style.setProperty('--ticker-seconds',Math.max(24,message.length*.12)+'s');
 ticker.closest('.ticker-wrap')?.setAttribute('aria-label','Game Logs · Karen Telegram');
}
