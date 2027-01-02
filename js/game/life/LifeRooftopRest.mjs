import { cityBackdrop, drawPlateTile, seed, waterTower, wrap } from './LifePixelArt.mjs';
import { drawLifeSprite } from './LifeSpriteAssets.mjs';

export const ROOFTOP_RESTS = Object.freeze([
  { sceneId:'chill_tobey', name:'Tobey · Mái gạch hoàng hôn', location:'MANHATTAN · MÁI GẠCH', hour:'dusk', suit:0, tile:0 },
  { sceneId:'chill_andrew', name:'Andrew · Mái nhà đêm xanh', location:'MIDTOWN · ART DECO', hour:'night', suit:1, tile:1 },
  { sceneId:'chill_tom', name:'Tom · Mái nhà nhìn ra cầu', location:'QUEENS · EAST RIVER', hour:'dawn', suit:2, tile:2 },
  { sceneId:'chill_brand_new_day', name:'Brand New Day · Dầm thép', location:'MANHATTAN · KHUNG THÉP', hour:'dawn', suit:3, tile:3 }
].map(scene => Object.freeze({ ...scene, id:scene.sceneId, mode:'Ambient', profile:'chill', active:true })));

export const roofTiles = [
  { tile:[0,0,.5,.5], x:248, y:196 },
  { tile:[.5,0,.5,.5], x:245, y:182 },
  { tile:[0,.5,.5,.5], x:252, y:193 },
  { tile:[.5,.5,.5,.5], x:235, y:154 }
];

const palettes = [
  ['#281826','#a83545','#e06a5c','#2c456e','#6d8eb0','#e9eef2'], // 0: Tobey (classic crimson & navy, silver-white eyes)
  ['#161a29','#912740','#e85963','#1b355c','#4a84ab','#f7f1ea'], // 1: Andrew (deep scarlet & midnight blue, large white eyes)
  ['#171822','#b6323e','#f06b59','#1f2330','#4a5166','#ffffff'], // 2: Tom (upgraded red & charcoal-black)
  ['#2b1e2e','#b43d46','#f28265','#2e558a','#7ea6d6','#fff6eb']  // 3: Brand New Day (bright red & royal blue)
];

