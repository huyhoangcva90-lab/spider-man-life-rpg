import {techniques,makeTimeline,sampleTimeline} from '../../battle-lab/native-techniques.mjs';
import {sampleSequence} from '../../battle-lab/choreography.mjs';
import {notionCombatVisual} from '../game/NotionCombatVisuals.mjs';
import {comicCuePlan} from '../game/ComicCombatEffects.mjs';
import {ComicCombatLayer} from './ComicCombatLayer.mjs';
export class NotionArenaCanvas{
 constructor(stage){this.stage=stage;this.comic=new ComicCombatLayer(stage);this.reduced=matchMedia('(prefers-reduced-motion: reduce)');this.canvas=document.createElement('canvas');this.canvas.className='notion-native-canvas';this.canvas.setAttribute('aria-label','Hoạt ảnh chiến đấu Spider-Man');this.ctx=this.canvas.getContext('2d');this.ready=this.load();}
 async load(){try{const response=await fetch('/battle-lab/native-game.json');if(!response.ok)throw Error('No native sprites');this.game=await response.json();this.moves=techniques(this.game);this.image=new Image();this.image.src='/battle-lab/'+this.game.hero.texture;await this.image.decode();this.stage.prepend(this.canvas);this.stage.classList.add('has-native-arena');this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.stage);this.resize();this.tick=now=>{if(!this.canvas.isConnected)return;this.draw(now);this.frame=requestAnimationFrame(this.tick);};this.frame=requestAnimationFrame(this.tick);return true;}catch{return false;}}
 resize(){const box=this.stage.getBoundingClientRect();this.width=box.width;this.height=box.height;const dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.max(1,Math.round(box.width*dpr));this.canvas.height=Math.max(1,Math.round(box.height*dpr));this.ctx.setTransform(dpr,0,0,dpr,0,0);}
 finishAction(completed=false){const action=this.action;if(!action)return;clearTimeout(action.timer);this.action=null;delete this.canvas.dataset.playing;action.resolve(completed);}
 async play(skill,targetId,{impact=true}={}){if(!await this.ready||this.ko)return false;const visual=notionCombatVisual(skill),move=this.moves.find(m=>m.id===visual?.key);if(!move)return false;this.finishAction();this.comic.clear();const timeline=makeTimeline(this.game.hero,move);this.canvas.dataset.visual=visual.key;this.canvas.dataset.target=targetId||'';this.canvas.dataset.playing='true';return new Promise(resolve=>{this.action={move,visual,timeline,start:performance.now(),targetId,impact,cues:comicCuePlan(visual.effect,timeline,{impact,previous:this.comic.lastWord}),cueIndex:0,resolve};this.action.timer=setTimeout(()=>this.finishAction(true),Math.ceil(timeline.duration*1000)+32);});}
 draw(now){const ctx=this.ctx,w=this.width,h=this.height;if(document.hidden||!this.stage.offsetParent||!w||!h)return;ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  const scale=w<500?1.65:2.4,ground=h*.82,origin=w*.22;
  let x=origin,y=ground,frame=sampleSequence(this.game.hero,[this.ko?'Down':'Idle'],this.ko?100:now/1000,!this.ko);if(this.ko)this.finishAction();
  const action=this.action,reduced=this.reduced.matches;
  if(action){const elapsed=(now-action.start)/1000,total=action.timeline.duration; if(elapsed<=total){frame=sampleTimeline(this.game.hero,action.timeline,elapsed).frame;
    const foe=[...this.stage.querySelectorAll('[data-notion-enemy]')].find(n=>n.dataset.notionEnemy?.replaceAll('-','')===String(action.targetId).replaceAll('-',''));
    const box=foe?.getBoundingClientRect(),stage=this.stage.getBoundingClientRect(),target=box?box.x+box.width/2-stage.x:w*.72;
    const progress=Math.min(1,elapsed/Math.max(.1,total));
    while(action.cueIndex<action.cues.length&&action.cues[action.cueIndex].at<=elapsed){const cue=action.cues[action.cueIndex++];this.comic.show(cue,{x:cue.contact||['web','pull'].includes(cue.category)?target:origin,y:ground-(w<500?125:160),reduced});}
    if(!reduced){if(['impact','kick','launch','barrage','dash','pull'].includes(action.visual.effect))x=origin+Math.max(0,target-origin-80)*Math.sin(progress*Math.PI);if(action.move.air||action.visual.effect==='swing')y-=Math.sin(progress*Math.PI)*Math.min(110,h*.24);if(action.visual.effect==='dodge')x-=Math.sin(progress*Math.PI)*Math.min(55,w*.12);}
    if(['web','pull','swing'].includes(action.visual.effect)&&progress>.2&&progress<.85){ctx.strokeStyle='#d4f6fa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+25,y-70);ctx.lineTo(action.visual.effect==='swing'?x+45:target,action.visual.effect==='swing'?0:ground-60);ctx.stroke();}
    if(action.impact&&!reduced&&['impact','kick','barrage','launch'].includes(action.visual.effect)&&progress>.45&&progress<.7){ctx.save();ctx.translate(target,ground-55);ctx.strokeStyle='#ffe4a6';ctx.lineWidth=3;for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(19,0);ctx.stroke();}ctx.restore();}
   }else this.finishAction(true);}
  const [sx,sy,sw,sh]=frame.rect,[ox,oy]=frame.pos;ctx.drawImage(this.image,sx,sy,sw,sh,Math.round(x+ox*scale),Math.round(y+oy*scale),sw*scale,sh*scale);
 }
}
