import { enemyHp } from '../game/NotionEnemyVitals.mjs';
import { safeHeroArt } from './HeroCharacterScreen.mjs';
import { sameId } from '../integrations/notion/NotionGameAuthority.mjs';

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const number=value=>Number.isFinite(value)?String(value):'—';
const heroUrl='https://www.notion.so/3d2d787636c68160915ecd84c823577f';
const label=enemy=>enemy.Boss||'Đối thủ chưa có tên';
const type=enemy=>enemy['Enemy Class']||enemy['Enemy Role']||'Chưa phân loại';

export class BestiaryScreen {
  constructor(presenter,art={}) { this.presenter=presenter;this.art=art;this.query='';this.category=''; }
  rows() { return this.presenter.data?.enemies||[]; }
  selected(enemy) { return this.presenter.view().enemies.some(record=>sameId(record.id,enemy.id)); }
  picture(enemy) { return safeHeroArt(this.art[String(enemy.id).replaceAll('-','')]?.image||enemy['Idle Pose']||enemy.Image); }
  filtered() {
    const query=this.query.trim().toLocaleLowerCase('vi');
    return this.rows().filter(enemy=>(label(enemy)+' '+type(enemy)).toLocaleLowerCase('vi').includes(query)&&(!this.category||type(enemy)===this.category));
  }
  cards() {
    return this.filtered().map(enemy=>{
      const art=this.picture(enemy);
      return `<button class="bestiary-card" data-bestiary-id="${escape(enemy.id)}" type="button"><span class="bestiary-art">${art?`<img src="${escape(art)}" alt="" loading="lazy" decoding="async">`:'<span>Chưa có ảnh</span>'}</span><small>${escape(type(enemy))}</small><strong>${escape(label(enemy))}</strong><span class="bestiary-stats">HP ${number(enemyHp(enemy))} / ${number(enemy['Max HP'])}</span><span class="bestiary-stats">ATK ${number(enemy.ATK)} · DEF ${number(enemy.DEF)}</span>${this.selected(enemy)?'<small class="bestiary-selected">Mục tiêu Hero</small>':''}</button>`;
    }).join('')||'<p class="codex-empty">Chưa có hồ sơ phù hợp bộ lọc.</p>';
  }
  render() {
    const categories=[...new Set(this.rows().map(type))];
    return `<section class="spider-codex bestiary-screen" aria-label="Hồ sơ đối thủ"><header class="codex-heading"><div><small>HỒ SƠ ĐỐI THỦ</small><h2>Bestiary</h2><p>Boss và Minion liên kết trong dữ liệu Notion đã đọc.</p></div><span class="codex-count">${this.rows().length}<small>HỒ SƠ</small></span></header><div class="codex-toolbar"><input type="search" data-bestiary-search aria-label="Tìm đối thủ" placeholder="Tìm tên hoặc loại đối thủ" value="${escape(this.query)}"><select data-bestiary-category aria-label="Loại đối thủ"><option value="">Tất cả loại</option>${categories.map(category=>`<option value="${escape(category)}" ${category===this.category?'selected':''}>${escape(category)}</option>`).join('')}</select></div><div class="bestiary-grid" data-bestiary-grid>${this.cards()}</div><footer class="codex-source"><span data-bestiary-count aria-live="polite">${this.filtered().length} hồ sơ</span><a href="${heroUrl}" target="_blank" rel="noopener noreferrer">Chọn mục tiêu trong Notion ↗</a></footer></section>`;
  }
  bind(host) {
    const grid=host.querySelector('[data-bestiary-grid]');if(!grid)return;
    const refresh=()=>{grid.innerHTML=this.cards();host.querySelector('[data-bestiary-count]').textContent=this.filtered().length+' hồ sơ';};
    host.querySelector('[data-bestiary-search]').oninput=event=>{this.query=event.target.value;refresh();};
    host.querySelector('[data-bestiary-category]').onchange=event=>{this.category=event.target.value;refresh();};
    grid.onclick=event=>{const button=event.target.closest('[data-bestiary-id]');if(button)this.inspect(button.dataset.bestiaryId);};
    const missingArt=image=>{const note=document.createElement('span');note.textContent='Chưa tải được ảnh';image.replaceWith(note);};
    grid.addEventListener('error',event=>{if(event.target.tagName==='IMG')missingArt(event.target);},true);
    for(const image of grid.querySelectorAll('img'))if(image.complete&&!image.naturalWidth)missingArt(image);
  }
  inspect(id) {
    const enemy=this.rows().find(row=>sameId(row.id,id));if(!enemy)return;
    if(!this.dialog){this.dialog=document.createElement('dialog');this.dialog.className='codex-detail bestiary-detail';document.body.append(this.dialog);}
    const dialog=this.dialog,art=this.picture(enemy);
    const url=safeHeroArt(enemy.sourceUrl)||'https://www.notion.so/'+encodeURIComponent(String(enemy.id).replaceAll('-',''));
    dialog.setAttribute('aria-label',label(enemy));
    dialog.innerHTML=`<form method="dialog"><button aria-label="Đóng hồ sơ đối thủ">×</button></form>${art?`<img class="codex-detail-art" src="${escape(art)}" alt="">`:''}<p class="codex-detail-state">${escape(type(enemy))}${this.selected(enemy)?' · Mục tiêu Hero':''}</p><h2>${escape(label(enemy))}</h2><dl class="bestiary-readout"><dt>HP hiện tại</dt><dd>${number(enemyHp(enemy))}</dd><dt>HP tối đa</dt><dd>${number(enemy['Max HP'])}</dd><dt>ATK</dt><dd>${number(enemy.ATK)}</dd><dt>DEF</dt><dd>${number(enemy.DEF)}</dd></dl><footer><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Mở bản ghi Notion ↗</a><a href="${heroUrl}" target="_blank" rel="noopener noreferrer">Chọn mục tiêu trong Notion ↗</a></footer>`;
    dialog.querySelector('img')?.addEventListener('error',event=>{event.target.hidden=true;});
    dialog.showModal();
  }
}
