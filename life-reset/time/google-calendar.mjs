import {googleStatus} from './google-session.mjs';
import {googleEvents,mergeEvents} from './spider-calendar-sources.mjs?build=habits-time-4';
export function selectedCalendarIds(config,calendars){
 const available=calendars.map(c=>c.id).filter(Boolean),stored=Array.isArray(config.calendarIds)?config.calendarIds:[],valid=stored.filter(id=>available.includes(id));
 if(config.selectionVersion===2&&stored.length===0)return [];
 return valid.length?valid:available;
}
export function calendarDays(day,month=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Ngày không hợp lệ.');
 const [y,m,d]=day.split('-').map(Number),base=new Date(Date.UTC(y,m-1,d));
 if(base.toISOString().slice(0,10)!==day)throw Error('Ngày không hợp lệ.');
 if(month)return Array.from({length:new Date(Date.UTC(y,m,0)).getUTCDate()},(_,i)=>`${day.slice(0,8)}${String(i+1).padStart(2,'0')}`);
 return [-1,0,1].map(offset=>new Date(+base+offset*86400000).toISOString().slice(0,10));
}
export function googleCreateUrl(start){
 const a=new Date(start),b=new Date(+a+3600000),stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const url=new URL('https://calendar.google.com/calendar/r/eventedit');url.search=new URLSearchParams({action:'TEMPLATE',dates:stamp(a)+'/'+stamp(b),stz:'Asia/Ho_Chi_Minh',etz:'Asia/Ho_Chi_Minh'});return url.href;
}
export async function readGoogleCalendar({day,month=false,config={},fetcher=fetch,statusReader=googleStatus,onProgress}={}){
 const status=await statusReader({fetcher});
 if(!status.connected)return {connected:false,calendars:[],ids:[],events:[],failed:0};
 const get=async url=>{const r=await fetcher(url,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(25000)});if(!r.ok)throw Object.assign(Error('Google Calendar HTTP '+r.status),{status:r.status});return r.json();};
 const calendars=(await get('/api/google/calendars')).items||[],ids=selectedCalendarIds(config,calendars),days=calendarDays(day,month),jobs=[];
 // Existing Gambit endpoint is daily. Fetch every visible day; never label a
 // single day's response as a complete month. At most four requests at once.
 const orderedDays=month?days:[day,...days.filter(date=>date!==day)];
 for(const date of orderedDays)for(let i=0;i<ids.length;i+=20)jobs.push({date,ids:ids.slice(i,i+20)});
 const lists=[];let cursor=0,failed=0,hasPreview=false;
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{
  while(cursor<jobs.length){
   const job=jobs[cursor++];
   try{
    const data=await get('/api/google/events?'+new URLSearchParams({date:job.date,calendarIds:job.ids.join(',')}));
    const rows=data.calendars||[];
    if(rows.some(c=>c.error))failed++;
    lists.push(googleEvents(rows));
    if(!month&&job.date===day&&!hasPreview){
     hasPreview=true;
     onProgress?.({calendars,events:mergeEvents(...lists)});
    }
   }catch{failed++;}
  }
 }));
 return {connected:true,calendars,ids,events:mergeEvents(...lists),failed};
}
