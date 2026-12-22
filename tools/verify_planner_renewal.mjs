// Read-only: validates historical preservation and Karen's real assignments.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {notionClient} from '../server/v4/notion.mjs';
import {HABIT_PLANNER_DATABASE_ID as PLANNER,DAILY_DATABASE_ID} from '../js/integrations/notion/NotionHabitHistory.mjs';
import {NOTION_GAME_DATABASES as DB,normalizeNotionPage} from '../js/integrations/notion/NotionRecords.mjs';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {questFlowBucket,isQuestSample} from '../life-reset/personal/quest-flow.mjs';
process.loadEnvFile('.env.local');const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const {today,plan}=JSON.parse(await fs.readFile('output/planner-renewal-plan.json','utf8'));
const backup=JSON.parse(await fs.readFile('.private-backups/planner-renewal-'+today+'.json','utf8'));
async function query(db){let cursor,rows=[];do{const p=await call('/v1/databases/'+db+'/query','POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});rows.push(...p.results);cursor=p.has_more?p.next_cursor:null;}while(cursor);return rows;}
const rows=await query(PLANNER),habits=await query(DB.habits),quests=await query(DB.quests),daily=await query(DAILY_DATABASE_ID),hero=await call('/v1/pages/'+HERO_PAGE_ID);
const title=p=>p.properties.Name?.title?.map(t=>t.plain_text||t.text?.content||'').join(''),clean=id=>id.replaceAll('-','');
for(const old of backup.planners){const now=rows.find(p=>p.id===old.id);assert.ok(now,'Historical Planner retained');
 for(const [name,p]of Object.entries(old.properties))if(p.type!=='formula')assert.deepEqual(now.properties[name],p,'Old Planner preserved: '+name);
}
const renewed=[];
for(const item of plan){const matches=rows.filter(p=>title(p)===item.page.properties.Name&&p.properties['Start Date']?.date?.start===today);assert.equal(matches.length,1,'Exactly one new period per source');
 const p=matches[0].properties;assert.equal(p.Frequency.number,item.frequency);assert.equal(p.Unit.select.name,item.unit);assert.equal(p['End Date'].date.start,item.page.properties['date:End Date:start']);assert.deepEqual(p.Habits.relation.map(r=>r.id).sort(),[...item.habitIds].sort());renewed.push(matches[0]);
}
for(const old of backup.habits){const now=habits.find(h=>h.id===old.id);assert.ok(now);for(const field of ['Days','Today','Status','Starts on','Primary Attribute','Core Attribute','Game Enabled'])assert.deepEqual(now.properties[field],old.properties[field],'Habit history/definition preserved: '+field);}
for(const old of backup.daily){const now=daily.find(d=>d.id===old.id);assert.ok(now);for(const [name,p]of Object.entries(old.properties))if(p.type!=='formula'&&p.type!=='rollup')assert.deepEqual(now.properties[name],p,'Daily history preserved: '+name);}
for(const [name,p]of Object.entries(backup.hero.properties))if(p.type==='number'||['V4 Battle State','V4 Battle Instance ID','Combat Turn','Skill Slot 1'].includes(name))assert.deepEqual(hero.properties[name],p,'Hero resources/loadout preserved: '+name);
for(const old of backup.quests){const now=quests.find(q=>q.id===old.id);assert.ok(now);for(const [name,p]of Object.entries(old.properties))if(p.type!=='formula'&&p.type!=='rollup')assert.deepEqual(now.properties[name],p,'Existing Quest/sample preserved: '+name);}
const due=new Set(renewed.filter(p=>p.properties['Due Today'].formula.boolean).flatMap(p=>p.properties.Habits.relation.map(r=>clean(r.id))));
const created=quests.map(p=>normalizeNotionPage(p,'quests')).filter(q=>q.description?.includes('[HERMES_DAILY_V1:'+today+':'));
const assignments=new Map();for(const q of created){assert.equal(q.scheduledDate,today);assert.equal(q.status,'Active');assert.equal(q.type,'Daily');assert.equal(isQuestSample(q),false);assert.equal(questFlowBucket(q,today),'today');assert.equal(q.habitIds.length,1);const owners=quests.find(p=>p.id===q.id).properties.Hero.relation;assert.equal(owners.length,1);assert.equal(clean(owners[0].id),clean(HERO_PAGE_ID));const habit=clean(q.habitIds[0]);assert.ok(due.has(habit),'Assignment has an actual due source');assert.equal(assignments.has(habit),false,'No duplicate assignment per Habit');const sourcePlans=renewed.filter(p=>p.properties.Habits.relation.some(r=>clean(r.id)===habit)&&p.properties['Due Today'].formula.boolean);for(const p of sourcePlans){assert.equal(q.repeatFrequency,p.properties.Frequency.number);assert.equal(q.repeatUnit,p.properties.Unit.select.name);assert.ok(q.description.includes(clean(p.id)),'Exact Planner provenance retained');}assignments.set(habit,q.id);}
if(!process.argv.includes('--periods-only'))assert.deepEqual([...assignments.keys()].sort(),[...due].sort(),'Each due Habit has a real Today assignment');
const report={passed:true,at:new Date().toISOString(),today,oldPeriodsPreserved:backup.planners.length,newPeriods:renewed.length,expectedDueHabits:due.size,createdAssignments:created.length,samplesPreserved:backup.quests.filter(p=>isQuestSample(normalizeNotionPage(p,'quests'))).length,heroAndHistoryUnchanged:true,quests:created.map(q=>({id:q.id,title:q.title,status:q.status,habitIds:q.habitIds,sourceUrl:q.sourceUrl}))};
await fs.writeFile('output/planner-renewal-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
