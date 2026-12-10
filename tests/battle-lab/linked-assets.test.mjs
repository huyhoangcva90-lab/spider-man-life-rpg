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
  enemy:{id:'enemy',properties:{Boss:rich('Known boss'),'Battle ID':rich('boss-42'),'Enemy Role':{type:'select',select:{name:'Tank'}},'Max HP':{type:'number',number:500},ATK:{type:'number',number:25}}}
 };
 return async url=>({ok:true,json:async()=>url.includes('enemy-assets.json')?{records:[{pageId:'old-id',battleId:'boss-42',sprite}]}:{ok:true,data:pages[decodeURIComponent(url).split('/').at(-1)]}});
}
test('Linked encounter resolves a boss by Battle ID instead of the old three-minion allowlist',async()=>{
 const result=await loadLinkedEncounter(fixture('/assets/notion-actors/thanos.png'));
 assert.equal(result.enemies[0].sprite,'/assets/notion-actors/thanos.png');
 assert.equal(result.enemies[0].maxHp,500);
});
test('Missing combat sprite reports the exact enemy and code',async()=>{
 await assert.rejects(loadLinkedEncounter(fixture(null)),/Known boss.*boss-42/);
});
test('Duplicate codes and stale page codes never select another boss sprite',()=>{
 assert.throws(()=>resolveEnemyAsset([{pageId:'one',battleId:'duplicate'},{pageId:'two',battleId:'duplicate'}],{pageId:'one',battleId:'duplicate',name:'Boss'}),/bị trùng/);
 assert.throws(()=>resolveEnemyAsset([{pageId:'one',battleId:'old'}],{pageId:'one',battleId:'new',name:'Boss'}),/đã thay đổi/);
 assert.throws(()=>resolveEnemyAsset([{pageId:'one',sprite:'/assets/notion-actors/../../secret.png'}],{pageId:'one',name:'Boss'}),/không hợp lệ/);
});
