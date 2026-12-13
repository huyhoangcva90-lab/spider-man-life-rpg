// Explicit owner-run migration: additive fields; replace only known placeholder formulas.
import fs from 'node:fs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
if(fs.existsSync('.env.local'))process.loadEnvFile('.env.local');
const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
if(!token)throw Error('Missing owner Notion credentials');
async function call(path,method='GET',body){const r=await fetch('https://api.notion.com/v1/'+path,{method,headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const p=await r.json();if(!r.ok)throw Error('Notion '+r.status+': '+p.message);return p;}
const db=await call('databases/'+DB.quests),properties={};
const fields={'Target Amount':{number:{format:'number'}},'Current Amount':{number:{format:'number'}},'Progress Unit':{select:{options:['pages','reps','km','minutes','times','sessions'].map(name=>({name}))}},Difficulty:{select:{options:['Easy','Medium','Hard'].map(name=>({name}))}},'Repeat Frequency':{number:{format:'number'}},'Repeat Unit':{select:{options:['Day','Week','Month','Year'].map(name=>({name}))}},'Completed At':{date:{}}};
for(const [name,schema]of Object.entries(fields)){if(!db.properties[name])properties[name]=schema;else if(db.properties[name].type!==Object.keys(schema)[0])throw Error('Unexpected property type '+name);}
const formulas={Done:'if(prop("Status") == "Complete", "Done", "Not Done")','Reward State':'lets(receipts, prop("Game Logs").filter(current.prop("V4 Mode") == "Live" and replaceAll(current.prop("Source Event Key"), "-", "") == "quest:" + replaceAll(id(), "-", "") + ":claim"), if(receipts.some(current.prop("Resolution Status") == "Applied"), "Claimed", if(receipts.some(current.prop("Resolution Status") == "Processing" or current.prop("Resolution Status") == "Error"), "Pending", "Unclaimed")))'};
for(const [name,expression]of Object.entries(formulas)){const old=db.properties[name]?.formula?.expression;if(['"Not Done"','"Not configured"',expression].includes(old)||!db.properties[name])properties[name]={formula:{expression}};else console.log('Preserved custom formula:',name);}
if(Object.keys(properties).length)await call('databases/'+DB.quests,'PATCH',{properties});
const after=await call('databases/'+DB.quests);for(const name of Object.keys(properties))if(!after.properties[name])throw Error('Missing readback '+name);
console.log(JSON.stringify({verified:true,fields:Object.keys(properties)}));
// Only copy explicit numeric source targets; never parse illustration/demo numbers.
const rows=await call('databases/'+DB.quests+'/query','POST',{page_size:100});
if(rows.has_more)throw Error('Backfill needs pagination; no Quest targets were changed');
let copied=0;
for(const q of rows.results){
 if(q.archived||q.in_trash)continue;
 const p=q.properties,patch={},focus=p['Focus Target']?.number;
 if(p['Target Amount']?.number==null&&Number.isFinite(focus)&&focus>0){patch['Target Amount']={number:focus};patch['Progress Unit']={select:{name:'minutes'}};}
 if(p.Type?.select?.name==='Daily'&&p['Repeat Frequency']?.number==null&&!p['Repeat Unit']?.select){patch['Repeat Frequency']={number:1};patch['Repeat Unit']={select:{name:'Day'}};}
 if(Object.keys(patch).length){await new Promise(r=>setTimeout(r,350));await call('pages/'+q.id,'PATCH',{properties:patch});const confirmed=await call('pages/'+q.id);if(patch['Target Amount']&&confirmed.properties['Target Amount'].number!==focus)throw Error('Target readback failed');copied++;}
}
console.log(JSON.stringify({copiedExplicitSourceTargets:copied}));
