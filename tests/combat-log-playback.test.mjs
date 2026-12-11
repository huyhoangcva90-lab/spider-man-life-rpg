import test from 'node:test';import assert from 'node:assert/strict';
import {CombatLogTracker,combatResolution,battleLogs} from '../js/game/CombatLogPlayback.mjs';
import {combatLogView} from '../js/game/GamePresentation.mjs';
import {readNotionGameState} from '../server/notion-game-reader.mjs';
import {projectFieldGame} from '../api/game-state.mjs';
const row=(id,status='Applied',n=1,extra={})=>({id,'Resolution Status':status,createdAt:`2026-12-11T01:00:${String(n).padStart(2,'0')}Z`,...extra});
test('Draft, failures, QA and unknown resolutions cannot produce a confirmed hit',()=>{
 for(const status of ['Draft','Pending','Queued','Processing','Rejected','Error','Reconcile','', 'something new'])assert.equal(combatLogView({'Resolution Status':status,'Direct Damage':999}).pending,true);
 for(const status of ['Applied','Resolved'])assert.equal(combatLogView({'Resolution Status':status}).pending,false);
 assert.equal(combatResolution(row('qa','Applied',1,{'V4 Mode':'QA'})),'qa');assert.equal(combatLogView({'V4 Mode':'QA','Resolution Status':'Applied'}).pending,true);
});
test('First load never replays history; new committed logs play in chronological order once',()=>{
 const tracker=new CombatLogTracker(),old=row('old'),a=row('a','Applied',2),b=row('b','Applied',3);
 assert.deepEqual(tracker.update([old]),[]);assert.deepEqual(tracker.update([b,a,old]).map(r=>r.id),['a','b']);assert.deepEqual(tracker.update([b,a,old]),[]);assert.deepEqual(tracker.update([{...b,'Direct Damage':55},a,old]),[]);
});
test('A pending row can resolve later even when a newer row was already seen',()=>{
 const tracker=new CombatLogTracker(),pending=row('pending','Processing'),newer=row('newer','Applied',5);
 tracker.update([newer,pending]);assert.deepEqual(tracker.update([newer,{...pending,'Resolution Status':'Applied'}]).map(r=>r.id),['pending']);assert.deepEqual(tracker.update([newer,{...pending,'Resolution Status':'Applied'}]),[]);
});
test('Newly exposed older rows and other battles never replay into the current battle',()=>{
 const tracker=new CombatLogTracker();tracker.update([row('newest','Applied',10)],'one');
 assert.deepEqual(tracker.update([row('old','Applied',2),row('other','Applied',20,{'Battle ID':'two'})],'one'),[]);
 assert.deepEqual(tracker.update([row('first-in-new-battle','Applied',30,{'Battle ID':'two'})],'two'),[]);
 assert.deepEqual(battleLogs([row('x','Applied',1,{'Battle ID':'one'}),row('y')],'two'),[]);
});
test('Multiple changes after a skipped/offline poll are caught up without animating rejected or QA rows',()=>{
 const tracker=new CombatLogTracker();tracker.update([row('old')]);
 const logs=[row('qa','Applied',6,{'V4 Mode':'QA'}),row('failed','Error',5),row('reject','Rejected',4),row('b','Applied',3),row('a','Resolved',2)];
 assert.deepEqual(tracker.update(logs).map(r=>r.id),['a','b']);assert.deepEqual(tracker.update(logs),[]);
});
test('Boss damage stays separate from hero damage and unknown damage is not invented',()=>{
 assert.equal(combatLogView({'Boss Skill':['boss'],'Boss Direct Damage':0,'Direct Damage':99}).damage,0);assert.equal(combatLogView({}).damage,null);
});
test('The reader requests a bounded history and retains source timestamps and replay state',async()=>{
 let query;
 const data=await readNotionGameState('fixture',{fetcher:async(url,options)=>{assert.ok(options.signal);if(url.endsWith('/query')){query=JSON.parse(options.body);return Response.json({results:[{id:'log',created_time:'2026-12-11T01:00:00Z',properties:{'Resolution Status':{type:'select',select:{name:'Applied'}},'V4 Mode':{type:'select',select:{name:'QA'}}}}],has_more:true});}return Response.json({id:'hero',properties:{'Battle ID':{type:'formula',formula:{string:'battle-id'}},'Battle Status':{type:'select',select:{name:'Ongoing'}},'Battle Point':{type:'number',number:0},'V4 Engine Enabled':{type:'checkbox',checkbox:false}}});}});
 assert.equal(query.page_size,30);assert.ok(query.filter.and.some(f=>f.property==='Battle ID'&&f.rich_text?.equals==='battle-id'));assert.equal(data.logs[0].createdAt,'2026-12-11T01:00:00Z');assert.equal(data.logs[0]['V4 Mode'],'QA');assert.equal(data.metadata.logsWindowTruncated,true);assert.equal(data.profile['Battle Point'],0);assert.equal(data.profile['V4 Engine Enabled'],false);
 const projected=projectFieldGame(data);assert.equal(projected.logs[0].createdAt,data.logs[0].createdAt);assert.equal(projected.metadata.logsWindowTruncated,true);
});
