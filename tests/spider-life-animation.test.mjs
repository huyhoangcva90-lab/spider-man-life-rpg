import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ActivityStateMachine, frameAt, objectiveProgress, webSwingPose, SWING_CYCLE } from '../js/game/life/ActivityState.mjs';
import { ANIMATION_PROFILES, mapActivities, questProfile } from '../js/game/life/ActivityProfiles.mjs';
import { WebSwingScene } from '../js/game/life/WebSwingScene.mjs';
import { SpiderLifeScene } from '../js/ui/SpiderLifeScene.mjs';
import { CITY_TETHER, NATIVE_SWING_ANCHOR, LIFE_HERO_SCALE, LIFE_SWING_CLIP, spritePoint } from '../js/game/life/WebSwingMotion.mjs';
import { cityActivityCue } from '../js/game/life/CityActivityScene.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../data/city-activities-v5.json', import.meta.url)));
const atlas = JSON.parse(fs.readFileSync(new URL('../battle-lab/spiderman.json', import.meta.url)));
const sourceFx = JSON.parse(fs.readFileSync(new URL('../data/life-source-vfx.json', import.meta.url)));

test('Long playback and a full numeric objective never complete a real Quest or mutate its reward', () => {
  const quest = Object.freeze({ id:'real', status:'Active', done:false, currentAmount:20, targetAmount:20, xp:450, gold:100,
    objectiveChecks:Object.freeze({task:false,habit:false,focus:false,planner:false}) });
  const machine = new ActivityStateMachine();
  for (let i=0;i<20000;i++) machine.update({quest}, .1);
  assert.equal(machine.state,'Working'); assert.equal(quest.done,false);
  assert.equal(quest.gold,100); assert.equal(quest.xp,450);
  assert.equal(objectiveProgress(quest),1);
});

test('Only external completion/failure changes the terminal state, and reopening revokes the old result', () => {
  const machine = new ActivityStateMachine(), quest={id:'q',status:'Active'};
  assert.equal(machine.update({quest}),'Preparing');
  for(let i=0;i<50;i++)machine.update({quest},.1);
  assert.equal(machine.state,'Working');
  assert.equal(machine.update({quest:{...quest,status:'Complete',done:true}}),'Completing');
  for(let i=0;i<12;i++)machine.update({quest:{...quest,status:'Complete',done:true}},.1);
  assert.equal(machine.state,'Success');
  assert.equal(machine.update({quest}),'Preparing');
  assert.equal(machine.update({quest:{...quest,status:'Failed'}}),'Failed');
  assert.equal(machine.update({quest:null}),'Idle');
});

test('Unaccepted quests, previews and reduced-motion playback cannot manufacture progress', () => {
  const m=new ActivityStateMachine();
  for(const status of ['Available','Locked','Unknown',undefined]){
    for(let i=0;i<30;i++)m.update({quest:{id:'q',status}},.1);
    assert.equal(m.state,'Idle');
  }
  assert.equal(m.update({quest:{id:'q',status:'Complete'},reducedMotion:true}),'Success');
  assert.equal(m.update({quest:{id:'q',status:'Active'},reducedMotion:true}),'Working');
  const before=m.elapsed;m.update({quest:{id:'q',status:'Active'},paused:true},.1);
  assert.equal(m.elapsed,before);assert.equal(m.state,'Paused');
  for(const bad of [null,{}, {targetAmount:null,currentAmount:null},{targetAmount:5,currentAmount:null},{targetAmount:0,currentAmount:10},{targetAmount:'x',currentAmount:1}])assert.equal(objectiveProgress(bad),null);
});

test('All 51 audited Notion activity IDs have a profile; combat routes remain the existing combat', () => {
  assert.equal(data.activities.length,51);
  assert.equal(new Set(data.activities.map(a=>a.id)).size,51);
  const mapped=mapActivities(data.activities);
  assert.equal(mapped.filter(activity => ANIMATION_PROFILES[activity.profile].ready).length, 31);
  for(const activity of mapped){
    assert.ok(ANIMATION_PROFILES[activity.profile],activity.name);
    if(activity.modules.includes('Turn-Based Combat'))assert.equal(activity.profile,'existing-combat',activity.name);
    else if (activity.profile !== 'web-swing') assert.ok(cityActivityCue(activity.profile, activity.name)?.action, activity.name);
  }
  for(const name of ['Pigeon Hunt','Spider-Bot Hunt','Backpack Hunt'])assert.equal(mapped.find(a=>a.name.includes(name)).profile,'web-swing');
  const activity=mapped.find(a=>a.name.includes('Octavius Circuit'));
  assert.equal(questProfile({cityActivityIds:[activity.id.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,'$1-$2-$3-$4-$5')],scene:'Rooftop Patrol'},mapped),'laboratory');
  assert.equal(questProfile({scene:'ESU Study Room'},mapped),'study-room');
});

