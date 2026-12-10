import test from 'node:test';
import assert from 'node:assert/strict';
import { enemyHp } from '../js/game/NotionEnemyVitals.mjs';
import { selectedGameView } from '../js/integrations/notion/NotionGameAuthority.mjs';
test('Enemy Current HP wins over legacy HP and zero is not a reset',()=>{
 assert.equal(enemyHp({'Current HP':0,'HP - (1)':400,'Max HP':500}),0);
 assert.equal(enemyHp({'HP - (1)':12}),12);assert.equal(enemyHp({'Max HP':500}),null);
});
test('Selected mission supplies targets only when Hero has not explicitly chosen targets',()=>{
 const data={profile:{'🚨 Missions':['m']},missions:[{id:'m','Bosses & Minions':['a','b']}],enemies:[{id:'a'},{id:'b'}]};
 assert.deepEqual(selectedGameView(data).enemies.map(e=>e.id),['a','b']);
 data.profile['👹 Bosses & Minion']=['b'];assert.deepEqual(selectedGameView(data).enemies.map(e=>e.id),['b']);
});
