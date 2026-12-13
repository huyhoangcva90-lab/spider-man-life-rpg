import test from 'node:test';
import assert from 'node:assert/strict';
import {activityArt,activityKeys,habitArtKey,habit66Art,questArtKey} from '../life-reset/js/habit-art.mjs';
import {habit66Keys} from '../tools/habit-art-scenes.mjs';

test('Every Habit 66 activity has a distinct bundled illustration',()=>{
 assert.equal(habit66Keys.length,39);
 const urls=habit66Keys.map(key=>habit66Art(key+'_bg_men_2025.webp'));
 assert.equal(new Set(urls).size,39);
 for(const [i,url]of urls.entries())assert.equal(url,activityArt(habit66Keys[i]));
 assert.equal(habit66Art('read_bg_full_women_2025.webp','detail'),activityArt('read','detail'));
});
test('The 13 live Notion habit identities map to the intended activity after renaming',()=>{
 const entries=[['272d787636c681d49308fcda4da509cd','morning'],['272d787636c681d6ac59e8b05f9b97b4','focus'],['272d787636c68113b7d5c3f5d97da959','sleep'],['272d787636c681619fa4cc873428fbf1','language'],['272d787636c681bdaa89f4b90096c90b','gaming'],['272d787636c6817ea28dd58c3a86a02d','social'],['272d787636c6811881c5c47b59512196','short_video'],['272d787636c6815b9ec4c638beef98f3','video'],['272d787636c68124a78ee8845eecb897','gym'],['272d787636c6814b828bee38862aab0a','style'],['272d787636c68161872adce0dc0c8146','money'],['272d787636c68197995ad2e1239495de','skincare'],['272d787636c681f49ff9cd73d3b59a8a','yoga']];
 for(const [rawId,key]of entries)assert.equal(habitArtKey({rawId,title:'Tên mới'}),key);
 assert.equal(habitArtKey({name:'Học tiếng Anh'}),'language');
 assert.equal(habitArtKey({name:'Chăm sóc da'}),'skincare');
 assert.equal(habitArtKey({name:'Đọc sách'}),'read');
 assert.equal(habitArtKey({name:'Thói quen hoàn toàn mới'}),'default');
});
test('Unknown keys cannot escape asset directory and Quest scene mapping stays separate',()=>{
 assert.equal(activityKeys.length,54);
 assert.equal(activityArt('../../private'),activityArt('default'));
 assert.equal(questArtKey({scene:'Rooftop Patrol',title:'Chinatown — Patrol'}),'chinatown');
 assert.equal(questArtKey({scene:'Rooftop Patrol',title:'Queens'}),'patrol');
 assert.equal(questArtKey({scene:'ESU Study Room'}),'language');
});
