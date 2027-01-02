import { PixelArt, cityBackdrop, drawPlateTile, masonry, seed, spiderActor, waterTower, wrap } from './LifePixelArt.mjs';
import { WebSwingScene } from './WebSwingScene.mjs';
import { ROOFTOP_RESTS, drawRooftopRest, roofTiles } from './LifeRooftopRest.mjs';
import { districtView, drawDistrict } from './LifeDistricts.mjs';
import { drawLifeSprite } from './LifeSpriteAssets.mjs';

const habitViews = {
  habit_wake_sunrise: ['roof','Mái nhà lúc bình minh','Đón bình minh','dawn'],
  habit_english_esu: ['study','Góc học bên cửa sổ','Viết và đọc ghi chú','dusk'],
  habit_sleep_rooftop: ['roof','Mái nhà về khuya','Hạ nhịp cuối ngày','night'],
  habit_youtube_close: ['study','Góc học bên cửa sổ','Gập màn hình, mở sách','dusk'],
  habit_facebook_putaway: ['roof','Mái nhà yên tĩnh','Đặt điện thoại xuống','dusk'],
  habit_tiktok_putaway: ['roof','Mái nhà yên tĩnh','Rời màn hình, thả lỏng','dusk'],
  habit_game_stop: ['study','Góc học bên cửa sổ','Cất tay cầm, mở sổ','night'],
  habit_deep_work_lab: ['lab','Bàn làm việc trong lab','Tập trung tại máy trạm','night'],
  habit_fitness: ['roof','Sân tập trên mái','Tập giãn cơ','dawn'],
  habit_fashion_mirror: ['suits','Phòng trưng bày suit','Thử phối màu suit','night'],
  habit_economy_laptop: ['finance','Trạm phân tích tài chính','Đọc dòng tiền và phân bổ','night'],
  habit_skincare_bathroom: ['mirror','Góc chăm sóc cá nhân','Chăm sóc da','dawn'],
  habit_yoga_rooftop: ['roof','Mái nhà nhìn ra thành phố','Thiền và thở đều','dawn'],
  planner_journal_write: ['study','Góc viết nhật ký','Viết nhật ký','dusk'],
  planner_learn_read: ['study','Góc đọc bên cửa sổ','Đọc sách','dusk']
};
const profileViews = {
  'study-room': habitViews.habit_english_esu,
  laboratory: ['lab','Bàn nghiên cứu','Theo dõi phép đo','night'],
  workshop: ['jet','Xưởng chế tạo trên máy bay','Tinh chỉnh thiết bị','dusk'],
  pizza: ['pizza','Một chuyến giao pizza','Nhận hộp pizza','day'],
  training: ['roof','Sân tập trên mái','Tập giãn cơ','dawn']
};

export function vignetteFor(scene) {
  if (scene?.mode !== 'Ambient') return null;
  const perch = ROOFTOP_RESTS.find(item => item.sceneId === scene.sceneId);
  if (perch) return { kind:'chill', plate:'perches', title:perch.name, location:perch.location, hour:perch.hour, id:perch.sceneId, perch };
  const view = Object.hasOwn(habitViews, scene.sceneId) ? habitViews[scene.sceneId]
    : Object.hasOwn(profileViews, scene.profile) ? profileViews[scene.profile] : null;
  if (!view) return scene.profile === 'web-swing' ? null : districtView(scene);
  const [kind, title, action, hour] = view;
  const plate = { roof:'perches', suits:'interiors', lab:'daily', finance:'daily', pizza:'daily', mirror:'daily' }[kind] || kind;
  return { kind, title, action, hour, id:scene.sceneId, plate };
}

export class LifeVignette {
  constructor(canvas, view, plate, sprites, assets = null) {
    this.canvas = canvas;
    this.view = view;
    this.plate = plate;
    this.sprites = sprites;
    this.assets = assets;
    canvas.width = 480; canvas.height = 270;
    this.art = new PixelArt(canvas.getContext('2d'));
    this.r = this.art.rect.bind(this.art);
    this.count = 0;
  }

  draw(time, { stationary = false, timeOfDay = 'auto', weather = 'clear', effects = true, suitFilter = 'none', focusRunning = false } = {}) {
    const t = stationary ? 0 : time;
    const hour = timeOfDay === 'auto' ? this.view.hour : timeOfDay;
    const { kind } = this.view;
    const c = this.art.ctx;
    c.imageSmoothingEnabled = false;
    this.suitFilter = suitFilter;
    this.focusRunning = focusRunning;
    this.canvas.dataset.sprite = '';
    const action = this[kind](t, hour, effects, weather) || this.view.action;
    this.r(0,0,480,2,'#151722'); this.r(0,268,480,2,'#151722');
    Object.assign(this.canvas.dataset, { art: kind, action, frame: String(this.count++) });
    return { action };
  }

  chill(t, hour, effects, weather) {
    this.canvas.dataset.plate = this.plate ? 'perches' : '';
    return drawRooftopRest(this.art,this.plate,this.view.perch,t,hour,effects,weather,this.sprites,this.assets,this.suitFilter);
  }

  district(t,hour,effects,weather) {
    this.canvas.dataset.plate = this.plate ? this.view.plate : '';
    return drawDistrict(this.art,this.plate,this.view,t,hour,effects,weather,this.sprites,this.assets,this.suitFilter);
  }

  gradient(top, bottom, height = 270) {
    const paint = this.art.ctx.createLinearGradient(0, 0, 0, height);
    paint.addColorStop(0,top); paint.addColorStop(1,bottom);
    this.r(0,0,480,270,paint);
  }

