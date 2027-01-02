import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SourceImpactVfx, SOURCE_IMPACT_BINDINGS } from '../js/game/vfx/SourceImpactVfx.mjs';
import { SourceVfxAtlas } from '../js/game/vfx/SourceVfxAtlas.mjs';
import { ProceduralCombatCanvas } from '../js/game/vfx/ProceduralCombatCanvas.mjs';
import { CombatVfxManager, resolveVfxSpec } from '../js/game/CombatVfxManager.mjs';

const manifest=JSON.parse(fs.readFileSync(new URL('../data/source-vfx-manifest.json',import.meta.url)));
const source=()=>new SourceVfxAtlas({resources:{manifest,manifestPromise:null,ready:new Map([['hit',{pack:manifest.packs.hit,image:{}}]]),loads:new Map(),failures:new Map()}});
test('Every event binding names an existing visible native clip; unsupported statuses and KO have no inferred event',()=>{
  for(const binding of Object.values(SOURCE_IMPACT_BINDINGS))assert.ok(manifest.packs[binding.pack].clips[binding.clip]?.visible);
  const fx=new SourceImpactVfx({atlas:source()});
  for(const name of ['Webbed','Web Buildup','poison-corrosion','heal','knockback','KO','unknown'])assert.equal(fx.play(name),null);
  for(const variant of ['miss','dodged'])assert.equal(fx.play('melee-impact',{variant}),null);
  assert.equal(fx.active,0);
  assert.equal(fx.play('melee-impact',{variant:'blocked'}).clip,'Blockspark1');
});
test('A cache miss falls back immediately without queuing a late hit or blocking the caller',()=>{
  let requests=0;const fx=new SourceImpactVfx({atlas:{peek:()=>null,request:()=>requests++}});
  assert.equal(fx.play('fire-burn'),null);assert.equal(requests,1);assert.equal(fx.active,0);
  assert.equal(fx.play('unknown'),null);assert.equal(requests,1);
});
test('One-shot source timing, target ratios, source RGBA and scale are used without stretching the clip',()=>{
  const atlas=source(),fx=new SourceImpactVfx({atlas}),draws=[];
  const ctx={globalAlpha:1,save(){},restore(){},drawImage(...args){draws.push(args);}};
  fx.play('fire-burn',{xRatio:.75,yRatio:.4});
  assert.deepEqual(fx.paint(ctx,.01,960,540),{drawn:1,lastClip:'Firespark1'});
  const frame=manifest.packs.hit.clips.Firespark1.frames[0];
  assert.deepEqual(draws[0].slice(1,5),frame.rect);
  assert.deepEqual(draws[0].slice(5),[Math.round(720+frame.pos[0]*2),Math.round(216+frame.pos[1]*2),frame.rect[2]*2,frame.rect[3]*2]);
  fx.paint(ctx,.3,960,540);assert.equal(fx.active,0);assert.equal(draws.length,1);
  fx.paint(ctx,1,960,540);assert.equal(draws.length,1);
});
test('Transient event storage is bounded and clear cannot replay a finished event',()=>{
  const fx=new SourceImpactVfx({atlas:source()});
  for(let i=0;i<100;i++)fx.play('melee-impact',{limit:8,xRatio:i/100});
  assert.equal(fx.active,8);assert.equal(fx.events[0].xRatio,.92);
  fx.clear();assert.equal(fx.active,0);
  assert.equal(fx.play('melee-impact',{scale:Infinity}),null);
});

