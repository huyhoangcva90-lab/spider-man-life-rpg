// Read-only by default. --configure repairs schema/formulas, never HP or balances.
import fs from 'node:fs/promises';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {notionClient,setupSchema,loadState} from '../server/v4/notion.mjs';
import {resolveTurn} from '../server/v4/combat.mjs';
process.loadEnvFile('.env.local');
const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
const request=(path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}});
const call=notionClient(request);
const before=await call('/v1/pages/'+HERO_PAGE_ID);
if(process.argv.includes('--configure')){
 const backup={hero:before,profileSchema:await call('/v1/databases/'+before.parent.database_id),skillSchema:await call('/v1/databases/'+DB.combatSkills)};
 await fs.mkdir('.private-backups',{recursive:true});await fs.writeFile('.private-backups/v4-before-configure-'+Date.now()+'.json',JSON.stringify(backup));
 await setupSchema(call);
}
const hero=await call('/v1/pages/'+HERO_PAGE_ID),state=await loadState(call,hero,{fresh:true}),results=[];
for(const skill of state.skills){
 const qa=structuredClone(state);qa.status='Ongoing';qa.hero.bp=100; // QA fixture only; never written.
 try{const r=resolveTurn(qa,{battleId:qa.battleId,turn:qa.turn,skillId:skill.id,targetId:skill.target==='Self'?qa.hero.id:qa.enemies[0].id},{rng:()=>.5});results.push({skill:skill.name,ok:true,hits:r.result.hits,counters:r.result.counters,heroHP:r.state.hero.hp,bp:r.state.hero.bp});}
 catch(error){results.push({skill:skill.name,ok:false,error:error.message});}
}
const after=await call('/v1/pages/'+HERO_PAGE_ID);
for(const key of ['HP','Energy','Battle Point','Focus','Barrier','Combat Turn','V4 Engine Enabled'])if(JSON.stringify(before.properties[key])!==JSON.stringify(after.properties[key]))throw Error('Live field changed during QA: '+key);
console.log(JSON.stringify({mode:'QA — no HP/resource writes',ready:results.every(r=>r.ok),results},null,2));
if(results.some(r=>!r.ok))process.exitCode=1;
