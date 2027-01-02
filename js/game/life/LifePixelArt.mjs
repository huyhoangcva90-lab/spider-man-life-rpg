export const wrap = (n, size) => ((n % size) + size) % size;
export const seed = n => wrap(Math.sin(n * 73.19 + 8.7) * 19483.71, 1);

const plateFiles = {
  study: 'study-rainy-manhattan-web.png',
  city: 'east-river-parallax-web.png',
  jet: 'fabrication-jet-web.png',
  perches: 'nyc-rooftop-perches-web.png',
  districts: 'nyc-neighborhoods-web.png',
  interiors: 'nyc-activity-interiors-web.png',
  daily: 'nyc-daily-rooms-web.png'
};
const plateLoads = new Map();

export function loadPixelPlate(kind) {
  if (!Object.hasOwn(plateFiles, kind)) return Promise.resolve(null);
  if (!plateLoads.has(kind)) {
    plateLoads.set(kind, new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = new URL(`../../../assets/life-scenes/${plateFiles[kind]}`, import.meta.url).href;
    }));
  }
  return plateLoads.get(kind);
}

// Atlas cells are sampling windows on the original PNG. Animated elements stay on the live canvas.
export function drawPlateTile(ctx, image, tile) {
  const [x,y,w,h] = tile;
  ctx.drawImage(image,Math.floor(x*image.width),Math.floor(y*image.height),Math.floor(w*image.width),Math.floor(h*image.height),0,0,480,270);
}

export class PixelArt {
  constructor(ctx) { this.ctx = ctx; }

  rect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  poly(color, ...points) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    c.closePath();
    c.fill();
  }

  line(x, y, ex, ey, color, width = 1) {
    const c = this.ctx;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(Math.round(x) + .5, Math.round(y) + .5);
    c.lineTo(Math.round(ex) + .5, Math.round(ey) + .5);
    c.stroke();
  }
}

const colors = {
  night: ['#141529','#282643','#604760','#9c656e','#322c4a','#272b46','#1b283e','#f2bc83'],
  dusk: ['#302340','#65425e','#b46675','#f4af87','#61506c','#43415e','#29344c','#ffe0a3'],
  dawn: ['#303455','#655477','#c48083','#ffcc9a','#78627a','#525371','#313c57','#ffe2b2'],
  day: ['#496b9a','#6d99b4','#b4c2bd','#eccba5','#8194a6','#59768d','#38566b','#ffe9bd']
};

