import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {activityArt,activityKeys,habitArtKey} from '../life-reset/js/habit-art.mjs';
import {habit66Keys} from './habit-art-scenes.mjs';
const manifest=JSON.parse(await fs.readFile('life-reset/assets/peter-life-v3/manifest.json','utf8'));
assert.equal(manifest.records.length,54);
assert.equal(manifest.activities,activityKeys.length);
assert.deepEqual(new Set(manifest.habit66Keys),new Set(habit66Keys));
const sizes={thumb:[],card:[],detail:[]};
for(const record of manifest.records){
 for(const [variant,file]of Object.entries(record.files)){
  assert.equal(file.url,activityArt(record.key,variant));
  const bytes=await fs.readFile('.'+file.url);
  assert.equal(bytes.length,file.bytes);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(bytes.length>1000);sizes[variant].push(bytes.length);
 }
}
for(const name of ['Wake up early','Deep work','Sleep early','Tiếng Anh','Game','Facebook','Tiktok','Youtube','Straight & Gym','Fashion','Economy','Skincare','Yoga'])assert.notEqual(habitArtKey({name}),'default');
console.log(JSON.stringify({passed:true,scenes:manifest.activities,habit66:habit66Keys.length,notionHabits:13,maxBytes:Object.fromEntries(Object.entries(sizes).map(([key,list])=>[key,Math.max(...list)]))}));
