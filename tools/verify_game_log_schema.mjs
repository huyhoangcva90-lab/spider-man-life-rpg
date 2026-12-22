// Read-only production verification against the pre-migration private backup.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {notionClient} from '../server/v4/notion.mjs';
import {GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {gameLogKind,LOG_KIND_FORMULA,RESULT_FORMULA,NOTI_FORMULA,EFFECT_PREVIEW_FORMULA} from '../server/game-log-schema.mjs';
import {GAME_LOG_LAYOUT} from '../server/game-log-layout.mjs';
process.loadEnvFile('.env.local');const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const backup=JSON.parse(await fs.readFile('.private-backups/game-log-audit-latest.json','utf8'));
const schema=await call('/v1/databases/'+GAME_LOG_DATABASE_ID),rows=[];let cursor;
do{const p=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});rows.push(...p.results);cursor=p.has_more?p.next_cursor:null;}while(cursor);
const normalize=s=>s.replace(/\s+/g,'');
for(const [name,p]of Object.entries(backup.schema.properties)){
 const strip=({description,...rest})=>rest;
 if(!['Noti','Result','Effect Snapshot · Preview'].includes(name))assert.deepEqual(strip(schema.properties[name]),strip(p),'Original schema definition preserved: '+name);
}
for(const [field,expected]of Object.entries({'Log Kind':LOG_KIND_FORMULA,Result:RESULT_FORMULA,Noti:NOTI_FORMULA,'Effect Snapshot · Preview':EFFECT_PREVIEW_FORMULA}))assert.equal(normalize(schema.properties[field].formula.expression),normalize(expected),field+' formula matches');
const names=GAME_LOG_LAYOUT.main.flatMap(x=>x.pinnedProperties||x.sections?.flatMap(s=>s.properties.map(p=>p.property))||[]);names.push('Event');
assert.deepEqual([...new Set(names)].sort(),Object.keys(schema.properties).sort(),'Every property belongs to the page layout');
const text=p=>p?.rich_text?.map(x=>x.plain_text||x.text?.content||'').join('')||'',counts={};
for(const original of backup.rows){const row=rows.find(r=>r.id===original.id);assert.ok(row,'Historical receipt retained');
 for(const [name,p]of Object.entries(original.properties))if(p.type!=='formula')assert.deepEqual(row.properties[name],p,'Preserved ledger field '+name);
 let payload={};try{payload=JSON.parse(text(row.properties['V4 Payload'])||'{}')}catch{}
 const kind=gameLogKind({mode:row.properties['V4 Mode']?.select?.name,key:text(row.properties['Source Event Key']),payload,type:row.properties.Type?.select?.name});
 assert.equal(row.properties['Log Kind'].formula.string,kind,'Live classification agrees with snapshot');
 assert.equal(row.properties['Recorded At'].created_time,row.created_time);
 assert.ok(!row.properties.Result.formula.string.includes('You Have Competed Quest'));
 counts[kind]=(counts[kind]||0)+1;
}
const report={passed:true,at:new Date().toISOString(),originalReceipts:backup.rows.length,verifiedPreserved:backup.rows.length,propertyCount:Object.keys(schema.properties).length,counts};
await fs.writeFile('output/game-log-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
