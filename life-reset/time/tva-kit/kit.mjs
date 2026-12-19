import {createSfx} from './sound-bank.mjs?build=time-shell-7';
export function createTvaKit({visible=()=>!document.hidden}={}){
 const key='spider_time_tva_v1',sfx=createSfx({visible}),reduced=matchMedia('(prefers-reduced-motion: reduce)');let options={theme:true,sound:false,volume:.12};
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved)options={theme:saved.theme===true,sound:saved.sound===true,volume:Number.isFinite(saved.volume)?Math.max(0,Math.min(.3,saved.volume)):.12};}catch{}
 const appearance=new URLSearchParams(location.search).get('appearance');if(appearance==='tva'||appearance==='classic')options.theme=appearance==='tva';
 function apply(){document.documentElement.dataset.tva=String(options.theme);sfx.configure(options);}
 function configure(next){options={theme:next.theme===true,sound:next.sound===true,volume:Number.isFinite(next.volume)?Math.max(0,Math.min(.3,next.volume)):.12};try{localStorage.setItem(key,JSON.stringify(options));}catch{}apply();if(options.sound)sfx.arm();}
 function effect(name,target){if(!options.theme||reduced.matches||!target?.animate)return;const frames=name==='stamp'?[{transform:'scale(1.03)',opacity:.5},{transform:'scale(1)',opacity:1}]:name==='scan'?[{opacity:.75},{opacity:1}]:[{opacity:.7,transform:'translateY(3px)'},{opacity:1,transform:'none'}];target.animate(frames,{duration:name==='scan'?220:160,easing:'ease-out'});}
 function feedback(name,target){effect(name,target);sfx.play(name);}
 apply();return {get options(){return {...options};},configure,feedback,effect,sfx};
}