function browserHarness(){
  const keys=['window','document','getComputedStyle','requestAnimationFrame','cancelAnimationFrame','performance'];
  const originals=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  let next=0,now=0,draws=0,clears=0;
  const scheduled=new Map(),listeners=new Map(),motionListeners=new Set();
  const ctx=new Proxy({globalAlpha:1,drawImage(){draws++;},clearRect(){clears++;}}, {get:(target,key)=>key in target?target[key]:(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  const container={style:{},getBoundingClientRect:()=>({width:480,height:270}),appendChild(canvas){canvas.isConnected=true;}};
  const media={matches:false,addEventListener(_type,fn){motionListeners.add(fn);},removeEventListener(_type,fn){motionListeners.delete(fn);}};
  const document={hidden:false,createElement:()=>({dataset:{},style:{},setAttribute(){},getContext:()=>ctx,remove(){this.isConnected=false;}}),addEventListener(type,fn){listeners.set(type,fn);},removeEventListener(type){listeners.delete(type);}};
  const values={window:{devicePixelRatio:1,matchMedia:()=>media},document,getComputedStyle:()=>({position:'relative'}),
    requestAnimationFrame:fn=>{scheduled.set(++next,fn);return next;},cancelAnimationFrame:id=>scheduled.delete(id),performance:{now:()=>now}};
  for(const [key,value]of Object.entries(values))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  return {ctx,media,document,container,listeners,motionListeners,scheduled,get draws(){return draws;},get clears(){return clears;},
    step(ms){now+=ms;const [id,fn]=scheduled.entries().next().value||[];if(fn){scheduled.delete(id);fn(now);}},
    restore(){for(const key of keys){if(originals[key])Object.defineProperty(globalThis,key,originals[key]);else delete globalThis[key];}}};
}

test('Canvas uses native impact instead of a duplicate particle burst and speed advances the clip once',()=>{
  const h=browserHarness();try{
    const native=new SourceImpactVfx({atlas:source()}),canvas=new ProceduralCombatCanvas(h.container,{nativeImpacts:native});
    canvas.speed=2;
    assert.equal(canvas.playPreset(resolveVfxSpec('melee-impact')).replaceLegacyImpact,true);
    assert.equal(canvas.pool.some(p=>p.active),false);
    h.step(50);assert.equal(h.draws,1);assert.ok(Math.abs(native.events[0].age-.1)<1e-9);
    h.step(50);assert.equal(native.active,1);h.step(50);assert.equal(native.active,0);
    assert.equal(h.scheduled.size,0);canvas.dispose();
  }finally{h.restore();}
});
test('Hidden tabs, particle disable, reduced motion and disposal discard transients while status indicators stay available',()=>{
  const h=browserHarness();try{
    const native=new SourceImpactVfx({atlas:source()}),canvas=new ProceduralCombatCanvas(h.container,{nativeImpacts:native});
    canvas.setPersistentStatuses('hero',.2,.6,['webbed']);canvas.playPreset(resolveVfxSpec('punch'));
    assert.ok(h.scheduled.size);h.document.hidden=true;h.listeners.get('visibilitychange')();
    assert.equal(h.scheduled.size,0);assert.equal(native.active,0);assert.equal(canvas.persistentStatuses.size,1);
    assert.equal(canvas.playPreset(resolveVfxSpec('punch')),undefined);
    h.document.hidden=false;h.listeners.get('visibilitychange')();assert.ok(h.scheduled.size);
    canvas.setEnabled(false);assert.equal(h.scheduled.size,0);assert.equal(canvas.persistentStatuses.size,1);
    canvas.setEnabled(true);canvas.playPreset(resolveVfxSpec('punch'));
    h.media.matches=true;for(const fn of h.motionListeners)fn();
    assert.equal(native.active,0);assert.equal(h.scheduled.size,0);
    const before=h.clears;canvas.setPersistentStatuses('hero',.2,.6,[]);assert.ok(h.clears>before);
    assert.equal(canvas.playPreset(resolveVfxSpec('punch')),undefined);
    canvas.dispose();assert.equal(h.listeners.size,0);assert.equal(h.motionListeners.size,0);assert.equal(h.scheduled.size,0);
  }finally{h.restore();}
});
test('Unavailable native art preserves the procedural fallback and its duration is not divided by speed twice',()=>{
  const h=browserHarness();try{
    const canvas=new ProceduralCombatCanvas(h.container,{nativeImpacts:new SourceImpactVfx({atlas:{peek:()=>null,request(){}}})});
    canvas.speed=2;
    assert.equal(canvas.playPreset(resolveVfxSpec('electric-shock')).replaceLegacyImpact,false);
    assert.ok(canvas.pool.some(p=>p.active));
    const duration=canvas.effects[0].duration;h.step(50);
    assert.equal(canvas.effects[0].duration,duration);assert.ok(Math.abs(canvas.effects[0].elapsed-.1)<1e-9);
    canvas.dispose();
  }finally{h.restore();}
});
test('VFX coordinator keeps phase callbacks, hit-stop and text while avoiding duplicate generic impact renderers',async()=>{
  const order=[],calls=[];
  const manager=Object.assign(Object.create(CombatVfxManager.prototype),{quality:'high',speed:1,scale:1,
    procedural:{playPreset:(_spec,opts)=>{calls.push(['source',opts.variant]);return {replaceLegacyImpact:true};}},
    effekseer:{play:()=>calls.push('legacy-gpu')},pixel:{play:()=>calls.push('legacy-pixel')},spawnFloatingText:()=>calls.push('text')});
  const spec=await manager.play('punch',{damageText:'10',variant:'damage',onPhase:phase=>order.push(phase),onHitStop:async ms=>calls.push(['stop',ms])});
  assert.equal(spec.id,'punch');assert.deepEqual(order,['anticipation','cast','travel','impact','reaction','dissolve']);
  assert.deepEqual(calls,[['source','damage'],'text',['stop',55]]);
});
test('Coordinator preserves legacy renderers when native art is unavailable, including effects with a separate travel layer',async()=>{
  const calls=[];
  const manager=Object.assign(Object.create(CombatVfxManager.prototype),{quality:'high',speed:1,scale:1,
    procedural:{playPreset:()=>({replaceLegacyImpact:false})},
    effekseer:{play:()=>calls.push('gpu')},pixel:{play:()=>calls.push('pixel')}});
  await manager.play('melee-impact');assert.deepEqual(calls,['gpu','pixel']);
  assert.equal(new SourceImpactVfx({atlas:source()}).play('electric-shock').replacesLegacy,false);
});