  window(x, y, w, h, hour, t, weather) {
    const { art, r } = this, c = art.ctx;
    r(x-5,y-5,w+10,h+10,'#211d2e');
    c.save(); c.beginPath(); c.rect(x,y,w,h); c.clip(); c.translate(x,y); c.scale(w/480,h/204);
    cityBackdrop(art,hour,0,t);
    if (weather === 'rain') {
      for (let i=0;i<45;i++) {
        const rx=wrap(i*107-t*38,480), ry=wrap(i*59+t*125,204);
        art.line(rx,ry,rx-5,ry+13,'#c9b7c17a');
      }
    }
    c.restore();
    for (const col of [1,2]) {
      r(x+w*col/3-2,y,5,h,'#312941'); r(x+w*col/3-2,y,1,h,'#95727b');
    }
    r(x-5,y+h,w+10,5,'#7a5457');
    r(x-7,y+h+5,w+14,4,'#3c2a3a');
  }

  plant(x, y, size = 1) {
    const { art, r } = this, c = art.ctx;
    c.save(); c.translate(x,y); c.scale(size,size);
    art.poly('#9d665c',[-7,-13],[8,-13],[5,0],[-4,0]);
    r(-8,-14,17,3,'#d19677');
    art.line(0,-14,1,-38,'#79947b',2);
    art.poly('#537665',[0,-21],[-9,-25],[-16,-38],[-8,-35],[-3,-30]);
    art.poly('#6f8b71',[0,-17],[8,-30],[18,-31],[12,-22]);
    art.poly('#98a67d',[1,-28],[3,-43],[9,-47],[11,-41],[7,-34]);
    c.restore();
  }

  moodFilter(hour, kind = '') {
    const map = {
      dawn: 'sepia(0.14) saturate(1.06) brightness(0.95)',
      dusk: 'sepia(0.20) saturate(1.04) brightness(0.92)',
      night: 'brightness(0.86) contrast(1.10) saturate(0.90)',
      lab: 'brightness(0.85) contrast(1.12) saturate(0.90)',
      mirror: 'brightness(0.90) contrast(1.06) saturate(0.88)'
    };
    return map[kind] || map[hour] || 'none';
  }

  // Seated from behind, shoulders overlap the foreground desk instead of floating over its edge.
  drawChair(x, y) {
    const { r } = this;
    r(x - 10, y - 4, 24, 6, '#1a2333');
    r(x - 9, y - 4, 22, 2, '#3d5168');
    r(x + 1, y + 2, 4, 17, '#1f2b3d');
    r(x - 10, y + 18, 26, 3, '#17202e');
    r(x - 9, y + 21, 3, 2, '#485d73');
    r(x + 11, y + 21, 3, 2, '#485d73');
  }

  drawHeroFrame(clipName, x, y, { scale = 0.65, t = 0, angle = 0, filter = 'none', alpha = 1 } = {}) {
    const clip = this.assets?.clips?.[clipName] || this.assets?.clips?.Idle;
    const frames = clip?.frames;
    if (!this.assets?.hero || !frames?.length) return false;
    const f = frames[Math.floor(t * (clip.fps || 8)) % frames.length];
    const [sx, sy, sw, sh] = f.rect, [px, py] = f.pos;
    const c = this.art.ctx;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (angle) c.rotate(angle);
    if (filter !== 'none') c.filter = filter;
    c.globalAlpha *= alpha;
    c.drawImage(this.assets.hero, sx, sy, sw, sh, Math.round(px * scale), Math.round(py * scale), Math.round(sw * scale), Math.round(sh * scale));
    c.restore();
    return true;
  }

  seated(x, y, t, palette = 'warm', hands = true) {
    const { art, r } = this;
    const clip = ['civilian_work_1','civilian_work_2','civilian_work_3','civilian_work_2'][Math.floor(t*4)%4];
    if (hands && drawLifeSprite(art.ctx,this.sprites,clip,x,y-3,{ height:79, filter:palette==='cool'?'saturate(.78) brightness(.89)':'none' })) {
      this.canvas.dataset.sprite=clip;
      return;
    }
    const [shirt, seam, hair, highlight] = palette === 'warm' ? ['#a45058','#d28271','#332031','#815052'] : ['#28495c','#597888','#172735','#425b68'];
    r(x-15,y-1,27,25,'#251d2d'); r(x-17,y-4,31,7,'#705060');
    art.poly('#221e30',[x-18,y-9],[x-13,y-26],[x+13,y-28],[x+22,y-13],[x+17,y+3],[x-15,y+5]);
    art.poly(shirt,[x-16,y-9],[x-10,y-26],[x+11,y-27],[x+18,y-13],[x+12,y+1],[x-14,y+3]);
    art.line(x-10,y-23,x-14,y-7,seam,2);
    const bend = Math.floor(t*2)%4 === 3 ? 2 : 0;
    r(x-4,y-31,10,8,'#bd795e');
    art.poly('#251d2a',[x-12,y-39+bend],[x-7,y-49+bend],[x+5,y-52+bend],[x+15,y-45+bend],[x+17,y-36+bend],[x+9,y-29+bend],[x-7,y-31+bend]);
    art.poly(hair,[x-9,y-40+bend],[x-4,y-47+bend],[x+7,y-48+bend],[x+13,y-42+bend],[x+12,y-33+bend],[x+4,y-30+bend],[x-7,y-33+bend]);
    r(x-5,y-44+bend,9,2,highlight); r(x+5,y-41+bend,5,2,highlight);
    r(x+10,y-38+bend,5,6,'#ca8970');
    if (hands) {
      const hand = Math.floor(Math.sin(t * 7) * 3);
      art.line(x+9,y-22,x+29,y-26,shirt,7);
      art.line(x+27,y-26,x+38+hand,y-34+Math.abs(hand), '#dc9f7a',4);
    } else {
      r(x-6,y-44+bend,7,1,'#a06557'); r(x+2,y-46+bend,5,1,'#956451');
      r(x-7,y-41+bend,2,9,'#54455b'); r(x-6,y-45+bend,1,4,'#867388');
      r(x-9,y-39+bend,6,8,'#312b41'); r(x-8,y-39+bend,2,6,'#71627c');
      art.line(x-11,y-18,x-7,y-5,'#723b4e',2);
    }
    r(x-14,y+10,31,5,'#191b2a'); r(x-12,y+14,3,11,'#443544'); r(x+11,y+14,3,11,'#443544');
  }

