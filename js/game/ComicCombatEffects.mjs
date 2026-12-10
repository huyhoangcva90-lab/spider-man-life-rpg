// Onomatopoeia describes motion/contact, never damage, crits or battle outcomes.
const WORDS=Object.freeze({
 impact:['POW!','THOK!','BAM!'],kick:['WHAM!','THWAK!','KRAK!'],launch:['WHUMP!','KRAK!','KAPOW!'],
 barrage:['BAM! BAM!','POW!','THWAK!'],web:['THWIP!','FWIP!','THWIPP!'],pull:['YANK!','ZIP!','THWIP!'],
 dodge:['SWISH!','WHOOSH!','FWOOSH!'],dash:['ZIP!','FWOOSH!','WHOOSH!'],swing:['WHOOSH!','SWISH!','ZIP!']
});
export function comicCuePlan(effect,timeline,{impact=true,random=Math.random,previous=''}={}){
 if(!WORDS[effect]||!Number.isFinite(timeline?.duration)||timeline.duration<=0)return [];
 const contact=['impact','kick','launch','barrage'].includes(effect);
 const category=contact&&!impact?'dodge':effect;
 const wanted=contact&&impact?'hit':['web','pull'].includes(effect)?'shoot':null;
 let times=wanted?(timeline.events||[]).filter(e=>e.type===wanted&&Number.isFinite(e.time)&&e.time>=0&&e.time<timeline.duration).map(e=>e.time):[];
 if(!times.length)times=[timeline.duration*(wanted==='shoot'?.28:.48)];
 times=[...new Set(times)].sort((a,b)=>a-b).filter((time,i,list)=>!i||time-list[i-1]>=.12);
 if(times.length>3)times=[times[0],times[Math.floor(times.length/2)],times.at(-1)];
 let last=previous;
 return times.map(at=>{const choices=WORDS[category].filter(w=>w!==last),r=Math.max(0,Math.min(.999999,Number(random())||0)),word=choices[Math.floor(r*choices.length)];last=word;return {at,word,category,contact:contact&&impact,variant:Math.floor(r*3),tilt:(r-.5)*18};});
}
