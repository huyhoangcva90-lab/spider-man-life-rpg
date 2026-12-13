import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {encounterWaves,nextEncounterWave} from '../../server/v4/encounter.mjs';
const maps=JSON.parse(fs.readFileSync('data/cosmic-source-maps.json')).records,campaign=JSON.parse(fs.readFileSync('data/cosmic-campaign.json')).records,actors=JSON.parse(fs.readFileSync('data/enemy-assets.json')).records;
test('campaign map identities and source backgrounds cover the same distinct stages',()=>{
 assert.equal(new Set(maps.map(r=>r.mapId)).size,maps.length);assert.deepEqual(campaign.map(r=>r.mapId).sort(),maps.map(r=>r.mapId).sort());
 for(const map of maps){const image=fs.readFileSync('.'+map.image);assert.equal(image.subarray(0,4).toString(),'RIFF');assert.equal(image.subarray(8,12).toString(),'WEBP');assert.ok(map.layers>0);assert.equal(map.camera[2]/map.camera[3],16/9);assert.match(map.sourceSHA256,/^[a-f0-9]{64}$/);}
});
test('every campaign wave uses a verified actor from that source scene and advances through the writer rules',()=>{
 for(const record of campaign){const mission={Status:'Available',...Object.fromEntries(record.waves.map(w=>['Wave '+w.number,w.enemyIds]))};const waves=encounterWaves(mission);assert.ok(waves.length>0&&waves.length<=6);for(const [i,wave]of waves.entries()){
  assert.equal(new Set(wave.enemyIds).size,wave.enemyIds.length);for(const id of wave.enemyIds){const source=record.sourceRoster.find(r=>r.id===id);assert.ok(source);assert.doesNotMatch(source.code,/^Galactus/);assert.ok(actors.some(a=>a.pageId===id&&a.actorCode===source.code));}
  const next=nextEncounterWave(mission,wave.number,wave.enemyIds.map(id=>({id,hp:0})));assert.equal(next?.number,waves[i+1]?.number);
 }}
});
