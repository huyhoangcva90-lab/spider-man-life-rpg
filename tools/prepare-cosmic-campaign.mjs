// Build an explicit web adaptation from actor references in the installed source scenes.
import fs from 'node:fs/promises';import path from 'node:path';import {inflateRawSync} from 'node:zlib';
const root=process.env.COSMIC_GAME_ROOT;if(!root)throw Error('Set COSMIC_GAME_ROOT');
const maps=JSON.parse(await fs.readFile('data/cosmic-source-maps.json','utf8')).records;
const registry=JSON.parse(await fs.readFile('data/enemy-assets.json','utf8')).records;
const existing=JSON.parse(await fs.readFile('output/current-missions-private.json','utf8'));
const normalize=s=>s.toLowerCase().replace(/\s*[—–].*$/,'').replace(/\(Cosmic Invasion\)/gi,'').replace(/[^a-z0-9]/g,'');
const aliases={VenomBoss:'3cbd787636c681fb8da9ed452876d580'};
const records=[];
for(const map of maps){
 const folder=path.join(root,'Content/Level/Scene2d',map.level),files=(await fs.readdir(folder)).filter(n=>n.endsWith('.zpbn')&&!/Art\.zpbn$/i.test(n)).sort(),sourceActors=[];
 for(const file of files){const text=inflateRawSync(await fs.readFile(path.join(folder,file)),{maxOutputLength:64*1024*1024}).toString('latin1');
  for(const match of text.matchAll(/(Enemies|Bosses)[\\/]([A-Za-z0-9]+)[\\/]/g)){const [,kind,code]=match;if(sourceActors.some(r=>r.code===code&&r.kind===kind))continue;
   try{await fs.access(path.join(root,'Content/Animations',kind,code,code+'.zpbn'));sourceActors.push({code,kind});}catch{/* Audio categories are not character identities. */}
  }
 }
 const matched=[],unmapped=[];for(const source of sourceActors){if(/^Galactus/.test(source.code)){unmapped.push({...source,reason:'Friendly or background actor; not a combat enemy'});continue;}let candidates=registry.filter(r=>r.actorCode===source.code);if(!candidates.length&&aliases[source.code])candidates=registry.filter(r=>r.pageId===aliases[source.code]);if(!candidates.length)candidates=registry.filter(r=>normalize(r.name)===normalize(source.code));if(candidates.length===1)matched.push({...source,id:candidates[0].pageId,name:candidates[0].name});else unmapped.push({...source,reason:'No unique verified Notion mapping'});}
 const regular=matched.filter(r=>r.kind==='Enemies'),bosses=matched.filter(r=>r.kind==='Bosses');if(!regular.length&&!bosses.length)throw Error('No verified source enemies for '+map.key);
 const waves=[];if(regular.length)waves.push(regular.slice(0,2));if(regular.length>2)waves.push(regular.slice(2,4));for(const boss of bosses)if(waves.length<6)waves.push([boss]);
 const marker='[SPIDER_COSMIC_CAMPAIGN_V1:'+map.level+']',prior=existing.filter(r=>(r.properties.Notes?.rich_text||[]).some(t=>(t.plain_text||t.text?.content||'').includes(marker)));
 if(prior.length>1)throw Error('Duplicate campaign definition '+map.level);
 records.push({mapId:map.mapId,mapKey:map.key,level:map.level,title:'[COSMIC] '+map.name,marker,missionId:prior[0]?.id||null,sourceRoster:matched,waves:waves.map((rows,i)=>({number:i+1,enemyIds:rows.map(r=>r.id),actorCodes:rows.map(r=>r.code)})),unmapped,sourceFiles:files.map(n=>'Content/Level/Scene2d/'+map.level+'/'+n),notes:marker+'\nMission chuyển thể cho Spider từ roster actor có thật trong Scene2d gốc. Các wave gom theo loại quái (tối đa 2 loại/wave, boss riêng); không phải số lượng/thứ tự spawn nguyên bản. HP, kỹ năng và chi phí dùng các template Notion hiện có. Không tự nhận thưởng hoặc đổi trận Hero. Những actor chưa ánh xạ chắc chắn được bỏ qua: '+(unmapped.map(r=>r.code).join(', ')||'không có')+'.',background:map.image});
}
await fs.writeFile('data/cosmic-campaign.json',JSON.stringify({version:1,sourceGame:'MARVEL Cosmic Invasion',adaptation:'Source actor types grouped into at most six web waves; not original spawn order/counts. Rewards remain unconfigured until approved in Notion.',records},null,2)+'\n');console.log(JSON.stringify(records.map(r=>({level:r.level,waves:r.waves.map(w=>w.actorCodes),unmapped:r.unmapped.map(a=>a.code)}))));
