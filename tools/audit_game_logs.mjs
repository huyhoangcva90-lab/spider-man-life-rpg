// Read-only schema/dependency audit. Private snapshots never enter Git.
import fs from 'node:fs/promises';
import {notionClient} from '../server/v4/notion.mjs';
import {GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
process.loadEnvFile('.env.local');
const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
if(!token)throw Error('Existing Notion integration is unavailable.');
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const schema=await call('/v1/databases/'+GAME_LOG_DATABASE_ID),rows=[];
let cursor;
do{const p=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});rows.push(...p.results);cursor=p.has_more?p.next_cursor:null;}while(cursor);
const related={};
for(const p of Object.values(schema.properties))if(p.type==='relation'&&p.relation.database_id&&!related[p.relation.database_id]){
 const db=await call('/v1/databases/'+p.relation.database_id);
 related[db.id]={title:db.title?.map(x=>x.plain_text||x.text?.content||'').join(''),properties:db.properties};
}
const snapshot={at:new Date().toISOString(),schema,rows,related};
await fs.mkdir('.private-backups',{recursive:true});
await fs.writeFile('.private-backups/game-log-audit-latest.json',JSON.stringify(snapshot,null,2));
const summary={at:snapshot.at,rows:rows.length,properties:Object.keys(schema.properties).length,relatedDatabases:Object.keys(related).length,databases:Object.entries(related).map(([id,d])=>({id,title:d.title,properties:Object.keys(d.properties).length,logRelations:Object.entries(d.properties).filter(([,p])=>p.type==='relation'&&p.relation.database_id.replaceAll('-','')===GAME_LOG_DATABASE_ID).map(([name])=>name)}))};
await fs.mkdir('output',{recursive:true});await fs.writeFile('output/game-log-audit-summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
