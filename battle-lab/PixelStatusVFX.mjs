import { SourceVfxAtlas } from '../js/game/vfx/SourceVfxAtlas.mjs';

const groups = {
  web: ['Webbed','Web Buildup','Marked','Marked / Spider-Tracer'],
  ice: ['Freeze','Frozen','Chill','Chilled','Slow'],
  fire: ['Burn','Rage','Enraged','Volatile'],
  electric: ['Shock','Disrupt'],
  poison: ['Poison','Corrosion','Seeded / Leech','Tainted','Corrupted','Corruption Buildup','Void Seal'],
  blood: ['Bleed'],
  stun: ['Stun','Confusion','Charm','Broken','Stagger'],
  shield: ['Barrier','Shield','Guarded','Reflect'],
  heal: ['Regeneration','Heal','Healing Amplification'],
  aura: ['Strengthened','Strength','Aura','Spider-Sense','Ultimate'],
  motion: ['Tailwind','Speed','Airborne','Knockback'],
  smoke: ['Smoke','Stealth'],
  fracture: ['Break','Break Buildup','Burst','Explosion','Armor Break','Vulnerable','Exposed','Weaken','Weakened','Anti-Heal','Doom','Sonic Weakness','Wet']
};
const colors = {web:'#ecddfd',ice:'#a3e7ff',fire:'#ff9558',electric:'#fbe285',poison:'#d69bf5',blood:'#ff687a',stun:'#ffdf82',shield:'#85e7cc',heal:'#9beca6',aura:'#ffbd79',motion:'#bcd4ff',smoke:'#b2a9bf',fracture:'#ffc18e'};
export const PIXEL_STATUS_REGISTRY = Object.freeze(Object.fromEntries(Object.entries(groups).flatMap(([family,names])=>names.map(name=>[name,{family,color:colors[family]}]))));

const specFor = name => PIXEL_STATUS_REGISTRY[name] || {family:'status',color:'#e6d3ad'};
const transientTime = .33;

function line(ctx, points, close = false) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  if (close) ctx.closePath();
  ctx.stroke();
}

function drawStatus(ctx, family, x, y, time, size, quality, phase) {
  if (family === 'web') {
    for (let i=0;i<4;i++) {
      const at=y-24-i*16;
      line(ctx,[[x-37,at],[x-17,at-11],[x+24,at+2],[x+37,at-6]]);
      line(ctx,[[x-34,at-12],[x-1,at+2],[x+29,at-13]]);
    }
  } else if (family === 'ice') {
    for (const side of [-1,1]) {
      const points=[[x+side*12,y-2],[x+side*18,y-38],[x+side*43,y-67],[x+side*47,y-32],[x+side*38,y-4]];
      line(ctx,points,true);
      line(ctx,[[x+side*43,y-67],[x+side*33,y-28],[x+side*38,y-4]]);
    }
  } else if (family === 'shield') {
    line(ctx,[[x-44,y-83],[x,y-103],[x+44,y-83],[x+43,y-32],[x,y-7],[x-43,y-32]],true);
  } else if (family === 'electric') {
    const jump=Math.floor(time*10)%3*3;
    for (const side of [-1,1]) line(ctx,[[x+side*23,y-91+jump],[x+side*39,y-73+jump],[x+side*27,y-64],[x+side*49,y-46]]);
  } else if (family === 'stun') {
    for(let i=0;i<3;i++) {
      const cx=x-25+i*25,cy=y-114-(i%2)*8;
      ctx.fillRect(cx-2,cy-5,4,10);ctx.fillRect(cx-5,cy-2,10,4);
    }
  } else if (family === 'motion') {
    for(let i=0;i<4;i++)ctx.fillRect(x-61+i*6,y-24-i*11,16+i*2,2);
  } else {
    const count=quality==='low'?3:quality==='high'?8:5;
    for(let i=0;i<count;i++) {
      const rise=(Math.floor(time*20+i*7)%23)*3;
      const px=x-40+(i*19%83),py=y-9-rise;
      const block=family==='smoke'?7:family==='fire'?5:4;
      ctx.fillRect(px,py,block,block);
      if(family==='heal') {ctx.fillRect(px-3,py+1,block+6,2);ctx.fillRect(px+1,py-3,2,block+6);}
    }
  }
  if(phase!=='loop') {
    const edge=Math.round(48+size*22);
    for(const side of [-1,1])ctx.fillRect(x+side*edge,y-59+(phase==='expire'?size*40:-size*23),4,4);
  }
}

export class PixelStatusVFX {
  constructor({ native = new SourceVfxAtlas() } = {}) { this.actors=new Map();this.quality='medium';this.native=native; }
  trigger(actorId,name,now) {
    const actor=this.actors.get(actorId);
    if(actor)actor.triggers.set(name,now);
  }
  retain(ids) {
    for(const id of this.actors.keys())if(!ids.has(id))this.actors.delete(id);
  }
  clear(){this.actors.clear();}
  paint(ctx,id,effects,x,y,now,{reduced=false,alive=true}={}) {
    if(!alive){this.actors.delete(id);return;}
    let actor=this.actors.get(id);
    if(!actor){actor={states:new Map(),triggers:new Map()};this.actors.set(id,actor);}
    const current=new Set(effects.filter(effect=>effect.remaining>0||effect.stacks>0||effect.meter>0||effect.potency>0||effect.skipPending||effect.critPending).map(effect=>effect.name));
    for(const name of current)if(!actor.states.has(name)||actor.states.get(name).end!==null)actor.states.set(name,{start:now,end:null});
    for(const [name,state] of actor.states)if(!current.has(name)&&state.end===null)state.end=now;
    const draw=(name,phase,progress,age)=>{
      if(reduced&&phase==='expire')return;
      const {family,color}=specFor(name);
      ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
      ctx.globalAlpha=phase==='expire'?(1-progress)*.65:phase==='loop'?.72:1-progress*.3;
      if(this.native?.drawStatus(ctx,name,Math.round(x),Math.round(y),{age,phase,reduced})) { ctx.restore();return; }
      drawStatus(ctx,family,Math.round(x),Math.round(y),reduced?0:now,progress,this.quality,reduced?'loop':phase);
      ctx.restore();
    };
    for(const [name,state] of actor.states){
      if(state.end!==null){
        const progress=(now-state.end)/transientTime;
        if(progress>=1)actor.states.delete(name);else draw(name,'expire',progress,now-state.end);
      }else{
        const progress=(now-state.start)/transientTime;
        draw(name,progress>=1?'loop':'apply',Math.min(1,progress),now-state.start);
      }
    }
    for(const [name,when] of actor.triggers){
      const progress=(now-when)/transientTime;
      if(progress>=1)actor.triggers.delete(name);else draw(name,'trigger',progress,now-when);
    }
  }
}
