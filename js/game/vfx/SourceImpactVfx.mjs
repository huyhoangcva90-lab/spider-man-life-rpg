import { SourceVfxAtlas, sourceClipDuration } from './SourceVfxAtlas.mjs';

const bind = (clip, scale = 1, replacesLegacy = true) => Object.freeze({pack:'hit',clip,scale,replacesLegacy});
// Visual event names only. No status application, damage inference or KO guessing.
export const SOURCE_IMPACT_BINDINGS = Object.freeze({
  'melee-impact':bind('Hitspark1'),punch:bind('Hitspark1'),
  'critical-hit':bind('Hitspark1',1.25),
  'fire-burn':bind('Firespark1'),
  'electric-shock':bind('Electricspark1',1,false),
  'electric-web':bind('Electricspark1',1,false),
  'energy-cosmic':bind('Cosmicspark1',1,false),
  block:bind('Blockspark1'),parry:bind('Parryspark1'),
  'shield-break':bind('Reinforcedbreak',.85)
});

export class SourceImpactVfx {
  constructor({atlas=new SourceVfxAtlas()}={}) {this.atlas=atlas;this.events=[];}
  get active(){return this.events.length;}
  play(id,{xRatio=.5,yRatio=.5,scale=1,variant='damage',limit=24}={}){
    if(['miss','dodged'].includes(variant))return null;
    const binding=SOURCE_IMPACT_BINDINGS[['blocked','absorbed'].includes(variant)?'block':id];
    if(!binding)return null;
    const asset=this.atlas.peek(binding.pack),clip=asset?.pack.clips[binding.clip];
    const duration=sourceClipDuration(clip);
    if(!clip?.visible||!duration){this.atlas.request(binding.pack);return null;}
    if(![xRatio,yRatio,scale].every(Number.isFinite))return null;
    const cap=Math.max(1,Math.min(24,Math.floor(limit)||1));
    if(this.events.length>=cap)this.events.splice(0,this.events.length-cap+1);
    this.events.push({binding,age:0,duration,xRatio,yRatio,scale});
    return binding;
  }
  paint(ctx,delta,width,height){
    let drawn=0,lastClip=null;
    const dt=Number.isFinite(delta)?Math.max(0,delta):0;
    this.events=this.events.filter(event=>{
      event.age+=dt;
      if(event.age>=event.duration)return false;
      const binding=event.binding;
      if(this.atlas.draw(ctx,binding.pack,binding.clip,event.age,event.xRatio*width,event.yRatio*height,
        {scale:Math.max(.5,Math.min(2.5,width/480))*event.scale*binding.scale,loop:false})){
        drawn++;lastClip=binding.clip;
      }
      return true;
    });
    return {drawn,lastClip};
  }
  clear(){this.events=[];}
}