export function cityBackdrop(art, hour, offset = 0, time = 0) {
  const p = colors[hour] || colors.night;
  const c = art.ctx;
  const r = art.rect.bind(art);
  const glow = c.createLinearGradient(0, 0, 0, 220);
  p.slice(0, 4).forEach((color, index) => glow.addColorStop(index / 3, color));
  r(0, 0, 480, 270, glow);
  const sunX = 322 - wrap(offset * .015, 75), sunY = hour === 'dawn' ? 119 : 69;
  for (let y = -15; y <= 15; y++) {
    const w = Math.round(Math.sqrt(256 - y * y));
    r(sunX - w, sunY + y, w * 2, 1, p[7]);
  }
  if (hour === 'night') {
    for (let i = 0; i < 60; i++) r(wrap(i * 83 - offset * .01, 480), 8 + seed(i) * 112, i % 9 ? 1 : 2, 1, i % 4 ? '#877e9b' : '#e9c5ac');
  }
  c.globalAlpha = .17;
  for (let i = 0; i < 8; i++) {
    const x = wrap(i * 127 - offset * .035 - time * .8, 590) - 80, y = 43 + seed(i * 3) * 94;
    art.poly(p[7], [x,y], [x+16,y-3], [x+27,y-3], [x+38,y-7], [x+75,y-7], [x+83,y-4], [x+110,y-2], [x+81,y+2], [x+19,y+2]);
  }
  c.globalAlpha = 1;
  for (const [layer, speed, floor, step] of [[0,.10,195,20],[1,.23,220,28],[2,.40,247,40]]) {
    const scroll = offset * speed;
    const first = Math.floor(scroll / step) - 1;
    for (let i = first; i < first + Math.ceil(480 / step) + 2; i++) {
      const n = layer * 493 + i * 17;
      const x = Math.round(i * step - scroll), w = step - 2 - Math.round(seed(n + 1) * step * .37);
      const top = floor - 22 - Math.round(seed(n) * (layer ? 71 : 48));
      const wall = p[layer+4];
      r(x, top, w, floor - top, wall);
      r(x + w - 4, top + 2, 4, floor - top, p[Math.min(6, layer+5)]);
      r(x - 1, top, w + 1, 2, wall);
      if (i % 4 === 0) {
        r(x + 3, top - 4, Math.floor(w * .64), 5, wall);
        r(x + 6, top - 8, 1, 6, wall);
      }
      for (let y = top + 6; y < floor - 5; y += layer ? 8 : 6) {
        for (let j = 4; j < w - 4; j += layer ? 7 : 5) {
          const lit = seed(y * 13 + j + n) > .64;
          r(x+j, y, layer ? 2 : 1, layer === 2 ? 4 : 2, lit ? (layer === 2 ? '#bf8e73' : '#937482') : p[Math.min(6, layer+5)]);
        }
      }
    }
    if (layer === 0) {
      const x = wrap(231 - scroll, 660) - 35;
      r(x, 95, 27, 100, p[4]); r(x+4, 84,19,14,p[4]); r(x+9,74,9,11,p[4]); r(x+13,59,1,17,p[4]);
      for (let y = 100; y < 170; y += 6) r(x+4,y,2,3,'#a28183');
    }
  }
}

export function masonry(art, x, y, width, height, color, dark, light, index) {
  const r = art.rect.bind(art);
  r(x,y,width,height,color);
  r(x+width-7,y,7,height,dark);
  r(x-2,y,width+4,3,light);
  r(x,y+5,width,2,dark);
  for (let row = 10; row < height - 2; row += 5) {
    for (let col = (row % 2 ? 0 : 4); col < width - 8; col += 9) {
      if (seed(index * 47 + row * 3 + col) > .68) r(x+col,y+row,5,1,dark);
    }
  }
  for (let row = 13; row < height-8; row += 18) {
    for (let col = 8; col < width-12; col += 16) {
      r(x+col-1,y+row-2,10,13,dark);
      r(x+col,y+row,8,9,seed(index*83+row*37+col) > .62 ? '#d59c70' : '#303447');
      r(x+col+3,y+row,1,9,dark);
      r(x+col-1,y+row+10,11,1,light);
    }
  }
}

export function waterTower(art, x, y, tone = '#694b50') {
  const r = art.rect.bind(art);
  art.line(x+4,y+17,x+4,y+31,'#1b1e2e',2);
  art.line(x+21,y+17,x+21,y+31,'#1b1e2e',2);
  art.line(x+4,y+30,x+21,y+20,'#343448',1);
  art.poly('#211f30', [x-3,y+4], [x+6,y], [x+19,y], [x+27,y+4]);
  r(x,y+4,24,16,tone);
  for (let i=3;i<24;i+=4) r(x+i,y+5,1,14,'#503c48');
  r(x,y+7,24,1,'#a06d62'); r(x,y+16,24,2,'#352f3f');
  r(x+24,y+10,3,17,'#292a3a');
}

const suits = [
  ['#21182c','#9c2f49','#ec635a','#344f79','#71a0b0'],
  ['#131a26','#302941','#c05266','#272c45','#79718f'],
  ['#242134','#615e88','#c4b2a3','#4b4e6f','#81a8b3'],
  ['#331c36','#a44756','#ea9a6d','#4c344a','#c6756c'],
  ['#16232c','#27515b','#82d4bd','#2d4970','#5c9ca6']
];