  study(t, hour, effects, weather) {
    const usePlate = this.plate && (hour === 'dusk' || hour === 'night');
    this.canvas.dataset.plate = usePlate ? 'study' : '';
    if (usePlate) return this.studyByRain(t, effects);
    const { art, r } = this;
    this.gradient('#292638','#674650');
    this.window(49,21,260,148,hour,effects?t:0,weather);
    r(36,15,9,156,'#4b3448'); r(38,15,3,154,'#74535d');
    art.poly('#614253',[38,11],[63,11],[78,61],[68,127],[63,173],[30,180],[41,104]);
    art.poly('#47354a',[38,11],[47,13],[53,68],[44,134],[40,179],[30,180],[42,98]);
    r(24,12,300,4,'#a1817b');
    r(321,27,128,85,'#2d2232'); r(325,30,120,77,'#42303d');
    for (let x=331;x<437;x+=7) {
      const h=19+Math.floor(seed(x)*35);
      r(x,96-h,5,h,['#a36866','#cf906f','#756886','#5b7b7d'][x%4]);
      r(x,101-h,5,1,'#dcc5a3');
    }
    r(316,96,138,5,'#a87366'); r(321,101,128,4,'#422b36');
    r(348,117,64,35,'#312535'); r(350,119,60,31,'#8d625e'); r(353,122,54,25,'#4c4055');
    art.poly('#aa7a76',[354,143],[367,130],[378,136],[391,127],[405,140],[405,147],[354,147]);
    r(0,219,480,51,'#473441');
    for (let i=0;i<4;i++) r(0,229+i*10,480,1,'#674653');
    this.plant(403,176,1.2);
    this.plant(95,169,.65);
    // Diagonal desk and lamp share the warm reflected light of the foreground.
    const lamp = art.ctx.createRadialGradient(311,160,5,311,160,145);
    lamp.addColorStop(0,'#f7bd7575'); lamp.addColorStop(1,'#f7bd7500');
    r(156,77,302,179,lamp);
    art.poly('#422c38',[114,207],[378,171],[435,209],[155,248]);
    art.poly('#9c6858',[105,199],[379,165],[435,201],[155,240]);
    art.poly('#c38d6e',[114,200],[377,167],[424,200],[157,234]);
    art.line(154,237,435,201,'#ddb08a',2);
    for(let y=0;y<4;y++) art.line(162-y*8,228-y*6,412-y*9,195-y*4,'#ae795f');
    if(!drawLifeSprite(art.ctx,this.sprites,'prop_lamp',319,188,{height:56})) {
      art.line(331,184,324,135,'#543a42',4); art.line(324,135,298,141,'#c79a6a',3);
      r(317,184,24,4,'#5d4149');
      art.poly('#b47558',[286,137],[298,130],[308,132],[316,143],[287,148]);
      r(288,145,24,3,'#ffe2a4');
    }
    if(!drawLifeSprite(art.ctx,this.sprites,'prop_notebook',250,208,{height:21})) {
      art.poly('#f4d7a8',[217,192],[255,185],[278,187],[288,202],[248,212],[227,209]);
      art.line(248,191,256,207,'#976e62');
      for (let y=0;y<3;y++) art.line(226,195+y*4,245,191+y*4,'#be977a');
      for (let y=0;y<3;y++) art.line(260,191+y*4,274,190+y*4,'#be977a');
      art.line(278,204,296,200,'#4e4058',2);
    }
    art.poly('#4f496a',[163,184],[185,180],[205,187],[183,192]);
    if(!drawLifeSprite(art.ctx,this.sprites,'prop_mug',367,193,{height:16})) {
      r(360,179,11,14,'#865361'); r(361,179,9,2,'#d6a083'); r(371,182,4,6,'#c19172');
    }
    if (this.view.id === 'habit_youtube_close' || this.view.id === 'habit_game_stop') {
      const open = t % 7 < 2;
      art.poly('#49425a',[322,194],[351,188],[371,194],[340,201]);
      if (open && this.view.id === 'habit_youtube_close') {
        art.poly('#554b61',[323,194],[320,177],[350,172],[352,189]);
        art.poly('#c07e85',[325,190],[323,179],[348,175],[349,186]);
      }
      if (open && this.view.id === 'habit_game_stop') {
        r(331,190,24,8,'#43344b'); r(334,193,7,2,'#b3a0ad'); r(351,192,2,2,'#ef9d85');
      }
    }
    this.seated(209,239,t);
    // Cat silhouette sits on the far sill, away from the working hand and pages.
    art.poly('#362936',[118,169],[119,153],[124,150],[126,145],[131,151],[136,146],[140,155],[145,160],[145,169]);
    art.line(140,167,154,169,'#362936',3); r(135,154,2,1,'#d8b480');
    if (effects) {
      for (let i=0;i<5;i++) r(264+seed(i)*64,179-wrap(t*4+i*11,38),1,1,'#f2c99274');
      for (let i=0;i<5;i++) r(366+Math.round(Math.sin(t*2+i)*2),178-wrap(i*4+t*5,19),2,2,'#ffdec352');
    }
  }

