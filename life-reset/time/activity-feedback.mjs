// Event phases describe source timestamps, never completion/reward writes.
export function activityPhase({start,end},now=Date.now()){
 return now<start?'upcoming':now<end?'active':'ended';
}
export const activityReactions=Object.freeze({
 upcoming:{motion:'waiting',cue:'open',label:'Coming up'},
 active:{motion:'running',cue:'confirm',label:'In progress'},
 ended:{motion:'review',cue:'stamp',label:'Time elapsed'},
});
