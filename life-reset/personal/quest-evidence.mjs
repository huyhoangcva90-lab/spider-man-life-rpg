import {dailyQuestGoals} from './quest-daily-view.mjs';
const validId=id=>/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(id);
export function questEvidence({q,esc,icon,daily=false}){
 const goals=dailyQuestGoals(q);
 const objectives=!daily&&goals.length?`<section class="quest-evidence"><h3>Mục tiêu</h3><ul>${goals.map(g=>`<li><span>${esc(g.label)}<small>${esc(g.target)}</small></span><b class="${g.verified===true?'is-verified':''}">${g.verified===true?icon('check'):''}${g.verified===true?'Đã xác nhận':g.verified===false?'Chưa đạt':'Chưa xác nhận'}</b></li>`).join('')}</ul></section>`:'';
 const reward=q.rewardState==='Claimed'?'Đã nhận thưởng':q.rewardState==='Unclaimed'?q.done?'Đủ điều kiện · chưa nhận thưởng':'Chưa nhận thưởng':q.rewardState==='Not configured'?'Thưởng chưa được cấu hình trong Notion':'Trạng thái thưởng chưa xác nhận';
 const links=(ids,label)=>(ids||[]).filter(validId).map((id,i)=>`<a href="https://www.notion.so/${id.replaceAll('-','')}" target="_blank" rel="noopener noreferrer">${label} ${i+1} ↗</a>`).join('');
 const activity=links(q.cityActivityIds,'Hoạt động thành phố'),collectibles=links(q.collectibleIds,'Kỷ vật'),history=links(q.gameLogIds,'Nhật ký');
 return `${objectives}<section class="quest-evidence quest-reward-state"><h3>Phần thưởng</h3><p>${esc(reward)}</p>${collectibles?`<div class="quest-evidence-links">${collectibles}</div>`:''}</section>${activity?`<section class="quest-evidence"><h3>City Activity</h3><div class="quest-evidence-links">${activity}</div></section>`:''}<section class="quest-evidence"><h3>Lịch sử</h3>${history?`<div class="quest-evidence-links">${history}</div>`:'<p>Chưa có nhật ký liên kết trong Notion.</p>'}</section>`;
}