  studyByRain(t, effects) {
    const { art, r, plate } = this;
    const c = art.ctx;
    c.drawImage(plate,0,0,480,270);
    const writing = this.view.id !== 'planner_learn_read' && t%8 < 5;
    const pose = writing ? (Math.floor(t*2)%3===2 ? 'civilian_lean' : 'civilian_write') : 'civilian_read';
    const drawn=drawLifeSprite(c,this.sprites,pose,192,205,{height:111});
    if (drawn) this.canvas.dataset.sprite=pose;
    else {
      c.save(); c.translate(194,201); c.scale(1.4,1.4);
      this.seated(0,0,t,'warm',false); c.restore();
    }
    // Restore the original chair as the foreground layer in front of Peter's back.
    c.save(); c.beginPath();
    c.moveTo(121,170); c.lineTo(139,167); c.lineTo(171,173); c.lineTo(219,185);
    c.lineTo(233,195); c.lineTo(246,224); c.lineTo(247,270);
    c.lineTo(118,270); c.lineTo(120,223); c.lineTo(128,197); c.closePath(); c.clip();
    c.drawImage(plate,0,0,480,270); c.restore();
    if (writing && !drawn) {
      const dx = Math.floor(Math.sin(t*8)*2);
      art.line(211,171,232,162,'#502f40',9);
      art.line(211,170,231,162,'#ac5960',6);
      art.line(232,162,260+dx,171,'#50323d',7);
      art.line(232,161,260+dx,170,'#cd9071',4);
      art.line(258+dx,170,267+dx,167,'#443342',2);
    }
    if (effects) {
      c.save(); c.beginPath(); c.rect(28,6,262,119); c.clip();
      for (let i=0;i<25;i++) {
        const x=28+wrap(i*79,262), y=wrap(i*41+t*56,133)-10;
        art.line(x,y,x-1,y+8,'#c5dcff64');
      }
      c.restore();
      for(let i=0;i<6;i++) r(367+Math.sin(t*2+i)*2,159-wrap(t*5+i*3,17),2,2,'#ffdfb169');
    }
    return writing ? this.view.action : 'Đọc lại trang sổ';
  }

  gridFloor(y, top, bottom) {
    const { art, r } = this;
    const fill = art.ctx.createLinearGradient(0,y,0,270);
    fill.addColorStop(0,top); fill.addColorStop(1,bottom);
    r(0,y,480,270-y,fill);
    for (const x of [-450,-260,-70,120,310,500,690,880]) art.line(236+(x-236)*.22,y,x,270,'#60707d50');
    for (const row of [y+5,y+12,y+27,y+48,y+75]) r(0,row,480,1,'#60707d50');
  }

  screen(x,y,w,h,t,index,finance) {
    const { art, r } = this;
    const colors = finance ? ['#e9b282','#8ecbb0','#c0a3db'] : ['#79cfcc','#85a7d0','#84d4b7'];
    const tint = colors[index];
    r(x-2,y-2,w+4,h+4,'rgba(12,20,33,0.65)'); r(x,y,w,h,'rgba(11,29,42,0.78)');
    r(x,y,w,1,'rgba(98,214,206,0.35)'); r(x+6,y+7,w-12,1,'#376574');
    const c = art.ctx;
    c.font='7px monospace'; c.fillStyle=tint;
    c.fillText((finance ? ['BUDGET','CASH FLOW','ALLOCATION'] : ['INPUT','WORKBENCH','SIGNAL'])[index],x+6,y+17);
    for (let j=0;j<3;j++) r(x+6,y+22+j*4,8+seed(j+index*5)*16,1,'#65949a');
    if (index===0) {
      for (let i=0;i<5;i++) r(x+6+i*12,y+h-7,8,-(8+seed(i+4)*15),i%2?tint:'#4c8491');
    } else if (index===1) {
      for(let k=0;k<3;k++) r(x+7,y+38+k*7,w-15,1,'#2d535d');
      const steps = 14, dx = (w - 16) / steps;
      for(let i=0;i<steps;i++) {
        const a=y+47+Math.sin(i*1.35 + t*0.4)*7, b=y+47+Math.sin((i+1)*1.35 + t*0.4)*7;
        art.line(x+8+i*dx,a,x+8+(i+1)*dx,b,tint);
      }
      if (finance) { c.fillStyle='#dce5c9'; c.fillText('DEMO 8.4 / 6.1',x+w-66,y+27); }
      r(x+14+wrap(t*15,w-29),y+36,1,22,'#d1f2d878');
    } else {
      for(let i=0;i<3;i++) {
        r(x+7,y+36+i*7,w-18,3,'#2c545e'); r(x+7,y+36+i*7,(w-18)*[.67,.38,.84][i],3,colors[i]);
      }
    }
  }

  lab(t, hour, effects) { return this.workstation(t,hour,effects,false); }
  finance(t, hour, effects) { return this.workstation(t,hour,effects,true); }

  workstation(t, hour, effects, finance) {
    this.canvas.dataset.plate = this.plate ? 'daily' : '';
    if (this.plate) return this.workstationPlate(t,effects,finance);
    const { art, r } = this;
    this.gradient(finance?'#282338':'#172839',finance?'#493750':'#2a4552');
    this.window(85,20,312,112,hour, effects?t:0);
    r(0,0,480,15,'#151e2e'); r(65,17,6,129,'#344350'); r(408,17,6,129,'#344350');
    for (const x of [20,422]) {
      r(x,40,36,100,'#1d2637'); r(x+4,43,28,88,'#3f4656');
      for(let j=0;j<6;j++) { r(x+7,48+j*13,20,8,'#293745'); r(x+9,50+j*13,3,2,j%2?'#90b9ad':'#a97671'); }
    }
    this.gridFloor(148,'#293444','#141c2b');
    art.poly('#253851',[71,177],[111,148],[372,148],[421,177],[390,218],[100,218]);
    art.poly('#61727c',[72,173],[113,143],[372,143],[418,173],[381,197],[108,197]);
    art.poly('#394b5d',[74,174],[108,197],[381,197],[417,173],[421,180],[388,208],[103,208],[70,182]);
    r(104,198,284,2,finance?'#c296a7':'#83c3bd');
    const panels = finance ? [[109,96,69,60,0],[187,83,100,73,1],[298,96,69,60,2]] : [[153,81,167,74,1]];
    for(const [x,y,w,h,index] of panels) {
      this.screen(x,y,w,h,effects?t:0,index,finance);
      r(x+w/2-3,y+h,6,13,'#25323d'); r(x+w/2-10,y+h+12,20,3,'#91a5a4');
    }
    if (!finance) {
      // A large drafting display and two physical machines give the lab a different silhouette.
      art.poly('#6bc9cb40',[108,136],[94,114],[95,86],[140,88],[141,115],[129,138]);
      art.line(104,118,137,101,'#91dad3'); art.line(103,102,128,116,'#70b2b8');
      if (effects) r(97,89+wrap(t*18,39),42,1,'#bbf9ee');
      r(106,137,30,12,'#345463'); r(109,137,24,2,'#8cdbce');
      r(335,124,30,32,'#202d3a'); r(339,127,22,18,'#4d7580'); r(341,130,18,1,'#a1d2cd');
      r(344,149,9,2,'#f6a887');
    }
    r(191,164,89,13,'#222d3b');
    for (let i=0;i<12;i++) r(196+i*7,168,4,2,'#95b1b1');
    r(128,174,25,7,'#263643'); r(133,175,13,2,'#c5a491');
    r(330,173,19,10,'#b19071'); r(332,173,15,2,'#e1c5a1');
    this.drawChair(241, 221);
    if (!finance && this.view.id === 'habit_deep_work_lab' && this.drawHeroFrame('Idle', 241, 221, { scale: 0.66, t, filter: this.suitFilter })) {
      this.canvas.dataset.sprite = 'cosmic_hero';
    } else {
      this.seated(241,221,t,'cool');
    }
    if (effects) r(0,12,480,1,'#8ed2c37f');
    if (!finance && this.view.id === 'habit_deep_work_lab') return this.focusRunning ? 'Đang Focus · máy trạm công nghệ' : 'Chuẩn bị Focus tại máy trạm';
  }

