import {COLLECTIONS,collectionItem} from './collection-model.mjs';
import {queryAllNotionPages} from '../integrations/notion/NotionGameData.js';
import {HERO_PAGE_ID,cleanId,propertyValue} from '../integrations/notion/NotionGameAuthority.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stateLabel=row=>row.equipped?'Đang trang bị':row.state==='open'?({collectibles:'Đã thu thập',skillTree:'Đã học'})[row.kind]||'Đã mở':row.state==='locked'?'Chưa mở':row.kind==='spiderVerse'?'Hồ sơ':'Chưa xác nhận';
const canChangeLoadout=status=>['Ready','Victory','Defeat'].includes(status);
const priceMarkup=row=>{
 const costs=Object.entries(row.quote?.costs||{}).filter(([,amount])=>Number.isFinite(amount)&&amount>0);
 return costs.length?'<span class="codex-price" aria-label="Giá niêm yết">'+costs.map(([currency,amount])=>esc(amount+' '+currency)).join(' · ')+'</span>':'';
};
const notionAction=(id,label)=>`<a href="https://www.notion.so/${encodeURIComponent(cleanId(id))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
async function readNotionPage(path){
 const r=await fetch('/api/notion?path='+encodeURIComponent(path),{cache:'no-store',signal:AbortSignal.timeout(15000)});
 const body=await r.json();
 if(!r.ok||!body.ok)throw Error('Chưa đọc được dữ liệu Notion.');
 return body.data;
}
async function readHeroRelation(key,property){
 if(property?.type!=='relation')throw Error('Thiếu dữ liệu '+key+'.');
 const ids=new Set(property.relation.map(row=>cleanId(row.id))),seen=new Set();
 for(let more=property.has_more,cursor=null;more;){
  const path='/v1/pages/'+HERO_PAGE_ID+'/properties/'+encodeURIComponent(property.id);
  const result=await readNotionPage(path+'?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''));
  for(const row of result.results)if(row.relation?.id)ids.add(cleanId(row.relation.id));
  more=result.has_more;cursor=result.next_cursor;
  if(more&&(!cursor||seen.has(cursor)))throw Error('Chưa đọc hết '+key+'.');
  seen.add(cursor);
 }
 return ids;
}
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
   if(c.kind==='spiderVerse')await this.readFormOwnership().catch(()=>{this.formStatus=null;});
   if(['shop','inventory'].includes(c.kind))await this.readMarketState(c.kind).catch(()=>{this.marketStatus=null;});
   if(c.kind==='skillTree')await this.readSkillTree().catch(()=>{this.progression=null;});
  }catch{if(this.modes[c.kind]==='live')this.modes[c.kind]='cached';this.message='Đang xem bản lưu; chưa đọc lại được Notion.';}finally{this.busy.delete(c.kind);if(this.tab===tab)this.redraw();}
 }
 async readFormOwnership(){
  const path='/v1/pages/'+HERO_PAGE_ID;
  const {properties}=await readNotionPage(path);
  const owned=properties?.['Owned Spider Forms'],active=properties?.['Active Spider Form'];
  if(active?.type!=='relation'||active.has_more)throw Error('Thiếu dữ liệu form đang chọn.');
  const ids=await readHeroRelation('form đã sở hữu',owned);
  this.formStatus=propertyValue(properties['Battle Status']);
  this.data.spiderVerse=this.data.spiderVerse.map(row=>({...row,state:ids.has(cleanId(row.id))?'open':'locked',equipped:active.relation.some(form=>cleanId(form.id)===cleanId(row.id))}));
 }
 async readSkillTree(){
  const {properties}=await readNotionPage('/v1/pages/'+HERO_PAGE_ID);
  const value=key=>propertyValue(properties[key]);
  const learned=await readHeroRelation('node đã học',properties['Learned Nodes']);
  const exp=value('Exp')??0;
  const level=Number.isSafeInteger(exp)&&exp>=0?Math.min(130,1+Math.floor((Math.sqrt(1444+8*exp)-38)/4)):(value('Level')??1);
  const checkpoint=value('Last AP Granted Level');
  const totalAp=l=>l-1+2*Math.floor(l/10)+3*Math.floor(l/25);
  const pending=checkpoint!==null&&Number.isSafeInteger(checkpoint)?Math.max(0,totalAp(level)-totalAp(checkpoint)):0;
  const nextExp=level<130?2*(level+1)*(level+1)+34*(level+1)-36:null;
  const expLeft=nextExp!==null&&Number.isSafeInteger(exp)?Math.max(0,nextExp-exp):null;
  this.progression={level,pending,expLeft,
   checkpoint,balance:value('Skill Points')??0,status:value('Battle Status'),learned};
  this.data.skillTree=this.data.skillTree.map(row=>({...row,state:learned.has(cleanId(row.id))?'open':'locked'}));
 }
 treeSummary(){
  const p=this.modes.skillTree==='live'&&this.progression;
  if(!p)return '';
  const sync=p.pending>0||p.level===1&&p.checkpoint===null&&p.balance===0;
  return `<div class="quest-source-banner"><strong>Level ${esc(p.level)} · ${esc(p.balance)} AP</strong>${p.level<130&&p.expLeft!==null?`<small>Còn ${esc(p.expLeft)} XP đến cấp tiếp theo</small>`:''}${p.pending>0?`<small>${esc(p.pending)} AP chờ đối chiếu</small>`:''}${sync?notionAction(HERO_PAGE_ID,'Mở Hero trong Notion'):''}</div>`;
 }
 treeButton(row){
  const p=this.modes.skillTree==='live'&&this.progression;
  if(row.kind!=='skillTree'||row.state!=='locked'||!row.nodeReady||!p||!canChangeLoadout(p.status)||
     !Number.isSafeInteger(row.points)||row.points<0||!Number.isSafeInteger(row.minLevel)||
     p.balance<row.points||p.level<row.minLevel||!row.requires.every(id=>p.learned.has(cleanId(id))))return '';
  return notionAction(row.id,`Học trong Notion · ${row.points} AP`);
 }
 nodeRequirements(row){
  const nodes=this.data.skillTree||[];
  const names=(row.requires||[]).map(id=>nodes.find(node=>cleanId(node.id)===cleanId(id))?.name||'Node chưa tải · '+String(id).slice(0,8));
  return [row.requirement,Number.isFinite(row.points)?`${row.points} AP`:'',
   row.attributeMin>0?`Chỉ số yêu cầu ${row.attributeMin}`:'',names.length?`Học trước ${names.join(', ')}`:'',
   !row.nodeReady&&row.state!=='open'?'Đang chờ cấu hình gameplay':''].filter(Boolean).join(' · ');
 }
 treeRelations(row){
  if(row.kind!=='skillTree')return '';
  const nodes=this.data.skillTree||[];
  const parents=(row.requires||[]).map(id=>({id,node:nodes.find(node=>cleanId(node.id)===cleanId(id))}));
  const children=nodes.filter(node=>(node.requires||[]).some(id=>cleanId(id)===cleanId(row.id))).map(node=>({id:node.id,node}));
  const links=items=>items.map(({id,node})=>node
   ?`<li><button type="button" data-tree-node="${esc(id)}"><strong>${esc(node.name)}</strong><small>${stateLabel(node)}</small></button></li>`
   :`<li><span class="tree-missing">Node chưa tải · ${esc(String(id).slice(0,8))}</span></li>`).join('');
  return `<section class="codex-tree-relations" aria-label="Quan hệ kỹ năng"><div><h3>Học trước</h3>${parents.length?`<ul>${links(parents)}</ul>`:'<p>Node này không có quan hệ tiên quyết trong dữ liệu đã đọc.</p>'}</div><div><h3>Mở đường đến</h3>${children.length?`<ul>${links(children)}</ul>`:'<p>Chưa có node tiếp nối trong dữ liệu đã đọc.</p>'}</div></section>`;
 }
 async readMarketState(kind){
  if(kind==='inventory')this.data.inventory=this.data.inventory.filter(row=>row.status!=='Draft'&&row.ownerIds?.some(id=>cleanId(id)===cleanId(HERO_PAGE_ID)));
  const {properties}=await readNotionPage('/v1/pages/'+HERO_PAGE_ID);
  this.marketStatus=propertyValue(properties['Battle Status']);
  if(kind!=='inventory')return;
  const slots=[1,2].map(i=>propertyValue(properties[`Gadgets Slot ${i}`])??[]);
  this.data.inventory=this.data.inventory.map(row=>{
   const slot=row.gadgetId?slots.findIndex(ids=>ids.some(id=>cleanId(id)===cleanId(row.gadgetId)))+1:0;
   return {...row,slot,equipped:slot>0};
  });
 }
 marketButtons(row){
  if(this.modes[row.kind]!=='live'||!canChangeLoadout(this.marketStatus))return '';
  if(row.kind==='shop'&&row.state==='open'&&row.quote){
   const cost=Object.entries(row.quote.costs).filter(([,n])=>n>0).map(([currency,n])=>n+' '+currency).join(' + ');
   return notionAction(row.id,`Mua trong Notion ×${row.quote.quantity}${cost?` · ${cost}`:''}`);
  }
  if(row.kind!=='inventory'||!row.gadgetId)return '';
  return row.slot||row.status==='Owned'&&row.quantity>0?notionAction(HERO_PAGE_ID,'Đổi Gadget trong Notion'):'';
 }
 formButton(row){
  if(row.kind!=='spiderVerse'||this.modes.spiderVerse!=='live'||!canChangeLoadout(this.formStatus))return '';
  if(row.equipped)return notionAction(HERO_PAGE_ID,'Đổi form trong Notion');
  if(row.state==='open')return notionAction(HERO_PAGE_ID,'Chọn form trong Notion');
  if(row.state==='locked'&&row.formCheck==='✅ Thresholds met'&&Number.isSafeInteger(row.formCost)&&row.formCost>=0)return notionAction(row.id,'Mở form trong Notion · '+row.formCost+' Spider Token');
  return '';
 }
 rows(){return this.data[COLLECTIONS[this.tab].kind]||[];}
 filtered(){const q=this.query.toLocaleLowerCase('vi');return this.rows().filter(r=>(r.name+' '+r.description).toLocaleLowerCase('vi').includes(q)&&(this.filter==='all'||r.state===this.filter)&&(!this.category||r.category===this.category));}
 cards(){return this.filtered().slice(0,this.limit).map(r=>`<button type="button" class="codex-tile ${r.state==='locked'?'is-locked':''}" data-codex-item="${esc(r.id)}" aria-label="${esc(r.name)} · ${stateLabel(r)}"><span class="codex-tile-art">${r.state==='locked'?'<b aria-hidden="true">?</b>':r.image?`<img src="${esc(r.thumb||r.image)}" alt="" width="180" height="180" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:'<b aria-hidden="true">✦</b>'}${r.equipped?'<i aria-label="Đang trang bị">✓</i>':''}${r.quantity!==null?`<small>×${r.quantity}</small>`:''}</span><strong>${esc(r.name)}</strong>${priceMarkup(r)}<small>${stateLabel(r)}</small></button>`).join('')||'<p class="codex-empty">Chưa có mục trong bộ lọc này.</p>';}
 render(tab){
  if(this.tab!==tab){this.tab=tab;this.query='';this.category='';this.filter='all';this.limit=48;}
  void this.loadSnapshot();queueMicrotask(()=>void this.refresh(tab));
  const c=COLLECTIONS[tab],rows=this.rows(),open=rows.filter(r=>r.state==='open').length,known=rows.some(r=>r.state!=='unknown');
  const categories=[...new Set(rows.map(r=>r.category).filter(Boolean))];
  return `<section class="spider-codex" data-codex-kind="${c.kind}" data-codex-source="${this.modes[c.kind]||'snapshot'}" aria-label="${c.label}"><header class="codex-heading"><div><small>BỘ SƯU TẬP</small><h2>${c.label}</h2><p>${known?`${open} / ${rows.length} đã mở`:`${rows.length} hồ sơ`}${c.kind==='spiderVerse'&&!known?' · trạng thái sở hữu chưa được xác nhận':''}</p></div><span class="codex-count">${known?open:rows.length}<small>${known?'/ '+rows.length:'HỒ SƠ'}</small></span></header>${c.kind==="skillTree"?this.treeSummary():""}<div class="codex-toolbar"><input type="search" data-codex-search aria-label="Tìm trong bộ sưu tập" placeholder="Tìm ${c.label.toLowerCase()}…" value="${esc(this.query)}"><select data-codex-category aria-label="Phân loại"><option value="">Tất cả loại</option>${categories.map(x=>`<option ${x===this.category?'selected':''}>${esc(x)}</option>`).join('')}</select></div><nav class="codex-filters" aria-label="Trạng thái sưu tập">${[['all','Tất cả'],['open','Đã mở'],['locked','Chưa mở']].filter(([id])=>id==='all'||known).map(([id,label])=>`<button data-codex-filter="${id}" aria-pressed="${this.filter===id}">${label}</button>`).join('')}</nav>${!rows.length?`<p class="codex-empty">${this.data[c.kind]?c.kind==='inventory'?'Túi đồ chưa có vật phẩm được ghi nhận. Số lượng chỉ xuất hiện khi Notion xác nhận.':'Chưa có bản ghi trong mục này.':'Đang đọc bộ sưu tập…'}</p>`:`<div class="codex-grid" data-codex-grid>${this.cards()}</div>`}<button class="codex-more" data-codex-more ${this.filtered().length<=this.limit?'hidden':''}>Xem thêm</button><footer class="codex-source"><span>${this.modes[c.kind]==='live'?'Đang đọc Notion':this.savedAt?'Bản lưu Notion · '+new Date(this.savedAt).toLocaleDateString('vi-VN'):'Đang tải…'}${this.message?' · '+esc(this.message):''}</span><button data-codex-refresh ${this.busy.has(c.kind)?'disabled':''}>Đọc lại</button><a href="https://www.notion.so/${c.db}" target="_blank" rel="noopener noreferrer">Mở Notion ↗</a></footer></section>`;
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
  const requirements=row.kind==='skillTree'?this.nodeRequirements(row):row.requirement;
  const action=this.formButton(row)||this.marketButtons(row)||this.treeButton(row)||notionAction(row.id,'Mở bản ghi Notion');
  d.innerHTML=`<form method="dialog"><button aria-label="Đóng chi tiết">×</button></form>${row.image?`<img class="codex-detail-art ${row.state==='locked'?'is-locked':''}" src="${esc(row.image)}" alt="" decoding="async" referrerpolicy="no-referrer">`:''}<p class="codex-detail-state">${stateLabel(row)}${row.category?' · '+esc(row.category):''}</p><h2>${esc(row.name)}</h2>${priceMarkup(row)}${row.district?`<p>${esc(row.district)}</p>`:''}${row.description?`<p>${esc(row.description)}</p>`:''}${requirements?`<h3>Điều kiện</h3><p>${esc(requirements)}</p>`:''}${row.quantity!==null?`<p>Số lượng: <strong>${row.quantity}</strong></p>`:''}${['spiderVerse','shop','inventory','skillTree'].includes(row.kind)?`<p role="status" data-form-status>${esc(row.state==='locked'?row.formCheck:'')}</p>`:''}<footer>${action}${row.state==='open'&&['suits','badges'].includes(row.kind)?'<button data-codex-build>Xem trang bị</button>':''}</footer>`;
  d.querySelector('[data-codex-build]')?.addEventListener('click',()=>{d.close();const tab=row.kind==='suits'?'SUITS':'BADGES',loadout=this.p.loadout;loadout.inspectIds[tab]=row.id;loadout.query='';loadout.catalog[row.kind]||=[];if(!loadout.catalog[row.kind].some(r=>String(r.id).replaceAll('-','')===row.id.replaceAll('-','')))loadout.catalog[row.kind].push({id:row.id,[row.kind==='suits'?'Suit':'Medal']:row.name,Image:row.image,Unlocked:true,Requirement:row.requirement,sourceUrl:row.sourceUrl});this.p.ui.selectSection('HERO');this.p.ui.panelTab=tab;this.p.ui.renderPanel({resetScroll:true});this.p.ui.updateRoute();});
  const footer=d.querySelector('footer');
  if(footer&&row.kind==='skillTree'){
   footer.insertAdjacentHTML('beforebegin',this.treeRelations(row));
   d.querySelectorAll('[data-tree-node]').forEach(button=>button.addEventListener('click',()=>{
    this.inspect(button.dataset.treeNode);
    const heading=d.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});d.scrollTop=0;
   }));
  }
  if(!d.open)d.showModal();
 }
}
