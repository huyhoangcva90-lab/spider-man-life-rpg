import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLinkedEncounter, subwayMissionId } from '../../battle-lab/linked-encounter.mjs';
import { resolveEnemyAsset } from '../../battle-lab/enemy-asset-resolver.mjs';
const rich = text => ({type:'rich_text',rich_text:[{plain_text:text}]});
const relation = ids => ({type:'relation',relation:ids.map(id=>({id}))});
function fixture(sprite){
 const pages={
  [subwayMissionId]:{properties:{'Arena Map':relation(['map']),'Bosses & Minions':relation(['enemy'])}},
  map:{properties:{'Map Key':rich('subway')}},
  enemy:{id:'enemy',properties:{Boss:rich('Known boss'),'Battle ID':rich('shared-runtime'),Notes:rich('mã nội bộ boss42'),'Enemy Role':{type:'select',select:{name:'Tank'}},'Max HP':{type:'number',number:500},ATK:{type:'number',number:25}}}
 };
 return async url=>({ok:true,json:async()=>url.includes('enemy-assets.json')?{records:[{pageId:'old-id',actorCode:'boss42',sprite}]}:{ok:true,data:pages[decodeURIComponent(url).split('/').at(-1)]}});
}
test('Linked encounter resolves a boss by source actor code instead of the old three-minion allowlist',async()=>{
 const result=await loadLinkedEncounter(fixture('/assets/notion-actors/thanos.png'));
 assert.equal(result.enemies[0].sprite,'/assets/notion-actors/thanos.png');
 assert.equal(result.enemies[0].maxHp,500);
});
test('Missing combat sprite reports the exact enemy and code',async()=>{
 await assert.rejects(loadLinkedEncounter(fixture(null)),/Known boss.*boss42/);
});
test('Artwork identity ignores runtime Battle ID and rejects ambiguous actor codes',()=>{
 const sprite='/assets/notion-actors/thanos.png';
 const rows=[{pageId:'one',battleId:'shared',actorCode:'actor',sprite},{pageId:'two',battleId:'shared',actorCode:'actor',sprite}];
 assert.equal(resolveEnemyAsset(rows,{pageId:'one',battleId:'shared',name:'Boss'}).sprite,sprite);
 assert.equal(resolveEnemyAsset(rows,{pageId:'clone',actorCode:'actor',name:'Boss'}).sprite,sprite);
 assert.throws(()=>resolveEnemyAsset([...rows,{pageId:'other',actorCode:'actor',sprite:'/assets/notion-actors/other.png'}],{actorCode:'actor',name:'Boss'}),/nhiều sprite/);
 assert.throws(()=>resolveEnemyAsset([{pageId:'one',actorCode:'old'}],{pageId:'one',actorCode:'new',name:'Boss'}),/đã thay đổi/);
 assert.throws(()=>resolveEnemyAsset([{pageId:'one',sprite:'/assets/notion-actors/../../secret.png'}],{pageId:'one',name:'Boss'}),/không hợp lệ/);
});
