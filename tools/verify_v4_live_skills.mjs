// Owner-authorized live QA: temporary loadout only; never writes HP or resources.
import fs from 'node:fs/promises';
import {notionClient,fields,RUNTIME} from '../server/v4/notion.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
process.loadEnvFile('.env.local');
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+process.env.NOTION_API_KEY,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const backup='.private-backups/v4-live-original-loadout.json';
const hero=await call('/v1/pages/'+HERO_PAGE_ID),p=fields(hero);
if(process.argv.includes('--equip-a')||process.argv.includes('--equip-b')){
 let saved;try{saved=JSON.parse(await fs.readFile(backup,'utf8'));}catch{}
 if(saved&&!saved.restored&&!process.argv.includes('--equip-b'))throw Error('Existing temporary loadout must be restored first.');
 const slots=Object.fromEntries(Object.entries(hero.properties).filter(([k])=>/^Skill Slot \d+$/.test(k)).map(([k,v])=>[k,{relation:v.relation.map(({id})=>({id}))}]));
 if(!saved||saved.restored){await fs.mkdir('.private-backups',{recursive:true});await fs.writeFile(backup,JSON.stringify({slots,original:{hp:p.HP,bp:p['Battle Point'],energy:p.Energy},createdAt:new Date().toISOString(),restored:false}));}
 const ids=process.argv.includes('--equip-a')?['3efd7876-36c6-8150-96e6-ed0ff991b370','3efd7876-36c6-813e-bf75-fa97f11df5e8','3efd7876-36c6-81fe-acdb-ddf9c236c74d','3efd7876-36c6-81ee-b7a9-db75493f8818']:['407d7876-36c6-812b-88f3-ee50298b2461','407d7876-36c6-8136-a91d-fa48297d0f72','3efd7876-36c6-8166-aac8-ee19079d5abb','407d7876-36c6-8160-94fd-cfd0c6ec459e'];
 await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties:Object.fromEntries(ids.map((id,i)=>['Skill Slot '+(i+1),{relation:[{id}]}]))});
 console.log('Temporary four-slot QA loadout equipped; original slots backed up.');
}else if(process.argv.includes('--restore')){
 const saved=JSON.parse(await fs.readFile(backup,'utf8'));if(!saved.restored){await call('/v1/pages/'+HERO_PAGE_ID,'PATCH',{properties:saved.slots});saved.restored=true;saved.restoredAt=new Date().toISOString();await fs.writeFile(backup,JSON.stringify(saved));}
 console.log('Original loadout restored; HP/EN/BP untouched.');
}else{
 const runtime=JSON.parse(p[RUNTIME]||'null');
 const response=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{filter:{property:'Source Event Key',rich_text:{starts_with:'combat-v4:'}},sorts:[{timestamp:'created_time',direction:'descending'}],page_size:30});
 const logs=response.results.map(page=>{const v=fields(page);let combat;try{combat=JSON.parse(v['Combat Result']);}catch{}return {id:page.id,created:page.created_time,status:v['Resolution Status'],mode:v['V4 Mode'],skill:v['Combat Skill'],hp:v['HP Δ'],bp:v['Battle Point Δ'],energy:v['Energy Δ'],enemyHP:v['Enemy HP Δ'],combat};});
 const result={at:new Date().toISOString(),hero:{hp:p.HP,bp:p['Battle Point'],energy:p.Energy,turn:p['Combat Turn'],status:p['Battle Status']},runtime,logs};
 await fs.mkdir('output/v4-skills',{recursive:true});await fs.writeFile('output/v4-skills/live-results.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify({hero:result.hero,enemies:runtime?.enemies?.map(e=>({name:e.name,hp:e.hp,effects:e.effects})),cooldowns:runtime?.hero.cooldowns,logs:logs.slice(0,3)},null,2));
}