  workstationPlate(t,effects,finance) {
    const { art,r }=this;
    const tile=finance?[.5,0,.5,.5]:[0,0,.5,.5];
    drawPlateTile(art.ctx,this.plate,tile);
    const panels = finance ? [[105,126,77,57,0],[185,120,105,63,1],[294,126,78,57,2]] : [[205,75,191,77,1]];
    for(const [x,y,w,h,index] of panels) {
      this.screen(x,y,w,h,effects?t:0,index,finance);
      if(finance) { r(x+w/2-2,y+h,4,7,'#293847'); r(x+w/2-8,y+h+6,16,2,'#6a8289'); }
    }
    if (!finance) {
      const id=this.view.id;
      if (id.includes('spectrograph')) {
        if(!drawLifeSprite(art.ctx,this.sprites,'prop_spectrograph',349,176,{height:32})) {
          for(let i=0;i<15;i++) r(112+i*3,162-Math.abs(Math.sin(t+i*.9))*12,2,13,['#ca9ead','#b6cb8d','#8dc6d0'][i%3]);
        }
      } else if (id.includes('circuit') || id.includes('emf')) {
        if(!drawLifeSprite(art.ctx,this.sprites,'prop_circuit',349,177,{height:18})) {
          r(328,166,33,14,'#194650'); art.line(331,172,352,171,'#8cd7af'); r(353,169,3,3,'#efb582');
        }
      } else if (id.includes('research')) {
        if(!drawLifeSprite(art.ctx,this.sprites,'prop_microscope',354,180,{height:32})) {
          r(338,174,33,4,'#52677b'); art.line(359,172,360,153,'#83adbc',4); art.line(359,152,344,149,'#728b9c',5); r(345,156,18,2,'#b8dde1');
        }
      } else {
        art.poly('#75cfd042',[102,160],[110,128],[139,127],[148,160]); art.line(108,151,140,138,'#73cad0');
      }
    }
    if(finance) {
      this.seated(245,218,t,'cool');
      const c=art.ctx;
      c.save(); c.beginPath(); c.moveTo(196,193); c.quadraticCurveTo(196,179,219,181);
      c.lineTo(284,182); c.quadraticCurveTo(304,185,301,202); c.lineTo(282,270); c.lineTo(232,270); c.closePath(); c.clip();
      drawPlateTile(c,this.plate,tile); c.restore();
    } else {
      this.drawChair(243, 233);
      if (this.view.id === 'habit_deep_work_lab') {
        const waveT = this.focusRunning ? t * 2.2 : t * 0.5;
        r(213, 83, this.focusRunning ? 68 : 26, 3, this.focusRunning ? '#6ff5d2' : '#658696');
        for (let i = 0; i < 6; i++) r(213 + i * 9, 138 - Math.round(Math.abs(Math.sin(waveT + i)) * 8), 5, 4, this.focusRunning ? '#94ffe4' : '#4a6b7a');
        const labFilter = this.suitFilter && this.suitFilter !== 'none' ? this.suitFilter : this.moodFilter('night', 'lab');
        if (this.drawHeroFrame('Idle', 243, 235, { scale: 0.84, t, filter: labFilter })) {
          this.canvas.dataset.sprite = 'cosmic_hero';
          return this.focusRunning ? 'Đang Focus · máy trạm công nghệ' : 'Chuẩn bị Focus tại máy trạm';
        }
      }
      this.seated(243,226,t,'cool');
    }
  }

