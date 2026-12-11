import config from '../../data/battle-writer.json' with {type:'json'};
import {fieldSession} from '../field-backend.mjs';
export async function remoteBattle(req,input,{operation,fetcher=fetch}={}){
 const endpoint=process.env.BATTLE_WRITER_URL||config.endpoint;
 if(!endpoint)throw Object.assign(Error('Writer V4 chưa được triển khai. Chưa trừ HP hoặc tài nguyên.'),{status:503,accepted:false});
 const url=new URL(endpoint);if(url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev'))throw Error('Invalid battle writer endpoint');
 const session=fieldSession(req);if(!session)throw Object.assign(Error('Nối phiên Gambit để dùng writer V4.'),{status:401,accepted:false});
 const response=await fetcher(url.origin+'/command'+(operation?'?operation='+encodeURIComponent(operation):''),{method:operation?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(25000),headers:{Authorization:'Gambit '+session,'Content-Type':'application/json'},...(!operation?{body:JSON.stringify(input)}:{})});
 const data=await response.json();if(!response.ok||!data.ok)throw Object.assign(Error(data.error||'Writer chưa xác nhận.'),{status:response.status,accepted:data.accepted});return data;
}
