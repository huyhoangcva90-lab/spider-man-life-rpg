import { frameAt, webSwingPose } from './ActivityState.mjs';
import { CITY_TETHER, LIFE_HERO_SCALE, LIFE_SWING_CLIP, NATIVE_SWING_ANCHOR, spritePoint } from './WebSwingMotion.mjs';
import { resolveVfxSpec } from '../vfx/VfxCatalog.mjs';
import { PixelArt, cityBackdrop, masonry, spiderActor, waterTower } from './LifePixelArt.mjs';
import { drawLifeSprite } from './LifeSpriteAssets.mjs';

const ROOT = new URL('../../../', import.meta.url);
const W = 960, H = 540;
let assetPromise;
const image = path => new Promise((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img);
  img.onerror = () => reject(new Error(`Không tải được asset ${path}`)); img.src = new URL(path, ROOT).href;
});
export function loadLifeAssets() {
  if (!assetPromise) assetPromise = Promise.all([
    fetch(new URL('battle-lab/spiderman.json', ROOT)).then(r => { if (!r.ok) throw Error('Không tải được clip Spider-Man'); return r.json(); }),
    image('assets/spideytracker/cosmic-original-spiderman.png'),
    image('assets/life-scenes/web.png'), image('assets/life-scenes/web-tip.png'),
    fetch(new URL('data/life-source-vfx.json', ROOT)).then(r => { if (!r.ok) throw Error('Không tải được VFX nguồn'); return r.json(); }),
    image('assets/life-scenes/source-dust.png'),
    Promise.all(Array.from({length:7}, (_, i) => image(`assets/life-scenes/web-tip-end-${i}.png`)))
  ]).then(([data, hero, web, webTip, vfx, dust, webTipEnd]) => ({ clips: data.hero.clips, hero, web, webTip, dustClips: vfx.dust.clips, dust, webTipEnd }))
    .catch(error => { assetPromise = null; throw error; });
  return assetPromise;
}

const PALETTES = {
  dawn: ['#253757', '#e5a397', '#f5cb9c', '#536078', '#33445f', '#1a2c43'],
  day: ['#477caa', '#a5c8d4', '#fae5b0', '#7590a0', '#50697d', '#293e53'],
  dusk: ['#24253f', '#b15c78', '#f7c77f', '#5e4565', '#333451', '#172737'],
  night: ['#0a152c', '#263a57', '#b5d6de', '#243451', '#18283e', '#101d30']
};
export function localTimeOfDay(hour = new Date().getHours()) {
  return hour < 5 || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
}
const mod = (n, max) => ((n % max) + max) % max;
const hash = n => mod(Math.sin(n * 127.1 + 311.7) * 43758.5453, 1);

