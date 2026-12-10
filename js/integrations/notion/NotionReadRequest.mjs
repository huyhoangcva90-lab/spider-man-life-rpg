// Read queries only: never replay writes after an uncertain response.
export async function notionReadRequest(url,options={},fetcher=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms))){
 for(let attempt=0;attempt<3;attempt++){
  const response=await fetcher(url,{...options,signal:options.signal||AbortSignal.timeout(25000)});
  if(![429,502,503].includes(response.status)||attempt===2)return response;
  const retry=Number(response.headers?.get('Retry-After'));
  const milliseconds=response.status===429?(retry>0?retry*1000:1200):500*(attempt+1);
  if(milliseconds>30000)return response;
  await wait(milliseconds);
 }
}
