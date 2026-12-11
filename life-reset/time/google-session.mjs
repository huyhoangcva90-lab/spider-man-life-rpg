import {linkGambitSession} from '../../js/integrations/GambitSessionLink.mjs';

// Reuse the Google grant already held by Gambit. A missing Spider bridge cookie
// is not evidence that the owner needs to authorize Google again.
export async function googleStatus({fetcher=fetch,link=linkGambitSession}={}){
 const read=()=>fetcher('/api/google/status',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(25000)});
 let response=await read();
 if([401,403].includes(response.status)&&await link())response=await read();
 if(!response.ok)throw Object.assign(Error([401,403].includes(response.status)?'Chưa nối được phiên Gambit đang có.':'Chưa đọc được Google Calendar.'),{code:[401,403].includes(response.status)?'SESSION_REQUIRED':'GOOGLE_UNAVAILABLE'});
 return response.json();
}
