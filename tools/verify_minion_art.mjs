// Read-only. Verify live Notion image properties against the reviewed manifest.
// The existing local server owns credentials; this script never reads a token.
import fs from 'node:fs';
const base=process.env.SPIDER_BASE_URL || 'http://127.0.0.1:4187';
const {records}=JSON.parse(fs.readFileSync(new URL('../data/minion-art-provenance.json',import.meta.url),'utf8'));
const fileUrls=property=>(property?.files||[]).map(file=>file.external?.url||file.file?.url);
const result=[];
for(const record of records){
 const response=await fetch(base+'/api/notion?path='+encodeURIComponent('/v1/pages/'+record.pageId),{cache:'no-store',signal:AbortSignal.timeout(12000)});
 const body=await response.json();
 const p=body.data?.properties;
 const verified=response.ok&&body.ok&&body.data.id.replaceAll('-','')===record.pageId&&p?.['Enemy Class']?.select?.name==='Minion'&&
   fileUrls(p.Image).includes(`https://static.marvelsnap.pro/art/${record.defId}.webp`)&&
   fileUrls(p['Marvel Snap']).includes(`https://static.marvelsnap.pro/cards/${record.defId}.webp`);
 result.push({name:record.name,verified:!!verified});
}
console.log(JSON.stringify({checked:result.length,passed:result.filter(r=>r.verified).length,result},null,2));
if(result.some(r=>!r.verified))process.exitCode=1;
