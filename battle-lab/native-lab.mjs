import {dodgeDistance,resolveDefense,defenseScene} from './defense.mjs';
import {idleFrame} from './idle-frame.mjs';
import {techniques,makeTimeline,sampleTimeline,impulseDistance} from './native-techniques.mjs';
import {GAME_STATES} from './moveset.mjs';
import {sequenceDuration,sampleSequence,frameTime} from './choreography.mjs';
import {createBattle,SKILLS,skillReason,beginSkill,resolveSkill,beginEnemyPhase,enemyTurn,nextPlayerTurn} from './combat.mjs';
import {enemyPlan} from './choreography.mjs';
import {installNativeNotion} from './native-notion.mjs';
import {loadLinkedEncounter,subwayMissionId} from './linked-encounter.mjs';
import {LiveNotionBattle,liveBattleView,liveSkillReason,liveGadgetReason,liveEffectLabel,needsPatrolSetup,expiredOngoingBattle,commandDeck} from './live-notion.mjs?build=pixel-battle-1';
import {cueIcon,impactKind,statusCap} from './battle-cues.mjs?build=pixel-battle-1';
import { enemyHUDCenters, enemyStatusHUD, openEnemyDetails, renderStatusChips } from './EnemyStatusHUD.mjs';
import { drawRooftop, createStandIn } from './PixelRooftop.mjs';
import { PixelStatusVFX } from './PixelStatusVFX.mjs';
import { pixelCommandArt } from './PixelCommandArt.mjs';
import { CombatLogTracker } from '../js/game/CombatLogPlayback.mjs';
import { CombatVfxManager, VFX_CATALOG } from '../js/game/CombatVfxManager.mjs';
const $=id=>document.getElementById(id),S=2.3;let GROUND=345,vfxManager=null;
const put=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
export async function installNativeLab({game,getEnemies,setTarget,onModeChange}){
 let liveMode=new URLSearchParams(location.search).get('sandbox') !== '1';
 if(liveMode){document.body.dataset.liveNotion='loading';document.querySelector('.battle-eyebrow').textContent='NOTION · CHẾ ĐỘ XEM';document.querySelector('.battle-prompt>strong').textContent='Chiêu & trạng thái từ Notion';document.querySelector('.hud-note').innerHTML='<b>NOTION VIEW</b><span>Thực hiện và lưu trong Notion.</span>';document.querySelector('.loadout-heading').textContent='CHIÊU ĐANG GẮN TRONG HERO';}
 const canvas=$('stage'),ctx=canvas.getContext('2d'),moves=techniques(game),images={};
 const rooftop=document.createElement('canvas');
 rooftop.className='pixel-rooftop';rooftop.width=320;rooftop.height=128;rooftop.setAttribute('aria-hidden','true');
 drawRooftop(rooftop);canvas.before(rooftop);
 const standIn=createStandIn();
 const statusLayer=document.createElement('canvas');statusLayer.className='pixel-status-layer';statusLayer.setAttribute('aria-hidden','true');canvas.after(statusLayer);
 const statusContext=statusLayer.getContext('2d');
 const statusVfx=new PixelStatusVFX(),motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 const reduceToggle=document.createElement('input');reduceToggle.type='checkbox';
 const reduceMotion=()=>motionPreference.matches||reduceToggle.checked;
 const applyMotionPreference=()=>{
  const reduced=reduceMotion();
  document.body.toggleAttribute('data-reduced-motion',reduced);
  vfxManager?.setCameraEnabled(!reduced);
 };
 reduceToggle.onchange=applyMotionPreference;motionPreference.addEventListener('change',applyMotionPreference);applyMotionPreference();
 const feedbackLog=new CombatLogTracker();
 const longPress=new Map();
 let visualHoldUntil=0,frameId=0,pausedByPage=false;
 function clearVisuals(){statusVfx.clear();vfxManager?.stopAll();for(const timer of longPress.values())clearTimeout(timer);longPress.clear();}
 addEventListener('pagehide',()=>{pausedByPage=true;cancelAnimationFrame(frameId);clearVisuals();});
 addEventListener('pageshow',()=>{if(pausedByPage){pausedByPage=false;last=0;frameId=requestAnimationFrame(tick);}});
 function alignScene(){
 if(liveMode){const width=canvas.clientWidth<500?800:1200,height=canvas.clientWidth<500?Math.max(450,Math.round(width*canvas.clientHeight/Math.max(1,canvas.clientWidth))):450;if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;GROUND=Math.round(height*345/450);canvas.parentElement.style.setProperty('--scene-ground',(GROUND/height*100)+'%');}

 const scale=Math.min(canvas.clientWidth/canvas.width,canvas.clientHeight/canvas.height),width=canvas.width*scale,height=canvas.height*scale,arena=canvas.parentElement;
 if(statusLayer.width!==canvas.width)statusLayer.width=canvas.width;
 if(statusLayer.height!==canvas.height)statusLayer.height=canvas.height;
 arena.style.setProperty('--scene-left',((canvas.clientWidth-width)/2)+'px');arena.style.setProperty('--scene-top',((canvas.clientHeight-height)/2)+'px');arena.style.setProperty('--arena-background-height',(((canvas.clientHeight-height)/2+GROUND*scale)*700/512)+'px');arena.style.setProperty('--scene-width',width+'px');arena.style.setProperty('--scene-height',height+'px');
 }
 new ResizeObserver(alignScene).observe(canvas);alignScene();
 const imagesReady=Promise.all([game.hero,...Object.values(game.enemies),...Object.values(game.fx)].map(async a=>{try{const img=new Image();img.src=a.texture;await img.decode();images[a.texture]=img;}catch{}}));
 let selected=moves.find(m=>m.id==='native-combo'),timeline=makeTimeline(game.hero,selected),elapsed=0,playing=false,last=0,clock=0,filter='all',defense=null;
 let loadout=[
  {id:'native-combo',rule:'kick',slot:'skill',label:'Combo 4 đòn',hint:'Chuỗi cận chiến',icon:'../assets/spideytracker/icons/skill_swing_kick.png'},
  {id:'native-slide',rule:'sprint',slot:'skill',label:'Spider-Slide',hint:'Áp sát mục tiêu',icon:'../assets/spideytracker/icons/skill_web_zip.png'},
  {id:'native-pull',rule:'charged',slot:'skill',label:'Web-Pull',hint:'Kéo và uppercut',icon:'../assets/spideytracker/icons/skill_web_cocoon.png'},
  {id:'native-web-chain',rule:'web',slot:'skill',label:'Webbings',hint:'Bắn tơ liên tiếp',icon:'../assets/spideytracker/icons/skill_web_net.png'},
  {id:'native-dodge-perfect',rule:'dodge',slot:'gadget',label:'Perfect Dodge',hint:'Né đúng thời điểm',icon:'../assets/spideytracker/icons/skill_spider_sense.png'},
  {id:'native-webswing',rule:'webswing',slot:'gadget',label:'Web Swing',hint:'Đu và đáp xuống',icon:'../assets/spideytracker/icons/gadget_web_shooter.png'},
  {id:'native-special',rule:'special',slot:'ultimate',label:'Web Shooters',hint:'Loạt tơ đặc biệt',icon:'../assets/spideytracker/icons/skill_maximum_spider.png'}
 ];
 const trialLoadout=loadout;
 if(liveMode)loadout=[];
 const notionUrls={
  'native-combo':'https://app.notion.com/p/3efd787636c681eeb7a9db75493f8818',
  'native-slide':'https://app.notion.com/p/407d787636c6812b88f3ee50298b2461',
  'native-pull':'https://app.notion.com/p/3efd787636c68166aac8ee19079d5abb',
  'native-web-chain':'https://app.notion.com/p/407d787636c68136a91dfa48297d0f72',
  'native-dodge-perfect':'https://app.notion.com/p/3efd787636c681feacdbddf9c236c74d',
  'native-webswing':'https://app.notion.com/p/3efd787636c6813ebf75fa97f11df5e8',
  'native-special':'https://app.notion.com/p/407d787636c6816094fdcfd0c6ec459e'
 };
 const newNativeBattle=count=>{const state=createBattle(count);state.hero.hp=200;state.hero.maxHp=200;state.hero.bp=5;state.hero.maxBp=10;state.hero.focus=0;state.hero.maxFocus=100;state.hero.effects=[];state.enemies.forEach(enemy=>{enemy.breakMeter=0;enemy.breakMax=100;enemy.effects=[];});return state;};
 let battle=newNativeBattle(3),action=null,impactAt=0,enemyAction=null,enemyQueue=[],battleMessage='Chọn mục tiêu rồi chọn đòn.';
 let liveClient,liveBusy=false,liveImpact=null,liveData=null;
 const confirmedCounters=[];
 let confirmedTicks=[];
 const liveConnect=liveMode?document.createElement('button'):null;
 const sandboxButton=null;
 if(liveConnect){liveConnect.type='button';liveConnect.textContent='Use existing Gambit session';liveConnect.className='live-session-connect';liveConnect.hidden=true;document.querySelector('.battle-prompt').append(liveConnect);liveConnect.onclick=async()=>{liveConnect.disabled=true;try{await liveClient.connect();}catch(error){showMessage(error.message);}finally{liveConnect.disabled=false;}};}
 const authForm=null;
 window.addEventListener('message',event=>{
  if(event.origin===location.origin&&event.data?.type==='spider:session-changed'&&liveMode&&liveClient){
   void liveClient.refresh({fresh:true}).catch(error=>showMessage(error.message));
  }
 });
 const v4Controls=liveMode?document.createElement('div'):null;
 const v4History=liveMode?document.createElement('div'):null;
 if(v4History){v4History.className='v4-last-result';v4History.setAttribute('role','status');document.querySelector('.battle-prompt').append(v4History);}
 function showLiveReceipt(log){
  if(!v4History||!log)return;const summary=document.createElement('span'),link=document.createElement('a');
  const events=log.combat?.effectEvents||[],counters=log.combat?.counters||[];
  summary.textContent=[Number.isFinite(log['Battle Point Δ'])?'BP '+log['Battle Point Δ']:null,Number.isFinite(log['Energy Δ'])&&log['Energy Δ']!==0?'EN '+log['Energy Δ']:null,Number.isFinite(log['Gold Δ'])?'Gold +'+log['Gold Δ']:null,Number.isFinite(log['EXP Δ'])?'XP +'+log['EXP Δ']:null,...events.map(e=>e.name+(Number.isFinite(e.potency)?' '+e.potency:'')+(e.meter>0||e.maxMeter>0?' · '+e.meter+'/'+(e.maxMeter??100):'')),counters.length?'Counter: '+counters.map(c=>c.outcome+' · '+c.damage+' HP').join(', '):log.combat?.skipped?.length?'Turn skipped: '+log.combat.skipped.map(e=>e.reason).join(', '):null,log['Effect Tick Damage']>0?'Effect tick: '+log['Effect Tick Damage']+' HP':null].filter(Boolean).join(' · ');
  link.href=log.sourceUrl||'https://www.notion.so/'+String(log.id).replaceAll('-','');link.target='_blank';link.rel='noopener';link.textContent='Confirmed Game Log ↗';v4History.replaceChildren(summary,link);
 }
 if(v4Controls){
  v4Controls.className='v4-controls';
  v4Controls.innerHTML=`<button type="button" data-v4="close-expired" hidden>Đóng trận qua ngày</button>
   <div data-daily-reset hidden><label>Giấc ngủ
    <select aria-label="Chất lượng giấc ngủ">
     <option value="">Chọn chất lượng</option><option value="poor">Kém · 8 EN</option><option value="average">Vừa · 9 EN</option><option value="good">Tốt · 10 EN</option>
    </select></label><button type="button" data-v4="daily-reset">Nhận EN hôm nay</button></div>
   <div data-energy-exchange hidden><label>EN cần đổi <input aria-label="EN cần đổi" type="number" min="1" step="1" value="1"></label>
    <button type="button" data-v4="convert">Đổi sang BP</button></div>`;
  document.querySelector('.battle-prompt').append(v4Controls);
  for(const button of v4Controls.querySelectorAll('button'))button.onclick=()=>void sendBattleControl(button.dataset.v4);
  v4Controls.querySelector('[data-daily-reset] select').onchange=()=>renderLiveBattle();
  v4Controls.querySelector('[data-energy-exchange] input').oninput=()=>renderLiveBattle();
 }
 async function sendBattleControl(action){
  if(!liveData||liveBusy||playing||enemyAction||liveClient?.pending)return;
  liveBusy=true;renderLiveBattle();
  rememberHealth();
  try{
   if(['patrol','convert'].includes(action)&&needsPatrolSetup(liveData))await liveClient.control('initialize');
   const receipt=action==='daily-reset'?await liveClient.resetDailyEnergy(v4Controls.querySelector('[data-daily-reset] select').value):
    await liveClient.control(action==='patrol'?'start':action,action==='convert'?v4Controls.querySelector('[data-energy-exchange] input').valueAsNumber:undefined);
   showLiveReceipt(receipt);showMessage('Đã xác nhận trên Notion.');
   if(action==='wait'){queueCounters(receipt);playNextCounter();}
  }catch(error){showMessage(error.message);}finally{liveBusy=false;renderLiveBattle();}
 }
 async function sendLiveGadget(gadget){
  if(!liveData||liveBusy||playing||enemyAction||liveClient?.pending||liveGadgetReason(liveData,gadget))return;
  liveBusy=true;renderLiveBattle();
  try{
   const receipt=await liveClient.useGadget(gadget,battle.enemies[battle.target]?.rawId);
   showLiveReceipt(receipt);showMessage('Đã dùng Gadget.');
  }catch(error){showMessage(error.message);}finally{liveBusy=false;renderLiveBattle();}
 }
 const getTarget=()=>battle.target;
 const arena=canvas.parentElement;
 const visualOptions=document.createElement('label');visualOptions.className='battle-vfx-options';visualOptions.textContent='Chất lượng VFX';
 const quality=document.createElement('select');quality.setAttribute('aria-label','Chất lượng VFX');
 for(const [value,label] of [['low','Thấp'],['medium','Vừa'],['high','Cao']])quality.add(new Option(label,value));
 quality.value='medium';quality.onchange=()=>{statusVfx.quality=quality.value;vfxManager?.setQuality(quality.value);};
 visualOptions.append(quality);
 const motionOptions=document.createElement('label');motionOptions.className='battle-motion-options';motionOptions.append(reduceToggle,'Giảm chuyển động');
 const settings=document.createElement('div');settings.className='battle-settings';settings.append(visualOptions,motionOptions);
 document.querySelector('.battle-prompt').append(settings);
 vfxManager=arena?new CombatVfxManager(arena):null;
 applyMotionPreference();
 const vfxPresetSelect=$('vfx-lab-preset');
 if(vfxPresetSelect&&vfxManager){
  vfxPresetSelect.innerHTML=Object.keys(VFX_CATALOG).map(id=>`<option value="${id}">${id}</option>`).join('');
  $('vfx-lab-quality')?.addEventListener('change',e=>vfxManager.setQuality(e.target.value));
  $('vfx-lab-scale')?.addEventListener('input',e=>vfxManager.setScale(e.target.value));
  $('vfx-lab-particles')?.addEventListener('change',e=>vfxManager.setParticlesEnabled(e.target.checked));
  $('vfx-lab-camera')?.addEventListener('change',e=>vfxManager.setCameraEnabled(e.target.checked));
  $('vfx-lab-preview')?.addEventListener('click',async()=>{
   await vfxManager.play(vfxPresetSelect.value,{xRatio:foeX(getTarget())/canvas.width,yRatio:0.64,targetEl:$('foe-plates')?.children[getTarget()],skillName:vfxPresetSelect.value.toUpperCase()});
   const t=$('vfx-lab-timing');if(t)t.textContent=`Timing: ${vfxManager.lastTimingMs} ms`;
  });
 }
 const locationLabel=arena.querySelector('.location');
 const mapBackdrop=document.createElement('img');
 const commandInfo=document.createElement('p');
 const refreshNotionBtn=document.createElement('button');
 if(liveMode){
  mapBackdrop.className='notion-arena-background';mapBackdrop.alt='';mapBackdrop.hidden=true;
  arena.prepend(mapBackdrop);
  mapBackdrop.onerror=()=>{
   const fallback=liveData?.map?.['Battle Background'];
   if(arena.hasAttribute('data-pixel-background')&&typeof fallback==='string'&&fallback.startsWith('https://')&&fallback!==mapBackdrop.getAttribute('src')){
    arena.removeAttribute('data-pixel-background');mapBackdrop.src=fallback;
   }else{mapBackdrop.hidden=true;arena.removeAttribute('data-notion-background');arena.removeAttribute('data-pixel-background');}
  };
  commandInfo.className='battle-command-info';commandInfo.setAttribute('role','status');
  document.querySelector('.battle-loadout').append(commandInfo);
  refreshNotionBtn.type='button';refreshNotionBtn.textContent='Đồng bộ';
  refreshNotionBtn.onclick=async()=>{if(liveBusy)return;liveBusy=true;renderLiveBattle();try{await liveClient.refresh({fresh:true});showMessage('Đã đồng bộ dữ liệu.');}catch(err){showMessage(err.message);}finally{liveBusy=false;renderLiveBattle();}};
  const actions=document.createElement('div');actions.className='scene-actions';actions.append(refreshNotionBtn);
  settings.append(actions);
 }
 const defaultLocation=locationLabel.innerHTML;
 let linkedEncounter=null;
 const restoreButton={hidden:true};
 const missionLink={hidden:true};
 const progressBattle={hidden:true};
 const missionNotionLink={hidden:true};
 const questLink={hidden:true};
 if(false){
  void loadLinkedEncounter;void subwayMissionId;
 }
 const ruleFor=id=>SKILLS.find(skill=>skill.id===loadout.find(entry=>entry.id===id)?.rule);
 const gameMode=()=>document.body.dataset.mode==='native';
 const showMessage=message=>{battleMessage=message;put('battle-message',message);};
 let healthBeforeTurn=new Map(),shieldBeforeTurn=new Map();
 function rememberHealth(){
  healthBeforeTurn=new Map(battle.enemies.map(enemy=>[enemy.rawId,enemy.hp]));
  healthBeforeTurn.set(liveData?.profile.id,battle.hero.hp);
  shieldBeforeTurn=new Map(battle.enemies.map(enemy=>[enemy.rawId,enemy.barrier]));
  shieldBeforeTurn.set(liveData?.profile.id,battle.hero.barrier);
 }
 function shieldBreak(hit,actor){
  const previous=shieldBeforeTurn.get(hit.targetId);
  if(actor?.barrier!==0||!(previous>0)||hit.absorbed!==previous)return false;
  shieldBeforeTurn.delete(hit.targetId);
  statusVfx.trigger(hit.targetId,'Barrier',clock);
  return true;
 }
 function showHealthLoss(targetId){
  const hero=targetId===liveData?.profile.id;
  const index=battle.enemies.findIndex(enemy=>enemy.rawId===targetId);
  const actor=hero?battle.hero:battle.enemies[index];
  const fill=hero?$('hero-hp-bar'):$('foe-plates').children[index]?.querySelector('em');
  const previous=healthBeforeTurn.get(targetId);
  if(!fill||!actor||!Number.isFinite(previous)||!Number.isFinite(actor.hp)||!Number.isFinite(actor.maxHp)||previous<=actor.hp||actor.maxHp<=0)return;
  healthBeforeTurn.delete(targetId);
  if(reduceMotion())return;
  const trail=document.createElement('span');
  trail.className='hp-hit-trail';
  const start=Math.max(0,actor.hp/actor.maxHp)*100;
  trail.style.left=start+'%';
  trail.style.width=Math.max(0,Math.min(100,previous/actor.maxHp*100)-start)+'%';
  fill.parentElement.append(trail);
  trail.animate([{opacity:1,transform:'scaleX(1)'},{opacity:1,transform:'scaleX(1)',offset:.27},{opacity:.15,transform:'scaleX(0)'}],{duration:640,easing:'ease-out'}).onfinish=()=>trail.remove();
 }
 function impact(labels,tone='hero'){
  const layer=$('native-impact');
  const reduced=reduceMotion();
  const rows=new Map();
  const markers=labels.map(({text,x,kind,effect})=>{
   const marker=document.createElement('span');
   if(kind||effect)marker.append(cueIcon(document,{kind,effect}));
   marker.append(document.createTextNode(text));
   marker.dataset.tone=tone;
   marker.dataset.impact=text.startsWith('−')||text.startsWith('CHÍ MẠNG')?'hit':'status';
   if(kind)marker.dataset.kind=kind;
   if(effect)marker.dataset.effect=effect;
   if(liveMode&&tone!=='tick'&&(kind==='hit'||kind==='crit'))marker.classList.add('comic-impact');
   marker.style.left=x/canvas.width*100+'%';
   const row=rows.get(x)||0;
   marker.style.setProperty('--impact-row',row);
   rows.set(x,row+1);
   return marker;
  });
  layer.replaceChildren(...markers);
  for(const marker of markers){
   const animation=marker.animate(reduced
    ? [{opacity:1},{opacity:1}]
    : [{opacity:0,transform:'translate(-50%,16px) scale(.65)'},{opacity:1,transform:'translate(-50%,-6px) scale(1.16)',offset:.28},{opacity:0,transform:'translate(-50%,-28px) scale(1)'}],
    {duration:900,easing:'ease-out'});
   animation.onfinish=()=>marker.remove();
  }
  if(reduced||!markers.some(marker=>marker.dataset.impact==='hit'))return;
  visualHoldUntil=performance.now()+45;
  $('stage').animate([{transform:'translateX(0)'},{transform:'translateX(4px)'},{transform:'translateX(-3px)'},{transform:'translateX(0)'}],{duration:180});
 }
 function hitCaption(hit){
  if(hit.outcome==='Dodge')return 'NÉ!';
  if(hit.outcome==='Miss')return 'HỤT!';
  if(hit.damage>0)return (hit.outcome==='Crit'?'CHÍ MẠNG ':'')+'−'+hit.damage+' HP';
  return hit.absorbed>0?'CHẶN!':null;
 }
 function showConfirmedHits({log,target}){
  const hits=log.combat?.hits||[];
  if(!log.combat){
   const text=hitCaption({outcome:log.Outcome,damage:log['Direct Damage']});
   if(log['Direct Damage']>0)showHealthLoss(battle.enemies[target]?.rawId);
   if(text)impact([{text,x:enemyDisplayX(target),kind:impactKind({outcome:log.Outcome,damage:log['Direct Damage']})}]);
   return;
  }
  const labels=hits.flatMap(hit=>{
   const index=battle.enemies.findIndex(enemy=>enemy.rawId===hit.targetId);
   const text=hitCaption(hit);
   if(index>=0&&hit.damage>0)showHealthLoss(hit.targetId);
   if(index<0)return [];
   const x=enemyDisplayX(index),result=text?[{text,x,kind:impactKind(hit)}]:[];
   if(shieldBreak(hit,battle.enemies[index]))result.push({text:'VỠ KHIÊN',x,kind:'block'});
   return result;
  });
  const strikeCount=new Map();
  for(const hit of hits){if(hit.damage>0)strikeCount.set(hit.targetId,(strikeCount.get(hit.targetId)||0)+1);}
  for(const [id,count] of strikeCount){
   const x=enemyCuePosition(id);
   if(x!==null&&count>1)labels.push({text:`COMBO ×${count}`,x});
   if(x!==null&&battle.enemies.find(enemy=>enemy.rawId===id)?.hp===0)labels.push({text:'HẠ GỤC',kind:'defeat',x});
  }
  for(const event of log.combat?.effectEvents||[]){
   if(!event.consumed)statusVfx.trigger(event.targetId,event.name,clock);
   const x=enemyCuePosition(event.targetId),cue=statusCap(event);
   if(cue&&x!==null)labels.push({...cue,x});
  }
  for(const event of log.combat?.skipped||[]){
   const x=enemyCuePosition(event.targetId);
   if(x!==null)labels.push({text:'MẤT LƯỢT',effect:event.reason,x});
  }
  if(labels.length)impact(labels);
 }
 function enemyCuePosition(targetId){
  const index=battle.enemies.findIndex(enemy=>enemy.rawId===targetId);
  return index<0?null:enemyDisplayX(index);
 }
 let confirmedHeroEffects=[];
 function queueCounters(log){
  confirmedCounters.splice(0,confirmedCounters.length,...(log?.combat?.counters||[]));
  confirmedTicks=log?.combat?.ticks||[];
  confirmedHeroEffects=(log?.combat?.effectEvents||[]).filter(event=>event.targetId===liveData?.profile.id);
 }
 function playNextCounter(){
  enemyAction=null;
  while(confirmedCounters.length){
   const result=confirmedCounters.shift();
   const index=result.attackerId?battle.enemies.findIndex(enemy=>enemy.rawId===result.attackerId):battle.enemies.length===1?0:-1;
   if(index<0)continue;
   const enemy=battle.enemies[index];
   const plan=enemyPlan(game.enemies[enemy.id],enemy.id,battle.round);
   enemyAction={index,plan,elapsed:0,resolved:false,result:{...result,evaded:result.outcome==='Dodge'}};
   break;
  }
  if(!enemyAction&&(confirmedTicks.length||confirmedHeroEffects.length)){
   const labels=confirmedTicks.flatMap(tick=>{
    const index=battle.enemies.findIndex(enemy=>enemy.rawId===tick.targetId);
    const isHero=liveData.profile.id===tick.targetId;
    const value=tick.healing>0?'+'+tick.healing:tick.damage>0?'−'+tick.damage:null;
    if(tick.damage>0)showHealthLoss(tick.targetId);
    if(value)statusVfx.trigger(tick.targetId,tick.name,clock);
    return value&&(isHero||index>=0)?[{text:value,x:isHero?245:enemyDisplayX(index),effect:tick.name,kind:tick.healing>0?'heal':undefined}]:[];
   });
   for(const event of confirmedHeroEffects){
    if(!event.consumed)statusVfx.trigger(event.targetId,event.name,clock);
    const cue=statusCap(event);
    if(cue)labels.push({...cue,x:245});
   }
   confirmedTicks=[];
   confirmedHeroEffects=[];
   if(labels.length)impact(labels,'tick');
  }
  renderLiveBattle();
 }
 function showConfirmedCounter(){
  enemyAction.resolved=true;
  const text=hitCaption(enemyAction.result);
  if(enemyAction.result.damage>0)showHealthLoss(liveData?.profile.id);
  const labels=text?[{text,x:245,kind:impactKind(enemyAction.result)}]:[];
  if(shieldBreak(enemyAction.result,battle.hero))labels.push({text:'VỠ KHIÊN',x:245,kind:'block'});
  if(labels.length)impact(labels,'enemy');
 }
 const effectChips=renderStatusChips;
 function defringeSprite(img){
  try{
   const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
   if(!w||!h)return img;
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const cx=c.getContext('2d',{willReadFrequently:true});if(!cx)return img;
   cx.drawImage(img,0,0);
   const data=cx.getImageData(0,0,w,h),px=data.data;
   const isWhite=(idx)=>px[idx]>205&&px[idx+1]>205&&px[idx+2]>205&&Math.max(px[idx],px[idx+1],px[idx+2])-Math.min(px[idx],px[idx+1],px[idx+2])<28;
   for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
     const i=(y*w+x)*4,a=px[i+3];
     if(a===0)continue;
     if(a<245&&isWhite(i)){px[i+3]=0;continue;}
     if(isWhite(i)){
      const n=[x>0?px[i-4+3]:0,x<w-1?px[i+4+3]:0,y>0?px[i-w*4+3]:0,y<h-1?px[i+w*4+3]:0];
      if(n.some(na=>na===0))px[i+3]=0;
     }
    }
   }
   cx.putImageData(data,0,0);
   return c;
  }catch{return img;}
 }
 function updateHeroBars(hero){
  const finite=value=>Number.isFinite(value)?value:'—';
  const bp=Number.isFinite(hero.bp)?hero.bp:0,maxBp=Number.isFinite(hero.maxBp)?hero.maxBp:10;
  const focus=Number.isFinite(hero.focus)?hero.focus:0,maxFocus=Number.isFinite(hero.maxFocus)?hero.maxFocus:100;
  put('hero-hp',finite(hero.hp)+' / '+finite(hero.maxHp));
  put('hero-bp',finite(hero.bp)+' / '+maxBp);
  put('hero-energy',finite(hero.energy)+' / '+finite(hero.maxEnergy));
  put('hero-focus',focus+' / '+maxFocus);
  $('hero-hp-bar').style.width=(hero.maxHp>0?Math.max(0,Math.min(100,hero.hp/hero.maxHp*100)):0)+'%';
  if($('hero-bp-bar'))$('hero-bp-bar').style.width=Math.max(0,Math.min(100,bp/Math.max(1,maxBp)*100))+'%';
  $('hero-energy-bar').style.width=(hero.maxEnergy>0?Math.max(0,Math.min(100,hero.energy/hero.maxEnergy*100)):0)+'%';
  if($('hero-focus-bar'))$('hero-focus-bar').style.width=Math.max(0,Math.min(100,focus/Math.max(1,maxFocus)*100))+'%';
  const heroEffects=[...(hero.effects||[])];
  if(Number.isFinite(hero.barrier)&&hero.barrier>0&&!heroEffects.some(e=>/barrier|shield/i.test(e.name)))heroEffects.unshift({name:'Barrier',potency:hero.barrier});
  effectChips($('hero-effects-bar'),heroEffects);
  const turnOrderEl=$('live-turn-order');
  if(turnOrderEl&&battle?.enemies){
   const chips=[{label:'SPIDER',hero:true,dead:hero.hp===0},...battle.enemies.map(e=>({label:e.name,hero:false,dead:e.hp===0}))];
   turnOrderEl.replaceChildren(...chips.map(chip=>{const node=document.createElement('span');node.className='hud-turn-chip';node.classList.toggle('is-hero',chip.hero);node.classList.toggle('is-dead',chip.dead);node.textContent=chip.label;return node;}));
  }
 }

 const enemyKey=(enemy,index)=>enemy.rawId||String(index);
 const hudWidth=count=>Math.min(18,47/Math.max(1,count));
 const foeAnchors=[];
 const currentTargetButton=key=>[...$('targets').children].find(button=>button.dataset.enemyKey===key);
 function showEnemyDetailCard(enemy,index,{focus=true}={}){
  const card=$('foe-detail-card'),key=enemyKey(enemy,index);
  card.dataset.enemyKey=key;
  openEnemyDetails(card,enemy,()=>{
   const trigger=currentTargetButton(key);
   return trigger&&!trigger.disabled?trigger:refreshNotionBtn;
  },{focus});
 }
 function renderTargets(enemies,disabled,onSelect){
  const group=$('targets');
  const previous=new Map([...group.children].map(button=>[button.dataset.enemyKey,button]));
  for(const [index,enemy] of enemies.entries()){
   const key=enemyKey(enemy,index);
   const button=previous.get(key)||document.createElement('button');
   previous.delete(key);
   button.type='button';button.dataset.target=index;button.dataset.enemyKey=key;
   button.style.left=foeX(index)/canvas.width*100+'%';
   button.setAttribute('aria-label','Chọn '+enemy.name+', HP '+(enemy.hp??'—')+'/'+(enemy.maxHp??'—'));
   button.setAttribute('aria-pressed',String(index===battle.target));
   button.disabled=disabled||enemy.hp===0;
   button.onclick=()=>{battle.target=index;setTarget(index);onSelect();showEnemyDetailCard(enemy,index);};
   if(group.children[index]!==button)group.insertBefore(button,group.children[index]||null);
  }
  for(const button of previous.values())button.remove();
 }
 function renderEnemyPlates(enemies){
  const group=$('foe-plates');
  group.style.setProperty('--foe-hud-width',hudWidth(enemies.length)+'%');
  const previous=new Map([...group.children].map(plate=>[plate.dataset.enemyKey,plate]));
  for(const [index,enemy] of enemies.entries()){
   const key=enemyKey(enemy,index);
   const plate=enemyStatusHUD(enemy,index===battle.target,previous.get(key));
   previous.delete(key);
   plate.dataset.enemyKey=key;
   plate.style.left=foeX(index)/canvas.width*100+'%';
   if(group.children[index]!==plate)group.insertBefore(plate,group.children[index]||null);
  }
  for(const plate of previous.values())plate.remove();
  const card=$('foe-detail-card');
  if(!card.hidden){
   const index=enemies.findIndex((enemy,i)=>enemyKey(enemy,i)===card.dataset.enemyKey);
   if(index>=0)showEnemyDetailCard(enemies[index],index,{focus:false});
   else{
    const wasFocused=card.contains(document.activeElement);
    card.hidden=true;
    if(wasFocused)($('targets').querySelector('button:not(:disabled)')||refreshNotionBtn).focus();
   }
  }
 }
 function moveEnemyHUD(index,x,y){
  const anchor=foeAnchors[index]||(foeAnchors[index]={});
  anchor.x=x;anchor.y=y;anchor.key=enemyKey(battle.enemies[index],index);
 }
 function enemyDisplayX(index){
  const enemy=battle.enemies[index],anchor=foeAnchors[index];
  return enemy&&anchor?.key===enemyKey(enemy,index)?anchor.x:foeX(index);
 }
 function updateEnemyHUDPositions(){
  const count=battle.enemies.length;
  const plates=$('foe-plates').children,buttons=$('targets').children;
  const centers=enemyHUDCenters(foeAnchors.slice(0,count).map(anchor=>anchor.x/canvas.width*100),hudWidth(count),Math.min(1.4,8/Math.max(1,count)));
  for(let i=0;i<count;i++){
   const {x,y}=foeAnchors[i],target=buttons[i],plate=plates[i];
   if(!plate||!target)continue;
   const left=centers[i]+'%',foot=y/canvas.height*100+'%';
   const actorLeft=x/canvas.width*100+'%';
   if(plate.style.left!==left)plate.style.left=left;
   if(target.style.left!==actorLeft)target.style.left=actorLeft;
   for(const element of [plate,target])if(element.style.getPropertyValue('--actor-foot')!==foot)element.style.setProperty('--actor-foot',foot);
  }
 }
 function paintStatusAura(actor,x,y,index){
  const id=actor.rawId||(actor===battle.hero?liveData?.profile.id:'sandbox-'+index)||'hero';
  statusVfx.paint(statusContext,id,actor.effects||[],x,y,clock,{reduced:reduceMotion(),alive:actor.hp!==0});
 }
 function paintTargetIndicator(enemy,index,x,y){
  if(index!==battle.target||enemy.hp===0)return;
  const idle=enemy.idle,small=canvas.clientWidth<500;
  const height=idle?Math.min(218,idle.height*1.8):enemy.live&&images[enemy.sprite]?(small?170:218):enemy.live?(small?112:144):158;
  const head=Math.max(16,Math.round(y-height-16));
  x=Math.round(x);
  ctx.fillStyle='#ffda83';ctx.fillRect(x-2,head-9,4,6);
  ctx.beginPath();ctx.moveTo(x-9,head-3);ctx.lineTo(x+9,head-3);ctx.lineTo(x,head+7);ctx.fill();
 }
 function paintCounterTrace(active){
  if(!liveMode||!active.plan.ranged||reduceMotion())return;
  const progress=(active.elapsed-active.plan.impactAt+.22)/.22;
  if(progress<0||progress>1)return;
  const origin=foeX(active.index)-45;
  const end=active.result?.outcome==='Dodge'?180:282;
  const x=origin+(end-origin)*progress,y=GROUND-92;
  ctx.save();
  ctx.fillStyle='#ffe8a3';ctx.fillRect(x,y,28,3);
  ctx.fillStyle='#ff8c64';ctx.fillRect(x+17,y+3,18,2);
  if(progress<.24){ctx.fillStyle='#fff3c4';ctx.fillRect(origin,y-4,13,11);}
  ctx.restore();
 }
 function renderBattle(){if(liveMode)return renderLiveBattle();if(!gameMode())return;const hero=battle.hero;updateHeroBars(hero);put('round',String(battle.round).padStart(2,'0'));put('battle-message',battleMessage);
  for(const button of $('native-actions').children){const rule=ruleFor(button.dataset.native),reason=battle.phase==='player'&&!playing&&!enemyAction?skillReason(battle,rule):battle.result?'Trận đã kết thúc':'Đang diễn ra';button.disabled=!!reason;button.dataset.availability=!reason?'ready':reason.startsWith('Hồi')?'cooldown':reason.startsWith('Thiếu')?'energy':'busy';button.title=reason||'Dùng '+rule.name+' · luật thử '+rule.cost+' Energy';const cost=button.querySelector('small');if(cost)cost.textContent=reason&&battle.phase==='player'?reason:rule.cost+' Energy'+(rule.cd?' · CD '+rule.cd:'');}
  for(const control of $('native-controls').querySelectorAll('.native-player button,.native-player input'))control.disabled=battle.phase!=='player'||!!battle.result;
  renderTargets(battle.enemies,playing||!!enemyAction||!!battle.result,renderBattle);
  renderEnemyPlates(battle.enemies);
 }
 let renderedDeck='';
 function renderLiveMoves(){
  const signature=JSON.stringify(loadout);
  if(signature===renderedDeck){renderLiveBattle();return;}
  renderedDeck=signature;
  for(const timer of longPress.values())clearTimeout(timer);longPress.clear();
  $('native-actions').replaceChildren(...loadout.map(({skill,gadget,slot,index},artIndex)=>{
   const button=document.createElement('button');button.type='button';button.dataset.slot=slot;
   if(skill)button.dataset.skill=skill.id;
   if(gadget)button.dataset.gadget=gadget.id;
   const icon=document.createElement('span'),name=document.createElement('strong'),note=document.createElement('small');
   icon.className='action-index';icon.setAttribute('aria-hidden','true');icon.append(pixelCommandArt(artIndex));
   const art=skill?.image||gadget?.Image;
   if(typeof art==='string'&&(art.startsWith('https://')||art.startsWith('/assets/'))){
    const image=document.createElement('img');image.alt='';image.src=art;
    image.onload=()=>icon.replaceChildren(image);
   }
   name.textContent=skill?.Skill||gadget?.Gadget||(slot==='ultimate'?'Ultimate':slot==='gadget'?'Gadget '+index:'Skill '+index);
   button.append(icon,name,note);
   if(slot==='ultimate'){
    const focus=document.createElement('progress');focus.className='focus-gauge';focus.setAttribute('aria-label','Focus cho Ultimate');button.append(focus);
   }
   const description=skill?.Description?.split('[SPIDER_V4_LAB_V1]')[0]?.trim()||gadget?.['Gameplay Effect']||gadget?.Description;
   const details=[name.textContent,Number.isFinite(skill?.['BP Cost'])?skill['BP Cost']+' BP':null,skill?.['Focus Cost']>0?skill['Focus Cost']+' Focus':null,skill?.Cooldown>0?'Hồi '+skill.Cooldown+' lượt':null,description].filter(Boolean).join(' · ');
   button.title=details;
   const showDetails=()=>{commandInfo.textContent=[details,button.dataset.reason].filter(Boolean).join(' · ');};
   button.onpointerenter=button.onfocus=showDetails;
   let held=false;
   const cancelPress=()=>{clearTimeout(longPress.get(button));longPress.delete(button);};
   button.onpointerdown=event=>{held=false;if(event.pointerType==='touch')longPress.set(button,setTimeout(()=>{longPress.delete(button);held=true;showDetails();},450));};
   button.onpointerup=button.onpointercancel=button.onpointerleave=cancelPress;
   button.onclick=()=>{
    showDetails();
    if(held){held=false;return;}
    if(button.getAttribute('aria-disabled')==='true')return;
    if(gadget){commandInfo.textContent=[details,'Dùng trực tiếp trong Notion.'].filter(Boolean).join(' · ');showMessage('Gadget xem chỉ số · thao tác dùng trong Notion.');return;}
    const move=moves.find(candidate=>candidate.id===skill?.visual?.key);
    if(move){start(move);showMessage('Xem thử hoạt ảnh '+move.name+' · không ghi vào Notion.');}
    else showMessage('Chiêu chưa gắn hoạt ảnh xem thử.');
   };
   return button;
  }));
  commandInfo.textContent='';renderLiveBattle();
 }
 function renderLiveBattle(){
  if(!liveData)return;
  const hero=battle.hero,finite=value=>Number.isFinite(value)?value:'—';updateHeroBars(hero);put('round',String(battle.round));
  const expired=expiredOngoingBattle(liveData);
  put('phase',battle.result==='victory'?'CHIẾN THẮNG':battle.result==='defeat'?'THẤT BẠI':'XEM NOTION');
  put('turn-tip',expired?'Trận đã qua ngày · cập nhật lại trong Notion.':'Bấm chiêu để xem hoạt ảnh. Kết thúc lượt gửi lệnh khi khả dụng.');
  if(liveConnect)liveConnect.hidden=liveData.writerKnown;
  const p=liveData.profile,locked=liveBusy||playing||!!enemyAction||!!liveClient?.pending;
  const closeButton=v4Controls.querySelector('[data-v4="close-expired"]');
  v4Controls.querySelector('[data-v4="close-expired"]').hidden=true;
  v4Controls.querySelector('[data-daily-reset]').hidden=true;
  v4Controls.querySelector('[data-energy-exchange]').hidden=true;
  const resources=liveData.dailyEnergy,needsReset=!!resources&&resources.day!==resources.resetDay,ongoing=p['Battle Status']==='Ongoing';
  const endTurnBtn=$('btn-end-turn');
  if(endTurnBtn){
   endTurnBtn.hidden=!ongoing||!liveData.writerKnown;
   endTurnBtn.disabled=locked;
   endTurnBtn.onclick=()=>void sendBattleControl('wait');
  }
  const reset=v4Controls.querySelector('[data-daily-reset]'),sleep=reset.querySelector('select');
  reset.hidden=!needsReset||ongoing||!liveData.writerKnown;
  sleep.disabled=locked;reset.querySelector('button').disabled=locked||!sleep.value;
  const exchange=v4Controls.querySelector('[data-energy-exchange]'),amount=exchange.querySelector('input');
  exchange.hidden=needsReset||ongoing||!liveData.writerKnown||!!liveData.runtime?.nextWave||!(hero.energy>=1);
  v4Controls.hidden=closeButton.hidden&&reset.hidden&&exchange.hidden;
  amount.max=Math.floor(hero.energy);amount.disabled=locked;
  exchange.querySelector('button').disabled=locked||!Number.isSafeInteger(amount.valueAsNumber)||amount.valueAsNumber<1||amount.valueAsNumber>hero.energy;
  [...$('native-actions').children].forEach((button,index)=>{
   const {skill,gadget,slot}=loadout[index],label=button.querySelector('small');
   const reason=skill?(expired?'Trận đã qua ngày.':liveSkillReason(p,hero,skill)):gadget?liveGadgetReason(liveData,gadget):'Not equipped';
   const cooldown=skill?hero.cooldowns?.[skill.id]:undefined;
   button.dataset.reason=reason||'';
   button.dataset.unavailable=String(!!reason);
   button.setAttribute('aria-disabled',String(locked));
   if(gadget){
    label.textContent=`Còn ${gadget['Stock'] ?? 0} · Xem`;
   }else if(slot==='ultimate'){
    const focus=button.querySelector('progress'),threshold=skill?.['Focus Cost'];
    focus.max=threshold>0?threshold:100;
    focus.value=Number.isFinite(hero.focus)?hero.focus:0;
    label.textContent=finite(hero.focus)+' Tập trung'+(threshold>0?' / '+threshold:'');
   }else label.textContent=[Number.isFinite(skill?.['BP Cost'])?skill['BP Cost']+' BP':null,cooldown>0?'Hồi '+cooldown+'L':null].filter(Boolean).join(' · ')||'Xem thử';
  });
  renderTargets(battle.enemies,liveBusy||playing||!!enemyAction,renderLiveBattle);
  renderEnemyPlates(battle.enemies);
  const finished=!!battle.result&&!playing&&!enemyAction;
  $('result').hidden=!finished||liveBusy;
  progressBattle.hidden=false;

  const mUrl=liveData.mission?.sourceUrl;
  missionNotionLink.hidden=!(typeof mUrl==='string'&&mUrl.startsWith('https://'));
  if(!missionNotionLink.hidden)missionNotionLink.href=mUrl;
  refreshNotionBtn.disabled=locked;
  questLink.hidden=false;







  put('result-title',finished?(battle.result==='victory'?'CHIẾN THẮNG':'SPIDER BỊ HẠ'):(liveData.mission?.Encounter||'CHẾ ĐỘ XEM NOTION'));
  put('result-copy',finished?'Kết quả đã đồng bộ từ Notion. Mở Notion để chuyển wave hoặc nhận thưởng.':((liveData.map?.Map?liveData.map.Map+' · ':'')+'Thao tác trận thực hiện trong Notion.'));
 }
 async function applyLiveState(data){
  const [registry]=await Promise.all([registryReady,imagesReady]);const next=liveBattleView(data,registry),oldId=battle.enemies[battle.target]?.rawId;
  async function loadEnemyImage(path){
   if(!path||path==='missing'||images[path])return;
   const image=new Image();image.src=path;await image.decode();images[path]=defringeSprite(image);
  }
  await Promise.all(next.enemies.flatMap(enemy=>[
   loadEnemyImage(enemy.sprite).catch(()=>{enemy.sprite='missing';}),
   loadEnemyImage(enemy.idle?.path).catch(()=>{enemy.idle=null;})
  ]));
  const freshFeedback=feedbackLog.update(data.logs||[],next.profile['Battle ID']);
  const receipt=freshFeedback.at(-1);
  if(receipt&&!liveClient?.busy)rememberHealth();
  if(liveData?.profile['Battle ID']!==next.profile['Battle ID'])statusVfx.clear();
  statusVfx.retain(new Set([next.profile.id,...next.enemies.map(enemy=>enemy.rawId)]));
  liveData=next;battle={hero:next.hero,enemies:next.enemies,target:Math.max(0,next.enemies.findIndex(enemy=>enemy.rawId===oldId)),round:next.round,phase:'player',result:next.result};
  loadout=commandDeck(next.profile,next.skills,next.gadgets,next.runtime?.formSkillIds);
  const key=next.map?.['Map Key'];arena.dataset.linkedMap=['rooftop','subway','lab'].includes(key)?key:'rooftop';locationLabel.textContent=next.map?.Map||next.map?.District||'LIVE BATTLE';
  const pixelBackground=next.map?.['Battle Pixel Background'];
  const background=pixelBackground||next.map?.['Battle Background'];
  if(typeof background==='string'&&(background.startsWith('https://')||background.startsWith('/assets/'))){
   if(mapBackdrop.getAttribute('src')!==background){mapBackdrop.hidden=false;arena.setAttribute('data-notion-background','');arena.toggleAttribute('data-pixel-background',!!pixelBackground);mapBackdrop.src=background;}
  }else{mapBackdrop.hidden=true;mapBackdrop.removeAttribute('src');arena.removeAttribute('data-notion-background');arena.removeAttribute('data-pixel-background');}
  if(authForm)authForm.hidden=true;
  if(liveConnect)liveConnect.hidden=true;
  if(sandboxButton)sandboxButton.hidden=false;
  document.body.dataset.liveNotion='ready';showLiveReceipt(data.logs?.[0]);showMessage('Đã đồng bộ từ Notion · bấm chiêu để xem hoạt ảnh.');renderLiveMoves();
  if(receipt&&!liveClient?.busy&&!playing&&!enemyAction){
   if(receipt.combat?.counters?.length||receipt.combat?.ticks?.length){queueCounters(receipt);playNextCounter();}
   if(receipt.combat?.hits?.length||receipt.combat?.effectEvents?.length)showConfirmedHits({log:receipt,target:battle.target});
  }
 }
 async function useLiveMove(move){
  if(liveBusy||playing||enemyAction)return;const target=battle.enemies[battle.target];if(!target)return;liveBusy=true;showMessage('Đang gửi '+move.name+' tới Notion…');renderLiveBattle();
  rememberHealth();
  try{const log=await liveClient.use(move.notionSkillId,target.rawId);showLiveReceipt(log);queueCounters(log);start(move);defense=null;liveImpact={log,target:Math.max(0,battle.enemies.findIndex(enemy=>enemy.rawId===target.rawId)),emitted:false};impactAt=Math.max(.15,timeline.events.find(e=>e.type==='hit'||e.type==='shoot')?.time||timeline.duration*.5);showMessage('Notion đã xác nhận '+(log.Outcome||'chiêu')+(Number.isFinite(log['Direct Damage'])?' · '+log['Direct Damage']+' sát thương':''));}
  catch(error){showMessage(error.message);}finally{liveBusy=false;renderLiveBattle();}
 }
 const registryReady=liveMode?fetch('../data/enemy-assets.json?build=cosmic-source-2').then(r=>{if(!r.ok)throw Error('Chưa tải được danh mục tài nguyên quái.');return r.json();}).catch(()=>({records:[]})):null;
 function resetBattle(){if(liveMode){void liveClient?.refresh().catch(error=>showMessage(error.message));return;}
  battle=newNativeBattle(getEnemies().length);
  if(linkedEncounter){
   battle.enemies=linkedEncounter.enemies.map(enemy=>({...enemy}));
   const {key,label,weather}=linkedEncounter.map;
   arena.dataset.linkedMap=key;
   const weatherLabel=document.createElement('span');
   weatherLabel.textContent=weather||'';
   locationLabel.replaceChildren(label,weatherLabel);
  }else{
   delete arena.dataset.linkedMap;
   locationLabel.innerHTML=defaultLocation;
  }
  restoreButton.hidden=!linkedEncounter;
  setTarget(0);action=null;enemyAction=null;enemyQueue=[];elapsed=0;playing=false;defense=null;
  $('result').hidden=true;$('native-impact').textContent='';
  showMessage(linkedEncounter?'Đã tải map và minion từ Notion. Chọn mục tiêu rồi ra đòn.':'Chọn mục tiêu rồi chọn đòn. Mỗi lượt một đối thủ phản công.');
  renderMoves();renderBattle();
 }
 function useMove(move){if(liveMode){void useLiveMove(move);return;}const rule=ruleFor(move.id);if(!rule)return start(move);const begun=beginSkill(battle,rule.id,battle.target);if(!begun.ok){showMessage(begun.reason);return;}start(move);action=begun;impactAt=Math.min(timeline.duration-.05,Math.max(.15,timeline.events.find(event=>event.type==='hit'||event.type==='shoot')?.time||timeline.duration*.55));showMessage('Spider-Man dùng '+move.name+' → '+(rule.self?'bản thân':battle.enemies[battle.target].name));renderBattle();}
 function resolveAction(){
  if(!action||action.resolved)return;
  const events=resolveSkill(battle,action);
  if(events.length){
   showMessage(events.map(event=>battle.enemies[event.target].name+' −'+event.damage+' HP'+(event.defeated?' · bị hạ':'')).join(' · '));
   impact(events.map(event=>({text:'−'+event.damage,x:foeX(event.target)})));
   battle.hero.focus=Math.min(battle.hero.maxFocus||100,(battle.hero.focus||0)+25);
   battle.hero.bp=Math.min(battle.hero.maxBp||10,(battle.hero.bp||0)+1);
   for(const ev of events){
    const foe=battle.enemies[ev.target];
    if(foe&&foe.hp>0){
     foe.breakMeter=Math.min(foe.breakMax||100,(foe.breakMeter||0)+(selected.kind==='pull'||selected.kind==='special'?40:25));
     const fx=foe.effects||(foe.effects=[]);
     const addFx=(name,remaining)=>{const found=fx.find(e=>e.name===name);if(found)found.remaining=Math.max(found.remaining||0,remaining);else fx.push({name,remaining});};
     if(selected.kind==='web')addFx('Webbed',2);
     if(selected.kind==='pull')addFx('Stun',1);
     if(selected.kind==='slide')addFx('Burn',2);
     if(selected.kind==='special'){addFx('Shock',2);addFx('Freeze',1);}
     if(foe.breakMeter>=(foe.breakMax||100)){foe.breakMeter=0;addFx('Explosion',1);addFx('Vulnerable',2);foe.hp=Math.max(0,foe.hp-15);}
    }
   }
   for(const ev of events){
    const fxKind=selected.kind==='web'?'web-shot':selected.kind==='pull'?'web-pull':selected.kind==='special'?'electric-shock':ev.damage>=35?'critical-hit':'slash';
    const xRatio=foeX(ev.target)/canvas.width;
    void vfxManager?.play(fxKind,{xRatio,yRatio:0.64,targetEl:$('foe-plates')?.children[ev.target],damageText:ev.damage>0?(ev.damage>=35?`CRIT −${ev.damage}`:`−${ev.damage}`):'',variant:ev.damage>=35?'crit':'damage',skillName:selected.kind==='special'?selected.name:''});
    const foe=battle.enemies[ev.target];
    if(foe&&foe.hp>0)vfxManager?.setPersistentStatuses('foe-'+ev.target,xRatio,0.66,foe.effects||[]);
   }
  }else{
   battle.hero.bp=Math.min(battle.hero.maxBp||10,(battle.hero.bp||0)+2);
   battle.hero.effects=[...(battle.hero.effects||[]).filter(e=>e.name!=='Spider-Sense'&&e.name!=='Barrier'),{name:'Spider-Sense',remaining:2},{name:'Barrier',remaining:2}];
   showMessage(selected.name+' · kích hoạt Giác Quan Nhện & Lá Chắn');
   impact([{text:'SPIDER-SENSE!',x:245}]);
   void vfxManager?.play('shield',{xRatio:245/canvas.width,yRatio:0.64,damageText:'SHIELD +2',variant:'shield'});
   vfxManager?.setPersistentStatuses('hero',245/canvas.width,0.66,battle.hero.effects||[]);
  }
  renderBattle();
 }
 function finishAction(){if(liveMode){playing=false;liveImpact=null;playNextCounter();return;}resolveAction();action=null;playing=false;if(battle.result){finishBattle();return;}beginEnemyPhase(battle);enemyQueue=battle.enemies[battle.target]?.hp>0?[battle.target]:[];nextEnemy();}
 function finishBattle(){clearVisuals();playing=false;enemyAction=null;$('result').hidden=false;put('result-title',battle.result==='victory'?'CHIẾN THẮNG':'SPIDER BỊ HẠ');put('result-copy','Trận thử kết thúc sau '+battle.round+' lượt · HP Spider '+battle.hero.hp+'/'+battle.hero.maxHp);showMessage(battle.result==='victory'?'Đã hạ toàn bộ đối thủ.':'Spider-Man hết HP.');renderBattle();}
 function tickLocalEffects(){
  const decay=list=>(list||[]).map(e=>e.remaining>0?{...e,remaining:e.remaining-1}:e).filter(e=>!(e.remaining===0&&!e.meter));
  battle.hero.effects=decay(battle.hero.effects);
  for(const foe of battle.enemies)foe.effects=decay(foe.effects);
 }
 function nextEnemy(){const index=enemyQueue.shift();if(index===undefined){enemyAction=null;nextPlayerTurn(battle);tickLocalEffects();setTarget(battle.target);elapsed=0;showMessage('Lượt '+battle.round+' · chọn mục tiêu và chiêu tiếp theo.');renderMoves();renderBattle();return;}const enemy=battle.enemies[index],meta=game.enemies[enemy.id],plan=enemyPlan(meta,enemy.id,battle.round);enemyAction={index,plan,elapsed:0,resolved:false,result:null};if(enemy.bound>0||enemy.airborne>1){enemyAction.result=enemyTurn(battle,index);enemyAction.resolved=true;enemyAction.plan.duration=.65;showMessage(enemy.name+' bỏ lượt.');}else showMessage(enemy.name+' đang tấn công.');renderBattle();}
 function resolveEnemy(){if(!enemyAction||enemyAction.resolved)return;enemyAction.result=enemyTurn(battle,enemyAction.index);enemyAction.resolved=true;const enemy=battle.enemies[enemyAction.index],result=enemyAction.result;showMessage(result.evaded?'Spider-Man né đòn của '+enemy.name:enemy.name+' gây '+(result.damage||0)+' sát thương.');impact([{text:result.evaded?'DODGE!':'−'+(result.damage||0),x:245}],'enemy');
  void vfxManager?.play(result.evaded?'perfect-dodge':'melee-impact',{xRatio:245/canvas.width,yRatio:0.64,damageText:result.evaded?'DODGE!':`−${result.damage||0}`,variant:result.evaded?'dodged':'damage'});renderBattle();}
 const groups=[['all','Tất cả'],['basic','Combo / cận chiến'],['web','Webbings / Web-Pull'],['air','Trên không'],['defense','Né / đu tơ'],['special','Web Shooters']];
 const foeX=i=>{
  const count=battle.enemies.length;
  if(!liveMode)return count===1?825:count===2?700+i*285:650+i*220;
  if(count<=1)return Math.round(canvas.width*.74);
  const step=.49/count;
  return Math.round(canvas.width*(.49+step*(i+.5)));
 };
 const reactionTail=Math.max(...Object.values(game.enemies).map(a=>sequenceDuration(a,['Downbounce','Downgetup'])))+1.4;
 const returnTime=.55;
 const totalTime=()=>Math.max(timeline.duration+returnTime+(selected.clips.includes('Attack4')?reactionTail:1),defense?.end||0);
 const sourceStats=m=>m.attack?game.attacks[m.attack]:null;
 const detail=m=>{const stats=sourceStats(m);$('native-name').textContent=m.name;$('native-chain').textContent=m.clips.join(' → ');$('native-origin').textContent=stats?stats.Name+' · '+(m.variant||'chuỗi trạng thái')+' · đạn tơ '+stats.AmmoCost+' · Focus '+stats.EnergyCost:'Trạng thái gốc';$('native-description').textContent=m.kind==='pull'?'Kéo mục tiêu vào rồi nối đòn Attack4, đúng WebPullDeliveredAttack.':m.kind==='special'?'Chuỗi Special lặp '+(m.air?5:3)+' vòng theo AttackAnimationGroup; đạn tơ bắn từ ShootOffset của từng khung hình.':m.kind==='web'?'Đạn PowerProjectile gốc. Webbings làm chậm, tiêu hao đạn tơ; không phải kỹ năng trói bỏ lượt.':m.defenseScenario?'Cảnh so sánh né: chỉ Perfect Dodge trong 0,25 giây, với nội tại đã mở, mới hồi đầy tơ.':m.kind==='sense'?'Clip hiệu ứng Spidersense gốc, xem riêng trên nhân vật; không phải chiêu chủ động.':m.kind==='dodge'?'Động tác né gốc. Không có đòn tới thì không kích hoạt hồi tơ.':m.composition?'Chuỗi ghép từ các trạng thái và đòn đánh được khai báo trong dữ liệu game.':'Hoạt ảnh, thời gian khung hình và vùng đánh lấy trực tiếp từ file game.';};
 function renderMoves(){if(liveMode)return renderLiveMoves(); $('native-actions').replaceChildren(...loadout.map(({id,slot,label,hint,icon},index)=>{const move=moves.find(m=>m.id===id),b=document.createElement('button');b.type='button';b.dataset.native=id;b.dataset.slot=slot;b.setAttribute('aria-pressed',id===selected.id);b.innerHTML='<span class="action-index"></span><strong></strong><small></small>';const badge=b.querySelector('.action-index');if(icon){const img=document.createElement('img');img.src=icon;img.alt='';badge.replaceChildren(img);}else badge.textContent=slot==='skill'?String(index+1).padStart(2,'0'):slot==='gadget'?'G'+(index-3):'ULT';b.querySelector('strong').textContent=label;b.querySelector('small').textContent=hint;b.onclick=()=>useMove(move);return b;}));$('native-filters').replaceChildren(...groups.map(([id,name])=>{const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',filter===id);b.onclick=()=>{filter=id;renderMoves();};return b;}));$('native-moves').replaceChildren(...moves.filter(m=>filter==='all'||m.group===filter).map(m=>{const b=document.createElement('button');b.dataset.native=m.id;b.setAttribute('aria-pressed',m.id===selected.id);const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=m.name;small.textContent=m.defenseScenario?'Đòn tới: '+({perfect:'0,18 s',ordinary:'0,30 s',late:'0,44 s'}[m.defenseScenario]):m.kind==='special'?(m.air?'5':'3')+' vòng Special':m.composition?'Chuỗi gốc · '+m.clips.length+' bước':m.clips.join(' → ');b.append(strong,small);b.disabled=battle.phase!=='player'||playing||!!enemyAction;b.onclick=()=>start(m);return b;}));detail(selected);const notionLink=$("native-notion-link");notionLink.hidden=!notionUrls[selected.id];if(!notionLink.hidden)notionLink.href=notionUrls[selected.id];}
 function start(move){selected=move;timeline=makeTimeline(game.hero,move);defense=prepareDefense(move);if(defense)timeline=defense.timeline;elapsed=0;playing=true;$('native-play').textContent='Tạm dừng';renderMoves();}

 function prepareDefense(move){if(!move.defenseScenario)return null;const actor=battle.enemies[getTarget()],scene=defenseScene(game,move,actor),origin=450,hitX=origin-dodgeDistance(game,scene.hitOffset)*S,box=game.defense.frames.find(f=>scene.hitOffset>=f.start&&scene.hitOffset<f.end),hb=box?.dodgeBoxes[0]||box?.hurtBoxes[0]||[0,-50,20,40],heroCenter=hitX+(hb[0]+hb[2]/2)*S;
  scene.contactX=heroCenter;scene.heroOrigin=origin;scene.enemyOrigin=foeX(getTarget());
  if(scene.projectile){const anchor=scene.strike.frame.anchors?.Shoot||[60,-50];scene.bulletX=scene.enemyOrigin-anchor[0]*S;scene.bulletY=GROUND+anchor[1]*S;const bullet=game.fx.aimBullet.clips.Projectilef.frames[0],top=scene.bulletY+bullet.pos[1]*S,bottom=top+bullet.rect[3]*S;scene.intersects=[...(box?.dodgeBoxes||[]),...(box?.hurtBoxes||[])].some(b=>bottom>=GROUND+b[1]*S&&top<=GROUND+(b[1]+b[3])*S);scene.bulletSpeed=game.enemyAttacks.aimBullet.MaxSpeed.X*S;scene.flight=(scene.bulletX-heroCenter)/scene.bulletSpeed;scene.shootAt=scene.hitAt-scene.flight;scene.begin=scene.shootAt-scene.strike.at;scene.enemyContactX=scene.enemyOrigin;}
  else{const eb=scene.strike.frame.attackBoxes[0];scene.enemyContactX=heroCenter+(eb[0]+eb[2]/2)*S;scene.begin=scene.hitAt-scene.strike.at;}
  scene.attackEnd=scene.begin+sequenceDuration(game.enemies[actor.id],[scene.clip]);scene.approach=Math.max(.45,scene.begin-.15);scene.returnDuration=Math.max(.65,Math.abs(scene.enemyOrigin-scene.enemyContactX)/(game.character.WalkSpeed*S));scene.end=scene.attackEnd+scene.returnDuration;return scene;
 }
 function defenseResult(){return resolveDefense(game,{incoming:!!defense,hitOffset:defense?.hitOffset,rank:Number($('defense-rank').value),ammo:Number($('defense-ammo').value),projectile:defense?.projectile,intersects:defense?.intersects!==false});}
 function defenseHUD(){const visible=['dodge','counter','sense'].includes(selected.kind);$('defense-lab').hidden=!visible;if(!visible)return;const result=defenseResult(),contact=defense&&elapsed>=defense.hitAt,ammo=contact?result.ammoAfter:result.ammoBefore;let status=!defense?'Xem động tác / hiệu ứng':elapsed<defense.prelude?'Địch chuẩn bị đánh':!contact?'Spider đang né':result.refill?'PERFECT · HỒI ĐẦY TƠ':result.hit?'TRÚNG ĐÒN':result.untouched?'ĐÒN HỤT · KHÔNG HỒI TƠ':result.perfect?'PERFECT · NỘI TẠI CHƯA MỞ':'NÉ THƯỜNG';put('defense-status',status);put('defense-ammo-label','Đạn tơ: '+ammo+' / '+game.defense.maxAmmo);const pips=$('defense-pips');if(pips.children.length!==game.defense.maxAmmo)pips.replaceChildren(...Array.from({length:game.defense.maxAmmo},()=>document.createElement('i')));[...pips.children].forEach((p,i)=>p.className=i<ammo?'full':'');const eventText=!defense?selected.kind==='sense'?'Clip Spidersense xem riêng; không phải một nút đánh hay lệnh hồi tơ.':'Không có đòn đánh tới: bấm né không tự hồi tơ.':(contact?result.reason:'Cảnh thử '+(defense.projectile?'đạn AIM':'cận chiến')+' · đòn tới sau khi né '+defense.hitOffset.toFixed(2)+' s.')+' Cửa sổ gốc: ≤ '+game.defense.perfectWindow.toFixed(2)+' s.';put('defense-event',eventText);}
 $('defense-rank').onchange=$('defense-ammo').onchange=()=>defenseHUD();

 function switchMode(mode){const url=new URL(location.href);url.searchParams.set('mode',mode);history.replaceState(null,'',url);document.body.dataset.mode=mode;$('targets').style.pointerEvents='';$('mode-native').setAttribute('aria-pressed',mode==='native');$('mode-trial').setAttribute('aria-pressed',mode==='trial');onModeChange();if(mode==='native')resetBattle();else{delete arena.dataset.linkedMap;locationLabel.innerHTML=defaultLocation;}}
 $('mode-native').onclick=()=>switchMode('native');$('mode-trial').onclick=()=>switchMode('trial');
 $('native-play').onclick=()=>{if(elapsed>=totalTime())elapsed=0;playing=!playing;$('native-play').textContent=playing?'Tạm dừng':'Phát';};
 $('native-replay').onclick=()=>start(selected);$('native-progress').oninput=()=>{elapsed=Number($('native-progress').value)*(totalTime());playing=false;$('native-play').textContent='Phát';};
 $('native-step').onclick=()=>{playing=false;elapsed=Math.min(totalTime(),elapsed+1/60);$('native-play').textContent='Phát';};
 $('native-reset').onclick=resetBattle;
 $('replay').onclick=()=>gameMode()?resetBattle():onModeChange();
 for(const st of GAME_STATES){const b=document.createElement('button');b.dataset.state=st.id;b.textContent=st.name;b.onclick=()=>start({...st,kind:'state',group:'state'});$('native-states').append(b);}
 function sprite(meta,clip,t,x,y,scale=S,flip=false,loop=false){const f=sampleSequence(meta,[clip],t,loop);paintFrame(meta,f,x,y,scale,flip);return f;}
 function drawMinion(enemy,meta,clip,age,x,y,loop,flip=true){
  const idle=enemy.idle,idleImage=idle&&images[idle.path];
  if(enemy.live&&(!enemy.sprite||!images[enemy.sprite])&&!idleImage){
   const size=canvas.clientWidth<500?112:144;
   ctx.drawImage(standIn,Math.round(x-size/2),Math.round(y-size),size,size);
   return;
  }
  if(!enemy.sprite){
   sprite(meta,clip,age,x,y,S,flip,loop);
   return;
  }
  const image=images[enemy.sprite];
  const size=canvas.clientWidth<500?170:218;
  const reduced=reduceMotion();
  ctx.save();
  ctx.translate(x,y);
  if(flip)ctx.scale(-1,1);
  if(!reduced){
   if(clip==='Down'||enemy.hp===0){
    ctx.translate(-22,-18);
    ctx.rotate(-1.38);
    ctx.filter='grayscale(0.55) brightness(0.72)';
   }else if(clip==='Kd'||clip==='Kdfall'){
    const prog=Math.min(1,age/0.45);
    ctx.translate(-12*prog,-14*prog);
    ctx.rotate(-0.35-prog*0.85);
   }else if(clip==='Downbounce'){
    const bounce=Math.abs(Math.sin(Math.min(1,age/0.35)*Math.PI))*14;
    ctx.translate(-20,-16-bounce);
    ctx.rotate(-1.32);
   }else if(clip==='Downgetup'){
    const up=Math.min(1,age/0.45);
    ctx.translate(-20*(1-up),-16*(1-up));
    ctx.rotate(-1.32*(1-up));
   }else if(clip==='Hitstun'){
    const kick=Math.max(0,1-age/0.24);
    ctx.translate(14*kick,-7*kick);
    ctx.rotate(0.14*kick);
    ctx.scale(1-0.06*kick,1+0.06*kick);
    ctx.filter='brightness('+String(1+kick*0.9)+')';
   }else if(clip.startsWith('Attack')){
    const swing=Math.sin(Math.min(1,age/0.3)*Math.PI);
    ctx.translate(-12*swing,-4*swing);
    ctx.rotate(-0.14*swing);
   }else if(clip==='Walk'){
    const hop=Math.abs(Math.sin(age*10))*6;
    ctx.translate(0,-hop);
    ctx.rotate(-0.06);
   }else{
    const breathe=1+Math.sin(age*3.2)*0.025;
    ctx.scale(1/breathe,breathe);
   }
  }else if(['Kd','Kdfall','Downbounce','Down'].includes(clip)||enemy.hp===0){
   ctx.translate(-20,-16);
   ctx.rotate(-1.3);
  }
  if(idleImage&&idleImage.width===idle.width*idle.frames&&idleImage.height===idle.height){
   const frame=clip==='Idle'?idleFrame(idle,age,reduced):0;
   const height=Math.min(218,idle.height*1.8),width=height*idle.width/idle.height;
   ctx.drawImage(idleImage,frame*idle.width,0,idle.width,idle.height,-width/2,-height,width,height);
  }else if(image){
   const scale=size/Math.max(image.width,image.height);
   const width=Math.round(image.width*scale),height=Math.round(image.height*scale);
   ctx.drawImage(image,-Math.round(width/2),-height,width,height);
  }
  ctx.restore();
 }
 function paintFrame(meta,f,x,y,scale=S,flip=false){
  const image=images[meta.texture];if(!image||!f)return;
  const [sx,sy,w,h]=f.rect;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);
  ctx.drawImage(image,sx,sy,w,h,Math.round(f.pos[0]*scale),Math.round(f.pos[1]*scale),Math.round(w*scale),Math.round(h*scale));
  ctx.restore();
 }
 function rope(from,to){const f=game.fx.webPull.clips.Web.frames[0],[sx,sy,w,h]=f.rect;ctx.save();ctx.translate(...from);ctx.rotate(Math.atan2(to[1]-from[1],to[0]-from[0]));const length=Math.hypot(to[0]-from[0],to[1]-from[1]);for(let x=0;x<length;x+=w*S){const size=Math.min(w*S,length-x);ctx.drawImage(images[game.fx.webPull.texture],sx,sy,w,h,x,-h*S/2,size,h*S);}ctx.restore();}
 function shadow(x,w=38){ctx.fillStyle='#02091066';ctx.beginPath();ctx.ellipse(x,GROUND,w,7,0,0,Math.PI*2);ctx.fill();}
 function motion(t,tech=selected,tl=timeline){if(t>tl.duration){const end=motion(tl.duration,tech,tl),q=Math.min(1,(t-tl.duration)/returnTime);return {x:end.x+(245-end.x)*q,y:end.y+(GROUND-end.y)*q};}const tx=foeX(getTarget()),step=sampleTimeline(game.hero,tl,Math.min(t,tl.duration)).step,local=Math.max(0,t-step.start);const keys={Attack1:'PlayerAttack1',Attack2:'PlayerAttack2',Attack3:'SpidermanAttack3',Attack4:'SpidermanAttack4finisher',Attackair:'SpidermanAirAttack'},stats=game.attacks[keys[step.clip]];let x=tx-(tech.kind==='combo'?230:205),y=GROUND;
  if(defense&&tech===selected){const result=defenseResult(),dt=Math.max(0,t-defense.prelude),stop=result.hit?Math.min(dt,defense.hitOffset):dt;return {x:defense.heroOrigin-dodgeDistance(game,stop)*S,y:GROUND};}
  if(tech.kind==='web'||tech.kind?.startsWith('pull')||tech.kind==='special'||tech.kind==='dodge'||tech.kind==='sense'||tech.kind==='state')x=245;
  if(tech.kind==='counter'){const at=tl.steps.find(s=>s.clip==='Attacksprinting')?.start||game.defense.landedAt;x=tx-30-dodgeDistance(game,Math.min(t,at))*S+Math.max(0,t-at)*game.character.RunSpeed*S;}
  else if(tech.kind==='slide'){const at=tl.steps.find(s=>s.clip==='Attacksprinting')?.start||0;x=tx-370+Math.min(360,Math.max(0,t-at)*game.character.RunSpeed*S);if(tech.kind==='counter'&&t<at)x-=Math.min(55,t*100);}
  else if(tech.kind==='swing'||tech.kind==='webswing'){const p=game.player,offset=p.WebSwingAnchorOffset,anchor=[210+offset.X*S,GROUND-offset.Z*S-(tech.air?70:0)],dx=-offset.X*S,dy=offset.Z*S,r=Math.hypot(dx,dy),initial=Math.atan2(dx,dy),acc=(tech.kind==='swing'?p.WebSwingKickAngleAccelDegrees:p.WebSwingAngleAccelDegrees)*Math.PI/180,max=(tech.kind==='swing'?p.WebSwingKickAngleMaxSpeedDegrees:p.WebSwingAngleMaxSpeedDegrees)*Math.PI/180,ta=max/acc,travel=t<ta?.5*acc*t*t:.5*acc*ta*ta+max*(t-ta),angle=initial+Math.min(.95,travel);x=anchor[0]+Math.sin(angle)*r;y=Math.min(GROUND-(tech.air?70:8),anchor[1]+Math.cos(angle)*r);return {x,y,anchor};}
  else if(stats&&tech.kind!=='pull'){if(tech.kind==='combo')for(const prev of tl.steps.filter(s=>s.end<=step.start)){const prior=game.attacks[keys[prev.clip]];if(prior)x+=impulseDistance(prior.HorizontalDisplacement,prev.end-prev.start)*S;}x+=impulseDistance(stats.HorizontalDisplacement,local)*S;}
  if(tech.kind==='dodge')x=(tech.direction===1?245:450)+(tech.direction||-1)*dodgeDistance(game,t)*S;
  if(tech.air||tech.kind==='special'){const height=tech.kind==='special'?Math.min(72,135*t):72;y-=height;if(step.clip==='Land')y+=height*Math.min(1,local/(step.end-step.start));}
  if(t<.35)x=245+(x-245)*t/.35;
  return {x,y};
 }
 function pulledX(t,tech,tl){const original=foeX(getTarget());if(tech.kind!=='pull')return original;const tug=tl.steps.find(s=>s.clip==='Attackcharged');if(!tug||t<tug.start)return original;const q=Math.min(1,(t-tug.start)/(tug.end-tug.start));const pulled=original+(385-original)*q;if(t<=tl.duration)return pulled;const back=Math.min(1,(t-tl.duration)/returnTime);return pulled+(original-pulled)*back;}
 function contacts(){const out=[];for(const ev of timeline.events.filter(e=>e.type==='hit')){const step=timeline.steps.find(s=>s.clip===ev.clip&&ev.time>=s.start&&ev.time<s.end);if(!step)continue;let at=ev.time;
   if(selected.kind==='swing'||selected.kind==='counter'){let found=false;for(let t=ev.time;t<step.end;t+=1/120){const pose=sampleTimeline(game.hero,timeline,t),m=motion(t);if(pose.frame.attackBoxes.some(b=>m.x+(b[0]+b[2])*S>=foeX(getTarget())-50*S&&m.x+b[0]*S<=foeX(getTarget()))){at=t;found=true;break;}}if(!found)continue;}
   out.push({time:at,type:'melee',clip:ev.clip,launch:ev.clip==='Attack4',x:pulledX(at,selected,timeline)});
  }return out;
 }
 function draw(){if(!reduceMotion()&&performance.now()<visualHoldUntil)return;if(defense&&battle.enemies[getTarget()]?.id!==defense.enemyId){defense=prepareDefense(selected);timeline=defense.timeline;elapsed=0;}ctx.clearRect(0,0,canvas.width,canvas.height);statusContext.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;const t=Math.min(elapsed,timeline.duration),pose=sampleTimeline(game.hero,timeline,t),hero=motion(elapsed),target=getTarget(),hits=liveMode?(liveImpact?.log.combat?.hits||[]).filter(hit=>hit.damage>0).map(hit=>({time:impactAt,type:'melee',targetId:hit.targetId,x:foeX(battle.enemies.findIndex(enemy=>enemy.rawId===hit.targetId))})):contacts(),shots=[];
  for(const ev of timeline.events.filter(e=>e.type==='shoot'&&e.time<=elapsed)){
   const m=motion(ev.time),start=[m.x+ev.anchor[0]*S,m.y+ev.anchor[1]*S],special=selected.kind==='special',index=timeline.events.filter(e=>e.type==='shoot').indexOf(ev),dir=special?game.attacks.SpidermanSpecialAttack.ProjectileAttackSteps[index%6].Direction:{X:1,Y:0},stats=game.attacks[special?'SpidermanSpecialProjectile':'SpidermanPowerProjectile'],dx=dir.X,dy=dir.Y,age=elapsed-ev.time,speed=stats.MaxSpeed.X*S,acc=stats.Acceleration.X*S,dist=acc?impulseDistance({_args:[speed,-acc]},Math.min(age,speed/acc)):speed*age;
   const travel=acc?(age<speed/acc?.5*acc*age*age:speed*(age-speed/acc/2)):dist;
   const impact=dx>0&&Math.abs(dy)<.1?(foeX(target)-start[0])/(speed*dx):Infinity;
   if(age<impact){const x=start[0]+dx*travel,y=start[1]+dy*travel*.7;if(x>-100&&x<1300&&y>-100&&y<500)shots.push({special,x,y,age,angle:Math.atan2(dy*.7,dx)});}
   else if(!liveMode||liveImpact?.log.combat?.hits.some(hit=>hit.targetId===battle.enemies[target]?.rawId&&hit.damage>0)){if(!liveMode)hits.push({time:ev.time+impact,type:'web',x:foeX(target),special});const deathAge=age-impact,fx=game.fx[special?'specialProjectile':'powerProjectile'];if(deathAge<sequenceDuration(fx,['Death']))sprite(fx,'Death',deathAge,foeX(target),GROUND-90,S);}
  }
  for(let i=0;i<battle.enemies.length;i++){const enemy=battle.enemies[i],meta=game.enemies[enemy.id];let flip=true,x=i===target?pulledX(elapsed,selected,timeline):foeX(i),y=GROUND,clip='Idle',age=clock,loop=true;
   const impact=hits.filter(h=>h.time<=elapsed&&(liveMode?h.targetId===enemy.rawId:i===target)).at(-1);
   if(impact){const dt=elapsed-impact.time;if(impact.launch){const kd=sequenceDuration(meta,['Kd']),bounce=sequenceDuration(meta,['Downbounce']),down=.18,getup=sequenceDuration(meta,['Downgetup']),type=game.physics.KnockdownTypes.find(k=>k.Name==='Vertical_High'),v=type.KnockdownVerticalImpulse._args[0],vx=type.KnockdownHorizontalImpulse._args[0],gravity=game.physics.GravityAcceleration,flight=2*v/gravity,recoveredAt=flight+bounce+down+getup;x=impact.x+vx*Math.min(dt,flight)*S;y-=Math.max(0,(v*dt-gravity*dt*dt/2)*S);if(dt<Math.min(kd,flight)){clip='Kd';age=dt;}else if(dt<flight){clip='Kdfall';age=dt-kd;}else if(dt<flight+bounce){clip='Downbounce';age=dt-flight;}else if(dt<flight+bounce+down){clip='Down';age=dt-flight-bounce;}else if(dt<recoveredAt){clip='Downgetup';age=dt-flight-bounce-down;}else{x+=(foeX(i)-x)*Math.min(1,(dt-recoveredAt)/.45);y=GROUND;clip='Idle';age=clock;}loop=clip==='Idle';}else if(dt<sequenceDuration(meta,['Hitstun'])){clip='Hitstun';age=dt;loop=false;}}
   if(defense&&i===target){const begin=defense.begin,end=defense.attackEnd,approach=defense.approach;if(elapsed<begin){const q=Math.max(0,Math.min(1,(elapsed-begin+approach)/approach));x=defense.enemyOrigin+(defense.enemyContactX-defense.enemyOrigin)*q;clip=!defense.projectile&&q>0?'Walk':'Idle';age=clock;loop=true;}else if(elapsed<end){x=defense.enemyContactX;clip=defense.clip;age=elapsed-begin;loop=false;}else{const q=Math.min(1,(elapsed-end)/defense.returnDuration);x=defense.enemyContactX+(defense.enemyOrigin-defense.enemyContactX)*q;clip=!defense.projectile&&q<1?'Walk':'Idle';flip=clip==='Idle';age=clock;loop=true;}}
   if(enemy.hp===0&&!playing){clip='Down';age=1;loop=false;}moveEnemyHUD(i,x,y);shadow(x,44);ctx.save();if(enemy.hp===0&&!playing)ctx.globalAlpha=.5;drawMinion(enemy,meta,clip,age,x,y,loop,flip);ctx.restore();paintStatusAura(enemy,x,y,i);
   const isWebHit=(impact?.type==='web'||(impact&&['web','pull'].includes(selected.kind)))&&!impact.special;
   if(!liveMode&&isWebHit&&elapsed-impact.time<1.5){const dt=elapsed-impact.time,fx=game.fx.webbed,start=sequenceDuration(fx,['Start']);sprite(fx,dt<start?'Start':'Active',dt<start?dt:dt-start,x,y-85,S,false,dt>=start);}
   paintTargetIndicator(enemy,i,x,y);
  }
  updateEnemyHUDPositions();
  shadow(!playing&&battle.phase==='player'?245:hero.x);const defenseOutcome=defenseResult(),hurt=defense&&defenseOutcome.hit&&elapsed>=defense.hitAt;if(!playing&&battle.phase==='player'){sprite(game.hero,'Idle',clock,245,GROUND,S,false,true);}else if(hurt&&elapsed<timeline.duration){const age=elapsed-defense.hitAt;if(age<sequenceDuration(game.hero,['Hitstun']))sprite(game.hero,'Hitstun',age,hero.x,hero.y);else sprite(game.hero,'Idle',clock,hero.x,hero.y,S,false,true);}else if(elapsed<timeline.duration){if(pose.clip==='Spidersense')sprite(game.hero,'Idle',clock,hero.x,hero.y,S,false,true);paintFrame(game.hero,pose.frame,hero.x,hero.y,S,selected.direction===1&&pose.clip==='Dodge');}else sprite(game.hero,'Idle',clock,245,GROUND,S,false,true);
  if(defense&&defenseOutcome.refill&&$('defense-overlay').checked){const age=elapsed-defense.hitAt;if(age>=0&&age<sequenceDuration(game.hero,['Spidersense']))sprite(game.hero,'Spidersense',age,hero.x,hero.y);}
  if(defense?.projectile&&elapsed>=defense.shootAt){const age=elapsed-defense.shootAt,x=defense.bulletX-age*defense.bulletSpeed,fx=game.fx.aimBullet;if(defenseOutcome.hit&&elapsed>=defense.hitAt){const death=elapsed-defense.hitAt;if(death<sequenceDuration(fx,['Projectilefend']))sprite(fx,'Projectilefend',death,defense.contactX,defense.bulletY,S,true);}else if(x>-100)sprite(fx,'Projectilef',age,x,defense.bulletY,S,true,true);}
  defenseHUD();
  if(['Attackswinging','Webswing'].includes(pose.clip)&&elapsed<timeline.duration){const anchor=pose.frame.anchors?.SwingPoint||[0,-65];rope([hero.x+anchor[0]*S,hero.y+anchor[1]*S],hero.anchor);}
  if(liveMode)paintStatusAura(battle.hero,playing?hero.x:245,playing?hero.y:GROUND);
  if(selected.kind?.startsWith('pull')){const tug=timeline.steps.find(s=>s.clip==='Attackcharged');if(elapsed>=tug.start&&elapsed<tug.end){const hand=pose.frame.anchors?.ShootOffset||[25,-47],q=Math.min(1,(elapsed-tug.start)/.12),from=[hero.x+hand[0]*S,hero.y+hand[1]*S],to=[from[0]+(pulledX(elapsed,selected,timeline)-from[0])*q,GROUND-95];rope(from,to);sprite(game.fx.webPull,'Webtip',clock,...to,S,false,true);}}
  for(const shot of shots){const fx=game.fx[shot.special?'specialProjectile':'powerProjectile'];ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(shot.angle);sprite(fx,'Active',shot.age,0,0,S,false,true);ctx.restore();}
  const hitDur=sequenceDuration(game.fx.hitspark,['Hitsparkparticles02'])||.35;
  for(const hit of hits){const age=elapsed-hit.time;if(age>=0&&age<hitDur&&(hit.type==='melee'||hit.type==='web'))sprite(game.fx.hitspark,'Hitsparkparticles02',age,hit.x,GROUND-90,S*1.55);}
  $('native-frame').textContent=(elapsed<timeline.duration?pose.clip:'Kết thúc · đứng chờ')+' · '+elapsed.toFixed(2)+' / '+(totalTime()).toFixed(2)+' s';$('native-progress').value=String(elapsed/(totalTime()));
 }
 function drawEnemy(){if(!reduceMotion()&&performance.now()<visualHoldUntil)return;const active=enemyAction,index=active.index,plan=active.plan,t=active.elapsed,enemy=battle.enemies[index];ctx.clearRect(0,0,canvas.width,canvas.height);statusContext.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;for(let i=0;i<battle.enemies.length;i++){const foe=battle.enemies[i],meta=game.enemies[foe.id],attacking=i===index&&!active.result?.bound&&!active.result?.launched;let x=foeX(i),clip=foe.hp===0?'Down':'Idle',age=clock,loop=foe.hp>0;if(attacking){const approach=Math.min(1,t/Math.max(.01,plan.approach)),back=Math.max(0,Math.min(1,(t-plan.duration+plan.returnTime)/plan.returnTime));x=foeX(i)+(plan.ranged?0:400-foeX(i))*approach*(1-back);const strike=t-plan.approach-plan.windup;if(strike>=0&&strike<plan.sourceDuration){clip=plan.clip;age=strike;loop=false;}else if(!plan.ranged&&approach<1){clip=meta.clips.Walk?'Walk':'Idle';age=clock;}}shadow(x,44);ctx.save();if(foe.hp===0)ctx.globalAlpha=.45;drawMinion(foe,meta,clip,age,x,GROUND,loop);ctx.restore();paintStatusAura(foe,x,GROUND,i);moveEnemyHUD(i,x,GROUND);paintTargetIndicator(foe,i,x,GROUND);}updateEnemyHUDPositions();shadow(245);const hit=active.resolved&&active.result?.damage>0;const age=t-plan.impactAt;const dodged=liveMode&&active.resolved&&active.result.outcome==='Dodge'&&age>=0&&age<sequenceDuration(game.hero,['Dodge']);const heroClip=dodged?'Dodge':hit&&age>=0&&age<sequenceDuration(game.hero,['Hitstun'])?'Hitstun':'Idle';sprite(game.hero,heroClip,heroClip==='Idle'?clock:age,245,GROUND,S,false,heroClip==='Idle');if(liveMode)paintStatusAura(battle.hero,245,GROUND);paintCounterTrace(active);put('native-frame',enemy.name+' · '+(active.resolved?(active.result?.evaded?'Spider né được':active.result?.damage?'-'+active.result.damage+' HP':active.result?.outcome==='Miss'?'đánh hụt':active.result?.absorbed?'bị chặn':'không mất HP'):'đang tấn công'));}
 function tick(now){if(liveMode&&document.body.dataset.liveNotion!=='ready'){frameId=requestAnimationFrame(tick);return;}if(liveImpact&&!liveImpact.emitted&&elapsed>=impactAt){liveImpact.emitted=true;showConfirmedHits(liveImpact);}const dt=last?Math.min(.05,(now-last)/1000):0;last=now;clock+=dt;if(gameMode()){$('enemy-count').disabled=playing||!!enemyAction;$('targets').style.pointerEvents=playing||enemyAction?'none':'';if(enemyAction){enemyAction.elapsed+=dt*Number($('speed').value);if(!enemyAction.resolved&&enemyAction.elapsed>=enemyAction.plan.impactAt){if(liveMode)showConfirmedCounter();else resolveEnemy();}if(enemyAction.elapsed>=enemyAction.plan.duration){if(liveMode)playNextCounter();else nextEnemy();}if(enemyAction)drawEnemy();else draw();}else{if(playing){elapsed+=dt*Number($('speed').value);if(action&&elapsed>=impactAt)resolveAction();if(elapsed>=totalTime()){elapsed=totalTime();playing=false;$('native-play').textContent='Phát';if(liveMode||action)finishAction();else{renderMoves();renderBattle();}}}draw();if(!playing&&!action&&battle.phase==='player')put('native-frame','Turn '+battle.round+' · choose action');}}frameId=requestAnimationFrame(tick);}
 function enterSandboxFallback(message){
  liveMode=false;
  document.body.dataset.liveNotion='ready';
  document.querySelector('.battle-eyebrow').textContent='SPIDER-MAN · BATTLE';
  document.querySelector('.battle-prompt>strong').textContent='Bạn sẽ dùng đòn nào?';
  document.querySelector('.hud-note').innerHTML='<b>BATTLE</b><span>Chọn mục tiêu và tung chiêu.</span>';
  document.querySelector('.loadout-heading').innerHTML='<span>04 SKILLS</span><span>02 GADGET</span><span>01 ULTIMATE</span>';
  if(liveConnect)liveConnect.hidden=true;
  if(sandboxButton)sandboxButton.hidden=true;
  loadout=trialLoadout;
  renderMoves();
  switchMode('native');
  alignScene();
  showMessage(message);
 }
 if(sandboxButton)sandboxButton.onclick=()=>enterSandboxFallback('Chọn mục tiêu rồi chọn đòn.');
 renderMoves();switchMode(!liveMode&&new URLSearchParams(location.search).get('mode')==='trial'?'trial':'native');if(liveMode){
  showMessage('Đang đồng bộ trận từ Notion…');
  try{const cached=JSON.parse(localStorage.getItem('spidey_public_game_cache_v1')||'null');if(cached?.profile)void applyLiveState(cached).then(()=>showMessage('Đang làm mới từ Notion…')).catch(()=>{});}catch{}
  liveClient=new LiveNotionBattle({onState:data=>{try{localStorage.setItem('spidey_public_game_cache_v1',JSON.stringify(data));}catch{}return applyLiveState(data);},onMessage:showMessage});
  void liveClient.init().catch(error=>{
   if(error?.status===404){enterSandboxFallback('Chọn mục tiêu rồi chọn đòn.');return;}
   if(document.body.dataset.liveNotion!=='ready'){enterSandboxFallback((error?.message||'Chưa đồng bộ được Notion.')+' Đang hiện chế độ xem thử.');}
   if(liveConnect)liveConnect.hidden=false;
   if(authForm)authForm.hidden=false;
   if(sandboxButton)sandboxButton.hidden=false;
   showMessage(error.message);
  });
 }else{await imagesReady;installNativeNotion();}frameId=requestAnimationFrame(tick);
}
