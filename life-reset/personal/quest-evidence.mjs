import {dailyQuestGoals} from './quest-daily-view.mjs';
const validId=id=>/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(id);
export function questEvidence({q,esc,icon,daily=false,showObjectives=true}){
 const goals=dailyQuestGoals(q);
 const objectives=showObjectives&&!daily&&goals.length?`<section class="quest-evidence"><h3>Objectives</h3><ul>${goals.map(g=>`<li><span>${esc(g.label)}<small>${esc(g.target)}</small></span><b class="${g.verified===true?'is-verified':''}">${g.verified===true?icon('check'):''}${g.verified===true?'Verified':g.verified===false?'Pending':'Unverified'}</b></li>`).join('')}</ul></section>`:'';
 const reward=q.rewardState==='Claimed'?'Claimed':q.rewardState==='Unclaimed'?q.done?'Eligible · unclaimed':'Unclaimed':q.rewardState==='Not configured'?'Rewards are not configured':'Reward status unverified';
 const links=(ids,label)=>(ids||[]).filter(validId).map((id,i)=>`<a href="https://www.notion.so/${id.replaceAll('-','')}" target="_blank" rel="noopener noreferrer">${label} ${i+1} ↗</a>`).join('');
 const activity=links(q.cityActivityIds,'Hoạt động thành phố'),collectibles=links(q.collectibleIds,'Collectible'),history=links(q.gameLogIds,'Log');
 return `${objectives}<section class="quest-evidence quest-reward-state"><h3>Rewards</h3><p>${esc(reward)}</p>${collectibles?`<div class="quest-evidence-links">${collectibles}</div>`:''}</section>${activity?`<section class="quest-evidence"><h3>City Activity</h3><div class="quest-evidence-links">${activity}</div></section>`:''}<section class="quest-evidence"><h3>History</h3>${history?`<div class="quest-evidence-links">${history}</div>`:'<p>No linked Notion logs yet.</p>'}</section>`;
}
