import { WebSwingScene, loadLifeAssets } from '../js/game/life/WebSwingScene.mjs';
import { frameAt, webSwingPose } from '../js/game/life/ActivityState.mjs';
import { spritePoint, SWING_CYCLE } from '../js/game/life/WebSwingMotion.mjs';

const el=id=>document.getElementById(id), canvas=el('scene'), media=matchMedia('(prefers-reduced-motion: reduce)');
let renderer, time=4.4, playing=false, raf=0, previous=null, lastPaint=null, suspended=false;
el('reduced').checked=media.matches;

function paint() {
  if (!renderer || document.hidden || suspended) return;
  const pose=renderer.draw(time,{timeOfDay:el('light').value,effects:true});
  const frame=frameAt(renderer.assets.clips[pose.clip],pose.clipTime,pose.loopClip!==false);
  const name=pose.action==='Swing'?'SwingPoint':pose.action==='Web Shoot'?'ShootOffset':null;
  const point=name && frame?.anchors?.[name];
  const grip=point?spritePoint(pose,point):null;
  const inspect=el('inspector').getContext('2d');inspect.clearRect(0,0,300,300);inspect.imageSmoothingEnabled=false;
  if(frame){const [sx,sy,sw,sh]=frame.rect;inspect.drawImage(renderer.assets.hero,sx,sy,sw,sh,150+frame.pos[0]*3,280+frame.pos[1]*3,sw*3,sh*3);}
  if(point){const x=150+point[0]*3,y=280+point[1]*3;inspect.strokeStyle='#e3a7f7';inspect.lineWidth=2;inspect.beginPath();inspect.moveTo(x-7,y);inspect.lineTo(x+7,y);inspect.moveTo(x,y-7);inspect.lineTo(x,y+7);inspect.stroke();}
  if(el('guides').checked && grip){
    const ctx=renderer.ctx,x=grip.x-renderer.camera,y=grip.y;
    ctx.save();ctx.scale(.5,.5);ctx.strokeStyle='#e3a7f7';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();ctx.restore();
  }
  const before=webSwingPose(Math.max(0,time-.001),false,renderer.motion),after=webSwingPose(time+.001,false,renderer.motion);
  const dt=time<.001?.001:.002;
  el('action').textContent=`${pose.action} / ${pose.clip}`;
  el('anchor').textContent=grip?`${name} [${point.join(', ')}] · ${(Math.hypot(grip.x-pose.web.x,grip.y-pose.web.y)*pose.web.amount).toFixed(1)} px`:'Không gắn tơ';
  el('velocity').textContent=`x ${((after.x-before.x)/dt).toFixed(1)} · y ${((after.y-before.y)/dt).toFixed(1)} px/s`;
  el('time').value=String(time);el('clock').textContent=`${time.toFixed(3)} s`;
  for(const button of document.querySelectorAll('[data-time]'))button.setAttribute('aria-pressed',String(Math.abs(Number(button.dataset.time)-time)<.001));
  canvas.dataset.motionTime=time.toFixed(3);canvas.dataset.motionAction=pose.action;
}
function schedule(){
  cancelAnimationFrame(raf);raf=0;previous=null;lastPaint=null;
  if(document.hidden||suspended||!renderer)return;
  paint();if(playing&&!el('reduced').checked)raf=requestAnimationFrame(tick);
}
function tick(timestamp){
  if(document.hidden||suspended||!playing||el('reduced').checked){raf=0;return;}
  if(previous!==null)time=(time+Math.min(.08,Math.max(0,(timestamp-previous)/1000)))%SWING_CYCLE;
  previous=timestamp;
  if(lastPaint===null||timestamp-lastPaint>=32){paint();lastPaint=timestamp;}
  raf=requestAnimationFrame(tick);
}
function pause(){playing=false;el('play').textContent='Phát';schedule();}
el('play').onclick=()=>{playing=!playing;el('play').textContent=playing?'Tạm dừng':'Phát';schedule();};
el('time').oninput=event=>{time=Number(event.target.value);pause();};
for(const button of document.querySelectorAll('[data-time]'))button.onclick=()=>{time=Number(button.dataset.time);pause();};
el('light').onchange=paint;el('guides').onchange=paint;
function reduced(){if(el('reduced').checked)pause();el('play').disabled=el('reduced').checked;}
el('reduced').onchange=reduced;media.onchange=()=>{el('reduced').checked=media.matches;reduced();};
document.addEventListener('visibilitychange',schedule);
window.addEventListener('pagehide',()=>{suspended=true;schedule();});
window.addEventListener('pageshow',()=>{suspended=false;schedule();});
try{renderer=new WebSwingScene(canvas,await loadLifeAssets());el('loading').hidden=true;reduced();paint();}
catch(error){el('loading').textContent=error.message;el('play').disabled=true;}
