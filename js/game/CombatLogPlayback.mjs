import {cleanId} from '../integrations/notion/NotionGameAuthority.mjs';

// Only committed live outcomes may drive combat playback. QA and failures are not hits.
export function combatResolution(log={}){
 if(String(log['V4 Mode']||'').toLowerCase()==='qa')return 'qa';
 const status=String(log['Resolution Status']||'').trim().toLowerCase();
 if(['applied','resolved'].includes(status))return 'applied';
 if(status==='rejected')return 'rejected';
 if(['error','reconcile'].includes(status))return 'error';
 return 'waiting';
}
export function battleLogs(logs=[],battleId){
 return logs.filter(log=>!battleId||log['Battle ID']===battleId);
}
const timestamp=log=>Date.parse(log.createdAt)||0;
export class CombatLogTracker{
 constructor(){this.reset();}
 reset(){this.initialized=false;this.battleId=null;this.known=new Set();this.played=new Set();this.newest=0;}
 update(logs=[],battleId){
  if(this.battleId!==(battleId||null)){this.reset();this.battleId=battleId||null;}
  const ordered=battleLogs(logs,battleId).slice().reverse().sort((a,b)=>timestamp(a)-timestamp(b));
  const fresh=[];
  for(const log of ordered){
   const id=cleanId(log.id);if(!id)continue;
   if(combatResolution(log)==='applied'){
    if(this.initialized&&!this.played.has(id)&&(this.known.has(id)||!timestamp(log)||timestamp(log)>=this.newest))fresh.push(log);
    this.played.add(id);
   }
   this.known.add(id);
  }
  this.newest=Math.max(this.newest,...ordered.map(timestamp));this.initialized=true;
  // Bound memory; the timestamp watermark prevents evicted old rows replaying.
  for(const set of [this.known,this.played])while(set.size>500)set.delete(set.values().next().value);
  return fresh;
 }
}
