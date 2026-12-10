// Import selected image-generation outputs; private paths never enter the public manifest.
import fs from 'node:fs/promises';
import path from 'node:path';
import {propertyValue} from '../js/integrations/notion/NotionGameAuthority.mjs';
const jobs=JSON.parse(await fs.readFile('.private-backups/generated-minion-jobs-v2.json','utf8'));
const pages=JSON.parse(await fs.readFile('.private-backups/minion-art/before-2026-12-10.json','utf8'));
const ids=['3f5d787636c68161b2abdf41e8d4c825','3f5d787636c68176b480e8a41854193b','3f5d787636c681d191f2f8f8fa4da2e8','3eed787636c68110865fcccaf657c9bc','3eed787636c6812ca589fb24b5689245','3eed787636c68161b22effe1e6ae03a6','3eed787636c681678ec5d535cc80fcd9','3eed787636c6816d95c8fee67537c1ae','3eed787636c681868b8ec4189e975e81','3eed787636c681aa9d8ae9c3cdaf073a','3eed787636c681ae8e61dbe19aa8cc31'];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const records=[];
await fs.mkdir('cards_custom_snap/minions',{recursive:true});
for(const [i,job] of jobs.entries()){
 const page=pages.find(p=>p.id.replaceAll('-','')===ids[i]);if(!page||!job.sourcePath)throw Error('Missing reviewed input: '+job.key);
 const name=propertyValue(page.properties.Boss),sprite=`assets/sprites/minions/generated_${job.key}_v1.png`,card=`cards_custom_snap/minions/generated_${job.key}_v1.svg`;
 const bytes=await fs.readFile(job.sourcePath);if(bytes.toString('hex',0,8)!=='89504e470d0a1a0a')throw Error('Not PNG');
 await fs.copyFile(job.sourcePath,sprite);
 const title=name.replace(' (Cosmic Invasion)','');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="704" viewBox="0 0 512 704"><defs><radialGradient id="g"><stop stop-color="#27566d"/><stop offset="1" stop-color="#091421"/></radialGradient><pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#f5e3b5" opacity=".12"/></pattern></defs><rect x="5" y="5" width="502" height="694" rx="25" fill="#efdbaf"/><rect x="13" y="13" width="486" height="678" rx="18" fill="url(#g)"/><path d="M15 140L498 38M15 285L498 120M15 530L498 260" stroke="#63a6bf" opacity=".18" stroke-width="3"/><rect x="15" y="15" width="482" height="575" fill="url(#dots)"/><image href="data:image/png;base64,${bytes.toString('base64')}" x="22" y="40" width="468" height="534" preserveAspectRatio="xMidYMid meet"/><path d="M14 570L498 553V689H14Z" fill="#a82338"/><path d="M14 578L498 561" stroke="#efdbaf" stroke-width="4"/><text x="256" y="618" fill="#fff0cf" font-family="Arial,sans-serif" font-weight="900" font-size="${title.length>20?23:30}" text-anchor="middle">${escape(title.toUpperCase())}</text><text x="256" y="658" fill="#ffe4c2" font-family="Arial,sans-serif" letter-spacing="3" font-size="12" text-anchor="middle">SPIDER LIFE · FAN ART</text></svg>`;
 await fs.writeFile(card,svg);
 records.push({pageId:ids[i],name,key:job.key,sprite:'/'+sprite,card:'/'+card,sourceKind:'generated-fanart',animated:false,likenessVerified:false,notes:'AI-generated comic concept interpretation. Not an official Marvel Snap card or a verified game sprite. Gameplay values are unchanged.'});
}
await fs.writeFile('data/generated-minion-art.json',JSON.stringify({version:1,createdAt:'2026-12-10',records},null,2)+'\n');
await fs.mkdir('docs/design',{recursive:true});
await fs.writeFile('docs/design/generated-minion-art-prompts.json',JSON.stringify(jobs.map(({key,prompt})=>({key,prompt})),null,2)+'\n');
console.log(JSON.stringify({imported:records.length,pngMB:(await Promise.all(records.map(r=>fs.stat(r.sprite.slice(1))))).reduce((n,s)=>n+s.size,0)/1e6}));
