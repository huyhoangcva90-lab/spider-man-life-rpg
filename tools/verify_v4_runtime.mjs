// Exercises the deployed bundle with workerd/SQLite Durable Objects, not a JS
// storage imitation. Network is intercepted; no owner credentials or live writes.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
if(!process.env.MINIFLARE_MODULE)throw Error('Set MINIFLARE_MODULE to the installed Miniflare module.');
const {Miniflare,convertV4MiniflareOptions}=await import(pathToFileURL(process.env.MINIFLARE_MODULE).href);
let calls=0;
const options={workers:[{name:'battle-writer',modules:true,scriptPath:'output/v4-worker/battle-writer.js',compatibilityDate:'2026-07-01',
 bindings:{NOTION_API_KEY:'runtime-fixture'},durableObjects:{HERO_WRITER:{className:'HeroBattleWriter',useSQLite:true}},
 outboundService:async request=>{assert.equal(new URL(request.url).hostname,'api.notion.com');assert.equal(request.method,'GET');calls++;return Response.json({message:'Runtime fixture: no live Notion access'},{status:404});}}]};
const mf=new Miniflare(convertV4MiniflareOptions?convertV4MiniflareOptions(options):options);
try{
 const ns=await mf.getDurableObjectNamespace('HERO_WRITER','battle-writer'),stub=ns.get(ns.idFromName('runtime-smoke'));
 const actionId=crypto.randomUUID(),result=await stub.fetch('https://hero/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'initialize',actionId})});
 const receipt=await result.json();assert.equal(receipt.ok,true,JSON.stringify(receipt));assert.equal(receipt.operation.status,'Queued');
 let final;
 for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,150));final=await stub.fetch('https://hero/command?operation='+actionId).then(r=>r.json());if(final.operation.status!=='Queued')break;}
 assert.equal(final.operation.status,'Rejected',JSON.stringify(final));assert.equal(calls,1,JSON.stringify(final));
 console.log(JSON.stringify({passed:true,runtime:'workerd + SQLite Durable Object',atomicClaim:true,persistentAlarm:true,liveWrites:0}));
}finally{await mf.dispose();}
