import { SourceVfxAtlas, sourceClipDuration, sampleSourceFrame } from '../js/game/vfx/SourceVfxAtlas.mjs';
import { frameAt } from '../js/game/life/ActivityState.mjs';

const $ = id => document.getElementById(id), library = new SourceVfxAtlas();
const canvas = $('vfx-stage'), ctx = canvas.getContext('2d');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const labels = { webbed:'Tơ trói',dust:'Bụi chuyển động',hit:'Hit / Element Sparks',regen:'Hồi phục',slowed:'Làm chậm',stagger:'Choáng / Stagger',pickup:'Pickup / Hồi tài nguyên',flight:'Cất cánh',fumes:'Khói',special:'Special',cosmic:'Cosmic',leeched:'Leech',burn:'Burn / Detonate',swap:'Đổi / Assist',symbiosis:'Symbiosis' };
let manifest, selected = 'webbed', clipName = 'Active', asset, elapsed = 0, playing = false, raf = 0, lastTime = null, token = 0;
let hero = null, heroClips = null, destroyed = false;
$('vfx-reduced').checked = preference.matches;
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const currentClip = () => asset?.pack.clips[clipName];
function list() {
  const focused=document.activeElement?.dataset?.sourcePack;
  const query = $('vfx-search').value.toLowerCase();
  const rows = Object.entries(manifest.packs).filter(([id, pack]) => `${id} ${labels[id]} ${Object.keys(pack.clips).join(' ')}`.toLowerCase().includes(query));
  $('vfx-packs').innerHTML = rows.map(([id,pack])=>`<button type="button" data-source-pack="${esc(id)}" aria-pressed="${id===selected}">${esc(labels[id]||id)}<small>${Object.keys(pack.clips).length} clip · ${pack.width}×${pack.height}</small></button>`).join('');
  $('vfx-packs').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>void selectPack(button.dataset.sourcePack)));
  if(focused)[...$('vfx-packs').querySelectorAll('button')].find(button=>button.dataset.sourcePack===focused)?.focus({preventScroll:true});
  const clipCount=Object.values(manifest.packs).reduce((sum,p)=>sum+Object.keys(p.clips).length,0);
  $('vfx-count').textContent=`${Object.keys(manifest.packs).length} bộ atlas · ${clipCount} clip gốc`;
}
async function selectPack(id) {
  const request = ++token;
  pause(); selected=id; asset=null; elapsed=0; list();
  $('vfx-load').hidden=false; $('vfx-load').textContent='Đang tải atlas…';
  $('vfx-title').textContent=labels[id]||id;
  try {
    const next=await library.preload(id);
    if(request!==token||destroyed)return;
    asset=next;
    const clips=Object.entries(asset.pack.clips);
    clipName=clips.find(([name,c])=>name==='Active'&&c.visible)?.[0]||clips.find(([,c])=>c.visible)?.[0]||clips[0]?.[0];
    $('vfx-clip').innerHTML=clips.map(([name,c])=>`<option value="${esc(name)}">${esc(name)}${c.visible?'':' · marker trống'}</option>`).join('');
    $('vfx-clip').value=clipName;
    $('vfx-family').textContent=`NATIVE FX / ${id.toUpperCase()}`;
    $('vfx-metadata').textContent=`${asset.pack.width}×${asset.pack.height} · ${(asset.pack.bytes/1024).toFixed(1)} KB`;
    $('vfx-source').textContent=`Nguồn: ${asset.pack.source}.zpbn · texture RGBA gốc, không đổi palette hoặc timing.`;
    $('vfx-download').href='../'+asset.pack.image;
    $('vfx-load').hidden=true;
    updateClip();
  } catch(error) { if(request===token&&!destroyed)$('vfx-load').textContent=error.message+' · tải lại trang để thử lại.'; }
}
function updateClip() {
  elapsed=0; pause();
  const clip=currentClip();
  $('vfx-frame').max=Math.max(0,(clip?.frames.length||1)-1);
  $('vfx-play').disabled=!clip?.visible||$('vfx-reduced').checked;
  if(clip&&!clip.visible){$('vfx-load').hidden=false;$('vfx-load').textContent='Clip này chỉ chứa marker rỗng trong source; không hiển thị một hiệu ứng thay thế.';}
  else $('vfx-load').hidden=true;
  paint();
}
function paint() {
  ctx.imageSmoothingEnabled=false;
  for(let y=0;y<540;y+=24)for(let x=0;x<960;x+=24){ctx.fillStyle=(x/24+y/24)%2?'#182b3c':'#1c3041';ctx.fillRect(x,y,24,24);}
  ctx.fillStyle='#607381';ctx.fillRect(0,420,960,2);
  if(hero&&heroClips&&$('vfx-actor').checked){
    const frame=frameAt(heroClips.Idle,0),[sx,sy,sw,sh]=frame.rect,[px,py]=frame.pos;
    ctx.drawImage(hero,sx,sy,sw,sh,480+px*2.3,420+py*2.3,sw*2.3,sh*2.3);
  }
  const clip=currentClip();
  if(!clip)return;
  // Reduced motion disables autoplay; deliberate frame stepping still works.
  const time=elapsed;
  const frame=sampleSourceFrame(clip,time,{loop:$('vfx-loop').checked})||clip.frames.at(-1);
  const ground=['dust','slowed','pickup','flight'].includes(selected);
  library.draw(ctx,selected,clipName,time,480,ground?420:320,{scale:Number($('vfx-scale').value),loop:$('vfx-loop').checked});
  const index=clip.frames.indexOf(frame);
  $('vfx-frame').value=String(index);
  $('vfx-frame-label').textContent=`${index+1}/${clip.frames.length} · ${Math.round(frame.duration*1000)} ms`;
  canvas.dataset.sourcePack=selected;canvas.dataset.clip=clipName;canvas.dataset.frame=String(index);
}
function pause() {
  playing=false;cancelAnimationFrame(raf);raf=0;lastTime=null;
  $('vfx-play').textContent='Phát';$('vfx-play').setAttribute('aria-pressed','false');
}
function start() {
  if(destroyed||document.hidden||$('vfx-reduced').checked||!currentClip()?.visible)return;
  if(elapsed>=sourceClipDuration(currentClip())&&!$('vfx-loop').checked)elapsed=0;
  playing=true;lastTime=null;$('vfx-play').textContent='Tạm dừng';$('vfx-play').setAttribute('aria-pressed','true');
  cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function tick(now) {
  if(!playing||destroyed||document.hidden)return;
  const dt=lastTime===null?0:Math.min(.1,Math.max(0,(now-lastTime)/1000));lastTime=now;
  elapsed+=dt*Number($('vfx-speed').value);
  const duration=sourceClipDuration(currentClip());
  if(!$('vfx-loop').checked&&elapsed>=duration){elapsed=Math.max(0,duration-.000001);paint();pause();return;}
  paint();raf=requestAnimationFrame(tick);
}
function seek(index) {
  pause();const clip=currentClip();if(!clip)return;
  const frame=Math.max(0,Math.min(clip.frames.length-1,index));
  elapsed=clip.frames.slice(0,frame).reduce((sum,f)=>sum+f.duration,0)+.000001;
  paint();
}
$('vfx-search').addEventListener('input',()=>list());
$('vfx-clip').addEventListener('change',()=>{clipName=$('vfx-clip').value;updateClip();});
$('vfx-play').addEventListener('click',()=>playing?pause():start());
$('vfx-frame').addEventListener('input',()=>seek(Number($('vfx-frame').value)));
$('vfx-prev').addEventListener('click',()=>seek(Number($('vfx-frame').value)-1));
$('vfx-next').addEventListener('click',()=>seek(Number($('vfx-frame').value)+1));
for(const id of ['vfx-scale','vfx-actor','vfx-loop'])$(id).addEventListener('change',paint);
$('vfx-reduced').addEventListener('change',()=>{pause();$('vfx-play').disabled=$('vfx-reduced').checked||!currentClip()?.visible;paint();});
preference.addEventListener('change',()=>{$('vfx-reduced').checked=preference.matches;pause();$('vfx-play').disabled=preference.matches||!currentClip()?.visible;paint();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;lastTime=null;}else if(playing)start();});
window.addEventListener('pagehide',()=>{destroyed=true;pause();});
window.addEventListener('pageshow',event=>{if(event.persisted){destroyed=false;paint();}});
try{
  manifest=await library.manifest();list();
  $('vfx-omitted').innerHTML=manifest.omitted.map(row=>`<li><strong>${esc(row.id)}</strong>: ${esc(row.reason)}</li>`).join('');
  await selectPack('webbed');
  const response=await fetch('./spiderman.json');if(!response.ok)throw Error('Không tải được sprite tham chiếu');
  heroClips=(await response.json()).hero.clips;hero=new Image();hero.src='./spiderman.png';await hero.decode();paint();
}catch(error){$('vfx-load').hidden=false;$('vfx-load').textContent=error.message;}
