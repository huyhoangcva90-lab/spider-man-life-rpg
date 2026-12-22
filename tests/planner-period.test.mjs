import test from 'node:test';
import assert from 'node:assert/strict';
import {quotaDue} from '../server/planner-period.mjs';
test('3/week spreads three checks through the week without assigning seven completions',()=>{
 let checks=0;const days=[];
 for(let day=0;day<7;day++)if(quotaDue({frequency:3,periodDays:7,elapsedDays:day,checks})){days.push(day);checks++;}
 assert.deepEqual(days,[0,2,4]);assert.equal(checks,3);
});
test('6/week and 3/month keep their original quotas',()=>{
 for(const [frequency,periodDays]of [[6,7],[3,31],[3,28]]){
  let checks=0;for(let day=0;day<periodDays;day++)if(quotaDue({frequency,periodDays,elapsedDays:day,checks}))checks++;
  assert.equal(checks,frequency);
 }
});
test('Zero frequency, unlinked/expired/paused periods and checked days never become mandatory work',()=>{
 const input={frequency:3,periodDays:7,elapsedDays:0};
 for(const override of [{frequency:0},{linked:false},{active:false},{doneToday:true},{elapsedDays:7},{elapsedDays:-1}])assert.equal(quotaDue({...input,...override}),false);
 assert.equal(quotaDue({...input,checks:1}),false);
});
