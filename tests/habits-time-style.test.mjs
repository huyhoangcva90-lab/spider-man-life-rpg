import test from 'node:test';import assert from 'node:assert/strict';
import {activityStyle,activityPaths} from '../life-reset/time/activity-style.mjs';
import {dailySleep,readDailySleep,previousSleepDay} from '../life-reset/time/notion-sleep.mjs';
import {dialEventLanes,firstFreeHour} from '../life-reset/time/calendar-model.mjs';
import {heatmapDates,habitHeatmap} from '../life-reset/personal/habit-heatmap.mjs';
const day='2026-12-13';
const sleep=(start,end)=>({id:'a'.repeat(32),properties:{Date:{date:{start:day}},'start (raw)':{date:{start}},'end (raw)':{date:{start:end}}}});
test('activity themes use instrument colors, Vietnamese names, and stable fallback icons',()=>{
 assert.equal(activityStyle('Tập đàn').icon,'guitar');assert.equal(activityStyle('TẬP ĐÀN PIANO').icon,'piano');
 assert.equal(activityStyle('Đọc sách').icon,'study');assert.equal(activityStyle('Ngủ sớm').icon,'sleep');
 const a=activityStyle('Một hoạt động mới');assert.deepEqual(a,activityStyle('Một hoạt động mới'));assert.ok(activityPaths[a.icon]);
 assert.notEqual(activityStyle('Gym').color,activityStyle('Tập đàn').color);
});
test('sleep uses actual cross-midnight timestamps, not checkboxes or a stale older night',()=>{
 const p=sleep('2026-12-12T23:15:00+07:00','2026-12-13T06:45:00+07:00');const r=dailySleep([p],day);
 assert.equal(r.state,'recorded');assert.equal(r.b-r.a,7.5*3600000);assert.equal(previousSleepDay('2026-01-01'),'2025-12-31');
 const yesterday=dailySleep([p],'2026-12-12');
 assert.equal(yesterday.segments[0].start,yesterday.a);
 assert.equal(yesterday.segments[0].end,Date.parse(day+'T00:00:00+07:00'));
 assert.equal(r.segments[0].start,yesterday.segments[0].end);
 assert.equal(r.segments[0].end,r.b);
 assert.equal(dailySleep([p],'2026-12-14').state,'missing');assert.equal(dailySleep([sleep(day,day)],day).state,'missing');
 assert.equal(dailySleep([sleep('2026-12-13T08:00:00+07:00','2026-12-13T06:00:00+07:00')],day).state,'missing');
 assert.equal(dailySleep([{properties:{'Sleep early':{checkbox:true}}}],day).state,'missing');
});
test('sleep query reads the adjacent Daily dates once to find either side of midnight',async()=>{
 let calls=0;await readDailySleep(day,async(url,opts)=>{calls++;assert.match(decodeURIComponent(url),/databases\/.*\/query/);assert.equal(opts.method,'POST');const body=JSON.parse(opts.body);assert.equal(body.filter.and[0].date.on_or_after,'2026-12-12');assert.equal(body.filter.and[1].date.on_or_before,'2026-12-14');return new Response(JSON.stringify({ok:true,data:{results:[],has_more:false}}));});assert.equal(calls,1);
});
test('the dial separates simultaneous activities and restores a full band when clear',()=>{
 const events=dialEventLanes([{id:'a',a:1,b:4},{id:'b',a:2,b:3},{id:'c',a:3,b:6},{id:'d',a:6,b:7}]);
 assert.deepEqual(events.map(e=>[e.id,e.lane,e.laneCount]),[['a',0,2],['b',1,2],['c',1,2],['d',0,1]]);
});
test('auto-fill starts on a free quarter-hour and stays on the selected date',()=>{
 const start=Date.parse(day+'T08:00:00+07:00'),minute=60000;
 const events=[{a:start,b:start+67*minute},{a:start,b:start+8*60*minute,allDay:true}];
 assert.equal(firstFreeHour(events,start,start+240*minute),start+75*minute);
 assert.equal(firstFreeHour(events,start,start+110*minute),null);
});
test('conflicting raw sleep dates use exact Daily display clocks with provenance, without changing source',()=>{
 const p=sleep('2026-12-12T12:00:00+07:00','2026-12-13T21:00:00+07:00');p.properties.start={formula:{string:'05:00'}};p.properties.end={formula:{string:'14:00'}};
 const original=structuredClone(p),r=dailySleep([p],day);assert.equal(r.state,'recorded');assert.equal(r.displayOnly,true);assert.equal(r.b-r.a,9*3600000);assert.equal(new Date(r.a).toISOString(),'2026-12-12T22:00:00.000Z');assert.deepEqual(p,original);
});
test('heatmaps include leap days and only color confirmed recorded history',()=>{
 assert.equal(heatmapDates('year','2024-05-01').length,366);assert.equal(heatmapDates('year','2100-01-01').length,365);assert.equal(heatmapDates('month','2024-02-01').length,29);
 const store={data:{habits:[{id:'a',title:'Read',color:'Blue'}],habitHistorySyncedAt:'now'},days:()=>['2026-12-01']};
 const args={store,state:{date:day,habitView:'month',search:''},esc:s=>String(s??''),colors:['#123456']};
 let html=habitHeatmap(args);assert.equal((html.match(/is-recorded/g)||[]).length,1);assert.match(html,/2026-12-01 · 1 lượt ghi nhận/);
 store.data.habitHistorySyncedAt=null;html=habitHeatmap(args);assert.doesNotMatch(html,/is-recorded/);assert.match(html,/chưa xác nhận/);
});
