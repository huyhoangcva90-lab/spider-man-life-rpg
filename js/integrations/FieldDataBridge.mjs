export async function relayFieldRequest(event, frame, {fetcher=fetch, origin=location.origin}={}) {
  if (!frame || event.source !== frame.contentWindow || event.origin !== 'https://gambit-d9b.pages.dev' || new URL(frame.src,origin).origin !== event.origin || event.data?.type !== 'spider:field-request') return false;
  const {id,path,method='GET',body}=event.data;
  if(typeof id!=='string'||id.length>100)return false;
  const respond=(status,text,contentType='application/json')=>event.source.postMessage({type:'spider:field-response',id,status,body:text,contentType},event.origin);
  try {
    const url=new URL(path,origin),verb=String(method).toUpperCase();
    const allowed=/^\/api\/(?:notion|notion-session|auth\/check|cloud|finance|finance-v2|routine|habit-check|google(?:\/[a-zA-Z0-9_-]+)*)$/.test(url.pathname);
    if(url.origin!==origin||!allowed||!['GET','POST','PUT','PATCH','DELETE'].includes(verb)||(['notion-session','auth/check'].some(p=>url.pathname==='/api/'+p)&&verb!=='GET')){respond(403,JSON.stringify({ok:false,error:'Request not available'}));return true;}
    if(body!=null&&(typeof body!=='string'||body.length>2000000)){respond(413,JSON.stringify({ok:false,error:'Request too large'}));return true;}
    const authCheck=url.pathname==='/api/auth/check';
    const target=authCheck?'/api/notion-session':url.pathname+url.search;
    const response=await fetcher(target,{method:verb,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...(!['GET'].includes(verb)&&body!=null?{body}:{})});
    if(authCheck){const state=await response.json();respond(response.ok&&state.connected?200:401,JSON.stringify({ok:response.ok&&state.connected===true}));}
    else respond(response.status,await response.text(),response.headers.get('content-type')||'application/json');
  }catch{respond(502,JSON.stringify({ok:false,error:'Connection unavailable'}));}
  return true;
}
