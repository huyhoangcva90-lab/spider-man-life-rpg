// Source-timed idle strips; older authored proxy strips retain their 8 fps cadence.
export function idleFrame(animation,age,reduced=false){
 const count=animation?.frames;if(!Number.isSafeInteger(count)||count<1||reduced||!Number.isFinite(age)||age<0)return 0;
 const durations=animation.durations;
 if(!Array.isArray(durations)||durations.length!==count||durations.some(d=>!Number.isFinite(d)||d<=0))return Math.floor(age*8)%count;
 const loop=Number.isSafeInteger(animation.loopFrame)&&animation.loopFrame>=0&&animation.loopFrame<count?animation.loopFrame:0;
 const total=durations.reduce((sum,n)=>sum+n,0),lead=durations.slice(0,loop).reduce((sum,n)=>sum+n,0);
 let time=age>=total?lead+(age-total)%(total-lead):age;
 for(let i=0;i<count;i++){if(time<durations[i])return i;time-=durations[i];}return count-1;
}
