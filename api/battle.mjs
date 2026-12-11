import {ownerNotionRequest} from '../server/owner-notion-transport.mjs';
import {prepareBattleSkills,readBattleReceipt} from '../server/battle-commands.mjs';
import {remoteBattle} from '../server/v4/remote.mjs';
import gameState from './game-state.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({ok:false,error:'Method not allowed'});
 if(req.method==='POST'){let origin;try{origin=new URL(req.headers.origin).host;}catch{}if(origin!==req.headers.host)return res.status(403).json({ok:false,error:'Same-origin action required'});}
 try{const request=(path,options)=>ownerNotionRequest(req,path,options);if(req.method==='GET'){
   if(req.query?.operation)return res.status(200).json(await remoteBattle(req,null,{operation:req.query.operation}));
   if(req.query?.receipt)return res.status(200).json({ok:true,log:await readBattleReceipt(req.query.receipt,request)});
   let code=200;return gameState(req,{setHeader:(key,value)=>res.setHeader(key,value),status(value){code=value;return this;},json(payload){return res.status(code).json({...payload,writerEnabled:payload.data?.profile?.['V4 Engine Enabled']===true});}});
  }const result=req.body?.action==='prepare'?await prepareBattleSkills(request):await remoteBattle(req,req.body);return res.status(200).json({ok:true,...result});}
 catch(error){return res.status(error.status||502).json({ok:false,error:error.message,...(error.accepted===false?{accepted:false}:{})});}
}
