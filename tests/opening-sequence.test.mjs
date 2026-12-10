import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldPlayOpening } from '../js/ui/OpeningSequence.mjs';
test('Opening respects reduced motion, embedding, prior sessions and deep links',()=>{
 assert.equal(shouldPlayOpening(),true);
 for(const input of [{reducedMotion:true},{embedded:true},{seen:true},{search:'?game=QUESTS'},{search:'?spiderApp=finance'},{search:'?intro=0'}])assert.equal(shouldPlayOpening(input),false);
 assert.equal(shouldPlayOpening({seen:true,search:'?intro=1'}),true);
 assert.equal(shouldPlayOpening({reducedMotion:true,search:'?intro=1'}),false);
});
