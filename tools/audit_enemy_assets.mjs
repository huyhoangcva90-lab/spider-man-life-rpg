import fs from 'node:fs';
import path from 'node:path';
import { propertyValue as value } from '../js/integrations/notion/NotionGameAuthority.mjs';
const rows=JSON.parse(fs.readFileSync('output/enemy-live-audit.json','utf8'));
const key=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const bosses=JSON.parse(fs.readFileSync('data/bosses.json','utf8').replace(/^\uFEFF/,''));
const files=['assets/sprites/minions','assets/notion-actors'].flatMap(dir=>fs.readdirSync(dir).filter(f=>/\.(png|webp|svg)$/i.test(f)).map(f=>({key:key(path.parse(f).name),url:dir+'/'+f})));
const records=rows.map(page=>{
 const p=page.properties,name=value(p.Boss),code=value(p['Battle ID'])||null;
 const definition=bosses.find(b=>key(b.name)===key(name));
 const candidates=[code,name,definition?.defid,definition?.slug].filter(Boolean).map(key);
 const exact=files.filter(f=>candidates.includes(f.key));
 // Never select a similar enemy, faction, or portrait for another character.
 const asset=exact.find(f=>!f.url.includes('-idle.'))||exact[0];
 const notionImage=value(p.Image)||value(p['Marvel Snap'])||null;
 const publicImage=notionImage&&!new URL(notionImage).search?notionImage:null;
 return {pageId:page.id.replaceAll('-',''),battleId:code,name,role:value(p['Enemy Role']),sprite:asset?'/'+asset.url:null,notionImage:publicImage,hasIdlePose:!!value(p['Idle Pose']),status:asset?'local-sprite':notionImage?'portrait-only':'missing-art'};
});
fs.writeFileSync('data/enemy-assets.json',JSON.stringify({generatedAt:new Date().toISOString(),records},null,2)+'\n');
const counts=Object.fromEntries(['local-sprite','portrait-only','missing-art'].map(s=>[s,records.filter(r=>r.status===s).length]));
fs.writeFileSync('docs/ENEMY_ASSET_AUDIT.md',`# Boss/minion asset audit\n\nRead from live Notion; no gameplay values were changed.\n\n${records.length} records. Battle ID populated: ${records.filter(r=>r.battleId).length}. Local sprite: ${counts['local-sprite']}; portrait only: ${counts['portrait-only']}; missing art: ${counts['missing-art']}.\n\nImage/portrait does not prove an animated combat rig exists. Empty Battle ID uses Notion page ID; no guessed codes. Exact names/known catalog aliases only.\n\n| Notion ID | Battle ID | Enemy | Asset status | Local sprite |\n|---|---|---|---|---|\n`+records.map(r=>`| ${r.pageId} | ${r.battleId||'—'} | ${r.name.replaceAll('|','/')} | ${r.status} | ${r.sprite||'—'} |`).join('\n')+'\n');
console.log({total:records.length,...counts});
