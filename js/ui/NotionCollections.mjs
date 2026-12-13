import {COLLECTIONS,collectionItem} from './collection-model.mjs';
import {queryAllNotionPages} from '../integrations/notion/NotionGameData.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stateLabel=row=>row.equipped?'Đang trang bị':row.state==='open'?row.kind==='collectibles'?'Đã thu thập':'Đã mở':row.state==='locked'?'Chưa mở':row.kind==='spiderVerse'?'Hồ sơ':'Chưa xác nhận';
export class NotionCollections{
 constructor(presenter){this.p=presenter;this.data={};this.modes={};this.readAt={};this.busy=new Set();this.tab='BACKPACKS';this.filter='all';this.query='';this.category='';this.limit=48;}
 redraw(){if(this.p.ui.panelSection==='ARCHIVE')this.p.ui.renderPanel();}
 async loadSnapshot(){
  if(this.initializing)return this.initializing;
  this.initializing=(async()=>{try{const r=await fetch('./data/notion-collections.json');if(!r.ok)throw Error();const data=await r.json();for(const c of Object.values(COLLECTIONS))if(!this.data[c.kind])this.data[c.kind]=data[c.kind]||[];this.savedAt=data.metadata?.syncedAt;this.redraw();}catch{this.message='Chưa tải được bộ sưu tập.';this.redraw();}})();
  this.timer=setInterval(()=>{if(!document.hidden&&this.p.ui.panelSection==='ARCHIVE'&&COLLECTIONS[this.p.ui.panelTab]&&!this.dialog?.open)void this.refresh(this.p.ui.panelTab);},60000);
  return this.initializing;
 }
 async refresh(tab,force=false){
  const c=COLLECTIONS[tab];if(!c||this.busy.has(c.kind)||!force&&Date.now()-(this.readAt[c.kind]||0)<55000)return;
  this.busy.add(c.kind);this.readAt[c.kind]=Date.now();
  try{const response=await fetch('/api/notion-session',{cache:'no-store'});const session=await response.json();if(!response.ok||!session.connected){if(this.modes[c.kind]==='live')this.modes[c.kind]='cached';this.message='Đang xem bản lưu; cần kết nối Notion để cập nhật.';return;}
   const pages=await queryAllNotionPages(c.db);const saved=this.data[c.kind]||[];this.data[c.kind]=pages.map(p=>collectionItem(c.kind,p)).filter(Boolean).map(row=>{const previous=saved.find(r=>r.id.replaceAll('-','')===row.id.replaceAll('-',''));return previous?.image===row.image&&previous.thumb?{...row,thumb:previous.thumb}:row;});this.modes[c.kind]='live';this.message='';
  }catch{if(this.modes[c.kind]==='live')this.modes[c.kind]='cached';this.message='Đang xem bản lưu; chưa đọc lại được Notion.';}finally{this.busy.delete(c.kind);if(this.tab===tab)this.redraw();}
 }
 rows(){return this.data[COLLECTIONS[this.tab].kind]||[];}
 filtered(){const q=this.query.toLocaleLowerCase('vi');return this.rows().filter(r=>(r.name+' '+r.description).toLocaleLowerCase('vi').includes(q)&&(this.filter==='all'||r.state===this.filter)&&(!this.category||r.category===this.category));}
 cards(){return this.filtered().slice(0,this.limit).map(r=>`<button type="button" class="codex-tile ${r.state==='locked'?'is-locked':''}" data-codex-item="${esc(r.id)}" aria-label="${esc(r.name)} · ${stateLabel(r)}"><span class="codex-tile-art">${r.state==='locked'?'<b aria-hidden="true">?</b>':r.image?`<img src="${esc(r.thumb||r.image)}" alt="" width="180" height="180" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:'<b aria-hidden="true">✦</b>'}${r.equipped?'<i aria-label="Đang trang bị">✓</i>':''}${r.quantity!==null?`<small>×${r.quantity}</small>`:''}</span><strong>${esc(r.name)}</strong><small>${stateLabel(r)}</small></button>`).join('')||'<p class="codex-empty">Chưa có mục trong bộ lọc này.</p>';}
 render(tab){
  if(this.tab!==tab){this.tab=tab;this.query='';this.category='';this.filter='all';this.limit=48;}
  void this.loadSnapshot();queueMicrotask(()=>void this.refresh(tab));
  const c=COLLECTIONS[tab],rows=this.rows(),open=rows.filter(r=>r.state==='open').length,known=rows.some(r=>r.state!=='unknown');
  const categories=[...new Set(rows.map(r=>r.category).filter(Boolean))];
  return `<section class="spider-codex" data-codex-kind="${c.kind}" data-codex-source="${this.modes[c.kind]||'snapshot'}" aria-label="${c.label}"><header class="codex-heading"><div><small>BỘ SƯU TẬP</small><h2>${c.label}</h2><p>${known?`${open} / ${rows.length} đã mở`:`${rows.length} hồ sơ`}${c.kind==='spiderVerse'?' · trạng thái sở hữu chưa được xác nhận':''}</p></div><span class="codex-count">${known?open:rows.length}<small>${known?'/ '+rows.length:'HỒ SƠ'}</small></span></header><div class="codex-toolbar"><input type="search" data-codex-search aria-label="Tìm trong bộ sưu tập" placeholder="Tìm ${c.label.toLowerCase()}…" value="${esc(this.query)}"><select data-codex-category aria-label="Phân loại"><option value="">Tất cả loại</option>${categories.map(x=>`<option ${x===this.category?'selected':''}>${esc(x)}</option>`).join('')}</select></div><nav class="codex-filters" aria-label="Trạng thái sưu tập">${[['all','Tất cả'],['open','Đã mở'],['locked','Chưa mở']].filter(([id])=>id==='all'||known).map(([id,label])=>`<button data-codex-filter="${id}" aria-pressed="${this.filter===id}">${label}</button>`).join('')}</nav>${!rows.length?`<p class="codex-empty">${this.data[c.kind]?c.kind==='inventory'?'Túi đồ chưa có vật phẩm được ghi nhận. Số lượng chỉ xuất hiện khi Notion xác nhận.':'Chưa có bản ghi trong mục này.':'Đang đọc bộ sưu tập…'}</p>`:`<div class="codex-grid" data-codex-grid>${this.cards()}</div>`}<button class="codex-more" data-codex-more ${this.filtered().length<=this.limit?'hidden':''}>Xem thêm</button><footer class="codex-source"><span>${this.modes[c.kind]==='live'?'Đang đọc Notion':this.savedAt?'Bản lưu Notion · '+new Date(this.savedAt).toLocaleDateString('vi-VN'):'Đang tải…'}${this.message?' · '+esc(this.message):''}</span><button data-codex-refresh ${this.busy.has(c.kind)?'disabled':''}>Đọc lại</button><a href="https://www.notion.so/${c.db}" target="_blank" rel="noopener noreferrer">Mở Notion ↗</a></footer></section>`;
 }
 bind(host){
  if(!host.querySelector('.spider-codex'))return;
  const results=()=>{const grid=host.querySelector('[data-codex-grid]');if(grid){grid.innerHTML=this.cards();this.bindCards(host);}host.querySelectorAll('[data-codex-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.codexFilter===this.filter)));const more=host.querySelector('[data-codex-more]');if(more)more.hidden=this.filtered().length<=this.limit;};
  host.querySelector('[data-codex-search]')?.addEventListener('input',e=>{this.query=e.target.value;this.limit=48;results();});
  host.querySelector('[data-codex-category]')?.addEventListener('change',e=>{this.category=e.target.value;this.limit=48;results();});
  host.querySelectorAll('[data-codex-filter]').forEach(b=>b.onclick=()=>{this.filter=b.dataset.codexFilter;this.limit=48;results();});
  host.querySelector('[data-codex-more]')?.addEventListener('click',()=>{this.limit+=48;results();});
  host.querySelector('[data-codex-refresh]')?.addEventListener('click',()=>{void this.refresh(this.tab,true);});this.bindCards(host);
 }
 bindCards(host){host.querySelectorAll('[data-codex-item]').forEach(b=>{b.onclick=()=>this.inspect(b.dataset.codexItem);const img=b.querySelector('img');if(img){const row=this.rows().find(r=>r.id===b.dataset.codexItem);let retried=false;img.onerror=()=>{if(!retried&&row?.thumb&&row.image){retried=true;img.src=row.image;return;}img.hidden=true;if(!img.parentElement.querySelector('b'))img.insertAdjacentHTML('afterend','<b aria-hidden="true">✦</b>');};if(img.complete&&!img.naturalWidth)img.onerror();}});}
 inspect(id){
  const row=this.rows().find(r=>r.id===id);if(!row)return;
  if(!this.dialog){this.dialog=document.createElement('dialog');this.dialog.className='codex-detail';document.body.append(this.dialog);}
  const d=this.dialog;d.setAttribute('aria-label',row.name);
  d.innerHTML=`<form method="dialog"><button aria-label="Đóng chi tiết">×</button></form>${row.image?`<img class="codex-detail-art ${row.state==='locked'?'is-locked':''}" src="${esc(row.image)}" alt="" decoding="async" referrerpolicy="no-referrer">`:''}<p class="codex-detail-state">${stateLabel(row)}${row.category?' · '+esc(row.category):''}</p><h2>${esc(row.name)}</h2>${row.district?`<p>${esc(row.district)}</p>`:''}${row.description?`<p>${esc(row.description)}</p>`:''}${row.requirement?`<h3>Điều kiện</h3><p>${esc(row.requirement)}</p>`:''}${row.quantity!==null?`<p>Số lượng: <strong>${row.quantity}</strong></p>`:''}<footer>${row.state==='open'&&['suits','badges'].includes(row.kind)?'<button data-codex-build>Xem trang bị</button>':''}<a href="${esc(row.sourceUrl)}" target="_blank" rel="noopener noreferrer">Mở bản ghi Notion ↗</a></footer>`;
  d.querySelector('[data-codex-build]')?.addEventListener('click',()=>{d.close();const tab=row.kind==='suits'?'SUITS':'BADGES',loadout=this.p.loadout;loadout.inspectIds[tab]=row.id;loadout.query='';loadout.catalog[row.kind]||=[];if(!loadout.catalog[row.kind].some(r=>String(r.id).replaceAll('-','')===row.id.replaceAll('-','')))loadout.catalog[row.kind].push({id:row.id,[row.kind==='suits'?'Suit':'Medal']:row.name,Image:row.image,Unlocked:true,Requirement:row.requirement,sourceUrl:row.sourceUrl});this.p.ui.selectSection('HERO');this.p.ui.panelTab=tab;this.p.ui.renderPanel({resetScroll:true});this.p.ui.updateRoute();});
  if(!d.open)d.showModal();
 }
}
