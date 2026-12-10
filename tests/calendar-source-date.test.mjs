import test from 'node:test';import assert from 'node:assert/strict';
import {resetDatedSources} from '../life-reset/time/spider-calendar-sources.mjs';
test('changing selected day removes date-scoped Google/Routine snapshots, preserving all-date Notion records',()=>{
 const old={date:'2026-12-10',google:[{id:'g'}],routine:[{id:'r'}],notion:[{id:'n'}],request:3};const next=resetDatedSources(old,'2026-12-11');assert.deepEqual(next.google,[]);assert.deepEqual(next.routine,[]);assert.deepEqual(next.notion,old.notion);assert.equal(next.request,3);assert.equal(old.google.length,1);
});
test('same-day refresh can retain last known events while the source is unavailable',()=>{
 const old={date:'2026-12-11',google:[{id:'g'}],routine:[{id:'r'}]};assert.deepEqual(resetDatedSources(old,'2026-12-11'),old);
});
