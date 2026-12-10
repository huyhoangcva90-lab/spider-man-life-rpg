import fs from 'node:fs';
import path from 'node:path';
import { propertyValue as value } from '../js/integrations/notion/NotionGameAuthority.mjs';
const rows=JSON.parse(fs.readFileSync('output/enemy-live-audit.json','utf8'));
const key=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const bosses=JSON.parse(fs.readFileSync('data/bosses.json','utf8').replace(/^\uFEFF/,''));
const reviewedSources=JSON.parse(fs.readFileSync('data/minion-art-provenance.json','utf8')).records;
const generatedSources=JSON.parse(fs.readFileSync('data/generated-minion-art.json','utf8')).records;
const files=['assets/sprites/minions','assets/notion-actors'].flatMap(dir=>fs.readdirSync(dir).filter(f=>/\.(png|webp|svg)$/i.test(f)).map(f=>({key:key(path.parse(f).name),url:dir+'/'+f})));
const records=rows.map(page=>{
 const p=page.properties,name=value(p.Boss);
 const definition=bosses.find(b=>key(b.name)===key(name));
 const sourceCode=String(value(p.Notes)||'').match(/mã nội bộ ([a-zA-Z0-9]+)/)?.[1];
 const code=sourceCode||definition?.defid||null;
 const candidates=[code,name,definition?.defid,definition?.slug].filter(Boolean).map(key);
 const exact=files.filter(f=>candidates.includes(f.key));
 // Never select a similar enemy, faction, or portrait for another character.
 const generated=generatedSources.find(r=>r.pageId===page.id.replaceAll('-',''));
 const asset=exact.find(f=>!f.url.includes('-idle.'))||exact[0]||(generated?{url:generated.sprite.slice(1)}:null);
 const reviewed=reviewedSources.find(r=>r.pageId===page.id.replaceAll('-',''));
 const notionImage=reviewed?`https://static.marvelsnap.pro/art/${reviewed.defId}.webp`:value(p.Image)||value(p['Marvel Snap'])||value(p['Idle Pose'])||null;
 const publicImage=notionImage&&!new URL(notionImage).search?notionImage:null;
 return {pageId:page.id.replaceAll('-',''),actorCode:code,actorCodeSource:sourceCode?'Notion Notes':definition?.defid?'local catalog':null,name,role:value(p['Enemy Role']),sprite:asset?'/'+asset.url:null,sourceKind:generated&&asset?.url===generated.sprite.slice(1)?'generated-fanart':'existing-asset',animated:generated&&asset?.url===generated.sprite.slice(1)?false:null,notionImage:publicImage,hasIdlePose:!!value(p['Idle Pose']),status:asset?'local-sprite':notionImage?'portrait-only':'missing-art'};
});
fs.writeFileSync('data/enemy-assets.json',JSON.stringify({generatedAt:new Date().toISOString(),records},null,2)+'\n');
const counts=Object.fromEntries(['local-sprite','portrait-only','missing-art'].map(s=>[s,records.filter(r=>r.status===s).length]));
fs.writeFileSync('docs/ENEMY_ASSET_AUDIT.md',`# Boss/minion asset audit\n\nGenerated from a captured live Notion snapshot and the reviewed Snap source manifest; no gameplay values were changed.\n\n${records.length} records. Actor codes from Notion Notes: ${records.filter(r=>r.actorCodeSource==='Notion Notes').length}; local catalog aliases: ${records.filter(r=>r.actorCodeSource==='local catalog').length}. Local sprite: ${counts['local-sprite']}; portrait only: ${counts['portrait-only']}; missing art: ${counts['missing-art']}.\n\nBattle ID is runtime state, never an artwork identity. Match page ID first, then a source actor code. Local catalog aliases are not fields written into Notion. An image/portrait does not prove an animated combat rig exists.\n\n| Notion ID | Actor code | Code source | Enemy | Asset status | Local sprite |\n|---|---|---|---|---|---|\n`+records.map(r=>`| ${r.pageId} | ${r.actorCode||'—'} | ${r.actorCodeSource||'—'} | ${r.name.replaceAll('|','/')} | ${r.status} | ${r.sprite||'—'} |`).join('\n')+'\n');
console.log({total:records.length,...counts});