  jet(t, hour, effects) {
    this.canvas.dataset.plate = this.plate ? 'jet' : '';
    if (this.plate) return this.jetFabricator(t,effects);
    const { art, r } = this;
    this.gradient('#142133','#374b60');
    art.poly('#2b3e53',[0,35],[78,13],[402,13],[480,35],[480,160],[375,185],[105,185],[0,160]);
    art.poly('#526676',[0,31],[81,13],[399,13],[480,31],[480,36],[394,22],[85,22],[0,40]);
    art.poly('#1c2c41',[110,23],[371,23],[345,43],[134,43]);
    r(142,35,194,2,'#89afbb'); r(166,39,147,1,'#56949f');
    for (const x of [20,86,153,314,377,443]) {
      art.line(240+(x-240)*.88,27,x,133,'#465c6f',2);
      art.line(x+2,112,x+2,140,'#192c40',2);
    }
    for(const x of [34,97,324,387]) {
      art.poly('#101e30',[x,74],[x+7,64],[x+41,64],[x+48,73],[x+48,104],[x+41,112],[x+7,112],[x,103]);
      r(x+7,74,34,28,hour==='night'?'#4d5478':'#a67790');
      r(x+9+wrap(t*6,13),90,16,3,'#ebc5ac'); r(x+10,103,28,2,'#617c8f');
    }
    r(23,126,130,4,'#79a4b6'); r(329,126,128,4,'#79a4b6');
    this.gridFloor(160,'#364a60','#172339');
    for (const [x,end] of [[0,110],[361,480]]) {
      art.poly('#263a50',[x,145],[end,145],[end,185],[x,174]);
      r(x,143,end-x,4,'#5f8291');
      for (let q=x+13;q<end-5;q+=18) { r(q,151,10,13,'#172638'); r(q+1,155,7,1,'#678a98'); }
    }
    art.poly('#1c3043',[149,177],[185,154],[298,154],[334,177],[315,218],[173,218]);
    art.poly('#678892',[151,174],[187,151],[294,151],[331,174],[299,193],[186,193]);
    art.poly('#29485d',[159,175],[190,157],[297,158],[324,174],[299,186],[187,186]);
    art.line(186,193,298,193,'#97f5dc',2);
    const bob = effects ? Math.round(Math.sin(t*2.8)*3) : 0;
    art.poly('#69c6ce44',[226,151],[195,105-bob],[197,55-bob],[286,54-bob],[287,103-bob],[256,151]);
    if (!this.drawHeroFrame('Idle', 240, 150 - bob, { scale: 0.72, t, filter: 'hue-rotate(155deg) saturate(1.8) brightness(1.25)', alpha: 0.85 })) {
      spiderActor(art,240,150-bob,{color:4,scale:1.75,pose:'stretch',t});
    }
    for(let i=0;i<4;i++) r(197,64+i*21-bob,88,1,'#9ce7da78');
    if(effects) r(192,61+wrap(t*22,75),96,2,'#b7ffe9');
    art.line(372,173,364,138,'#142534',12); art.line(364,138,329,111,'#98adad',8);
    art.line(329,111,294,128+Math.round(Math.sin(t*2)*6),'#6d8790',7);
    r(290,128+Math.round(Math.sin(t*2)*6),9,3,'#d3f1df');
    this.drawChair(187, 220);
    this.seated(187,220,t,'cool');
  }

  jetFabricator(t, effects) {
    const { art, r } = this;
    const c = art.ctx;
    c.drawImage(this.plate,0,0,480,270);
    const y = 154 + (effects ? Math.round(Math.sin(t*2.4)*3) : 0);
    const projection = c.createLinearGradient(0,48,0,159);
    projection.addColorStop(0,'#5deed623'); projection.addColorStop(1,'#5deed669');
    art.poly(projection,[214,158],[190,77],[195,51],[285,51],[290,77],[263,158]);
    if (!this.drawHeroFrame('Idle', 240, y, { scale: 0.85, t, filter: 'hue-rotate(155deg) saturate(1.8) brightness(1.25)', alpha: 0.83 })) {
      c.globalAlpha = .83;
      spiderActor(art,240,y,{color:4,scale:2.1,pose:'stretch',t});
      c.globalAlpha = 1;
    }
    for(let i=0;i<5;i++) r(198,68+i*17,84,1,'#a1eee066');
    drawLifeSprite(c,this.sprites,'prop_projector',240,163,{height:17});
    if (effects) {
      const scan = 57+wrap(t*24,94);
      r(188,scan,104,2,'#abfce7');
      drawLifeSprite(c,this.sprites,'fx_scan',240,scan,{height:8,alpha:.7});
      for(let i=0;i<10;i++) r(198+seed(i)*83,159-wrap(i*23+t*19,99),1,2,'#b8fff58c');
      const tip = 113 + Math.round(Math.sin(t * 2) * 6);
      art.line(327,101,306,107,'#334357',7); art.line(306,107,283,tip,'#799aa5',4);
      r(282,tip,7,2,'#ffeab7');
    }
    this.drawChair(172, 229);
    this.seated(172,229,t,'cool');
  }

  suits(t, hour, effects) {
    const { art, r } = this;
    this.canvas.dataset.plate = this.plate ? 'interiors' : '';
    const suitFilters = [
      'none',
      'grayscale(0.78) brightness(0.65) contrast(1.35)',
      'grayscale(0.85) brightness(1.42) contrast(1.2)',
      'hue-rotate(18deg) saturate(1.45) sepia(0.28)',
      'hue-rotate(165deg) saturate(1.35) brightness(1.12)'
    ];
    if (this.plate) {
      drawPlateTile(art.ctx,this.plate,[.5,.5,.5,.5]);
      const selected=Math.floor(t/2.3)%5;
      for(const [i,x] of [70,156,241,328,412].entries()) {
        if (!this.drawHeroFrame('Idle', x, 177, { scale: 0.72, t: i * 0.4, filter: suitFilters[i] })) {
          spiderActor(art,x,180,{color:i,scale:2.05});
        }
        if(i===selected) {
          r(x-24,177,48,2,'#f5cf9b');
          if(effects) r(x-25,92+wrap(t*24,80),50,1,'#f4e5baaa');
        }
      }
      if (!drawLifeSprite(art.ctx, this.sprites, 'civilian_stand_mirror', 240, 266, { height: 96, filter: 'saturate(.85) brightness(.9)' })) {
        spiderActor(art,240,237,{color:selected,scale:.92});
      }
      return;
    }
    this.gradient('#182034','#313750');
    this.gridFloor(189,'#334254','#141d2a');
    const selected = Math.floor(t/2.3)%5;
    for(let i=0;i<5;i++) {
      const x=36+i*84, high=i===selected;
      const light=['#f08079','#c983a0','#99c4e0','#eab986','#7bc5bd'][i];
      const glow=art.ctx.createLinearGradient(0,48,0,190);
      glow.addColorStop(0,light+'77'); glow.addColorStop(1,light+'11');
      art.poly('#151d2c',[x,55],[x+10,38],[x+61,38],[x+70,55],[x+70,182],[x+60,195],[x+10,195],[x,183]);
      r(x+5,55,60,128,'#29364a'); r(x+6,55,58,128,glow);
      r(x+10,52,50,2,high?light:'#527181');
      r(x+6,55,1,126,high?light:'#466272');
      r(x+64,55,1,126,'#496273');
      r(x+12,168,46,9,'#202a3e'); r(x+15,167,40,1,light);
      if (!this.drawHeroFrame('Idle', x + 35, 167, { scale: 0.72, t: i * 0.4, filter: suitFilters[i] })) {
        spiderActor(art,x+35,167,{color:i,scale:2.15});
      }
      if(effects && high) r(x+7,60+wrap(t*30,110),56,1,'#ffffdf99');
      r(x+18,185,34,3,high?light:'#5a6e7a');
    }
    art.poly('#374d60',[129,231],[225,215],[349,231],[248,251]);
    art.line(131,231,246,250,'#8bafb4');
    spiderActor(art,244,236,{color:selected,scale:1.1,pose:'stand'});
  }

