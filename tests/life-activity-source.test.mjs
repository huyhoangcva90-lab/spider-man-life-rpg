import test from 'node:test';
import assert from 'node:assert/strict';
import { lifeObjectives, lifeSourceLive, lifeGuidance } from '../js/game/life/LifeActivitySource.mjs';
import { ActivityStateMachine, objectiveProgress } from '../js/game/life/ActivityState.mjs';

const id = '123456781234123412341234567890ab', day = '2027-01-01';
const habit = Object.freeze({ id:`notion_${id}`, rawId:id, title:'Đi bộ', today:true, done:true, streak:40 });
const withData = data => ({ data, connected:true, loading:false, readable:new Set(['quests','masterCalendar','habits','habitPlans','habitHistory']) });

test('Dated Daily evidence overrides Today, streak and missing or stale history', () => {
  const store = withData({habits:[habit]});
  assert.equal(lifeObjectives(store,'habits',day)[0].presentation.done,false);
  assert.equal(lifeObjectives(store,'habits',day)[0].presentation.status,'Idle');
  store.data.remoteHabitHistory = {[id]:['2026-12-31']};
  store.data.habitHistorySyncedAt = '2026-12-31T12:00:00Z';
  assert.equal(lifeObjectives(store,'habits',day)[0].presentation.status,'Idle');
  store.data.habitHistorySyncedAt = '2026-12-31T18:00:00Z'; // Already Jan 1 in Vietnam.
  assert.equal(lifeObjectives(store,'habits',day)[0].presentation.status,'Active');
  store.data.remoteHabitHistory[id].push(day);
  assert.equal(lifeObjectives(store,'habits',day)[0].presentation.done,true);
  assert.equal(lifeObjectives(store,'habits','2027-01-02')[0].presentation.status,'Idle');
  assert.equal(habit.today,true); assert.equal(habit.streak,40);
});

test('Habit uncheck, date rollover, Task reopening and source deletion revoke terminal presentation', () => {
  const store=withData({habits:[habit], remoteHabitHistory:{[id]:[day]},habitHistorySyncedAt:'2027-01-01T02:00:00Z'});
  const machine=new ActivityStateMachine();
  assert.equal(machine.update({quest:lifeObjectives(store,'habits',day)[0].presentation,reducedMotion:true}),'Success');
  store.data.remoteHabitHistory[id]=[];
  assert.equal(machine.update({quest:lifeObjectives(store,'habits',day)[0].presentation,reducedMotion:true}),'Working');
  assert.equal(machine.update({quest:lifeObjectives(store,'habits','2027-01-02')[0].presentation}),'Idle');
  store.data.tasks=[{id,title:'Task',done:true}];
  assert.equal(machine.update({quest:lifeObjectives(store,'tasks')[0].presentation,reducedMotion:true}),'Success');
  store.data.tasks=[{id,title:'Task',done:false,status:'Active'}];
  assert.equal(machine.update({quest:lifeObjectives(store,'tasks')[0].presentation,reducedMotion:true}),'Working');
  store.data.tasks=[];
  assert.equal(lifeObjectives(store,'tasks').length,0);
  assert.equal(machine.update({quest:null}),'Idle');
});

test('Planner numeric target is display data even at 100%, never completion or reward authority', () => {
  const record=Object.freeze({id,name:'Study plan',target:20,completed:20,progress:1});
  const item=lifeObjectives(withData({habitPlans:[record]}),'habitPlans')[0];
  assert.equal(objectiveProgress(item),1);
  const machine=new ActivityStateMachine();
  for(let i=0;i<10000;i++)machine.update({quest:item.presentation},.1);
  assert.equal(machine.state,'Idle'); assert.equal(item.presentation.done,false);
  assert.match(item.detail,/không tự/); assert.equal(record.completed,20);
  assert.equal('gold' in item,false); assert.equal('xp' in item,false);
});

test('Quest adapter retains real objective flags and rewards without inventing completion at full quantity', () => {
  const record=Object.freeze({id,title:'Read',status:'Active',done:false,currentAmount:20,targetAmount:20,xp:42,gold:9,objectiveChecks:Object.freeze({task:false,habit:null,focus:true})});
  const item=lifeObjectives(withData({quests:[record]}))[0];
  assert.deepEqual(item.checks,[['task',false],['focus',true]]);
  assert.equal(item.presentation.done,false); assert.equal(item.presentation.status,'Active');
  assert.match(item.reward,/42 XP · 9 Gold/); assert.equal(item.record,record);
  assert.equal(item.pageId,id);
});

test('Source live badge is collection-specific and Habit needs history as well as its list', () => {
  const store=withData({});store.readable=new Set(['quests','masterCalendar','habits']);
  assert.equal(lifeSourceLive(store,'quests'),true);assert.equal(lifeSourceLive(store,'tasks'),true);
  assert.equal(lifeSourceLive(store,'habits'),false);assert.equal(lifeSourceLive(store,'habitPlans'),false);
  store.readable.add('habitHistory');assert.equal(lifeSourceLive(store,'habits'),true);
  store.loading=true;assert.equal(lifeSourceLive(store,'quests'),false);
  store.loading=false;store.connected=false;assert.equal(lifeSourceLive(store,'quests'),false);
});

test('Missing, invalid and QA records cannot become real activities; advice follows observations', () => {
  assert.deepEqual(lifeObjectives(withData({}), 'invalid'),[]);
  const items=lifeObjectives(withData({tasks:[{id,title:'[QA] No'}, {id:'not-a-page',title:'Real',done:false,status:'Active'}, {id,title:'Archived',archived:true}]}),'tasks');
  assert.equal(items.length,1);assert.equal(items[0].pageId,null);
  assert.match(lifeGuidance(items[0],{focusRunning:true}),/bản lưu/);
  assert.match(lifeGuidance(items[0],{sourceLive:true,focusRunning:true}),/đang Focus/);
  assert.doesNotMatch(lifeGuidance(items[0],{sourceLive:true}),/bản lưu/);
  for(const status of ['Inbox','Upcoming','Available','Unknown'])assert.equal(lifeObjectives(withData({tasks:[{id,done:false,status}]}),'tasks')[0].presentation.status,'Idle');
});
