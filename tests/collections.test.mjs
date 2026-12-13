import test from 'node:test';import assert from 'node:assert/strict';
import {collectionItem,collectionArt,COLLECTIONS} from '../js/ui/collection-model.mjs';
import {NotionCollections} from '../js/ui/NotionCollections.mjs';

test('lost Notion session clears the live label while keeping the last confirmed records',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({connected:false});
 try{const c=new NotionCollections({});c.redraw=()=>{};c.modes.badges='live';c.data.badges=[{id:'b',state:'locked'}];await c.refresh('BADGES',true);assert.equal(c.modes.badges,'cached');assert.equal(c.data.badges[0].state,'locked');assert.match(c.message,/bản lưu/);}finally{globalThis.fetch=original;}
});
test('collection projection distinguishes collected items, locked medals and unknown Spider-Verse ownership',()=>{
 assert.equal(collectionItem('collectibles',{id:'a','Kỷ Vật / Vật Phẩm':'ESU','Trạng Thái':'Đã thu thập'}).state,'open');
 assert.equal(collectionItem('badges',{id:'b',Medal:'Night',Unlocked:'__NO__'}).state,'locked');
 assert.equal(collectionItem('spiderVerse',{id:'c',Spider:'Peter','Unlock Check V4':true}).state,'unknown');
 assert.equal(collectionItem('inventory',{id:'d','Inventory Item':'Web',Quantity:0}).quantity,0);
 assert.equal(collectionItem('gadgets',{id:'e',Gadget:'Drone',Charges:3}).quantity,null);
 assert.equal(collectionItem('badges',{id:'x',Medal:'Archived',archived:true}),null);
 assert.equal(COLLECTIONS.BACKPACKS.db,'3d8d787636c681fa9ffdca8ad00e62f9');
});
test('file wrappers keep only public image source and original local art is reused by code',()=>{
 const wrapped=JSON.stringify(['file://'+encodeURIComponent(JSON.stringify({source:'https://raw.githubusercontent.com/huyhoangcva90-lab/spider-man-life-rpg/master/assets/card.jpg',permissionRecord:{private:'never publish'}}))]);
 assert.equal(collectionArt(wrapped),'/assets/card.jpg');
 assert.equal(collectionArt('https://example.org/a?X-Amz-Signature=secret'),'');
 assert.equal(collectionArt('javascript:alert(1)'),'');
 const r=collectionItem('spiderVerse',{id:'3e0d787636c681e581c3d57ee83c77f6',Spider:'Superior'});assert.match(r.image,/spiders_3x4/);
});
test('locked gallery tiles hide art but remain inspectable; no fake claim button is rendered',()=>{
 const c=new NotionCollections({});c.tab='BADGES';c.data.badges=[collectionItem('badges',{id:'b',Medal:'Night',Unlocked:false,Image:'https://example.org/badge.png'})];
 const html=c.cards();assert.match(html,/is-locked/);assert.match(html,/data-codex-item="b"/);assert.doesNotMatch(html,/<img|claim|unlock/);
});