  roof(t, hour, effects, weather) {
    const { art, r } = this;
    this.canvas.dataset.plate = this.plate ? 'perches' : '';
    if (this.plate) {
      const tile=hour==='night'?1:hour==='dusk'?0:2;
      drawPlateTile(art.ctx,this.plate,roofTiles[tile].tile);
    } else {
      cityBackdrop(art,hour,0,effects?t:0);
      waterTower(art,42,144,'#584253');
      waterTower(art,404,153,'#494258');
      r(0,194,480,20,'#242639'); r(0,192,480,4,'#836577'); r(0,205,480,2,'#111c2b');
      this.gridFloor(212,'#514759','#24283e');
      for(const x of [32,74,398,440]) this.plant(x,237,x%10?.68:1);
    }
    const id = this.view.id;
    if (id==='habit_yoga_rooftop') {
      r(216,224,62,6,'#1c3242');
      r(217,224,60,2,'#3c707e');
      if (effects) {
        const pulse = Math.round((Math.sin(t * 1.6) + 1) * 10);
        r(228, 222, 38, 1, `rgba(126,232,216,${0.25 + pulse * 0.02})`);
      }
    }
    if (id==='habit_yoga_rooftop' || id==='habit_fitness') {
      drawLifeSprite(art.ctx,this.sprites,'prop_fitness',328,231,{height:15});
    }
    const puttingAway = id==='habit_facebook_putaway' || id==='habit_tiktok_putaway';
    const pose = id==='habit_yoga_rooftop'?'meditate'
      : id==='habit_fitness' || id==='habit_wake_sunrise' || id.startsWith('city_')?'stretch'
        : puttingAway && t%8<2?'phone':'stand';
    const breathe = effects ? Math.round(Math.sin(t*1.7)) : 0;
    if (id==='habit_sleep_rooftop') {
      r(205,214,26,9,'#c99891');
      if (!this.drawHeroFrame('Idle', 277, 218 + breathe, { scale: 0.68, angle: -Math.PI / 2, t, filter: this.suitFilter })) {
        spiderActor(art,277,218+breathe,{pose:'stand',scale:1.15,angle:-Math.PI/2});
      }
    } else if (id==='habit_wake_sunrise' || id==='habit_fitness' || id==='habit_yoga_rooftop' || puttingAway) {
      const stretchFrames = ['civilian_stretch_1', 'civilian_stretch_2', 'civilian_stretch_3', 'civilian_stretch_2'];
      const frameId = puttingAway
        ? 'civilian_stand_mirror'
        : stretchFrames[Math.floor(t * (id === 'habit_yoga_rooftop' ? 0.8 : 1.3)) % stretchFrames.length];
      const roofFilter = this.moodFilter(hour, hour === 'dawn' ? 'dawn' : 'dusk');
      if (drawLifeSprite(art.ctx, this.sprites, frameId, 246, 238 + breathe, { scale: puttingAway ? 90 / 619 : 90 / 361, filter: roofFilter })) {
        this.canvas.dataset.sprite = frameId;
        if (hour === 'dawn') r(0, 0, 480, 270, 'rgba(255,198,152,0.06)');
      } else {
        spiderActor(art,246,226+breathe,{pose,t,scale:1.15});
      }
    } else {
      const angle = id==='habit_fitness' ? Math.sin(t*1.7)*.13 : 0;
      const clipName = pose === 'meditate' ? 'Land' : pose === 'stretch' ? 'Jumpapex' : 'Idle';
      if (!this.drawHeroFrame(clipName, 246, 226 + breathe, { scale: 0.68, angle, t, filter: this.suitFilter })) {
        spiderActor(art,246,226+breathe,{pose,t,scale:1.15,angle});
      }
    }
    if (puttingAway) {
      const x=pose==='phone'?266:287,y=pose==='phone'?193:220;
      r(x,y,5,8,'#222132'); r(x+1,y+1,3,5,'#a2a4c4');
    }
    if (effects && weather==='rain') for (let i=0;i<40;i++) {
      const x=wrap(i*71-t*31,480),y=wrap(i*47+t*160,270);
      art.line(x,y,x-4,y+9,'#c5c7dd77');
    }
  }

