import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {notionCombatVisual,NATIVE_VISUALS} from '../js/game/NotionCombatVisuals.mjs';
import {techniques,makeTimeline} from '../battle-lab/native-techniques.mjs';
test('Notion visual keys are allowlisted; unknown explicit keys cannot become a random attack',()=>{
 assert.equal(notionCombatVisual({Skill:'Punch','Animation Key':'../../outside'}),null);
 assert.equal(notionCombatVisual({Skill:'Punch','Skill Type':'Passive'}),null);
 assert.deepEqual(notionCombatVisual({'Animation Key':'native-pull','Animation Effect':'<script>'}),{key:'native-pull',effect:'pull'});
});
test('Every binding resolves to actual decoded source clips without importing combat rules',()=>{
 const game=JSON.parse(fs.readFileSync(new URL('../battle-lab/native-game.json',import.meta.url))),moves=techniques(game);
 for(const key of Object.keys(NATIVE_VISUALS)){const move=moves.find(m=>m.id===key);assert.ok(move,key);assert.ok(makeTimeline(game.hero,move).duration>0);}
});