test('The swing follows a tether of constant radius and release/landing remain continuous at boundaries', () => {
  for(let t=2.25;t<5.45;t+=.03){
    const pose=webSwingPose(t);
    const grip=spritePoint(pose,atlas.hero.clips[LIFE_SWING_CLIP].frames[0].anchors.SwingPoint);
    assert.ok(Math.abs(Math.hypot(grip.x-pose.web.x,grip.y-pose.web.y)-CITY_TETHER.radius)<1e-6);
    assert.ok(pose.web.y >= 0 && pose.web.y < 540);
  }
  for(const t of [1.7,2.25,5.45,6,6.26,7.8,8.04,9,18]){
    const a=webSwingPose(t-.00001),b=webSwingPose(t+.00001);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.1,`Discontinuity at ${t}`);
  }
  const a=webSwingPose(.5),b=webSwingPose(.5+SWING_CYCLE);
  assert.ok(Math.abs(b.x-a.x-1000)<1e-9);assert.equal(a.y,b.y);
  const heights=Array.from({length:100},(_,i)=>webSwingPose(2.25+i*.03).y);
  assert.ok(Math.max(...heights)-Math.min(...heights)>100);
});

test('Release preserves tangential momentum and the full airborne arc has a constant downward acceleration', () => {
  const h=1e-5, at=t=>webSwingPose(t), velocity=(a,b)=>({x:(b.x-a.x)/h,y:(b.y-a.y)/h});
  for(const time of [2.25,5.45,6,6.26,7.8,8.04,9]){
    const left=velocity(at(time-h),at(time)),right=velocity(at(time),at(time+h));
    assert.ok(Math.abs(left.x-right.x)<.1,`Horizontal velocity discontinuity at ${time}`);
    if(time!==7.8)assert.ok(Math.abs(left.y-right.y)<.1,`Vertical velocity discontinuity at ${time}`);
  }
  const launch=velocity(at(5.45),at(5.45+h));
  assert.ok(launch.x>100);assert.ok(launch.y<-100);
  const accelerations=[5.7,6,6.3,6.7,7.2].map(t=>{
    const a=at(t-.01),b=at(t),c=at(t+.01);
    return {x:(c.x-2*b.x+a.x)/.0001,y:(c.y-2*b.y+a.y)/.0001};
  });
  assert.ok(accelerations.every(a=>a.y>100&&a.y<200));
  for(const a of accelerations){assert.ok(Math.abs(a.x-accelerations[0].x)<1e-5);assert.ok(Math.abs(a.y-accelerations[0].y)<1e-5);}
});

test('Native grip transforms stay attached at different actor scales and the free web starts at the actual released grip', () => {
  assert.deepEqual(atlas.hero.clips[LIFE_SWING_CLIP].frames[0].anchors.SwingPoint,[...NATIVE_SWING_ANCHOR]);
  assert.equal(webSwingPose(4).clipTime,0);
  for(const scale of [.8,LIFE_HERO_SCALE,1.5])for(let t=2.25;t<5.45;t+=.05){
    const pose=webSwingPose(t,false,{scale});
    const grip=spritePoint(pose,NATIVE_SWING_ANCHOR,scale);
    assert.ok(Math.abs(grip.x-pose.grip.x)<1e-8);assert.ok(Math.abs(grip.y-pose.grip.y)<1e-8);
    assert.ok(Math.abs(Math.hypot(grip.x-pose.web.x,grip.y-pose.web.y)-CITY_TETHER.radius)<1e-8);
  }
  const before=webSwingPose(5.45-1e-7),after=webSwingPose(5.45);
  assert.ok(Math.hypot(before.grip.x-after.releasedWeb.fromX,before.grip.y-after.releasedWeb.fromY)<.0001);
  const flip=atlas.hero.clips.Jumpapex.frames.reduce((s,f)=>s+f.duration,0);
  assert.equal(webSwingPose(6+flip-.0001).clip,'Jumpapex');assert.equal(webSwingPose(6+flip+.0001).clip,'Jumpfall');
  assert.ok(Math.abs(webSwingPose(6.1).clipTime-.1)<1e-9);
});

test('Every action uses actual atlas frames with valid rectangles and source durations', () => {
  const actions=new Set();
  for(let t=0;t<18;t+=.015){
    const pose=webSwingPose(t);actions.add(pose.action);
    const clip=atlas.hero.clips[pose.clip];assert.ok(clip,pose.clip);
    const frame=frameAt(clip,pose.clipTime);assert.ok(clip.frames.includes(frame));
    const [x,y,w,h]=frame.rect;assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1444&&y+h<=920);
  }
  assert.deepEqual([...actions].sort(),['Air Flip','Idle','Landing','Release','Rooftop Run','Swing','Web Shoot'].sort());
  assert.equal(frameAt(null,0),null);
  assert.equal(frameAt(atlas.hero.clips.Land,999,false),atlas.hero.clips.Land.frames.at(-1));
});