  mirror(t, hour, effects) {
    const { art, r } = this;
    this.canvas.dataset.plate = this.plate ? 'daily' : '';
    if (this.plate) {
      drawPlateTile(art.ctx,this.plate,[.5,.5,.5,.5]);
      const hand=Math.round(Math.sin(t*4)*3);
      art.poly('#b0afb045',[279,125],[283,116],[292,119],[296,132],[293,145],[277,145]);
      if(!drawLifeSprite(art.ctx,this.sprites,'prop_skincare',330,196,{height:22})) {
        r(241,163,10,13,'#c9c0ab'); r(251,164,7,3,'#a5c3b3');
      }
      const washFrames = ['civilian_wash_1', 'civilian_wash_2', 'civilian_wash_3', 'civilian_wash_1'];
      const washId = washFrames[Math.floor(t * 1.4) % washFrames.length];
      if (!drawLifeSprite(art.ctx, this.sprites, washId, 272, 268, { scale: 146 / 346, filter: this.moodFilter(hour, 'mirror') })) {
        this.seated(271,229,t,'cool',false);
        art.line(277,205,289,193,'#476472',6); art.line(289,193,284+hand,179,'#cb9781',4);
      } else {
        this.canvas.dataset.sprite = washId;
        r(218, 42, 130, 125, 'rgba(255,226,182,0.06)');
      }
      if(effects) {
        r(285,179+wrap(t*9,8),1,2,'#ddfcf6');
        r(279+Math.round(hand*0.4),173+wrap(t*7,6),2,1,'#f2ffff99');
      }
      return;
    }
    this.gradient('#485265','#817681');
    this.window(30,33,109,130,hour,0);
    for(let x=152;x<480;x+=32) for(let y=24;y<211;y+=22) { r(x,y,31,21,'#65727d'); r(x+1,y+1,30,1,'#86929a'); }
    art.poly('#364858',[171,29],[296,29],[318,49],[318,146],[294,162],[174,162],[153,145],[153,49]);
    art.poly('#748c99',[177,35],[291,35],[311,53],[311,142],[290,153],[180,153],[161,139],[161,53]);
    art.poly('#a3b4b7',[167,124],[265,40],[285,40],[167,138]);
    r(149,165,184,22,'#d9c1ae'); r(151,183,181,35,'#766573');
    r(192,163,81,8,'#4a606b'); r(230,149,6,14,'#b8cac8'); r(220,149,15,3,'#b8cac8');
    for(let i=0;i<4;i++) { r(286+i*9,158-i%2*5,6,8+i%2*5,i%2?'#d8b795':'#93ceba'); r(287+i*9,155-i%2*5,4,3,'#2f495a'); }
    this.seated(195,232,t,'cool');
    this.plant(395,215,1.4);
    if(effects) r(230,154+wrap(t*9,9),1,3,'#ddfcf6');
  }

  pizza(t, hour, effects, weather) {
    const { art, r } = this;
    const beat = wrap(t,12);
    const moving = beat >= 3 && beat < 8;
    const arrival = beat >= 8;
    if (moving) {
      this.pizzaFlight ||= new WebSwingScene(this.canvas,this.assets,null,this.sprites);
      const pose = this.pizzaFlight.draw(1.92+(beat-3)*1.23,{timeOfDay:hour,weather,effects,carrying:true,suitFilter:this.suitFilter});
      this.canvas.dataset.flightAction = pose.action;
      return 'Mang pizza qua các mái nhà';
    }
    delete this.canvas.dataset.flightAction;
    this.canvas.dataset.plate = this.plate ? 'daily' : '';
    if (this.plate) {
      drawPlateTile(art.ctx,this.plate,[0,.5,.5,.5]);
      const travel=arrival?Math.min(1,(beat-8)/2.1):0;
      const x=arrival?233+travel*181:196;
      const y=arrival?242-Math.max(0,Math.floor((travel-.61)*13))*13:243;
      const clip = arrival && travel < 1 ? this.assets?.clips?.Sprint : this.assets?.clips?.Idle;
      const frames = clip?.frames;
      if (this.assets?.hero && frames?.length) {
        const f = frames[Math.floor(t * (clip.fps || 8)) % frames.length];
        const [sx, sy, sw, sh] = f.rect, [px, py] = f.pos, scale = 0.58;
        if (this.suitFilter && this.suitFilter !== 'none') art.ctx.filter = this.suitFilter;
        art.ctx.drawImage(this.assets.hero, sx, sy, sw, sh, Math.round(x + px * scale), Math.round(y + py * scale), Math.round(sw * scale), Math.round(sh * scale));
        art.ctx.filter = 'none';
      } else {
        spiderActor(art,x,y,{pose:'carry',scale:1.06,t});
      }
      this.pizzaBox(x+19,y-23);
      if(arrival && travel===1) r(416,107,6,3,'#e9b780a1');
      return arrival?'Đến cửa giao pizza':'Nhận hộp pizza';
    }
    cityBackdrop(art,hour,0,t);
    const color=arrival?'#60586a':'#9e635e';
    masonry(art,0,51,480,176,color,'#4d3b4e','#c48975',4);
    r(0,205,480,65,'#5b4a55'); r(0,231,480,4,'#bc9390');
    for(let i=0;i<10;i++) art.line(i*56,205,i*75-50,270,'#8a6971');
    r(35,107,298,19,'#512e40');
    for(let i=0;i<22;i++) art.poly(i%2?'#d27669':'#f0c394',[36+i*13,123],[46+i*13,123],[49+i*13,137],[35+i*13,137]);
    r(52,139,168,61,'#402d43'); r(58,143,154,48,'#cc916a');
    r(130,143,3,48,'#58404b');
    for(const x of [66,145,175]) art.poly('#ffd59d66',[x,145],[x+16,145],[x+34,187],[x+14,187]);
    r(334,110,82,96,'#342b40'); r(342,119,67,83,'#685362'); r(347,123,56,43,'#ba836c'); r(395,178,7,3,'#e2b67d');
    art.ctx.font='bold 17px monospace'; art.ctx.fillStyle='#ffe1a3';
    art.ctx.fillText(arrival?'APARTMENTS':'PIZZA',61,102);
    const x=arrival?210+Math.min(117,(beat-8)*100):220;
    spiderActor(art,x,220,{pose:'carry',scale:1.15,t});
    this.pizzaBox(x+22,195);
    if(arrival && beat>9.4) { r(350,141,29,60,'#2e263d'); r(355,154,11,14,'#b77e66'); r(354,168,14,33,'#57717d'); }
    return arrival?'Đến cửa giao pizza':'Nhận hộp pizza';
  }

  pizzaBox(x,y) {
    const { art,r } = this;
    if (drawLifeSprite(art.ctx,this.sprites,'prop_pizza',x+9,y+3,{height:16})) return;
    for(let i=0;i<3;i++) {
      r(x,y-i*4,23,4,'#8f624f'); r(x,y-i*4,23,1,'#f6d2a3');
    }
    art.poly('#e8b887',[x,y-9],[x+6,y-14],[x+28,y-14],[x+23,y-9]);
    r(x+11,y-13,9,2,'#ab514e');
  }
}
