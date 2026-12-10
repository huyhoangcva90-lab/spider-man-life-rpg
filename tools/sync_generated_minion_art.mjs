// Dry run by default. Apply only the exact reviewed eleven Minion records.
import fs from 'node:fs/promises';
const {records}=JSON.parse(await fs.readFile('data/generated-minion-art.json','utf8'));
const apply=process.argv.includes('--apply');
const revision='676dae03b593cd07c9ece80b86fe405cb6d3d7d8';
const root=`https://rawcdn.githack.com/huyhoangcva90-lab/spider-man-life-rpg/${revision}`;
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187';
const request=async(path,options={})=>{const res=await fetch(base+'/api/notion?path='+encodeURIComponent(path),{...options,headers:{Origin:new URL(base).origin,'Content-Type':'application/json'},signal:AbortSignal.timeout(20000)});const body=await res.json();if(!res.ok||!body.ok)throw Error('Notion request failed: '+res.status);return body.data;};
const file=url=>({files:[{name:url.split('/').pop(),type:'external',external:{url}}]});
const text=p=>(p?.rich_text||p?.title||[]).map(t=>t.plain_text||t.text?.content||'').join('');
const urls=p=>(p?.files||[]).map(f=>f.external?.url||f.file?.url);
const download=async url=>{let failure;for(let attempt=0;attempt<3;attempt++){try{const res=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('HTTP '+res.status);return Buffer.from(await res.arrayBuffer());}catch(error){failure=error;await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));}}throw failure;};
const results=[];
for(const r of records){
 const path='/v1/pages/'+r.pageId,page=await request(path),p=page.properties;
 if(p['Enemy Class']?.select?.name!=='Minion'||text(p.Boss)!==r.name)throw Error('Minion identity mismatch: '+r.key);
 if(p.Image?.type!=='files'||p['Marvel Snap']?.type!=='files')throw Error('File schema mismatch');
 const properties={};
 for(const [key,url] of [['Image',root+r.sprite],['Marvel Snap',root+r.card]]){
  const existing=urls(p[key]);
  if(existing.length&&JSON.stringify(existing)!==JSON.stringify([url]))throw Error('Existing artwork changed; review before replacing: '+r.key+' / '+key);
  if(!existing.length)properties[key]=file(url);
 }
 if(!(p['Idle Pose']?.files||[]).length)properties['Idle Pose']=file(root+r.sprite);
 const marker='[Spider Life fan art v1]';
 if(!text(p.Notes).includes(marker))properties.Notes={rich_text:[{type:'text',text:{content:text(p.Notes)+'\n\n'+marker+' AI-generated comic concept illustration; not official Marvel Snap artwork or a verified game likeness. Image/card are static fan art. Existing game sprites and gameplay values are preserved.'}}]};
 if(!Object.keys(properties).length){results.push({name:r.name,status:'already-correct'});continue;}
 if(!apply){results.push({name:r.name,status:'would-update',fields:Object.keys(properties)});continue;}
 // Validate public assets before any write; a missing publication must never become a broken Notion URL.
 for(const url of [root+r.sprite,root+r.card]){const b=await download(url);if(url.endsWith('.png')?b.toString('hex',0,8)!=='89504e470d0a1a0a':!b.toString('utf8').startsWith('<svg'))throw Error('Invalid published image: '+r.key);}
 const latest=await request(path);if(latest.last_edited_time!==page.last_edited_time)throw Error('Page changed during review: '+r.key);
 await fs.mkdir('.private-backups/minion-art',{recursive:true});await fs.writeFile(`.private-backups/minion-art/generated-before-${r.pageId}-${Date.now()}.json`,JSON.stringify(latest,null,2));
 await request(path,{method:'PATCH',body:JSON.stringify({properties})});
 const saved=(await request(path)).properties;
 if(urls(saved.Image)[0]!==root+r.sprite||urls(saved['Marvel Snap'])[0]!==root+r.card||!text(saved.Notes).includes(marker))throw Error('Write confirmation failed: '+r.key);
 results.push({name:r.name,status:'updated-and-confirmed',filledIdle:!!properties['Idle Pose']});
}
console.log(JSON.stringify({apply,records:results.length,results},null,2));
