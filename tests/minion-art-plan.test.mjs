import test from 'node:test';
import assert from 'node:assert/strict';
import { planMinionArt } from '../server/minion-art-plan.mjs';
const source={pageId:'abc',name:'Doombot',defId:'DoomBot'};
const page=()=>({id:'abc',properties:{Boss:{title:[{plain_text:'Doombot'}]},'Enemy Class':{select:{name:'Minion'}},Image:{type:'files',files:[]},'Marvel Snap':{type:'files',files:[]},ATK:{number:99}}});
test('Image repair cannot touch boss records or match by a similar name',()=>{
 const p=page();p.properties['Enemy Class'].select.name='Boss';assert.throws(()=>planMinionArt(p,source),/không cập nhật boss/);
 assert.throws(()=>planMinionArt({...page(),id:'other'},source),/Page ID/);
 const renamed=page();renamed.properties.Boss.title[0].plain_text='DoomBot 2099';assert.throws(()=>planMinionArt(renamed,source),/Tên minion/);
});
test('Image repair changes only art fields and becomes a no-op after saving',()=>{
 const p=page(),plan=planMinionArt(p,source);assert.deepEqual(Object.keys(plan.properties),['Image','Marvel Snap']);
 for(const [key,property] of Object.entries(plan.properties))p.properties[key]={type:'files',...property};
 assert.deepEqual(planMinionArt(p,source).properties,{});assert.equal(p.properties.ATK.number,99);
});
