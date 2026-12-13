import test from 'node:test';import assert from 'node:assert/strict';
import {gameTickerLines} from '../js/ui/GameTicker.mjs';
test('ticker shows only confirmed actual deltas and preserves skill names',()=>{
 const data={skills:[{id:'aa-bb',Skill:'Spider Shock'}],logs:[{'Resolution Status':'Processing',Event:'Pending'},{'Resolution Status':'Applied','V4 Mode':'QA',Event:'Test'},{'Resolution Status':'Applied','Combat Skill':['aabb'],'Enemy HP Δ':-20,'Battle Point Δ':-3,Outcome:'Hit'}]};
 assert.deepEqual(gameTickerLines(data),['Spider Shock · Enemy HP -20 · BP -3 · Hit']);
 assert.deepEqual(gameTickerLines({}),[]);
});
