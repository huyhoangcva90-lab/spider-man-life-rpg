// Read-only production definitions, synthetic mission selection; never invokes commitPlan.
import fs from 'node:fs/promises';import {createHash,randomUUID} from 'node:crypto';
import {makePlan} from '../server/v4/notion.mjs';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
const base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4196',campaign=JSON.parse(await fs.readFile('data/cosmic-campaign.json','utf8')).records;
const cache=new Map();let requests=0,missionId,mission,hero;
const read=async(path,method='GET',body)=>{
 if(method!=='GET'&&!(method==='POST'&&path.endsWith('/query')))throw Error('Write blocked');
 if(path.replaceAll('-','').endsWith(missionId))return structuredClone(mission);
 const key=method+path+JSON.stringify(body||null);if(!cache.has(key))cache.set(key,(async()=>{requests++;const response=await fetch(base+'/api/notion?path='+encodeURIComponent(path),{method,headers:{Origin:base,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok||!data.ok)throw Error('Notion HTTP '+response.status);return data.data;})());
 const value=structuredClone(await cache.get(key));if(path.replaceAll('-','').endsWith(HERO_PAGE_ID.replaceAll('-',''))){value.properties['🚨 Missions']={type:'relation',relation:[{id:missionId}]};}return value;
};
const results=[];
for(const record of campaign){
 missionId=createHash('sha256').update(record.marker).digest('hex').slice(0,32);
 const properties={'Status':{type:'select',select:{name:'Available'}}};for(const wave of record.waves)properties['Wave '+wave.number]={type:'relation',relation:wave.enemyIds.map(id=>({id}))};
 let error;const waves=[];for(const wave of record.waves){mission={id:missionId,properties:{...properties,'Wave 1':{type:'relation',relation:wave.enemyIds.map(id=>({id}))}}};for(let number=2;number<=6;number++)delete mission.properties['Wave '+number];
  try{const plan=await makePlan(read,{action:'initialize',actionId:randomUUID()});waves.push({number:wave.number,enemies:plan.after.enemies.length,validHP:plan.after.enemies.every(e=>e.maxHp>0&&e.hp>=0)});}catch(e){error=e.message;waves.push({number:wave.number,error});}
 }
 results.push({level:record.level,waves,ok:!error});
}
await fs.writeFile('output/cosmic-campaign-readonly-qa.json',JSON.stringify({requests,writes:0,results},null,2));console.log(JSON.stringify({missions:results.length,passed:results.filter(r=>r.ok).length,requests,writes:0,failures:results.filter(r=>!r.ok)}));if(results.some(r=>!r.ok))process.exitCode=1;