export function drawSeatedSpider(art,x,y,suit,t, { effects = true, phone = false } = {}) {
  const c=art.ctx, r=art.rect.bind(art);
  const [ink,red,edge,blue,blueEdge,eyes] = palettes[suit];
  const breathe = Math.round(Math.sin(t * 1.6));
  const foot = effects ? Math.round(Math.sin(t * 2.3) * (suit===3 ? 3 : 1.6)) : 0;
  const looking = phone && wrap(t,12)>5;
  c.save(); c.translate(x,y);
  art.poly('#141a2a88',[-18,1],[2,-3],[26,-1],[31,3],[-11,5]);
  art.poly(ink,[-7,-7],[8,-10],[23,-4],[29,5],[28,17+foot],[34,22+foot],[33,26+foot],[20,27+foot],[19,23],[13,10],[7,7],[-4,6]);
  art.poly(blue,[-3,-5],[8,-7],[21,-2],[25,6],[23,16+foot],[15,8],[6,5],[-3,4]);
  art.line(7,-5,21,0,blueEdge,2);
  art.poly(red,[22,12+foot],[27,12+foot],[25,19+foot],[32,21+foot],[32,24+foot],[22,24+foot]);
  art.line(22,22+foot,30,22+foot,edge,2);
  art.poly(ink,[-4,-2],[4,-3],[16,3],[17,9],[17,21-foot],[21,26-foot],[19,30-foot],[9,30-foot],[7,27-foot],[9,18-foot],[8,10],[-4,6]);
  art.poly(blue,[0,0],[13,4],[15,9],[14,22-foot],[10,22-foot],[11,10],[-2,5]);
  art.poly(red,[11,18-foot],[16,18-foot],[15,24-foot],[19,26-foot],[19,28-foot],[10,28-foot],[9,25-foot]);
  art.poly(ink,[-12,-25+breathe],[-6,-37+breathe],[8,-36+breathe],[15,-29+breathe],[13,-16],[7,-7],[-5,-4],[-13,-10]);
  art.poly(red,[-9,-24+breathe],[-5,-34+breathe],[6,-34+breathe],[12,-27+breathe],[10,-18],[5,-10],[-5,-7],[-10,-13]);
  art.poly(blue,[-9,-20],[-4,-15],[4,-15],[3,-8],[-5,-6],[-10,-12]);
  art.line(-5,-32+breathe,-7,-23+breathe,edge,2); art.line(3,-29+breathe,3,-20,ink,2);
  art.line(-1,-27+breathe,7,-25+breathe,ink); art.line(0,-23+breathe,6,-26+breathe,ink);
  const handX=looking?26:22, handY=looking?-25:-12;
  art.line(9,-29+breathe,10,-16,ink,8); art.line(10,-16,handX,handY,ink,7);
  art.line(9,-29+breathe,10,-17,edge,4); art.line(10,-17,handX,handY,red,4);
  art.line(15,-17,20,looking?-20:-13,edge,2);
  const head = -35+breathe+(looking?3:0);
  art.poly(ink,[-5,head-18],[1,head-22],[10,head-20],[15,head-14],[16,head-6],[12,head],[5,head+2],[-3,head-2],[-6,head-8]);
  art.poly(red,[-4,head-16],[2,head-20],[9,head-18],[13,head-12],[14,head-6],[11,head-2],[4,head],[-3,head-4]);
  art.line(-2,head-15,2,head-18,edge); r(2,head-15,1,11,ink); r(5,head-18,1,6,ink);
  art.line(-4,head-10,5,head-9,ink);
  art.poly(ink,[5,head-12],[13,head-13],[13,head-7],[10,head-4],[5,head-6]);
  if(suit===1) art.poly(eyes,[5,head-10],[13,head-13],[12,head-7],[9,head-5],[6,head-7]);
  else if(suit===0) art.poly(eyes,[7,head-9],[12,head-11],[11,head-7],[9,head-6]);
  else art.poly(eyes,[6,head-10],[12,head-12],[12,head-8],[10,head-6],[7,head-7]);
  if (looking) { r(25,-33,5,9,ink); r(26,-32,3,6,'#a0dadb'); r(25,-26,4,2,edge); }
  c.restore();
}

export const SUIT_PRESETS = Object.freeze({
  auto: { label: 'Theo nhóm Suit', filter: 'none' },
  classic: { label: 'Classic Red & Blue (Tobey)', filter: 'saturate(1.12) contrast(1.06)' },
  andrew: { label: 'Amazing Scarlet (Andrew)', filter: 'brightness(0.86) contrast(1.28) saturate(1.22)' },
  tom: { label: 'Upgraded Red & Black (Tom)', filter: 'saturate(1.24) contrast(1.18) hue-rotate(-6deg)' },
  brand_new_day: { label: 'Brand New Day (Royal Blue)', filter: 'brightness(1.08) saturate(1.26)' },
  symbiote: { label: 'Symbiote Black', filter: 'grayscale(0.82) brightness(0.62) contrast(1.38)' },
  future: { label: 'Future Foundation White', filter: 'grayscale(0.88) brightness(1.42) contrast(1.22)' },
  iron: { label: 'Iron Spider Gold', filter: 'hue-rotate(18deg) saturate(1.45) sepia(0.28)' },
  stealth: { label: 'Stealth Cyan', filter: 'hue-rotate(165deg) saturate(1.35) brightness(1.12)' }
});

const GROUP_DEFAULT_SUIT = Object.freeze({
  Patrol: 'classic',
  Research: 'stealth',
  Training: 'tom',
  Community: 'brand_new_day',
  Combat: 'symbiote',
  Exploration: 'andrew',
  Civilian: 'classic'
});

