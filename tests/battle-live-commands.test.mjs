import test from 'node:test';import assert from 'node:assert/strict';
import {prepareBattleSkills,submitBattleCommand,readBattleReceipt,LAB_BINDINGS} from '../server/battle-commands.mjs';
import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
import {liveBattleView,LiveNotionBattle} from '../battle-lab/live-notion.mjs';
import {googleStatus} from '../life-reset/time/google-session.mjs';
const id=n=>n.repeat(32),input={actionId:'12345678-1234-1234-1234-123456789012',skillId:id('a'),targetId:id('b'),battleId:'battle',turn:2};
const rich=text=>({type:'rich_text',rich_text:[{plain_text:text}]}),select=name=>({type:'select',select:{name}}),relation=ids=>({type:'relation',relation:ids.map(id=>({id}))});
function fixture({enabled=true}={}){const writes=[];let receipt=null,turn=2;
 const request=async(path,options={})=>{const method=options.method||'GET',body=options.body?JSON.parse(options.body):null;
  if(method!=='GET'&&!path.endsWith('/query'))writes.push({path,method,body});
  let value;
  if(path==='/v1/pages/'+HERO_PAGE_ID)value={id:HERO_PAGE_ID,properties:{HP:{type:'number',number:70},'Engine Enabled':{type:'checkbox',checkbox:enabled},'Battle Status':select('Ongoing'),'Battle ID':{type:'formula',formula:{string:'battle'}},'Combat Turn':{type:'number',number:turn},'Skill Slot 1':relation([input.skillId]),'👹 Bosses & Minion':relation([input.targetId])}};
  else if(path==='/v1/pages/'+input.skillId)value={id:input.skillId,parent:{database_id:DB.combatSkills},properties:{Skill:{type:'title',title:[{plain_text:'Web Pull'}]},'Skill Type':select('Active'),'Animation Key':rich('native-pull')}};
  else if(path==='/v1/pages/'+input.targetId)value={id:input.targetId,parent:{database_id:DB.enemies},properties:{'Current HP':{type:'number',number:80}}};
  else if(path.endsWith('/query'))value={results:body.filter?.property==='Source Event Key'&&receipt?[receipt]:[],has_more:false};
  else if(path==='/v1/databases/'+GAME_LOG_DATABASE_ID)value={properties:{Name:{type:'title'}}};
  else if(path==='/v1/pages'&&method==='POST'){receipt={id:id('c'),parent:{database_id:GAME_LOG_DATABASE_ID},properties:Object.fromEntries(Object.entries(body.properties).map(([key,value])=>[key,{...value,type:Object.keys(value)[0]}]))};value=receipt;}
  else if(path==='/v1/pages/'+id('c'))value=receipt;
  else throw Error('Unexpected '+path);
  return Response.json(value);
 };return {request,writes,changeTurn:()=>turn++};
}
test('A click submits an auditable Draft, never trusts client damage or directly patches HP',async()=>{
 const f=fixture(),result=await submitBattleCommand({...input,damage:99999},f.request);assert.equal(result.log['Resolution Status'],'Draft');assert.equal(f.writes.length,1);const p=f.writes[0].body.properties;assert.equal(p['Mode'].select.name,'Live');assert.equal(p['Combat Skill'].relation[0].id,input.skillId);assert.equal(p['👹 Bosses & Minion'].relation[0].id,input.targetId);assert.doesNotMatch(p['Payload'].rich_text[0].text.content,/damage|99999/);assert.ok(!('HP' in p));
});
test('Replaying the same request returns its receipt after turn advancement without another write',async()=>{
 const f=fixture();await submitBattleCommand(input,f.request);f.changeTurn();const result=await submitBattleCommand(input,f.request);assert.equal(result.replayed,true);assert.equal(f.writes.length,1);
});
test('Disabled writer and stale turns reject before any mutation',async()=>{
 const disabled=fixture({enabled:false});await assert.rejects(submitBattleCommand(input,disabled.request),/đang tắt/);assert.deepEqual(disabled.writes,[]);const stale=fixture();stale.changeTurn();await assert.rejects(submitBattleCommand(input,stale.request),/lượt đã đổi/);assert.deepEqual(stale.writes,[]);
});
test('Missing native definitions are created once without copying trial costs or equipping Hero',async()=>{
 const rows=LAB_BINDINGS.slice(1).map(([name,key])=>({id:name,properties:{Skill:{type:'title',title:[{plain_text:name}]},'Animation Key':rich(key)}})),writes=[];
 const request=async(path,options={})=>{if(path.endsWith('/query'))return Response.json({results:rows,has_more:false});const body=JSON.parse(options.body);writes.push(body);const page={id:'new',properties:Object.fromEntries(Object.entries(body.properties).map(([key,value])=>[key,{...value,type:key==='Skill'?'title':key==='Animation Key'?'rich_text':key==='Cost Ready'?'checkbox':'rich_text'}]))};rows.push(page);return Response.json(page);};
 await prepareBattleSkills(request);await prepareBattleSkills(request);assert.equal(writes.length,1);assert.equal(writes[0].properties['Cost Ready'].checkbox,false);assert.equal('Power' in writes[0].properties,false);assert.equal('Energy Cost' in writes[0].properties,false);
});
test('Live battle shows actual selected skills and zero HP, with assets resolved by page identity',()=>{
 const view=liveBattleView({profile:{HP:0,'Max HP':100,'Skill Slot 1':['s'],'👹 Bosses & Minion':['e']},skills:[{id:'s',Skill:'Web Pull','Skill Type':'Active','Animation Key':'native-pull'},{id:'not-equipped',Skill:'Other'}],enemies:[{id:'e',Boss:'Enemy','Current HP':0,'Max HP':80}]},{records:[{pageId:'e',sprite:'/assets/sprites/minions/Street_Thug.png'}]});assert.equal(view.hero.hp,0);assert.equal(view.enemies[0].hp,0);assert.equal(view.skills.length,1);assert.match(view.enemies[0].sprite,/Street_Thug/);
});
test('A lost POST response keeps the request journal and prevents a second click from resubmitting',async()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};let posts=0;const client=new LiveNotionBattle({storage,fetcher:async()=>{posts++;throw Error('Network lost');},onState:()=>{},onMessage:()=>{}});client.data={profile:{'Engine Enabled':true,'Battle ID':'battle','Combat Turn':2}};
 await assert.rejects(client.use(input.skillId,input.targetId),/Network lost/);assert.ok(client.pending);await assert.rejects(client.use(input.skillId,input.targetId),/chưa xác nhận/);assert.equal(posts,1);
});
test('Google reuses the Gambit session silently on a missing bridge, and skips relinking a working session',async()=>{
 let reads=0,links=0;const result=await googleStatus({fetcher:async()=>++reads===1?Response.json({}, {status:401}):Response.json({connected:true}),link:async()=>{links++;return true;}});assert.equal(result.connected,true);assert.equal(reads,2);assert.equal(links,1);await googleStatus({fetcher:async()=>Response.json({connected:true}),link:async()=>{throw Error('Must not relink');}});
});
test('Receipt reads reject malformed IDs without requesting arbitrary Notion paths',async()=>{
 await assert.rejects(readBattleReceipt('../databases/private',async()=>{throw Error('Should not request');}),error=>error.status===400);
});
test('A receipt must be an active Game Log belonging to the fixed Hero',async()=>{
 const page={id:id('c'),parent:{database_id:GAME_LOG_DATABASE_ID},properties:{Hero:relation([HERO_PAGE_ID]),'Resolution Status':select('Applied')}};
 assert.equal((await readBattleReceipt(page.id,async()=>Response.json(page)))['Resolution Status'],'Applied');
 await assert.rejects(readBattleReceipt(page.id,async()=>Response.json({...page,properties:{Hero:relation([id('d')])}})),error=>error.status===404);
 await assert.rejects(readBattleReceipt(page.id,async()=>Response.json({...page,archived:true})),error=>error.status===404);
});
test('LiveNotionBattle.init reads state only and never sends prepare or replays pending writes',async()=>{
 const calls=[],storage={getItem:()=>JSON.stringify({writer:'v4',input:{actionId:input.actionId}}),setItem:()=>{},removeItem:()=>{}};
 const client=new LiveNotionBattle({storage,onState:()=>{},onMessage:()=>{},fetcher:async(url,opts={})=>{
  calls.push({url,method:opts.method||'GET'});
  if(url==='/api/notion-session')return Response.json({ok:true,connected:true});
  if(url==='/api/battle')return Response.json({ok:true,data:{profile:{HP:100,'Max HP':100,'Battle ID':'b','Skill Slot 1':['s1']},skills:[{id:'s1',Skill:'Unmapped'}],enemies:[],gadgets:[],maps:[],missions:[],logs:[]}});
  throw Error('Unexpected '+url);
 }});
 await client.init();
 clearInterval(client.timer);
 assert.deepEqual(calls.map(c=>c.method),['GET','GET']);
 assert.equal(calls.some(c=>c.url.includes('operation=')),false);
});
