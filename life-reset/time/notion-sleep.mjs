import {notionReadRequest} from '../../js/integrations/notion/NotionReadRequest.mjs';
import {DAILY_DATABASE_ID} from '../../js/integrations/notion/NotionHabitHistory.mjs';
const zone='Asia/Ho_Chi_Minh';
const dayOf=value=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export function previousSleepDay(day){const d=new Date(day+'T12:00:00+07:00');return dayOf(+d-86400000);}
export function dailySleep(pages,day){
 const candidates=[];
 for(const page of pages){
  if(page.archived||page.in_trash)continue;
  const p=page.properties||{},start=p['start (raw)']?.date?.start,end=p['end (raw)']?.date?.start;
  // A checkbox, date without time or display formula cannot establish sleep hours.
  if(!start?.includes('T')||!end?.includes('T'))continue;
  const a=Date.parse(start),b=Date.parse(end);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b-a>20*3600000||dayOf(b)!==day)continue;
  candidates.push({a,b,id:page.id,sourceUrl:'https://www.notion.so/'+String(page.id).replaceAll('-','')});
 }
 candidates.sort((a,b)=>b.b-a.b);
 const interval=candidates[0];
 const entry=pages.find(p=>!p.archived&&!p.in_trash&&p.properties?.Date?.date?.start?.slice(0,10)===day);
 // Preserve the exact clocks already displayed by Daily when raw dates conflict.
 // This is labelled as display data, never a verified 33h measurement or a source edit.
 if(!interval&&entry){
  const p=entry.properties,start=p.start?.formula?.string,end=p.end?.formula?.string;
  if(/^([01]\d|2[0-3]):[0-5]\d$/.test(start||'')&&/^([01]\d|2[0-3]):[0-5]\d$/.test(end||'')&&start!==end){
   const b=Date.parse(day+'T'+end+':00+07:00');let a=Date.parse(day+'T'+start+':00+07:00');if(a>=b)a-=86400000;
   if(b-a<=20*3600000)return {state:'recorded',day,a,b,id:entry.id,displayOnly:true,sourceUrl:'https://www.notion.so/'+String(entry.id).replaceAll('-','')};
  }
 }
 return interval?{state:'recorded',day,...interval}:{state:'missing',day,sourceUrl:entry?'https://www.notion.so/'+String(entry.id).replaceAll('-',''):'https://www.notion.so/'+DAILY_DATABASE_ID};
}
export async function readDailySleep(day,fetcher=fetch){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||dayOf(day+'T12:00:00+07:00')!==day)throw Error('Ngày ngủ không hợp lệ');
 const pages=[],seen=new Set();let cursor;
 do{
  const response=await notionReadRequest('/api/notion?path='+encodeURIComponent('/v1/databases/'+DAILY_DATABASE_ID+'/query'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page_size:100,filter:{and:[{property:'Date',date:{on_or_after:previousSleepDay(day)}},{property:'Date',date:{on_or_before:day}}]},...(cursor?{start_cursor:cursor}:{})})},fetcher);
  if(!response.ok)throw Error('Chưa đọc được giờ ngủ từ Daily');
  const payload=await response.json(),data=payload.data;
  if(!payload.ok||!Array.isArray(data?.results))throw Error('Daily chưa trả về giờ ngủ');
  pages.push(...data.results);cursor=data.has_more?data.next_cursor:null;
  if(data.has_more&&(!cursor||seen.has(cursor)))throw Error('Daily phân trang không hợp lệ');
  if(cursor)seen.add(cursor);
 }while(cursor);
 return dailySleep(pages,day);
}
