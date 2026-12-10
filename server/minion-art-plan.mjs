const clean=id=>String(id||'').replaceAll('-','').toLowerCase();
const urls=property=>(property?.files||[]).map(f=>f.external?.url||f.file?.url);
export function planMinionArt(page, source){
 if(!page?.id||clean(page.id)!==clean(source?.pageId))throw Error('Page ID không khớp nguồn đã duyệt.');
 const p=page.properties||{};
 if(p['Enemy Class']?.select?.name!=='Minion')throw Error('Chỉ được cập nhật Minion; không cập nhật boss.');
 const title=(p.Boss?.title||[]).map(t=>t.plain_text||t.text?.content||'').join('');
 if(title!==source.name)throw Error('Tên minion đã đổi; cần kiểm chứng lại nguồn.');
 if(!/^[A-Za-z0-9]+$/.test(source.defId||''))throw Error('DefId không hợp lệ.');
 if(p.Image?.type!=='files'||p['Marvel Snap']?.type!=='files')throw Error('Schema ảnh không đúng; chưa ghi thay đổi.');
 const expected={Image:`https://static.marvelsnap.pro/art/${source.defId}.webp`,'Marvel Snap':`https://static.marvelsnap.pro/cards/${source.defId}.webp`};
 const properties={};
 for(const [key,url] of Object.entries(expected)){
  const existing=urls(p[key]);
  if(existing.length!==1||existing[0]!==url)properties[key]={files:[{name:`${source.defId}.webp`,type:'external',external:{url}}]};
 }
 return {pageId:page.id,name:title,editedAt:page.last_edited_time,properties};
}
