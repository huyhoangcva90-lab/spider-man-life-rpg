import { frameAt } from './ActivityState.mjs';

const ROOT = new URL('../../../assets/life-scenes/', import.meta.url);
let roomAssets;

export function loadCityActivityArt({ staging = false } = {}) {
  if (staging) return loadStagingRoom();
  if (!roomAssets) {
    const paths = ['study-room.png', 'peter-typing.png', '../battle-maps/arenas/octavius-industries-laboratory.jpg'];
    roomAssets = Promise.all(paths.map(name => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Không tải được ${name}`));
      image.src = new URL(name, ROOT).href;
    }))).then(([room, actor, lab]) => ({ room, actor, lab })).catch(error => {
      roomAssets = null;
      throw error;
    });
  }
  return roomAssets;
}

let stagingRoom;
function loadStagingRoom() {
  stagingRoom ||= Promise.all(['study-room.png', 'peter-typing.png'].map(name => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = new URL(name, ROOT).href;
  }))).then(([room, actor]) => ({ room, actor }));
  return stagingRoom;
}

const INDOORS = {
  laboratory: { prop: 'microscope', action: 'Quan sát mẫu' },
  hacking: { prop: 'terminal', action: 'Đọc tín hiệu' },
  workshop: { prop: 'tools', action: 'Kiểm tra thiết bị' },
  sound: { prop: 'audio', action: 'Kiểm tra dạng sóng' },
  community: { prop: 'parcel', action: 'Sắp xếp đồ' },
  rest: { prop: 'book', action: 'Nghỉ ngơi' }
};

export function cityActivityCue(profile, name = '', sceneId = '') {
  if (profile === 'study-room') return { prop: 'keyboard', action: 'Gõ ghi chú' };
  if (sceneId === 'habit_deep_work_lab') return { prop: 'terminal', action: 'Tập trung tại máy trạm' };
  if (profile === 'laboratory') {
    if (/Spectrograph/i.test(name)) return { prop: 'spectrum', action: 'Đo quang phổ' };
    if (/Circuit|EMF/i.test(name)) return { prop: 'circuit', action: /EMF/i.test(name) ? 'Đo trường điện từ' : 'Kiểm tra mạch' };
  }
  if (profile === 'reflection') return { prop: /Postcard/i.test(name) ? 'postcard' : /Capsule/i.test(name) ? 'capsule' : 'book', action: /Postcard/i.test(name) ? 'Xem bưu thiếp' : /Capsule/i.test(name) ? 'Xem hộp kỷ vật' : 'Xem lại ghi chú' };
  if (profile === 'photography') return { prop: 'camera', action: 'Canh khung ảnh' };
  if (profile === 'surveillance') return /Stealth|Blind/i.test(name)
    ? { prop: 'lookout', action: 'Canh từ mép mái' }
    : { prop: 'scanner', action: 'Quan sát khu phố' };
  if (profile === 'training') return { prop: 'markers', action: 'Chạy đổi điểm' };
  if (profile === 'community' && /Museum/i.test(name)) return { prop: 'display', action: 'Kiểm tra hiện vật' };
  if (profile === 'workshop' && /Tech Crate/i.test(name)) return { prop: 'parts', action: 'Kiểm tra linh kiện' };
  if (profile === 'pizza') return { prop: 'pizza', action: 'Giao pizza' };
  return INDOORS[profile] || { prop: 'lookout', action: 'Quan sát thành phố' };
}

const ink = '#101929';
const amber = '#efb66a';
const blue = '#80d7d9';
const mod = (n, span) => ((n % span) + span) % span;

export class CityActivityScene {
  constructor(canvas, profile, art, heroArt) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.profile = profile;
    this.art = art;
    this.heroArt = heroArt;
    this.drawCount = 0;
    canvas.width = 480;
    canvas.height = 270;
  }

  box(x, y, width, height, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  draw(time, { stationary = false, timeOfDay = 'auto', effects = true, activityName = '', sceneId = '' } = {}) {
    const cue = cityActivityCue(this.profile, activityName, sceneId);
    const t = stationary ? 0 : time;
    const phase = Math.floor(t / .16) % 6;
    const night = timeOfDay === 'night' || timeOfDay === 'auto' && (new Date().getHours() >= 19 || new Date().getHours() < 6);
    this.ctx.imageSmoothingEnabled = false;
    const closeView = this.canvas.clientWidth > 0 && this.canvas.clientWidth < 420;
    this.ctx.save();
    if (closeView && this.profile === 'study-room') this.ctx.setTransform(1.24, 0, 0, 1.24, -103, -54);
    if (closeView && this.profile === 'laboratory') this.ctx.setTransform(1.2, 0, 0, 1.2, -92, -47);
    if (this.profile === 'study-room' && this.art.room) this.study(t, phase, effects);
    else if (this.profile === 'study-room') this.interior({ prop: 'terminal' }, t, phase, night, effects);
    else if (this.profile === 'pizza') this.pizza(t, night);
    else if (INDOORS[this.profile]) this.interior(cue, t, phase, night, effects);
    else this.rooftop(cue, t, phase, night, effects);
    this.ctx.restore();
    const action = this.profile === 'study-room' && mod(t, 8) >= 5 ? 'Xem lại ghi chú' : cue.action;
    this.canvas.dataset.action = action;
    this.canvas.dataset.frame = String(this.drawCount++);
    return { action };
  }

  pizza(t, night) {
    this.skyline(0, 0, 480, 190, night, t);
    this.box(0, 189, 480, 81, '#443f4a');
    this.box(0, 228, 480, 2, '#939093');
    for (let x = 0; x < 480; x += 38) this.box(x, 229, 1, 14, '#69616a');
    this.box(29, 67, 116, 122, '#754e48');
    this.box(35, 89, 104, 18, '#4c3441');
    this.box(44, 95, 84, 2, '#e1b578');
    this.box(41, 114, 72, 39, '#e1ae67');
    this.box(43, 116, 66, 35, '#886954');
    for (let x = 31; x < 143; x += 12) this.box(x, 106, 11, 11, x % 24 === 7 ? '#a36258' : '#d3aa80');
    this.box(362, 62, 118, 127, '#695465');
    this.box(383, 109, 55, 81, '#283646');
    this.box(388, 114, 44, 73, '#59606d');
    this.box(492 - 70, 150, 4, 3, amber);
    const step = mod(t, 7);
    const x = 127 + Math.min(258, Math.max(0, (step - 1) * 82));
    this.neutralActor(x, 222, 1, step > 1 && step < 4.2 ? Math.sin(t * 17) * 5 : 0);
    this.box(Math.min(x + 8, 397), 197, 22, 5, '#dca87c');
    this.box(Math.min(x + 8, 397), 195, 22, 2, '#f1d4a9');
  }

  student(frame, x, y, scale = 1.5, reach = 0) {
    if (!this.art.actor) {
      this.box(x + 32, y + 36, 15, 17, '#b38c75');
      this.box(x + 29, y + 31, 20, 8, '#493435');
      this.box(x + 29, y + 52, 18, 27, '#9c6455');
      this.box(x + 42, y + 61 + frame % 2, 20, 6, '#b38c75');
      this.box(x + 32, y + 77, 26, 9, '#576a88');
      this.box(x + 51, y + 83, 9, 21, '#576a88');
      this.box(x + 51, y + 104, 15, 4, '#d2c5b4');
      return;
    }
    const c = this.ctx;
    const sx = frame * 64;
    if (!reach) {
      c.drawImage(this.art.actor, sx, 0, 64, 96, x, y, 64 * scale, 96 * scale);
      return;
    }
    // Keep the hips and feet registered while the actor bends toward the work.
    c.drawImage(this.art.actor, sx, 49, 64, 47, x, y + 49 * scale, 64 * scale, 47 * scale);
    c.save();
    c.translate(x + 30 * scale, y + 49 * scale);
    c.rotate(reach);
    c.drawImage(this.art.actor, sx, 0, 64, 49, -30 * scale, -49 * scale, 64 * scale, 49 * scale);
    c.restore();
  }

  study(t, frame, effects) {
    const room = this.art.room;
    this.ctx.drawImage(room, 0, 0, 480, 270);
    const reading = mod(t, 8) >= 5;
    this.student(reading ? 0 : frame, 278, 102, 1.5, reading ? .06 : 0);
    // The desk edge is in front of the actor, while the chair stays behind.
    const x = 350, y = 166;
    this.ctx.drawImage(room, x * room.width / 480, y * room.height / 270,
      room.width * 123 / 480, room.height * 6 / 270, x, y, 123, 6);
    this.box(346, 162, 22, 3, '#403d46');
    for (let i = 0; i < 5; i++) this.box(348 + i * 4, 162, 2, 1, '#c3b9ab');
    if (effects) {
      this.ctx.globalAlpha = .18 + .08 * Math.sin(t);
      this.box(444, 146, 9, 4, blue);
      this.ctx.globalAlpha = 1;
    }
  }

  skyline(x, y, width, height, night, t) {
    this.box(x, y, width, height, night ? '#354863' : '#819bad');
    const heights = [23, 35, 27, 47, 32, 67, 32, 26, 52, 29, 39, 18];
    for (let i = 0; i < heights.length; i++) {
      const w = Math.floor(width / heights.length), h = Math.round(heights[i] * height / 80);
      const bx = x + i * w, by = y + height - h;
      this.box(bx, by, w - 2, h, i % 2 ? '#344354' : '#425268');
      if (i === 5) this.box(bx + w / 2, by - 6, 1, 6, '#546477');
      for (let row = 5; row < h - 3; row += 7) {
        for (let col = 3; col < w - 4; col += 6) {
          if ((row + col + i) % 4 < 2) this.box(bx + col, by + row, 2, 3, night ? '#b68a60' : '#6d8394');
        }
      }
    }
    if (night) this.box(x + mod(12 + t * 7, width - 12), y + height - 2, 5, 1, amber);
  }

  interior(cue, t, frame, night, effects) {
    if (this.profile === 'laboratory' && this.art.lab) {
      this.laboratory(cue, t, frame, effects);
      return;
    }
    const lab = this.profile === 'laboratory' || this.profile === 'hacking';
    const wall = lab ? '#243a4a' : '#38384a';
    const trim = lab ? '#526c75' : '#74566a';
    this.box(0, 0, 480, 219, wall);
    this.box(0, 217, 480, 53, lab ? '#202e3c' : '#322936');
    this.box(0, 214, 480, 4, trim);
    this.box(0, 228, 480, 2, '#181f31');
    for (let y = 241; y < 270; y += 13) this.box(0, y, 480, 1, '#485061');
    for (let x = -50; x < 530; x += 66) {
      const c = this.ctx;
      c.strokeStyle = '#435062'; c.beginPath(); c.moveTo(240 + (x - 240) * .65, 218); c.lineTo(x, 270); c.stroke();
    }
    this.box(20, 16, 440, 3, trim);
    this.box(25, 34, 175, 115, ink);
    this.skyline(31, 40, 163, 102, night, effects ? t : 0);
    for (const divider of [84, 138]) this.box(divider, 40, 4, 103, '#1b2839');
    this.box(28, 94, 169, 3, '#1b2839');
    this.box(19, 148, 187, 4, trim);
    this.box(216, 35, 225, 19, ink);
    this.box(219, 38, 219, 4, trim);
    this.box(220, 53, 77, 2, lab ? blue : amber);
    if (lab) {
      this.box(216, 72, 225, 60, '#203240');
      this.box(224, 78, 207, 2, '#486472');
      this.box(224, 127, 207, 3, '#182838');
      for (const x of [236, 303, 371]) {
        this.box(x, 91, 43, 28, '#152431');
        this.box(x + 3, 94, 37, 20, '#2d4957');
        this.box(x + 7, 99, 13, 2, '#6dadad');
        const height = 3 + (effects ? Math.round((Math.sin(t * 2 + x) + 1) * 3) : 3);
        this.box(x + 25, 110 - height, 8, height, '#7eac9d');
      }
      this.box(23, 188, 157, 20, '#2d4452');
      for (const x of [28, 77, 126]) this.box(x + 15, 193, 12, 2, '#748992');
    }
    for (let i = 0; i < 4; i++) {
      const x = 26 + i * 39, h = 15 + i % 3 * 5;
      this.box(x, 185 - h, 21, h, i % 2 ? '#5b6871' : '#776070');
      this.box(x + 3, 188 - h, 13, 3, '#bdac99');
    }
    this.box(19, 185, 169, 5, trim);
    this.box(231, 170, 8, 61, ink);
    this.box(254, 199, 44, 8, '#6e5462');
    this.box(254, 205, 5, 29, '#302c3d');
    this.box(286, 205, 5, 29, '#302c3d');
    this.box(308, 163, 142, 71, '#283644');
    this.box(395, 181, 49, 45, '#354c58');
    for (let y = 185; y < 221; y += 13) this.box(414, y, 14, 2, trim);
    const inspecting = cue.prop === 'microscope' && mod(t, 6) < 4;
    this.student(inspecting ? 0 : frame, 238, 105, 1.5, inspecting ? .24 : 0);
    this.box(307, 167, 148, 9, trim);
    this.box(312, 175, 140, 4, ink);
    this.box(446, 179, 6, 55, '#192535');
    this.prop(cue.prop, 319, 167, t, effects);
  }

  laboratory(cue, t, frame, effects) {
    this.ctx.drawImage(this.art.lab, 0, 0, 480, 270);
    // A bench in the foreground puts the hands, stool and equipment on the same plane.
    this.ctx.globalAlpha = .62;
    this.box(257, 231, 198, 6, '#272c39');
    this.ctx.globalAlpha = 1;
    this.box(264, 198, 42, 7, '#465667');
    this.box(269, 205, 4, 27, '#282f3d');
    this.box(298, 205, 4, 27, '#282f3d');
    this.box(327, 174, 128, 22, '#333f51');
    this.box(333, 179, 4, 55, '#384759');
    this.box(398, 181, 54, 51, '#263448');
    this.box(399, 184, 51, 44, '#536475');
    for (let y = 188; y < 225; y += 13) {
      this.box(401, y, 47, 9, '#46566a');
      this.box(417, y + 3, 13, 2, '#a4aba9');
    }
    const inspecting = cue.prop === 'microscope' && mod(t, 6) < 4;
    this.student(inspecting ? 0 : frame, 247, 102, 1.5, inspecting ? .19 : 0);
    this.box(321, 165, 135, 4, '#8b9ba2');
    this.box(315, 169, 147, 4, '#6a7f8a');
    this.box(315, 173, 147, 4, '#243243');
    this.box(321, 176, 4, 57, '#566574');
    this.prop(cue.prop, 326, 166, t, effects);
    this.box(375, 160, 15, 5, '#bdc9c5'); this.box(382, 160, 1, 5, '#778984');
    this.box(403, 156, 9, 8, '#5d7f85'); this.box(404, 154, 7, 2, '#a9bcbb');
    if (effects) this.box(408, 158, 2, 3, Math.sin(t * 2.2) > 0 ? blue : '#4c777f');
  }

  prop(kind, x, y, t, effects) {
    const pulse = effects ? Math.floor(t * 7) : 0;
    switch (kind) {
      case 'microscope':
        this.box(x + 6, y - 4, 39, 4, ink);
        this.box(x + 20, y - 33, 7, 30, '#8a9ea7');
        this.box(x + 5, y - 37, 22, 7, '#b6c6c9');
        this.box(x + 4, y - 36, 7, 14, '#596d82');
        this.box(x + 1, y - 36, 8, 3, '#303e52');
        this.box(x + 23, y - 22, 8, 6, '#43566a');
        this.box(x + 17, y - 20, 16, 2, '#a6c6b6');
        this.box(x + 20, y - 17, 2, 8, pulse % 7 < 4 ? blue : '#476d75');
        this.box(x + 9, y - 6, 24, 2, '#5b7883');
        break;
      case 'terminal': case 'audio': case 'spectrum': case 'circuit': case 'tools': {
        const equipment = kind === 'tools' || kind === 'circuit';
        this.box(x + 7, y - 4, 56, 4, '#182332');
        this.box(x + 38, y - 39, 55, 32, '#121b2c');
        this.box(x + 41, y - 36, 49, 26, '#244653');
        for (let i = 0; i < 10; i++) {
          const height = 3 + (i * 7 + pulse * 3) % 17;
          this.box(x + 44 + i * 4, y - 13 - height, 2, height, kind === 'spectrum' && i > 5 ? amber : blue);
        }
        if (equipment) {
          this.box(x + 3, y - 8, 30, 8, '#417361');
          this.box(x + 8, y - 9, 10, 5, ink);
          this.box(x + 24, y - 6, 3, 3, pulse % 6 < 3 ? amber : '#846746');
        } else {
          this.box(x + 7, y - 6, 26, 4, '#576777');
          for (let i = 0; i < 6; i++) this.box(x + 9 + i * 4, y - 5, 2, 1, '#9daaba');
        }
        break;
      }
      case 'parcel': case 'display': case 'parts':
        this.box(x + 4, y - 12, 27, 12, '#856652');
        this.box(x + 4, y - 14, 27, 4, amber);
        this.box(x + 16, y - 10, 4, 8, '#bc9c72');
        this.box(x + 49, y - 21, 44, 21, kind === 'display' ? '#46636b' : '#694d4a');
        this.box(x + 51, y - 21, 41, 2, kind === 'display' ? blue : '#bb926c');
        break;
      case 'capsule':
        this.box(x + 3, y - 8, 27, 8, '#587784'); this.box(x + 6, y - 10, 20, 2, '#a2c4cb');
        break;
      default:
        this.box(x, y - 5, 28, 5, kind === 'postcard' ? '#d4aaba' : '#efe0bd');
        this.box(x + 13, y - 5, 1, 4, '#87736e');
    }
  }

  hero(clip, t, x, y, facing = 1) {
    if (!this.heroArt) {
      this.neutralActor(x, y, facing, clip === 'Sprint' ? Math.sin(t * 17) * 6 : 0);
      return;
    }
    const frame = frameAt(this.heroArt.clips[clip], t);
    if (!frame) return;
    const c = this.ctx;
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(facing * .77, .77);
    c.drawImage(this.heroArt.hero, ...frame.rect, ...frame.pos, frame.rect[2], frame.rect[3]);
    c.restore();
  }

  neutralActor(x, y, facing = 1, stride = 0) {
    const c = this.ctx;
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(facing, 1);
    this.box(-8, -43, 17, 15, '#887a86');
    this.box(-6, -40, 13, 7, '#303c4f');
    this.box(-5, -38, 10, 2, '#a8dcd8');
    this.box(-9, -29, 18, 16, '#435f70');
    this.box(-9, -16, 18, 3, '#b89168');
    this.box(-11, -28, 4, 13, '#758393');
    this.box(8, -27, 5, 12, '#758393');
    this.box(-7 - stride, -13, 6, 13, '#39495d');
    this.box(2 + stride, -13, 6, 13, '#53667b');
    this.box(-8 - stride, -3, 8, 3, '#171e2c');
    this.box(1 + stride, -3, 9, 3, '#171e2c');
    c.restore();
  }

  rooftop(cue, t, frame, night, effects) {
    this.skyline(0, 0, 480, 210, night, effects ? t : 0);
    this.box(0, 209, 480, 61, '#26374a');
    this.box(0, 208, 480, 5, '#76848d');
    this.box(0, 245, 480, 2, '#566372');
    this.box(20, 180, 73, 30, '#455765');
    for (let i = 0; i < 6; i++) this.box(26, 184 + i * 4, 56, 1, '#273748');
    if (cue.prop === 'book' || cue.prop === 'postcard' || cue.prop === 'capsule') {
      this.box(224, 193, 55, 7, '#716174');
      this.box(228, 199, 3, 40, ink); this.box(272, 199, 3, 40, ink);
      this.student(frame, 233, 110);
      this.box(305, 172, 88, 5, '#737d8d');
      this.box(309, 177, 5, 61, ink); this.box(381, 177, 5, 61, ink);
      this.prop(cue.prop, 311, 173, t, effects);
    } else if (cue.prop === 'markers') {
      const u = mod(t, 4);
      const x = 155 + 47 * (u < 2 ? u : 4 - u);
      this.hero(t ? 'Sprint' : 'Idle', t, x, 227, u < 2 ? 1 : -1);
      for (const marker of [136, 273]) {
        this.box(marker, 224, 13, 3, '#d78055'); this.box(marker + 4, 217, 5, 7, amber);
      }
    } else {
      const raised = mod(t, 4) > .7;
      this.hero(raised && cue.prop !== 'lookout' ? 'Spidersense' : 'Idle', t, 212, 225);
      const y = raised ? 185 : 170;
      if (cue.prop !== 'lookout') {
        this.box(225, y, 16, 8, ink);
        this.box(238, y + 2, 6, 4, '#677e8c');
      }
      if (effects && raised && cue.prop === 'scanner') {
        const x = 249 + mod(t * 34, 150);
        this.box(x, 143, 1, 40, '#a6cbd067');
        this.box(x - 4, 155, 9, 1, blue);
      } else if (effects && cue.prop === 'camera' && mod(t, 4) > 2.2 && mod(t, 4) < 2.3) {
        this.box(245, y - 4, 1, 15, '#f0e6bd'); this.box(239, y + 3, 13, 1, '#f0e6bd');
      }
    }
  }
}