export class WebSwingScene {
  constructor(canvas, assets, plate = null, sprites = null) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.assets = assets;
    this.plate = plate;
    this.sprites = sprites;
    canvas.width = 480; canvas.height = 270;
    this.ctx.imageSmoothingEnabled = false;
    this.camera = null; this.drawCount = 0;
    if (!assets || plate || sprites) this.pixelArt = new PixelArt(this.ctx);
    this.webPalette = resolveVfxSpec('web-swing').palette;
    const duration = clip => (clip?.frames || []).reduce((sum, frame) => sum + frame.duration, 0);
    this.motion = assets ? {swingAnchor:assets.clips[LIFE_SWING_CLIP].frames[0].anchors?.SwingPoint || NATIVE_SWING_ANCHOR,
      flipDuration:duration(assets.clips.Jumpapex),landDuration:duration(assets.clips.Land)} : {};
  }

  draw(time, { stationary = false, weather = 'clear', timeOfDay = 'auto', effects = true, activityName = '', carrying = false, suitFilter = 'none' } = {}) {
    const pose = webSwingPose(time, stationary, this.motion), c = this.ctx;
    const frame = frameAt(this.assets?.clips[pose.clip], pose.clipTime, pose.loopClip !== false);
    const target = pose.x - 310 - Math.min(95, Math.max(0, pose.vx || 0) * .56);
    const dt = time - (this.lastTime ?? time);
    this.camera = this.camera === null || dt < 0 || dt > .15 ? target : this.camera + (target - this.camera) * (1 - Math.exp(-7 * dt));
    this.lastTime = time;
    const hour = timeOfDay === 'auto' ? localTimeOfDay() : timeOfDay;
    const palette = PALETTES[hour] || PALETTES.dusk;
    if (this.pixelArt) {
      this.drawPixelCity(pose, hour, time, { effects, weather, activityName, stationary, carrying, frame, suitFilter });
      this.canvas.dataset.action = pose.action;
      this.canvas.dataset.frame = String(this.drawCount++);
      return pose;
    }
    c.save(); c.scale(0.5, 0.5);
    this.sky(palette, time, effects);
    this.skyline(palette, 0.13, 310, 85, 92, 1);
    this.skyline(palette, 0.32, 425, 145, 118, 2);
    this.street(palette, time, effects);
    this.cityBlocks();
    this.roofs(palette);
    if (effects) this.activityDetail(activityName, stationary ? 0 : time, pose);
    if (pose.web && frame) this.web(pose, frame);
    if (effects && pose.releasedWeb && this.assets) this.releasedWeb(pose.releasedWeb);
    if (frame) this.hero(frame, pose);
    if (effects && !stationary && this.assets) this.trails(pose, time);
    this.foreground(palette);
    if (effects && weather === 'rain') this.rain(time);
    c.restore();
    this.canvas.dataset.action = pose.action;
    this.canvas.dataset.frame = String(this.drawCount++);
    return pose;
  }
  rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  drawPixelCity(pose, hour, time, { effects, weather, activityName, stationary, carrying, frame, suitFilter = 'none' }) {
    const art = this.pixelArt, c = this.ctx;
    const r = art.rect.bind(art);
    const offset = this.camera / 2;
    const x = (pose.x - this.camera) / 2, y = pose.y / 2;
    const usePlate = this.plate && ['dusk','night'].includes(hour);
    this.canvas.dataset.plate = usePlate ? 'city' : '';
    if (usePlate) {
      // Wide overscan keeps the far skyline continuous while foreground buildings move faster.
      const drift = Math.sin(offset / 500) * 27;
      c.drawImage(this.plate,-33+drift,-42,546,307);
      if (hour === 'night') r(0,0,480,270,'#15122831');
    } else cityBackdrop(art, hour, offset, effects && !stationary ? time : 0);
    r(0,236,480,34,'#27283a'); r(0,241,480,2,'#69616b');
    for (let i=0;i<10;i++) {
      const car = mod(i*64 - offset*.7 + (effects && !stationary ? time*18 : 0),540)-30;
      const cy = 246 + i%2*15;
      r(car,cy,20,4,i%3?'#a69a9c':'#dcb167'); r(car+4,cy-3,12,3,'#807f91'); r(car+18,cy,3,1,'#ffe4b1');
    }
    const first = Math.floor(this.camera / CITY_TETHER.block) - 1;
    for(let i=first;i<first+4;i++) {
      const anchor = (CITY_TETHER.x + i * CITY_TETHER.block) / 2 - offset;
      const top = CITY_TETHER.y / 2;
      const roof = i * CITY_TETHER.block / 2 - offset;
      if (anchor > -160 && anchor < 480) {
        if (this.sprites?.has('swing_tower')) {
          drawLifeSprite(c, this.sprites, 'swing_tower', anchor - 8, 236, { height: 236 - top, filter: hour === 'night' ? 'brightness(0.84) saturate(0.88)' : 'none' });
        } else {
          masonry(art,anchor,top,70,236-top,'#5b495c','#2f3043','#9a7980',i+10);
          masonry(art,anchor+70,top+57,42,236-(top+57),'#493d53','#27283d','#785e71',i+8);
          r(anchor-2,top-1,5,3,'#ead0a9');
          r(anchor+43,top-10,2,10,'#6c6074'); r(anchor+38,top-11,12,2,'#8e7885');
          r(anchor+5,top+29,2,155,'#9b7b82');
          for(let h=top+43;h<207;h+=21) {
            r(anchor+63,h,22,2,'#98848b'); r(anchor+65,h-5,18,1,'#32293a');
            art.line(anchor+65,h,anchor+82,h+19,'#4c3948');
          }
        }
      }
      if (roof > -240 && roof < 480) {
        if (this.sprites?.has('swing_rooftop')) {
          drawLifeSprite(c, this.sprites, 'swing_rooftop', roof + 16, 270, { height: 173, filter: hour === 'night' ? 'brightness(0.84) saturate(0.88)' : 'none' });
        } else {
          masonry(art,roof+20,175,205,95,'#3c3349','#1c2235','#8c6a76',i);
          r(roof+17,174,209,3,'#a77d80'); r(roof+21,180,203,2,'#2b2638');
          masonry(art,roof+36,146,32,29,'#4b3c4f','#272536','#8e707a',i-2);
          r(roof+46,155,11,20,'#242337'); r(roof+53,166,2,2,'#dbaa79');
          waterTower(art,roof+145,143);
          for(const dx of [92,196]) {
            r(roof+dx,164,13,10,'#514a5a'); r(roof+dx+2,167,9,1,'#8b7c84');
          }
        }
        if (/Backpack|Spider-Bot/.test(activityName)) r(roof+108,169,7,5,'#c79479');
      }
    }
    if (/Pigeon|Drone/.test(activityName) && effects) {
      const fx = x + 62, fy = 80 + Math.round(Math.sin(time * 3) * 6);
      for(let i=0;i<3;i++) {
        r(fx+i*8,fy+i*6,5,2,'#d3c0c2');
        r(fx+i*8+1,fy+i*6+(Math.sin(time*12+i)>0?-2:1),2,3,'#978696');
      }
    }
    const anchorPt = (pose.action === 'Swing' ? frame?.anchors?.SwingPoint : frame?.anchors?.ShootOffset) || NATIVE_SWING_ANCHOR;
    const grip = spritePoint({ ...pose, x, y }, anchorPt, LIFE_HERO_SCALE/2);
    if (pose.web) {
      const endX=grip.x+(pose.web.x/2-offset-grip.x)*pose.web.amount;
      const endY=grip.y+(pose.web.y/2-grip.y)*pose.web.amount;
      art.line(grip.x,grip.y,endX,endY,'#eadce2');
    }
    const action = pose.web ? 'swing' : { Sprint:'run',Land:'land',Idle:'stand' }[pose.clip] || 'air';
    const angle = !carrying && pose.clip === 'Jumpapex' ? pose.clipTime / .26 * 2 * Math.PI : pose.angle;
    const showPizzaSprite = carrying && this.sprites?.has('prop_pizza');
    if (this.assets?.hero && frame) {
      const [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pos;
      const scale = LIFE_HERO_SCALE / 2;
      c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(angle || 0);
      const heroFilter = suitFilter && suitFilter !== 'none' ? suitFilter : (hour === 'night' ? 'brightness(0.90) contrast(1.08)' : 'none');
      if (heroFilter !== 'none') c.filter = heroFilter;
      c.drawImage(this.assets.hero, sx, sy, sw, sh, Math.round(px * scale), Math.round(py * scale), Math.round(sw * scale), Math.round(sh * scale));
      c.restore();
    } else {
      spiderActor(art,x,y,{pose:action,scale:1,angle,t:pose.clipTime,carrying,drawBox:!showPizzaSprite});
    }
    if (showPizzaSprite) {
      c.save(); c.translate(Math.round(x),Math.round(y)); c.rotate(angle);
      drawLifeSprite(c,this.sprites,'prop_pizza',24,-19,{height:14});
      c.restore();
    }
    this.canvas.dataset.sprite = this.assets?.hero && frame ? 'cosmic_hero' : 'spider_drawn';
    if (effects && !stationary && (pose.action==='Swing' || pose.action==='Release')) {
      const drift=(time*29)%14;
      drawLifeSprite(c,this.sprites,'fx_wind',x-22-drift,y-13,{height:6,alpha:.57});
    }
    if(effects && pose.releasedWeb) {
      const web=pose.releasedWeb, u=web.fraction;
      c.globalAlpha=(1-u)*.6;
      art.line(web.fromX/2-offset+u*12,web.fromY/2+u*12,web.toX/2-offset,web.toY/2,'#f7e0d3');
      c.globalAlpha=1;
    }
    if(effects && !stationary && (action==='run'||action==='land')) {
      if(!drawLifeSprite(c,this.sprites,'fx_motes',x-13,y-1,{height:7,alpha:.50})) {
        for(let i=0;i<5;i++) r(x-9-i*5,y-2-hash(i+Math.floor(time*10))*5,2,1,'#c6a4a584');
      }
    }
    const rail = mod(498-offset*1.32,680)-100;
    if (!drawLifeSprite(c, this.sprites, 'swing_rail', rail, 270, { height: 74 })) {
      r(rail,247,122,3,'#151727'); r(rail+8,240,3,30,'#191b2b'); r(rail+89,240,3,30,'#191b2b');
    }
    if(effects && weather==='rain') { c.save(); c.scale(.5,.5); this.rain(stationary?0:time); c.restore(); }
    this.canvas.dataset.art = 'city';
  }
  sky(p, time, effects) {
    this.rect(0, 0, W, H, p[0]);
    for (let y = 100; y < 400; y += 6) {
      this.ctx.globalAlpha = (y - 100) / 300 * 0.55;
      this.rect(0, y, W, 6, p[1]);
    }
    this.ctx.globalAlpha = 1;
    const moonX = 752 - mod(this.camera * 0.025, 100);
    for (let row = -18; row <= 18; row += 2) {
      const radius = Math.sqrt(18 * 18 - row * row);
      this.rect(moonX - radius, 77 + row, radius * 2, 2, p[2]);
    }
    if (p === PALETTES.night || p === PALETTES.dusk) for (let i = 0; i < 38; i++) {
      this.rect(mod(i * 139 + 27 - this.camera * 0.015, W), 22 + hash(i) * 150, 2, 2, i % 4 ? '#7790a5' : p[2]);
    }
    for (let i = 0; i < 6; i++) {
      const x = mod(i * 213 - this.camera * 0.04 - (effects ? time * 1.4 : 0), 1100) - 100;
      this.rect(x, 105 + i % 3 * 38, 130, 4, p[3]); this.rect(x + 23, 100 + i % 3 * 38, 72, 4, p[3]);
    }
  }
  skyline(p, speed, baseline, minHeight, spacing, layer) {
    const offset = this.camera * speed, start = Math.floor(offset / spacing) - 1;
    for (let i = start; i < start + 15; i++) {
      const x = i * spacing - offset, height = minHeight + hash(i + layer * 100) * 145;
      const width = spacing - 7 - hash(i * 3) * 20, top = baseline - height;
      this.rect(x, top, width, height, p[layer === 1 ? 3 : 4]);
      this.rect(x + width - 9, top + 4, 9, height - 4, p[layer === 1 ? 4 : 5]);
      this.rect(x - 3, top - 4, width + 6, 5, p[layer === 1 ? 3 : 4]);
      if (i % 3 === 0) {
        this.rect(x + width / 2, top - 38, 3, 34, p[4]);
        this.rect(x + width / 2, top - 40, 3, 3, '#d88579');
      }
      for (let wy = top + 15; wy < baseline - 12; wy += 18) for (let wx = 10; wx < width - 9; wx += 15) {
        const lit = hash(i * 133 + wy + wx) > 0.45;
        this.rect(x + wx, wy, 5, 8, lit ? (layer === 1 ? '#978a8f' : '#d3b384') : p[5]);
      }
    }
    if (layer === 1) {
      const x = mod(430 - offset, 1600) - 100;
      this.rect(x, 110, 56, 200, p[3]); this.rect(x + 9, 84, 38, 27, p[3]);
      this.rect(x + 18, 59, 20, 26, p[3]); this.rect(x + 27, 22, 3, 40, p[3]);
    }
  }
  street(p, time, effects) {
    this.rect(0, 472, W, 68, '#101d2c');
    this.rect(0, 484, W, 2, '#4a5563');
    for (let i = 0; i < 9; i++) {
      const x = mod(i * 141 + (effects ? time * (i % 2 ? 22 : -26) : 0) - this.camera * 0.65, 1200) - 100;
      const y = 497 + (i % 2) * 22;
      this.rect(x, y, 32, 9, i % 3 ? '#556d84' : '#dfac60'); this.rect(x + 6, y - 5, 18, 6, '#7495a9');
      this.rect(x + 2, y + 7, 5, 4, '#080f1c'); this.rect(x + 25, y + 7, 5, 4, '#080f1c');
      this.rect(x + 30, y + 2, 3, 2, '#f5ddb3');
    }
  }
  cityBlocks() {
    const first = Math.floor(this.camera / CITY_TETHER.block) - 1;
    const facades = [
      ['#596579', '#364756', '#97a1a5'],
      ['#76525b', '#47384b', '#a28882'],
      ['#48616a', '#2c4554', '#89a8a4']
    ];
    for (let block = first; block <= first + 3; block++) {
      const anchorX = CITY_TETHER.x + block * CITY_TETHER.block - this.camera;
      const [face, shadow, trim] = facades[mod(block, facades.length)];
      const top = CITY_TETHER.y;
      // The attachment is at the outside corner of the tower's steel parapet.
      this.rect(anchorX - 38, top + 37, 158, 408, shadow);
      this.rect(anchorX - 8, top + 19, 112, 424, face);
      this.rect(anchorX - 7, top + 2, 97, 22, face);
      this.rect(anchorX - 9, top, 102, 4, trim);
      this.rect(anchorX + 2, top + 4, 3, 440, trim);
      this.rect(anchorX + 87, top + 6, 18, 435, shadow);
      for (let row = 0; row < 14; row++) {
        const y = top + 18 + row * 30;
        this.rect(anchorX + 4, y + 17, 82, 2, trim);
        for (let col = 0; col < 4; col++) {
          const x = anchorX + 10 + col * 19;
          this.rect(x, y, 11, 14, shadow);
          this.rect(x + 2, y + 2, 7, 10, hash(block * 19 + row * 4 + col) > .66 ? '#c7a279' : '#647386');
        }
      }
      // Mid-rise masonry, cornices, shop fronts and fire escapes behind the roof run.
      const x = anchorX + 144;
      this.rect(x, 275, 104, 196, '#694c51');
      this.rect(x + 104, 290, 128, 181, '#566577');
      this.rect(x - 4, 272, 111, 6, '#9b7c76');
      this.rect(x + 102, 286, 133, 5, '#879098');
      for (let row = 0; row < 6; row++) {
        const y = 292 + row * 25;
        for (let col = 0; col < 8; col++) {
          this.rect(x + 7 + col * 28, y + (col > 3 ? 12 : 0), 12, 16, col % 3 ? '#2a3748' : '#bb9268');
        }
        this.rect(x + 64, y + 18, 31, 2, '#939091');
        this.rect(x + 66, y + 16, 27, 2, '#252b37');
        this.rect(x + (row % 2 ? 89 : 67), y - 6, 2, 25, '#363340');
      }
      this.rect(x + 4, 456, 91, 13, '#352d3a');
      for (let i = 0; i < 8; i++) this.rect(x + 5 + i * 11, 452, 10, 5, i % 2 ? '#bd946c' : '#865362');
    }
  }
  activityDetail(name, time, pose) {
    const x = pose.x - this.camera + 170;
    const y = 201 + Math.sin(time * 3) * 16;
    if (/Pigeon/.test(name)) {
      for (let i = 0; i < 3; i++) {
        const wing = Math.sin(time * 14 + i) > 0 ? -4 : 2;
        this.rect(x + i * 17, y + i * 9, 8, 3, '#c5bdba');
        this.rect(x + i * 17 + 2, y + i * 9 + wing, 3, 5, '#918999');
      }
    } else if (/Drone|Unidentified Target/.test(name)) {
      this.rect(x, y, 18, 5, '#23374a'); this.rect(x + 7, y - 3, 5, 3, '#8398ab');
      this.rect(x - 3, y - 2, 8, 1, '#b7d6d6'); this.rect(x + 14, y - 2, 8, 1, '#b7d6d6');
      this.rect(x + 8, y + 4, 3, 2, '#e28880');
    } else if (/Backpack|Spider-Bot/.test(name)) {
      const roof = Math.floor(pose.x / CITY_TETHER.block) * CITY_TETHER.block + 395 - this.camera;
      if (/Backpack/.test(name)) {
        this.rect(roof, 334, 12, 9, '#9b664c'); this.rect(roof + 5, 331, 4, 3, '#d9b47d');
      } else {
        const bot = roof - 10 + Math.sin(time * 4) * 8;
        this.rect(bot, 335, 14, 6, '#718593'); this.rect(bot + 6, 336, 2, 2, '#e4a86f');
        this.rect(bot - 2, 340, 3, 3, '#354a5b'); this.rect(bot + 13, 340, 3, 3, '#354a5b');
      }
    } else if (/Traversal|Miles Side Mission/.test(name)) {
      const column = Math.floor(pose.x / CITY_TETHER.block) * CITY_TETHER.block;
      if (/Traversal/.test(name)) {
        const lampX = column + CITY_TETHER.x - this.camera;
        this.rect(lampX - 4, CITY_TETHER.y - 2, 8, 3, '#92cdcb');
      } else {
        const signalX = column + 1158 - this.camera;
        this.rect(signalX, 328, 2, 15, '#677f8c');
        if (Math.sin(time * 7) > -.35) this.rect(signalX - 3, 325, 8, 3, '#e88c80');
      }
    }
  }
  roofs(p) {
    const start = Math.floor(this.camera / 1000) - 1;
    for (let i = start; i <= start + 3; i++) {
      const x = 40 + i * 1000 - this.camera;
      this.rect(x, 350, 410, 190, '#192a3a'); this.rect(x, 350, 410, 7, '#74808b');
      this.rect(x - 5, 343, 420, 7, '#364b5b'); this.rect(x + 6, 357, 398, 5, '#0b192a');
      for (let row = 0; row < 6; row++) for (let col = 0; col < 11; col++) {
        this.rect(x + 16 + col * 35, 382 + row * 25, 9, 13, hash(row * 45 + col + i) > 0.6 ? '#cda86b' : '#253b4e');
      }
      // Water tank, roof access, vents, pipework and a small rooftop garden.
      this.rect(x + 15, 289, 53, 54, '#273b4d'); this.rect(x + 12, 284, 60, 6, '#647381');
      this.rect(x + 29, 305, 20, 38, '#122336'); this.rect(x + 44, 325, 3, 3, '#cbb787');
      this.rect(x + 84, 318, 27, 25, '#354a5b');
      for (let y = 323; y < 340; y += 5) this.rect(x + 88, y, 19, 2, '#73848b');
      this.rect(x + 135, 320, 4, 23, '#71818a'); this.rect(x + 132, 317, 12, 5, '#9a9f99');
      this.rect(x + 270, 261, 50, 57, '#664c48'); this.rect(x + 267, 257, 56, 6, '#a5886e');
      this.rect(x + 279, 317, 4, 26, '#566473'); this.rect(x + 308, 317, 4, 26, '#566473');
      this.rect(x + 269, 272, 52, 3, '#a98772'); this.rect(x + 269, 298, 52, 3, '#a98772');
      for (let n = 0; n < 3; n++) {
        this.rect(x + 344 + n * 16, 335, 11, 8, '#8b6c5b'); this.rect(x + 347 + n * 16, 325, 4, 10, '#6c956f');
      }
      this.rect(x + 165, 378, 60, 27, '#663b46'); this.rect(x + 169, 382, 52, 2, '#d57a76');
      this.ctx.fillStyle = '#dfb9a0'; this.ctx.font = '10px monospace'; this.ctx.fillText('PARKER', Math.round(x + 172), 397);
    }
  }
  web(pose, frame) {
    const anchor = pose.action === 'Swing' ? frame.anchors?.SwingPoint : frame.anchors?.ShootOffset;
    if (!anchor) return;
    const grip = spritePoint({...pose,x:Math.round(pose.x-this.camera),y:Math.round(pose.y)},anchor);
    const c = this.ctx, fromX = grip.x, fromY = grip.y;
    const dx = pose.web.x - this.camera - fromX, dy = pose.web.y - fromY;
    const length = Math.hypot(dx, dy) * pose.web.amount;
    c.save(); c.translate(fromX, fromY); c.rotate(Math.atan2(dy, dx));
    c.strokeStyle = this.webPalette[1]; c.globalAlpha = 0.3; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(length, 0); c.stroke(); c.globalAlpha = 1;
    // Original user-provided Web.png repeated along the tether, not a generic beam.
    for (let x = 0; x < length; x += 16) c.drawImage(this.assets.web, 32, 14, Math.min(16, length - x), 3, x, -1, Math.min(16, length - x), 3);
    if (pose.action === 'Web Shoot') c.drawImage(this.assets.webTip, 32, 7, 19, 19, length - 8, -9, 19, 19);
    c.restore();
  }
  hero(frame, pose) {
    const c = this.ctx, [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pos;
    const scale = LIFE_HERO_SCALE;
    c.save(); c.translate(Math.round(pose.x - this.camera), Math.round(pose.y));
    c.rotate(pose.angle || 0);
    c.drawImage(this.assets.hero, sx, sy, sw, sh, Math.round(px * scale), Math.round(py * scale), Math.round(sw * scale), Math.round(sh * scale));
    c.restore();
  }
  releasedWeb(web) {
    const c = this.ctx, dx = web.toX - web.fromX, dy = web.toY - web.fromY;
    const length = Math.hypot(dx, dy), u = web.fraction;
    c.save(); c.globalAlpha = (1 - u) * 0.7;
    c.translate(web.fromX - this.camera, web.fromY); c.rotate(Math.atan2(dy, dx));
    for (let x = 0; x < length; x += 16) c.drawImage(this.assets.web, 32, 14, Math.min(16, length - x), 3, x, Math.sin(x / 40) * u * 12, Math.min(16, length - x), 3);
    c.restore();
    const tip = this.assets.webTipEnd?.[Math.min(6, Math.floor(u * 7))];
    if (tip) c.drawImage(tip, 32, 7, 19, 25, Math.round(web.fromX - this.camera - 9), Math.round(web.fromY - 10 + u * 14), 19, 25);
  }
  trails(pose, time) {
    const x = pose.x - this.camera;
    if (pose.action === 'Swing' || pose.action === 'Release') {
      for (let i = 0; i < 5; i++) this.rect(x - 70 - i * 13, pose.y - 45 + i * 7, 12 - i * 2, 1, '#9bbbc6');
    }
    if (this.assets.dust && (pose.clip === 'Land' || pose.clip === 'Sprint')) {
      const clip = this.assets.dustClips[pose.clip === 'Land' ? 'Jumplandingdust' : 'Sprintloopdust'];
      const frame = frameAt(clip, pose.clipTime, pose.clip === 'Sprint');
      if (frame) {
        const [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pos;
        this.ctx.drawImage(this.assets.dust, sx, sy, sw, sh, Math.round(x + px * 1.15), Math.round(pose.y + py * 1.15), Math.round(sw * 1.15), Math.round(sh * 1.15));
      }
    }
  }
  foreground(p) {
    const x = mod(750 - this.camera * 1.25, 1800) - 80;
    this.rect(x, 435, 58, 105, '#0a1524'); this.rect(x - 6, 429, 70, 7, '#283d4b');
    this.rect(x + 5, 404, 4, 27, '#101e2d'); this.rect(x + 45, 404, 4, 27, '#101e2d');
    this.rect(0, 536, W, 4, '#091321');
  }
  rain(time) {
    const c = this.ctx; c.strokeStyle = '#a6c5d94a'; c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 65; i++) {
      const x = mod(i * 137 - time * 75, W), y = mod(i * 79 + time * 325, H);
      c.moveTo(x, y); c.lineTo(x - 5, y + 14);
    }
    c.stroke();
  }
}
