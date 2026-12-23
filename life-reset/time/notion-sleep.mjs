import {notionReadRequest} from '../../js/integrations/notion/NotionReadRequest.mjs';
import {DAILY_DATABASE_ID} from '../../js/integrations/notion/NotionHabitHistory.mjs';
const zone='Asia/Ho_Chi_Minh';
const dayOf=value=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
const dayMs=86400000;
const shiftDay=(day,step)=>dayOf(Date.parse(day+'T12:00:00+07:00')+step*dayMs);
export const previousSleepDay=day=>shiftDay(day,-1);
export function dailySleep(pages,day){
 const intervals=new Map(),entries=new Map();
 const source=page=>({id:page.id,sourceUrl:'https://www.notion.so/'+String(page.id).replaceAll('-','')});
 for(const page of pages){
  if(page.archived||page.in_trash)continue;
  const p=page.properties||{},start=p['start (raw)']?.date?.start,end=p['end (raw)']?.date?.start;
  const entryDay=p.Date?.date?.start?.slice(0,10);
  if(entryDay)entries.set(entryDay,page);
  if(!start?.includes('T')||!end?.includes('T'))continue;
  const a=Date.parse(start),b=Date.parse(end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b-a>20*3600000)continue;
  const wakeDay=dayOf(b);
  if(!intervals.has(wakeDay)||intervals.get(wakeDay).b<b)intervals.set(wakeDay,{a,b,...source(page)});
 }
 // A sleep interval can appear on both calendar days that it intersects.
 for(const wakeDay of [day,shiftDay(day,1)]){
  const entry=entries.get(wakeDay);
  if(!entry||intervals.has(wakeDay))continue;
  const p=entry.properties,start=p.start?.formula?.string,end=p.end?.formula?.string;
  if(/^([01]\d|2[0-3]):[0-5]\d$/.test(start||'')&&/^([01]\d|2[0-3]):[0-5]\d$/.test(end||'')&&start!==end){
   const b=Date.parse(wakeDay+'T'+end+':00+07:00');let a=Date.parse(wakeDay+'T'+start+':00+07:00');if(a>=b)a-=dayMs;
   if(b-a<=20*3600000)intervals.set(wakeDay,{a,b,...source(entry),displayOnly:true});
  }
 }
 const midnight=Date.parse(day+'T00:00:00+07:00');
 const segments=[...intervals.values()].filter(i=>i.b>midnight&&i.a<midnight+dayMs)
  .sort((a,b)=>a.a-b.a).map(i=>({...i,start:Math.max(i.a,midnight),end:Math.min(i.b,midnight+dayMs)}));
 return segments.length?{state:'recorded',day,...segments[0],segments}:{state:'missing',day,sourceUrl:entries.has(day)?source(entries.get(day)).sourceUrl:'https://www.notion.so/'+DAILY_DATABASE_ID};
}
export async function readDailySleep(day,fetcher=fetch){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||dayOf(day+'T12:00:00+07:00')!==day)throw Error('Ngày ngủ không hợp lệ');
 const pages=[],seen=new Set();let cursor;
 do{
  const response=await notionReadRequest('/api/notion?path='+encodeURIComponent('/v1/databases/'+DAILY_DATABASE_ID+'/query'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page_size:100,filter:{and:[{property:'Date',date:{on_or_after:previousSleepDay(day)}},{property:'Date',date:{on_or_before:shiftDay(day,1)}}]},...(cursor?{start_cursor:cursor}:{})})},fetcher);
  if(!response.ok)throw Error('Chưa đọc được giờ ngủ từ Daily');
  const payload=await response.json(),data=payload.data;
  if(!payload.ok||!Array.isArray(data?.results))throw Error('Daily chưa trả về giờ ngủ');
  pages.push(...data.results);cursor=data.has_more?data.next_cursor:null;
  if(data.has_more&&(!cursor||seen.has(cursor)))throw Error('Daily phân trang không hợp lệ');
  if(cursor)seen.add(cursor);
 }while(cursor);
 return dailySleep(pages,day);
}
