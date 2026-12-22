// Read-only backup and concrete renewal plan; creation is through the Notion connector.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {notionClient} from '../server/v4/notion.mjs';
import {HABIT_PLANNER_DATABASE_ID as PLANNER,DAILY_DATABASE_ID} from '../js/integrations/notion/NotionHabitHistory.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
process.loadEnvFile('.env.local');const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
async function query(db){let cursor,rows=[];do{const p=await call('/v1/databases/'+db+'/query','POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});rows.push(...p.results);cursor=p.has_more?p.next_cursor:null;}while(cursor);return rows;}
const schema=await call('/v1/databases/'+PLANNER),planners=await query(PLANNER),habits=await query(DB.habits),hero=await call('/v1/pages/'+HERO_PAGE_ID),quests=await query(DB.quests),daily=await query(DAILY_DATABASE_ID);
const backup={at:new Date().toISOString(),today,schema,planners,habits,hero,quests,daily};
await fs.mkdir('.private-backups',{recursive:true});const file='.private-backups/planner-renewal-'+today+'.json';
try{await fs.writeFile(file,JSON.stringify(backup,null,2),{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
const name=p=>p.properties.Name?.title?.map(t=>t.plain_text||t.text?.content||'').join('')||'';
const aliases={English:'Tiếng Anh',Straight:'Straight & Gym',Gym:'Straight & Gym'};
const ids=x=>x?.relation?.map(r=>r.id)||[];
const plan=[];
for(const old of planners.filter(p=>!p.properties.Archied?.checkbox&&p.properties['End Date']?.date?.start<today)){
 const p=old.properties,start=p['Start Date']?.date?.start,end=p['End Date']?.date?.start;
 assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(start)&&/^\d{4}-\d{2}-\d{2}$/.test(end),'Date-only source range required');
 const duration=(Date.parse(end)-Date.parse(start))/86400000;assert.ok(Number.isSafeInteger(duration)&&duration>0);
 const newEnd=new Date(Date.parse(today)+duration*86400000).toISOString().slice(0,10);
 const explicit=ids(p.Habits),matches=habits.filter(h=>name(h)===(aliases[name(old)]||name(old)));
 const linked=explicit.length?explicit:matches.length===1?[matches[0].id]:[];
 const frequency=p.Frequency?.number,unit=p.Unit?.select?.name;assert.ok(Number.isFinite(frequency)&&frequency>=0&&['Week','Month','Quarter'].includes(unit));
 const title=name(old)+' · '+today,marker=`[SPIDER_PLANNER_PERIOD_V1:${today}:${old.id.replaceAll('-','')}]`;
 const properties={Name:title,Frequency:frequency,Unit:unit,'date:Start Date:start':today,'date:End Date:start':newEnd,Archied:'__NO__',...(linked.length?{Habits:JSON.stringify(linked.map(id=>'https://www.notion.so/'+id.replaceAll('-','')))}:{}),...(ids(p.Goal).length?{Goal:JSON.stringify(ids(p.Goal).map(id=>'https://www.notion.so/'+id.replaceAll('-','')))}:{})};
 plan.push({sourceId:old.id,sourceName:name(old),duration,frequency,unit,habitIds:linked,existing:planners.filter(q=>name(q)===title&&q.properties['Start Date']?.date?.start===today).map(q=>q.id),page:{properties,content:marker+'\n\nKỳ mới bắt đầu từ hôm nay, giữ nguyên tần suất và độ dài kỳ gốc ('+duration+' ngày). Kỳ cũ và lịch sử hoàn thành được giữ nguyên.\n\nNguồn: <mention url="https://www.notion.so/'+old.id.replaceAll('-','')+'"/>\n\nKhông sao chép Habit Notification hoặc Year challenge của kỳ cũ sang kỳ mới.'+(!linked.length?'\n\nChưa có Habit khớp rõ ràng; chưa đủ điều kiện sinh Quest.':'')}});
}
await fs.mkdir('output',{recursive:true});await fs.writeFile('output/planner-renewal-plan.json',JSON.stringify({today,plan},null,2));
console.log(JSON.stringify({today,plans:plan.map(({page,...p})=>({...p,end:page.properties['date:End Date:start']}))},null,2));
