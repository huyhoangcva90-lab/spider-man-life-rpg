const NS='http://www.w3.org/2000/svg';
const SHAPES=[
 '8,46 28,33 20,13 55,23 76,4 94,20 129,9 132,29 171,26 158,46 179,65 146,69 153,90 115,79 90,98 73,79 36,91 37,72 3,70 20,57',
 '6,30 44,29 52,8 78,22 111,6 117,25 173,17 161,45 180,68 140,70 133,94 101,81 72,97 57,78 14,90 21,63 2,58',
 '3,47 30,30 12,8 65,21 89,3 104,23 151,10 146,31 178,40 160,57 176,85 128,76 113,97 87,79 46,95 43,74 8,77 24,59'
];
export class ComicCombatLayer{
 constructor(stage){this.stage=stage;this.nodes=new Set();this.lastWord='';this.layer=document.createElement('div');this.layer.className='comic-combat-layer';this.layer.setAttribute('aria-hidden','true');stage.append(this.layer);}
 show(cue,{x,y,reduced=false}={}){
  while(this.nodes.size>=3)this.remove(this.nodes.values().next().value);
  const node=document.createElement('div');node.className='comic-combat-burst';node.dataset.category=cue.category;node.style.left=`${Math.max(70,Math.min(this.stage.clientWidth-70,x))}px`;node.style.top=`${Math.max(48,Math.min(this.stage.clientHeight-50,y))}px`;node.style.setProperty('--comic-tilt',`${cue.tilt}deg`);
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 184 104');
  const polygon=document.createElementNS(NS,'polygon');polygon.setAttribute('points',SHAPES[cue.variant%SHAPES.length]);svg.append(polygon);
  const text=document.createElementNS(NS,'text');text.setAttribute('x','92');text.setAttribute('y','57');text.setAttribute('text-anchor','middle');text.setAttribute('textLength',cue.word.length>7?'143':'125');text.setAttribute('lengthAdjust','spacingAndGlyphs');text.textContent=cue.word;svg.append(text);node.append(svg);this.layer.append(node);this.nodes.add(node);this.lastWord=cue.word;
  const base=`translate(-50%,-50%) rotate(${cue.tilt}deg)`;
  const animation=node.animate(reduced?[{opacity:1},{opacity:1,offset:.8},{opacity:0}]:[{opacity:0,transform:base+' scale(.65)'},{opacity:1,transform:base+' scale(1.08)',offset:.18},{opacity:1,transform:base+' scale(1)',offset:.72},{opacity:0,transform:base+' translateY(-8px) scale(1.02)'}],{duration:reduced?650:580,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
  animation.onfinish=()=>this.remove(node);return node;
 }
 remove(node){node.getAnimations().forEach(a=>a.cancel());node.remove();this.nodes.delete(node);}
 clear(){for(const node of this.nodes)this.remove(node);}
}
