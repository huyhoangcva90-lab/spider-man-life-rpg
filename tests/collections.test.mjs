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
 assert.equal(collectionItem('spiderVerse',{id:'c',Spider:'Peter','Unlock Check':true}).state,'unknown');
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
 assert.equal(collectionArt(''), '');
 const r=collectionItem('spiderVerse',{id:'3e0d787636c681e581c3d57ee83c77f6',Spider:'Superior','Snap Card':'',Image:''});assert.match(r.image,/spiders_3x4/);
});
test('locked gallery tiles hide art but remain inspectable; no fake claim button is rendered',()=>{
 const c=new NotionCollections({});c.tab='BADGES';c.data.badges=[collectionItem('badges',{id:'b',Medal:'Night',Unlocked:false,Image:'https://example.org/badge.png'})];
 const html=c.cards();assert.match(html,/is-locked/);assert.match(html,/data-codex-item="b"/);assert.doesNotMatch(html,/<img|claim|unlock/);
});
test('Spider-Verse form action appears only for confirmed ownership or a configured unlock outside combat',()=>{
 const c=new NotionCollections({});c.tab='SPIDERVERSE';c.modes.spiderVerse='live';c.formStatus='Ready';
 const row={id:'a',kind:'spiderVerse',name:'Test Form',state:'locked',formCheck:'✅ Thresholds met',formCost:4};
 c.data.spiderVerse=[row];
 c.dialog={open:true,setAttribute(){},querySelector(){return null;}};
 c.inspect(row.id);
 assert.match(c.dialog.innerHTML,/<a href="https:\/\/www.notion.so\/a"[^>]*>Mở form trong Notion · 4 Spider Token/);
 assert.doesNotMatch(c.dialog.innerHTML,/data-form-action/);
 assert.match(c.formButton({...row,state:'open'}),/Chọn form/);
 assert.equal(c.formButton({...row,formCost:null}),'');
 c.formStatus='Ongoing';
 assert.equal(c.formButton({...row,state:'open'}),'');
});
test('Shop uses the listed price and shows buy only for a verified live Gadget offer',()=>{
 const row=collectionItem('shop',{id:'g',Name:'Electric Web','Store Type':'Gadget',Price:20,'Final Cost':0,
  'Tech Parts Cost':1,'Quantity per Purchase':1,'Game Enabled':true,'Rules Ready':true});
 assert.equal(row.quote.costs.Gold,20);
 assert.equal(row.quote.costs['Tech Parts'],1);
 const c=new NotionCollections({});c.marketStatus='Ready';
 assert.equal(c.marketButtons(row),'');
 c.modes.shop='live';
 assert.match(c.marketButtons(row),/<a href="https:\/\/www.notion.so\/g"[^>]*>Mua trong Notion ×1 · 20 Gold \+ 1 Tech Parts/);
 c.marketStatus='Ongoing';
 assert.equal(c.marketButtons(row),'');
});
test('Skill Tree shows pending AP and a learning action only for a configured node with its prerequisites',()=>{
 const c=new NotionCollections({});
 const row={...collectionItem('skillTree',{id:'b',Node:'Electric Web','Rules Ready':true,'Unlock Type':'Gadget Unlock',
  'Level Req':5,'SP Cost':2,Requires:['a']}),state:'locked'};
 const progression={status:'Ready',level:5,balance:2,pending:1,learned:new Set()};
 c.modes.skillTree='live';c.progression=progression;
 assert.match(c.treeSummary(),/1 AP chờ đối chiếu/);
 assert.equal(c.treeButton(row),'');
 progression.learned.add('a');
 assert.match(c.treeButton(row),/<a href="https:\/\/www.notion.so\/b"[^>]*>Học trong Notion · 2 AP/);
 assert.equal(c.treeButton({...row,nodeReady:false}),'');
 progression.status='Ongoing';
 assert.equal(c.treeButton(row),'');
 c.modes.skillTree='cached';
 assert.equal(c.treeSummary(),'');
});

test('Skill Tree relations retain unresolved prerequisites and use actual directed links',()=>{
 const c=new NotionCollections({});
 const parent={id:'a',kind:'skillTree',name:'Tech Scaling',state:'open',requires:[]};
 const child={id:'b',kind:'skillTree',name:'Electric Web',state:'locked',requires:['a','missing']};
 c.data.skillTree=[parent,child,{id:'c',kind:'skillTree',name:'Other',state:'unknown'}];
 assert.match(c.treeRelations(parent),/data-tree-node="b"/);
 assert.doesNotMatch(c.treeRelations(parent),/data-tree-node="c"/);
 assert.match(c.treeRelations(child),/data-tree-node="a"/);
 assert.match(c.treeRelations(child),/Node chưa tải · missing/);
 assert.match(c.nodeRequirements(child),/Tech Scaling.*missing/);
 assert.doesNotThrow(()=>c.nodeRequirements(c.data.skillTree[2]));
});
