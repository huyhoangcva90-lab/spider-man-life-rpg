import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {idleFrame} from '../../battle-lab/idle-frame.mjs';
import {decodeAnimator,decodeTexture} from '../../tools/cosmic-source.mjs';
import {resolveEnemyAsset} from '../../battle-lab/enemy-asset-resolver.mjs';
test('source idle timing uses actual durations and loop point; reduced motion stays on the first pose',()=>{
 const a={frames:3,durations:[.1,.3,.2],loopFrame:1};assert.equal(idleFrame(a,.11),1);assert.equal(idleFrame(a,.41),2);assert.equal(idleFrame(a,.61),1);assert.equal(idleFrame(a,.61,true),0);assert.equal(idleFrame({frames:5},.26),2);assert.equal(idleFrame(a,NaN),0);
});
test('each extracted source pose matches its exact Notion actor and both published PNG resources',()=>{
 const manifest=JSON.parse(fs.readFileSync('data/cosmic-source-actors.json')),registry=JSON.parse(fs.readFileSync('data/enemy-assets.json'));
 for(const record of manifest.records){const bound=resolveEnemyAsset(registry.records,record);assert.equal(bound.sourceKind,'cosmic-original-extracted');assert.equal(bound.animated.frames,record.frames.length);for(const path of [bound.sprite,bound.animated.path]){const png=fs.readFileSync('.'+path);assert.equal(png.subarray(1,4).toString(),'PNG');}assert.ok(record.frames.every(f=>(f.duration>0||record.frames.length===1&&f.duration===0)&&f.rect[2]>0&&f.rect[3]>0));}
});
test('source readers reject malformed compressed files before producing resources',()=>{
 assert.throws(()=>decodeAnimator(Buffer.from('invalid')));assert.throws(()=>decodeTexture(Buffer.from('invalid')));
});
