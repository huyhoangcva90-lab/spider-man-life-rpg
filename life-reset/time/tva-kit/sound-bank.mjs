// Original short UI cues, not audio extracted from Loki or a musical score.
export const cues=Object.freeze({
 key:{duration:.09,notes:[[0,.07,380,260,.18,'square']]},
 open:{duration:.28,notes:[[0,.24,160,620,.18,'sine'],[.07,.16,320,950,.08,'triangle']]},
 close:{duration:.2,notes:[[0,.17,540,150,.15,'triangle']]},
 scan:{duration:.32,notes:[[0,.08,560,560,.12,'square'],[.13,.08,720,720,.12,'square']]},
 confirm:{duration:.36,notes:[[0,.12,440,440,.15,'triangle'],[.14,.18,660,660,.14,'sine']]},
 warning:{duration:.4,notes:[[0,.13,210,180,.16,'triangle'],[.2,.13,210,180,.16,'triangle']]},
 stamp:{duration:.14,notes:[[0,.10,120,45,.22,'triangle'],[0,.025,730,190,.07,'square']]},
});
export function synthesizeCue(name,rate=24000){
 const cue=cues[name];if(!cue)throw Error('Unknown cue');const pcm=new Float32Array(Math.ceil(cue.duration*rate));
 for(const [start,duration,from,to,level,wave]of cue.notes){let phase=0;for(let i=0;i<Math.floor(duration*rate);i++){const t=i/rate,u=t/duration,index=Math.round(start*rate)+i;if(index>=pcm.length)break;const hz=from+(to-from)*u;phase+=hz/rate;const sine=Math.sin(2*Math.PI*phase),sample=wave==='square'?Math.tanh(sine*4):wave==='triangle'?2/Math.PI*Math.asin(sine):sine;const envelope=Math.min(1,t/.006)*Math.min(1,(duration-t)/.025)*Math.exp(-u*2);pcm[index]+=sample*level*envelope;}}
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.max(-.8,Math.min(.8,pcm[i]));return pcm;
}
export function wavBytes(name){const rate=24000,pcm=synthesizeCue(name,rate),buffer=new ArrayBuffer(44+pcm.length*2),v=new DataView(buffer),str=(at,s)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,pcm.length*2,true);pcm.forEach((x,i)=>v.setInt16(44+i*2,Math.round(x*32767),true));return new Uint8Array(buffer);}
export function createSfx({visible=()=>!document.hidden}={}){
 let context,gain,armed=false,enabled=false,volume=.12,last=-Infinity,generation=0;const buffers=new Map(),voices=new Set();
 function stopVoices(){for(const source of voices){try{source.stop();source.disconnect();}catch{}}voices.clear();}
 function configure(options){generation++;enabled=!!options.sound;volume=Math.max(0,Math.min(.3,Number(options.volume)||0));if(gain)gain.gain.value=volume;if(!enabled||volume===0){stopVoices();armed=false;if(context?.state==='running')void context.suspend().catch(()=>{});}}
 function arm(){if(!enabled||volume===0||!visible()||!navigator.userActivation?.isActive)return false;const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;try{if(!context){context=new Audio();gain=context.createGain();gain.gain.value=volume;gain.connect(context.destination);}armed=true;const requested=generation;void context.resume().then(()=>{if(requested!==generation&&(!enabled||volume===0||!visible()))return context.suspend();}).catch(()=>{armed=false;});return true;}catch{return false;}}
 async function play(name){if(!cues[name]||!enabled||volume===0||document.hidden||!visible())return false;if(!armed&&!arm())return false;const attempt=generation;if(performance.now()-last<60)return false;last=performance.now();try{if(context.state==='suspended')await context.resume();if(attempt!==generation||!enabled||!armed||document.hidden||!visible()||context.state!=='running'||voices.size>=3)return false;let b=buffers.get(name);if(!b){const pcm=synthesizeCue(name);b=context.createBuffer(1,pcm.length,24000);b.copyToChannel(pcm,0);buffers.set(name,b);}const source=context.createBufferSource();source.buffer=b;source.connect(gain);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();};source.start();return true;}catch{return false;}}
 function pause(){generation++;stopVoices();if(context?.state==='running')void context.suspend().catch(()=>{});}
 function hidden(){if(document.hidden){generation++;stopVoices();}}
 document.addEventListener('visibilitychange',hidden);
 return {configure,arm,play,pause,get enabled(){return enabled;},get armed(){return armed;},destroy(){generation++;stopVoices();armed=false;enabled=false;document.removeEventListener('visibilitychange',hidden);void context?.close().catch(()=>{});}};
}
