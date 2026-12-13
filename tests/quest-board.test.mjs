import test from 'node:test';
import assert from 'node:assert/strict';
import { questBoardItems, safeQuestArt } from '../life-reset/personal/quest-board.mjs';
import { normalizeNotionPage } from '../js/integrations/notion/NotionRecords.mjs';
test('Quest board only includes Active Quests, never duplicates Habit or Calendar tasks',()=>{
 const store={data:{habits:[{id:'h',done:false}],quests:[{id:'q'}],tasks:[{id:'calendar'}]},checked:()=>true};
 assert.deepEqual(questBoardItems(store).map(q=>[q.id,q.kind,q.done]),[['q','quests',undefined]]);
});
test('Quest artwork uses verified Notion image field and rejects executable URLs',()=>{
 const q=normalizeNotionPage({properties:{'Ảnh Quest':{type:'files',files:[{external:{url:'https://example.com/quest.png'}}]}}},'quests');
 assert.equal(q.imageUrl,'https://example.com/quest.png');
 assert.equal(safeQuestArt('javascript:alert(1)','fallback.svg'),'fallback.svg');
 assert.equal(safeQuestArt('https://username:private@example.com/quest.png','fallback.svg'),'fallback.svg');
});
