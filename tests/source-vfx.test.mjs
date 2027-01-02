import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { SourceVfxAtlas, sampleSourceFrame, sourceClipDuration } from '../js/game/vfx/SourceVfxAtlas.mjs';
import { PixelStatusVFX } from '../battle-lab/PixelStatusVFX.mjs';
import { encodeRgbaPng } from '../tools/lib/rgba-png.mjs';

const manifest=JSON.parse(fs.readFileSync(new URL('../data/source-vfx-manifest.json',import.meta.url)));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const resources=()=>({manifest:null,manifestPromise:null,ready:new Map(),loads:new Map(),failures:new Map()});
function decodePng(bytes){
  assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20),chunks=[];
  for(let at=8;at<bytes.length;){const size=bytes.readUInt32BE(at),name=bytes.toString('ascii',at+4,at+8);if(name==='IDAT')chunks.push(bytes.subarray(at+8,at+8+size));at+=size+12;}
  const filtered=inflateSync(Buffer.concat(chunks)),rows=[];
  for(let y=0;y<height;y++){const at=y*(width*4+1);assert.equal(filtered[at],0);rows.push(filtered.subarray(at+1,at+1+width*4));}
  return {width,height,rgba:Buffer.concat(rows)};
}
function context(){const draws=[];return {draws,globalAlpha:1,marks:0,save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){this.marks++;},fillRect(){this.marks++;},drawImage(...args){draws.push(args);}};}

test('15 native atlases retain source RGBA, source durations and valid frame rectangles',()=>{
  assert.equal(Object.keys(manifest.packs).length,15);
  for(const pack of Object.values(manifest.packs)){
    const bytes=fs.readFileSync(new URL('../'+pack.image,import.meta.url)),decoded=decodePng(bytes);
    assert.equal(sha(bytes),pack.pngSHA256);assert.equal(sha(decoded.rgba),pack.rgbaSHA256);
    assert.equal(decoded.width,pack.width);assert.equal(decoded.height,pack.height);
    for(const clip of Object.values(pack.clips)){
      assert.ok(sourceClipDuration(clip)>0);
      for(const frame of clip.frames){
        const [x,y,w,h]=frame.rect;assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=pack.width&&y+h<=pack.height);
        assert.equal(frame.textureId,0);assert.equal(frame.pos.length,2);
      }
    }
  }
  assert.equal(manifest.packs.burn.clips.Active.visible,false);
  assert.ok(manifest.omitted.some(x=>x.id==='speedlines'));
  assert.ok(manifest.omitted.some(x=>x.id==='cosmic-hold'));
});

test('PNG conversion preserves transparent and opaque RGBA without palette conversion',()=>{
  const source={width:2,height:2,rgba:Buffer.from([17,31,49,0,255,120,80,255,1,2,3,90,200,201,202,180])};
  assert.deepEqual(decodePng(encodeRgbaPng(source)),source);
  assert.throws(()=>encodeRgbaPng({...source,rgba:Buffer.alloc(3)}),/Invalid RGBA/);
});

test('Frame sampling respects unequal timing, original loop points, one-shot end and marker clips',()=>{
  const clip={loopFrame:1,cycleOnLastFrame:true,frames:[{duration:.1,id:0},{duration:.2,id:1},{duration:.3,id:2}]};
  assert.equal(sampleSourceFrame(clip,.05).id,0);assert.equal(sampleSourceFrame(clip,.15).id,1);
  assert.equal(sampleSourceFrame(clip,.4).id,2);assert.equal(sampleSourceFrame(clip,.65).id,1);
  assert.equal(sampleSourceFrame(clip,.65,{loop:false}),null);
  assert.equal(sampleSourceFrame({frames:[{duration:0}]},1),null);
  assert.equal(sampleSourceFrame(clip,Infinity),null);
});

