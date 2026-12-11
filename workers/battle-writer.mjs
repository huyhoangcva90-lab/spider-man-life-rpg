import {V4Writer} from '../server/v4/writer.mjs';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {FIELD_BACKEND,fieldRequest} from '../server/field-backend.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export class HeroBattleWriter{
 constructor(ctx,env){this.ctx=ctx;this.writer=new V4Writer(ctx.storage,(path,options={})=>fetch('https://api.notion.com'+path,{...options,redirect:'manual',signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+env.NOTION_API_KEY,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));}
 async fetch(request){try{const url=new URL(request.url);if(request.method==='GET')return json({ok:true,...await this.writer.receipt(url.searchParams.get('operation'))});const result=await this.writer.accept(await request.json());return json({ok:true,...result},202);}catch(error){return json({ok:false,error:error.message,...(error.status===409?{accepted:false}:{})},error.status||502);}}
 async alarm(){await this.writer.run();}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/health'&&request.method==='GET')return json({ok:true,version:'spider-v4.1',ready:!!env.NOTION_API_KEY});
  if(url.pathname!=='/command'||!['GET','POST'].includes(request.method))return json({ok:false,error:'Not found'},404);
  if(!env.NOTION_API_KEY)return json({ok:false,accepted:false,error:'Writer chưa cấu hình kết nối Notion.'},503);
  const session=request.headers.get('Authorization')?.match(/^Gambit ([A-Za-z0-9_.-]{20,4096})$/)?.[1];
  if(!session)return json({ok:false,accepted:false,error:'Nối phiên Gambit trước khi chiến đấu.'},401);
  try{
   const locked=await fieldRequest('/api/auth/check');if(locked.status!==401)throw Error('Upstream auth is not private');
   const check=await fieldRequest('/api/auth/check',{session,origin:FIELD_BACKEND});const auth=await check.json();if(!check.ok||auth.ok!==true)return json({ok:false,error:'Phiên Gambit hết hiệu lực.'},401);
   const length=Number(request.headers.get('content-length'));if(length>8192)return json({ok:false,error:'Request too large'},413);
   let body;if(request.method==='POST'){body=await request.text();if(body.length>8192)return json({ok:false,error:'Request too large'},413);}
   const stub=env.HERO_WRITER.get(env.HERO_WRITER.idFromName(HERO_PAGE_ID));
   return stub.fetch('https://hero/command'+url.search,{method:request.method,headers:{'Content-Type':'application/json'},...(body?{body}:{})});
  }catch{return json({ok:false,error:'Chưa xác nhận được quyền truy cập writer.'},502);}
 }
};
