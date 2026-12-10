import test from 'node:test';import assert from 'node:assert/strict';
import {comicCuePlan} from '../js/game/ComicCombatEffects.mjs';
test('contact words use decoded strike times and web words use projectile times',()=>{
 const timeline={duration:2,events:[{type:'shoot',time:.2},{type:'hit',time:.8}]};
 assert.equal(comicCuePlan('impact',timeline)[0].at,.8);
 assert.equal(comicCuePlan('web',timeline)[0].at,.2);
 const noHit=comicCuePlan('impact',timeline,{impact:false});assert.equal(noHit[0].contact,false);assert.equal(noHit[0].category,'dodge');assert.doesNotMatch(noHit[0].word,/POW|BAM|KRAK/);
});
test('combo cues stay bounded, avoid repeated words and never fabricate crit/damage labels',()=>{
 const timeline={duration:3,events:Array.from({length:20},(_,i)=>({type:'hit',time:i*.14}))};
 const cues=comicCuePlan('barrage',timeline,{random:()=>0});assert.equal(cues.length,3);assert.ok(cues.every((c,i)=>!i||c.word!==cues[i-1].word));assert.ok(cues.every(c=>c.at<timeline.duration));assert.doesNotMatch(cues.map(c=>c.word).join(' '),/CRIT|MISS|\d/);
 assert.deepEqual(comicCuePlan('unknown',timeline),[]);assert.deepEqual(comicCuePlan('web',{duration:0}),[]);
});
