import test from 'node:test';import assert from 'node:assert/strict';import {notionReadRequest} from '../js/integrations/notion/NotionReadRequest.mjs';
test('read retries respect Retry-After and do not retry an authentication failure',async()=>{
 let calls=0;const waits=[];const response=await notionReadRequest('/query',{},async()=>++calls===1?new Response('',{status:429,headers:{'Retry-After':'2'}}):new Response('{}'),async ms=>waits.push(ms));assert.equal(response.status,200);assert.equal(calls,2);assert.deepEqual(waits,[2000]);
 calls=0;await notionReadRequest('/query',{},async()=>{calls++;return new Response('',{status:403});},async()=>{});assert.equal(calls,1);
});
