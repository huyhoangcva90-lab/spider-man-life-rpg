// Safe replacement for old faction/partial-name bulk matching. Dry-run by default.
import fs from 'node:fs/promises';
import { planMinionArt } from '../server/minion-art-plan.mjs';
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187',apply=process.argv.includes('--apply');
const {records}=JSON.parse(await fs.readFile(new URL('../data/minion-art-provenance.json',import.meta.url),'utf8'));
const request=async(path,options={})=>{
 const response=await fetch(base+'/api/notion?path='+encodeURIComponent(path),{...options,headers:{'Content-Type':'application/json',Origin:new URL(base).origin},cache:'no-store',signal:AbortSignal.timeout(15000)});
 const body=await response.json();if(!response.ok||!body.ok)throw Error(body.error||'Chưa đọc được Notion.');return body.data;
};
const results=[];
for(const source of records){
 const path='/v1/pages/'+source.pageId,page=await request(path),plan=planMinionArt(page,source);
 if(!Object.keys(plan.properties).length){results.push({name:plan.name,status:'already-correct'});continue;}
 if(!apply){results.push({name:plan.name,status:'would-update'});continue;}
 for(const property of Object.values(plan.properties)){
  const response=await fetch(property.files[0].external.url,{signal:AbortSignal.timeout(10000)});
  const bytes=Buffer.from(await response.arrayBuffer());
  if(!response.ok||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error(plan.name+': nguồn không phải WebP hợp lệ.');
 }
 const latest=await request(path);
 if(latest.last_edited_time!==plan.editedAt)throw Error(plan.name+': trang vừa thay đổi; dừng để tránh ghi đè.');
 await fs.mkdir('.private-backups/minion-art',{recursive:true});
 await fs.writeFile(`.private-backups/minion-art/${source.pageId}-${Date.now()}.json`,JSON.stringify(latest,null,2));
 await request(path,{method:'PATCH',body:JSON.stringify({properties:plan.properties})});
 const confirmed=planMinionArt(await request(path),source);
 if(Object.keys(confirmed.properties).length)throw Error(plan.name+': chưa xác nhận ảnh sau khi ghi.');
 results.push({name:plan.name,status:'updated-and-confirmed'});
}
console.log(JSON.stringify({apply,reviewedSources:records.length,results},null,2));
