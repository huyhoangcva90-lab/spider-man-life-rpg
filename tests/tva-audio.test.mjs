import test from 'node:test';
import assert from 'node:assert/strict';
import {createSfx} from '../life-reset/time/tva-kit/sound-bank.mjs';

function environment(){
 const saved=Object.fromEntries(['document','navigator','AudioContext'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),events=new Map(),contexts=[];
 const doc={hidden:false,addEventListener:(n,fn)=>events.set(n,fn),removeEventListener:n=>events.delete(n)};
 class Audio {
  state='suspended';starts=0;stops=0;destination={};
  constructor(){contexts.push(this);}
  resume(){if(this.state==='running')return Promise.resolve();return this.pending??=new Promise(resolve=>{this.release=()=>{this.state='running';resolve();};});}
  suspend(){this.state='suspended';return Promise.resolve();}close(){this.state='closed';return Promise.resolve();}
  createGain(){return {gain:{value:0},connect(){}};}
  createBuffer(){return {copyToChannel(){}};}
  createBufferSource(){return {connect(){},disconnect(){},start:()=>{this.starts++;},stop:()=>{this.stops++;}};}
 }
 for(const [k,value]of Object.entries({document:doc,navigator:{userActivation:{isActive:true}},AudioContext:Audio}))Object.defineProperty(globalThis,k,{value,configurable:true});
 return {doc,events,contexts,restore(){for(const [k,descriptor]of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}};
}
test('audio stays silent on startup and first enabled gesture waits for browser resume',async()=>{
 const e=environment();let s;try{s=createSfx();assert.equal(await s.play('open'),false);assert.equal(e.contexts.length,0);s.configure({sound:true,volume:.12});assert.equal(e.contexts.length,0);const pending=s.play('open'),ctx=e.contexts[0];assert.equal(ctx.starts,0);ctx.release();assert.equal(await pending,true);assert.equal(ctx.starts,1);}finally{s?.destroy();e.restore();}
});
test('muting while audio unlock is pending prevents a delayed cue',async()=>{
 const e=environment();let s;try{s=createSfx();s.configure({sound:true,volume:.12});const pending=s.play('open'),ctx=e.contexts[0];s.configure({sound:false,volume:.12});ctx.release();assert.equal(await pending,false);assert.equal(ctx.starts,0);}finally{s?.destroy();e.restore();}
});
test('muting stops active cues rather than leaving them queued for a later resume',async()=>{
 const e=environment();let s;try{s=createSfx();s.configure({sound:true,volume:.12});const pending=s.play('warning'),ctx=e.contexts[0];ctx.release();assert.equal(await pending,true);s.configure({sound:false,volume:.12});assert.equal(ctx.stops,1);assert.equal(await s.play('key'),false);assert.equal(ctx.starts,1);}finally{s?.destroy();e.restore();}
});
test('hiding the document stops active audio and hidden clicks cannot play',async()=>{
 const e=environment();let s;try{s=createSfx();s.configure({sound:true,volume:.12});const pending=s.play('scan'),ctx=e.contexts[0];ctx.release();await pending;e.doc.hidden=true;e.events.get('visibilitychange')();assert.equal(ctx.stops,1);assert.equal(await s.play('open'),false);}finally{s?.destroy();e.restore();}
});
test('CSS-hidden embedded surface cannot start audio after an asynchronous resume',async()=>{
 const e=environment();let s,visible=true;try{s=createSfx({visible:()=>visible});s.configure({sound:true,volume:.12});const pending=s.play('open'),ctx=e.contexts[0];visible=false;s.pause();ctx.release();assert.equal(await pending,false);assert.equal(ctx.starts,0);assert.equal(await s.play('confirm'),false);}finally{s?.destroy();e.restore();}
});
test('leaving the embedded surface stops a currently playing cue',async()=>{
 const e=environment();let s,visible=true;try{s=createSfx({visible:()=>visible});s.configure({sound:true,volume:.12});const pending=s.play('warning'),ctx=e.contexts[0];ctx.release();assert.equal(await pending,true);visible=false;s.pause();assert.equal(ctx.stops,1);assert.equal(await s.play('key'),false);}finally{s?.destroy();e.restore();}
});
