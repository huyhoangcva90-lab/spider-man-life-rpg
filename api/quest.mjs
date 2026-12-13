import {ownerNotionRequest} from '../server/owner-notion-transport.mjs';
import {notionClient} from '../server/v4/notion.mjs';
import {inspectQuest} from '../server/v4/quest.mjs';
import {remoteBattle} from '../server/v4/remote.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Cookie');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({ok:false,error:'Method not allowed'});
 if(req.method==='POST'){let origin;try{origin=new URL(req.headers.origin).host;}catch{}if(origin!==req.headers.host)return res.status(403).json({ok:false,error:'Same-origin action required'});}
 try{
  if(req.method==='GET'&&req.query?.operation)return res.status(200).json(await remoteBattle(req,null,{operation:req.query.operation}));
  if(req.method==='GET'){const call=notionClient((path,options)=>ownerNotionRequest(req,path,options));return res.status(200).json({ok:true,...await inspectQuest(call,req.query?.id)});}
  if(!['claim-quest','progress-quest'].includes(req.body?.action))return res.status(400).json({ok:false,error:'Invalid Quest action'});
  return res.status(202).json(await remoteBattle(req,req.body));
 }catch(error){return res.status(error.status||502).json({ok:false,error:error.message,...(error.accepted===false?{accepted:false}:{})});}
}