export function resolveSuitFilter(suit = 'auto', suitGroup = 'Patrol') {
  const key = suit && suit !== 'auto' ? suit : (GROUP_DEFAULT_SUIT[suitGroup] || 'classic');
  return SUIT_PRESETS[key]?.filter || 'none';
}

const suitFilters = [
  SUIT_PRESETS.classic.filter,
  SUIT_PRESETS.andrew.filter,
  SUIT_PRESETS.tom.filter,
  SUIT_PRESETS.brand_new_day.filter
];

export function drawCosmicHero(ctx, assets, clipName, x, y, { scale = 0.65, t = 0, filter = 'none' } = {}) {
  const clip = assets?.clips?.[clipName] || assets?.clips?.Idle;
  const frames = clip?.frames;
  if (!assets?.hero || !frames?.length) return false;
  const f = frames[Math.floor(t * (clip.fps || 8)) % frames.length];
  const [sx, sy, sw, sh] = f.rect, [px, py] = f.pos;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (filter !== 'none') ctx.filter = filter;
  ctx.drawImage(assets.hero, sx, sy, sw, sh, Math.round(px * scale), Math.round(py * scale), Math.round(sw * scale), Math.round(sh * scale));
  ctx.restore();
  return true;
}

export function drawRooftopRest(art, plate, scene, t, hour, effects, weather, sprites, assets = null, suitFilter = 'none') {
  const r=art.rect.bind(art), c=art.ctx;
  const seat=roofTiles[scene.tile];
  if (plate) {
    drawPlateTile(c,plate,seat.tile);
    if (hour !== scene.hour) {
      const grade = { dawn:'#efa08725', day:'#f2d29c29', dusk:'#6f355d32', night:'#101b4866' };
      r(0,0,480,270,grade[hour] || '#0000');
    }
  }
  else {
    cityBackdrop(art,hour,0,effects?t:0);
    if(scene.tile===3) {
      r(159,seat.y,321,20,'#3c3047'); r(156,seat.y,324,3,'#ae7981'); r(164,seat.y+9,316,2,'#211d31');
      r(377,36,8,234,'#302941'); r(378,37,2,232,'#75546c');
    } else {
      waterTower(art,scene.tile===1?363:78,128);
      r(0,seat.y,480,75,'#3d354b'); r(0,seat.y,480,4,'#a87778'); r(0,seat.y+9,480,2,'#242137');
      for(let x=0;x<480;x+=24) for(let y=seat.y+17;y<264;y+=8) r(x+y%5,y,18,1,'#594352');
    }
  }
  if (effects) {
    for(let i=0;i<13;i++) {
      const x=wrap(i*77-t*(weather==='rain'?36:4),480),y=wrap(i*53+t*(weather==='rain'?129:2),267);
      if(weather==='rain') art.line(x,y,x-4,y+10,'#b4c9e08c');
      else r(x,y,1,1,seed(i)>.5?'#f2ba9655':'#bccebd55');
    }
    drawLifeSprite(c,sprites,'fx_motes',240+Math.sin(t*.5)*24,127+Math.cos(t*.7)*4,{height:15,alpha:.43});
  }
  const phone = scene.tile===3 && wrap(t,12)>5;
  const customFilter = suitFilter && !Object.values(SUIT_PRESETS).slice(1, 5).some(p => p.filter === suitFilter) ? suitFilter : 'none';
  if (customFilter !== 'none') {
    c.save();
    c.filter = customFilter;
    drawSeatedSpider(art,seat.x,seat.y,scene.suit,t,{effects,phone:scene.tile===3});
    c.restore();
  } else {
    drawSeatedSpider(art,seat.x,seat.y,scene.suit,t,{effects,phone:scene.tile===3});
  }
  c.canvas.dataset.sprite=`spider_chill_${scene.suit}`;
  if (hour === 'dawn') r(0, 0, 480, 270, 'rgba(255,184,140,0.06)');
  else if (hour === 'night') r(0, 0, 480, 270, 'rgba(16,27,62,0.10)');
  return phone ? 'Xem điện thoại trên dầm thép' : 'Ngồi nhìn thành phố';
}