test('Lazy atlas requests coalesce and failure does not cause a per-frame retry storm',async()=>{
  let reads=0,images=0;
  const atlas=new SourceVfxAtlas({resources:resources(),fetcher:async()=>{reads++;return {ok:true,json:async()=>manifest};},imageLoader:async()=>{images++;return {};}});
  const a=atlas.preload('webbed'),b=atlas.preload('webbed');assert.equal(a,b);
  await Promise.all([a,b,atlas.preload('regen')]);assert.equal(reads,1);assert.equal(images,2);
  let failures=0;
  const failed=new SourceVfxAtlas({resources:resources(),fetcher:async()=>{failures++;throw Error('offline');},imageLoader:async()=>({})});
  await assert.rejects(failed.preload('webbed'),/offline/);
  for(let i=0;i<100;i++)assert.equal(failed.draw(context(),'webbed','Active',0,0,0),false);
  assert.equal(failures,1);
  await assert.rejects(failed.retry('webbed'),/offline/);assert.equal(failures,2);
});

test('Default browser transport keeps the Window receiver instead of invoking fetch as an atlas method',async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=function(){assert.equal(this,globalThis);return Promise.resolve({ok:true,json:async()=>manifest});};
    const atlas=new SourceVfxAtlas({resources:resources(),imageLoader:async()=>({})});
    assert.equal((await atlas.preload('webbed')).pack,manifest.packs.webbed);
  }finally{globalThis.fetch=original;}
});

test('Native status playback uses source apply/loop/end timing and a static reduced-motion frame',async()=>{
  const atlas=new SourceVfxAtlas({resources:resources(),fetcher:async()=>({ok:true,json:async()=>manifest}),imageLoader:async()=>({})});
  await atlas.preload('webbed');const ctx=context();
  const start=manifest.packs.webbed.clips.Start,active=manifest.packs.webbed.clips.Active;
  assert.equal(atlas.drawStatus(ctx,'Webbed',400,350,{age:.02,phase:'apply'}),true);
  assert.deepEqual(ctx.draws.at(-1).slice(1,5),sampleSourceFrame(start,.02,{loop:false}).rect);
  atlas.drawStatus(ctx,'Webbed',400,350,{age:sourceClipDuration(start)+.15,phase:'loop'});
  assert.deepEqual(ctx.draws.at(-1).slice(1,5),sampleSourceFrame(active,.15,{loop:true}).rect);
  atlas.drawStatus(ctx,'Webbed',400,350,{age:99,phase:'apply',reduced:true});
  assert.deepEqual(ctx.draws.at(-1).slice(1,5),active.frames[0].rect);
  const count=ctx.draws.length;
  assert.equal(atlas.drawStatus(ctx,'Webbed',400,350,{age:999,phase:'expire'}),true);
  assert.equal(ctx.draws.length,count);
  assert.equal(atlas.drawStatus(ctx,'Web Buildup',400,350,{age:1}),false);
});

test('Status adapter observes existing effects without creating, completing or prolonging them',()=>{
  const calls=[],native={drawStatus(...args){calls.push(args);return args[1]==='Webbed';}};
  const visuals=new PixelStatusVFX({native}),ctx=context();
  const web=Object.freeze({name:'Webbed',remaining:1,stacks:1});
  visuals.paint(ctx,'enemy-a',[web],400,300,0);visuals.paint(ctx,'enemy-a',[web],440,310,.8);
  assert.equal(calls.at(-1)[4].age,.8);assert.equal(calls.at(-1)[2],440);
  visuals.paint(ctx,'enemy-a',[],440,310,1);assert.equal(calls.at(-1)[4].phase,'expire');
  visuals.paint(ctx,'enemy-a',[],440,310,1.5);assert.equal(visuals.actors.get('enemy-a').states.size,0);
  assert.equal(web.remaining,1);assert.equal(web.stacks,1);
  visuals.paint(ctx,'enemy-b',[{name:'Frozen',remaining:1}],500,300,2);assert.ok(ctx.marks>0);
  visuals.paint(ctx,'enemy-b',[web],500,300,3,{alive:false});assert.equal(visuals.actors.has('enemy-b'),false);
});
