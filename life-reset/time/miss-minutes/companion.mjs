// Unmodified fan atlas by Nikeru8. See ATTRIBUTION.md and sources.json.
export const motions=Object.freeze({
 idle:{row:0,frames:7,fps:3},'running-right':{row:1,frames:8,fps:8},
 'running-left':{row:2,frames:8,fps:8},waving:{row:3,frames:4,fps:5},
 jumping:{row:4,frames:5,fps:7},failed:{row:5,frames:8,fps:3},
 waiting:{row:6,frames:6,fps:4},running:{row:7,frames:6,fps:5},review:{row:8,frames:6,fps:4},
});
export function companionMarkup(){return '<button type="button" class="mm-companion" aria-label="Say hello to Miss Minutes" title="Miss Minutes · Say hello"><span class="mm-sprite" aria-hidden="true"></span><svg class="mm-fallback" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg></button>';}
export function createCompanion({visible=()=>!document.hidden,onInteract=()=>{}}={}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),url=new URL('./spritesheet.webp',import.meta.url).href;
 let node,loaded=false,failed=false,loading,timer,frame=0,state='idle',base='idle',until=0,look=null,lastLoading=false;
 const stop=()=>{clearTimeout(timer);timer=null;};
 function paint(){if(!node||!loaded)return;const motion=motions[state],row=look===null?motion.row:9+Math.floor(look/8),col=look===null?frame:look%8;node.dataset.motion=look===null?state:'look';node.querySelector('.mm-sprite').style.backgroundPosition=`${-col*48}px ${-row*52}px`;}
 function tick(){stop();if(!node?.isConnected||!loaded||document.hidden)return;if(!visible()){timer=setTimeout(tick,1200);return;}if(until&&performance.now()>=until){until=0;state=base;frame=0;look=null;}paint();if(reduced.matches){if(until)timer=setTimeout(tick,Math.max(20,until-performance.now()));return;}frame=(frame+1)%motions[state].frames;timer=setTimeout(tick,1000/motions[state].fps);}
 function play(name,{duration=0}={}){if(!motions[name])return;state=name;frame=0;look=null;until=duration?performance.now()+duration:0;tick();}
 function ensure(){if(loaded||failed)return Promise.resolve();if(loading)return loading;loading=new Promise(resolve=>{const img=new Image();img.onload=()=>{loaded=true;if(node){node.classList.add('mm-ready');node.querySelector('.mm-sprite').style.backgroundImage=`url("${url}")`;}tick();resolve();};img.onerror=()=>{failed=true;resolve();};img.src=url;});return loading;}
 function attach(target,{busy=false,unavailable=false}={}){
  node=target;stop();if(!node)return;
  base=busy?'running':unavailable?'failed':'idle';
  node.dataset.status=busy?'loading':unavailable?'unavailable':'ready';
  if(!until)state=base;
  if(lastLoading&&!busy&&!unavailable)play('waving',{duration:1600});lastLoading=busy;
  node.title=busy?'Miss Minutes · Reading calendar':unavailable?'Miss Minutes · Calendar unavailable':'Miss Minutes · Say hello';
  if(loaded){node.classList.add('mm-ready');node.querySelector('.mm-sprite').style.backgroundImage=`url("${url}")`;}
  node.onclick=()=>{void ensure();play('waving',{duration:1800});onInteract(node);};
  node.onpointerenter=()=>play('jumping',{duration:1500});node.onfocus=()=>play('waving',{duration:1500});
  tick();
  if(!loading&&!loaded&&!failed){if('requestIdleCallback'in window)requestIdleCallback(()=>void ensure(),{timeout:1800});else setTimeout(()=>void ensure(),300);}
 }
 function lookAt(direction){look=((Math.round(direction)%16)+16)%16;stop();paint();}
 const wake=()=>tick();document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',wake);
 return {attach,play,lookAt,ensure,destroy(){stop();node=null;document.removeEventListener('visibilitychange',wake);reduced.removeEventListener('change',wake);}};
}
