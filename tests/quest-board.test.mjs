import test from 'node:test';
import assert from 'node:assert/strict';
import { questBoardItems, safeQuestArt } from '../life-reset/personal/quest-board.mjs';
import { normalizeNotionPage } from '../js/integrations/notion/NotionRecords.mjs';
test('Quest board preserves source identities and dated Habit state',()=>{
 const store={data:{habits:[{id:'h',done:false}],activeQuests:[{id:'q'}],tasks:[{id:'calendar'}]},checked:()=>true};
 assert.deepEqual(questBoardItems(store).map(q=>[q.id,q.kind,q.done]),[['q','activeQuests',undefined],['h','habits',true]]);
 assert.equal(questBoardItems(store,{habitsOnly:true}).length,1);
});
test('Quest artwork uses verified Notion image field and rejects executable URLs',()=>{
 const q=normalizeNotionPage({properties:{'Ảnh Quest':{type:'files',files:[{external:{url:'https://example.com/quest.png'}}]}}},'activeQuests');
 assert.equal(q.imageUrl,'https://example.com/quest.png');
 assert.equal(safeQuestArt('javascript:alert(1)','fallback.svg'),'fallback.svg');
});