test('Renderer can draw each environment and action without reading or writing gameplay state', () => {
  let draws=0;
  const context=new Proxy({drawImage(...args){draws++;assert.ok(args.slice(1).every(Number.isFinite));}}, {
    get(target,key){return key in target?target[key]:(()=>{});},set(target,key,value){target[key]=value;return true;}
  });
  const canvas={dataset:{},getContext:()=>context};
  const scene=new WebSwingScene(canvas,{clips:atlas.hero.clips,hero:{},web:{},webTip:{},webTipEnd:Array(7).fill({}),dust:{},dustClips:sourceFx.dust.clips});
  for(const timeOfDay of ['dawn','day','dusk','night'])for(const weather of ['clear','rain'])for(let t=0;t<9;t+=.1)scene.draw(t,{timeOfDay,weather});
  assert.ok(draws>1000);assert.equal(canvas.width,480);assert.equal(canvas.height,270);
  scene.draw(6,{stationary:true,effects:false});assert.equal(canvas.dataset.action,'Idle');
});

test('Rendered tether originates at the same transformed native wrist as the visible sprite', () => {
  const translations=[];
  const context=new Proxy({translate(x,y){translations.push([x,y]);}}, {get:(target,key)=>key in target?target[key]:(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  const scene=new WebSwingScene({dataset:{},getContext:()=>context},{clips:atlas.hero.clips,hero:{},web:{},webTip:{},dustClips:sourceFx.dust.clips});
  for(const time of [1.8,2.1,2.4,3.5,4.4,5.4]){
    translations.length=0;
    const pose=scene.draw(time,{effects:false});
    const frame=frameAt(atlas.hero.clips[pose.clip],pose.clipTime,pose.loopClip!==false);
    const anchor=frame.anchors[pose.action==='Swing'?'SwingPoint':'ShootOffset'];
    assert.equal(translations.length,2);
    const [web,body]=translations, angle=pose.angle||0;
    const expectedX=body[0]+LIFE_HERO_SCALE*(anchor[0]*Math.cos(angle)-anchor[1]*Math.sin(angle));
    const expectedY=body[1]+LIFE_HERO_SCALE*(anchor[0]*Math.sin(angle)+anchor[1]*Math.cos(angle));
    assert.ok(Math.abs(web[0]-expectedX)<1e-8);assert.ok(Math.abs(web[1]-expectedY)<1e-8);
  }
});

test('Native dust frames stay inside their losslessly converted source atlas', () => {
  assert.equal(Object.keys(sourceFx.dust.clips).length,8);
  for(const clip of Object.values(sourceFx.dust.clips))for(const frame of clip.frames){
    const [x,y,w,h]=frame.rect;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=sourceFx.dust.width&&y+h<=sourceFx.dust.height);
    assert.ok(frame.duration>0);
  }
});

test('Scene lifecycle suspends rendering in background and removes listeners without touching source data', () => {
  const keys=['document','matchMedia','localStorage','requestAnimationFrame','cancelAnimationFrame'];
  const original=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const listeners=new Set(),mediaListeners=new Set(),writes=[];let scheduled=0,painted=0;
  const elements=new Map();
  const root={isConnected:true,querySelector(selector){if(!elements.has(selector))elements.set(selector,{dataset:{},textContent:''});return elements.get(selector);}};
  const store=Object.freeze({data:Object.freeze({quests:Object.freeze([])})});
  try{
    const replacements={document:{hidden:true,addEventListener(k,fn){listeners.add(fn);},removeEventListener(k,fn){listeners.delete(fn);}},
      matchMedia:()=>({matches:false,addEventListener(k,fn){mediaListeners.add(fn);},removeEventListener(k,fn){mediaListeners.delete(fn);}}),
      localStorage:{getItem:()=>null,setItem:(key,value)=>writes.push({key,value:JSON.parse(value)})},
      requestAnimationFrame:()=>++scheduled,cancelAnimationFrame:()=>{}};
    for(const [key,value]of Object.entries(replacements))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
    const scene=new SpiderLifeScene(root,{store});scene.profileKey='web-swing';
    scene.renderer={draw(){painted++;return {action:'Idle'};}};
    scene.schedule();assert.equal(scheduled,0);assert.equal(painted,0);
    document.hidden=false;scene.settings.paused=true;scene.schedule();
    assert.equal(scheduled,0);assert.equal(painted,1);
    scene.settings.paused=false;scene.schedule();assert.equal(scheduled,1);
    root.isConnected=false;scene.schedule();assert.equal(scheduled,1);
    scene.time=12.5;scene.onPageHide();assert.equal(scene.raf,0);assert.equal(writes[0].value.animationTime,12.5);
    scene.onPageShow();assert.equal(scheduled,1);
    scene.destroy();assert.equal(listeners.size,0);assert.equal(mediaListeners.size,0);
    assert.equal(writes.length,2);assert.equal(writes[0].key,'spidey-life-animation-v5');
    assert.equal(store.data.quests.length,0);assert.ok(!('done' in writes[0].value));assert.ok(!('reward' in writes[0].value));
  } finally {for(const key of keys){if(original[key])Object.defineProperty(globalThis,key,original[key]);else delete globalThis[key];}}
});