// Coordinates are in native pixels relative to the feet. The raised grip is shared by the web and the sprite.
export function spiderActor(art, x, y, { color = 0, pose = 'stand', t = 0, scale = 1, angle = 0, carrying = false, drawBox = true } = {}) {
  const c = art.ctx;
  const [ink, red, lit, blue, rim] = suits[color];
  const r = art.rect.bind(art);
  const gait = Math.sin(t * 18), reach = Math.round(Math.sin(t * 2.2) * 2);
  const crouch = pose === 'meditate' || pose === 'land';
  const fly = pose === 'swing' || pose === 'air';
  const stride = pose === 'run' ? Math.round(gait * 9) : 0;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(angle); c.scale(scale, scale);
  const lift = crouch ? 12 : 0;
  if (pose === 'meditate') {
    art.poly(ink, [-6,-9], [5,-9], [13,-5], [15,-1], [10,1], [-12,1], [-15,-3], [-12,-6]);
    art.line(-10,-4,6,-1,blue,4); art.line(10,-4,-5,-1,rim,3);
    r(-9,-2,5,2,red); r(4,-2,5,2,lit);
  } else {
    art.poly(ink, [-6,-18+lift], [7,-18+lift], [10+stride,-7], [11+stride,0], [2+stride,0], [-2,-8+lift], [-5-stride,0], [-13-stride,0], [-10-stride,-6]);
    art.line(-4,-15+lift,-8-stride,-4,blue,5);
    art.line(4,-14+lift,7+stride,-4,rim,4);
    r(-12-stride,-4,8,3,red); r(4+stride,-4,8,3,lit);
  }
  const sh = -26 + lift;
  const arms = pose === 'stretch' ? [[-12,-34+reach,-15,-39+reach],[12,-33+reach,15,-40+reach]]
    : pose === 'swing' ? [[-5,-34,1,-41],[15,-21,18,carrying?-20:-13]]
      : pose === 'carry' || carrying ? [[-9,-21,4,-18],[13,-21,22,-21]]
        : pose === 'phone' ? [[-9,-21,-7,-15],[10,-20,16,-23]]
          : [[-10-stride/2,-20+lift,-6-stride,-13+lift],[11+stride/2,-21+lift,10+stride,-17+lift]];
  for (const [elX, elY, handX, handY] of arms) {
    const shoulder = elX < 0 ? -6 : 7;
    art.line(shoulder,sh,elX,elY,ink,7); art.line(elX,elY,handX,handY,ink,6);
    art.line(shoulder,sh,elX,elY,lit,4); art.line(elX,elY,handX,handY,red,4);
  }
  art.poly(ink, [-8,sh-5], [6,sh-5], [10,sh+1], [6,sh+12], [-6,sh+12], [-10,sh+1]);
  art.poly(red, [-7,sh-3], [6,sh-4], [7,sh+3], [3,sh+8], [-4,sh+10], [-7,sh+4]);
  r(-1,sh,2,6,ink); r(-3,sh+1,6,1,ink); r(-2,sh+3,4,1,ink);
  art.poly(ink, [-5,sh-12], [-1,sh-16], [6,sh-15], [10,sh-11], [9,sh-5], [4,sh-2], [-3,sh-4], [-6,sh-7]);
  art.poly(lit, [-4,sh-11], [0,sh-14], [6,sh-13], [8,sh-10], [7,sh-6], [3,sh-4], [-3,sh-6]);
  art.poly('#ffeee0', [0,sh-10], [3,sh-8], [6,sh-11], [6,sh-8], [3,sh-6], [0,sh-8]);
  if (fly) art.line(6,-12,12,-13,blue,4);
  if (carrying && drawBox) {
    for(let i=0;i<3;i++) {
      r(15,-23-i*3,18,3,'#986a57'); r(15,-23-i*3,18,1,'#efc495');
    }
    r(18,-31,10,1,'#b86252');
  }
  c.restore();
}
