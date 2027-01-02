/**
 * ProceduralCombatCanvas — Object-pooled 2D Canvas VFX renderer for Spider Web,
 * Elemental, Physical, Shield/Armor-Break, and Persistent Status overlays.
 */

import { QUALITY_LEVELS } from './VfxCatalog.mjs';
import { SourceImpactVfx } from './SourceImpactVfx.mjs';

const MAX_PARTICLES = 240;

export class ProceduralCombatCanvas {
  constructor(container, { quality = 'high', nativeImpacts = new SourceImpactVfx() } = {}) {
    this.container = container;
    this.quality = quality;
    this.enabled = true;
    this.scale = 1;
    this.speed = 1;
    this.nativeImpacts = nativeImpacts;
    this.disposed = false;
    this.visualTime = 0;
    this.motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'procedural-vfx-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '14'
    });
    this.ctx = this.canvas.getContext('2d');

    // Object pool for zero-GC particle recycling
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1,
      size: 3, color: '#fff', kind: 'spark', gravity: 0, alpha: 1
    }));
    this.effects = [];
    this.persistentStatuses = new Map(); // actorKey -> Array<{ name, xRatio, yRatio, palette }>
    this.raf = 0;
    this.lastTs = 0;
    this.width = 320;
    this.height = 180;

    if (container && getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container?.appendChild(this.canvas);
    this.observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => this.resize())
      : null;
    if (this.observer && container) this.observer.observe(container);
    this.resize();
    this.onVisibility = () => {
      if(document.hidden)this.clearTransient();
      else if(this.reduced()||!this.enabled)this.paintStaticStatuses();
      else this.ensureLoop();
    };
    this.onMotion = () => {this.clearTransient();if(this.reduced())this.paintStaticStatuses();else this.ensureLoop();};
    document.addEventListener('visibilitychange',this.onVisibility);
    this.motionPreference?.addEventListener?.('change',this.onMotion);
  }

  reduced(){return this.motionPreference?.matches===true;}
  setEnabled(flag){
    this.enabled=Boolean(flag);this.clearTransient();
    if(!this.enabled||this.reduced())this.paintStaticStatuses();else this.ensureLoop();
  }
  paintStaticStatuses(){
    if(this.disposed||document.hidden||!this.ctx||!this.canvas.isConnected)return;
    this.ctx.clearRect(0,0,this.width,this.height);
    for(const entry of this.persistentStatuses.values())this.drawPersistentStatuses(this.ctx,this.px(entry.xRatio),this.py(entry.yRatio),entry.statuses,0);
  }

  setQuality(level) {
    if (QUALITY_LEVELS[level]) this.quality = level;
  }

  resize() {
    const box = this.container?.getBoundingClientRect?.();
    this.width = Math.max(1, Math.round(box?.width || 320));
    this.height = Math.max(1, Math.round(box?.height || 180));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    if(this.reduced()||!this.enabled)this.paintStaticStatuses();
  }

  allocParticle(cfg) {
    if (!this.enabled) return null;
    const p = this.pool.find((item) => !item.active);
    if (!p) return null;
    p.active = true;
    p.x = cfg.x ?? 0;
    p.y = cfg.y ?? 0;
    p.vx = cfg.vx ?? 0;
    p.vy = cfg.vy ?? 0;
    p.life = 0;
    p.maxLife = Math.max(0.08, cfg.maxLife ?? 0.45);
    p.size = (cfg.size ?? 3) * this.scale;
    p.color = cfg.color ?? '#ffffff';
    p.kind = cfg.kind ?? 'spark';
    p.gravity = cfg.gravity ?? 0;
    p.alpha = cfg.alpha ?? 1;
    return p;
  }

  burstParticles(x, y, count, palette, { speed = 180, kind = 'spark', gravity = 160, spread = Math.PI * 2, angle = 0, size = 3.5 } = {}) {
    const mult = QUALITY_LEVELS[this.quality]?.particleMult ?? 1;
    const total = Math.max(1, Math.round(count * mult));
    for (let i = 0; i < total; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.45 + Math.random() * 0.75);
      this.allocParticle({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        maxLife: 0.25 + Math.random() * 0.35,
        size: size * (0.7 + Math.random() * 0.7),
        color: palette[i % palette.length],
        kind,
        gravity
      });
    }
  }

  ensureLoop() {
    const work=this.effects.length||this.nativeImpacts.active||this.persistentStatuses.size||this.pool.some(p=>p.active);
    if (!this.raf && !this.disposed && !document.hidden && this.enabled && !this.reduced() && work && this.canvas.isConnected) {
      this.lastTs = performance.now();
      this.raf = requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  px(ratio) { return ratio * this.width; }
  py(ratio) { return ratio * this.height; }

  playPreset(spec, { sx = 0.24, sy = 0.62, tx = 0.74, ty = 0.62, variant = 'damage' } = {}) {
    if (!this.enabled || this.disposed || document.hidden || !this.canvas.isConnected || this.reduced()) return;

    const x1 = this.px(sx), y1 = this.py(sy);
    const x2 = this.px(tx), y2 = this.py(ty);
    const pal = spec.palette || ['#ffffff', '#8bd9f5'];
    // Tick advances by speed once; durations stay in original effect seconds.
    const dur = (spec.duration || 500) / 1000;

    if (spec.category === 'web') {
      this.effects.push({
        kind: spec.id,
        x1, y1, x2, y2,
        palette: pal,
        elapsed: 0,
        duration: dur
      });
    } else if (spec.id === 'shield' || spec.id === 'block' || spec.id === 'parry') {
      this.effects.push({
        kind: spec.id === 'parry' ? 'parry-ring' : 'shield-hex',
        x: x1, y: y1,
        palette: pal,
        elapsed: 0,
        duration: dur
      });
    } else if (spec.id === 'electric-shock' || spec.id === 'energy-cosmic') {
      this.effects.push({
        kind: spec.id === 'electric-shock' ? 'lightning-arc' : 'energy-beam',
        x1, y1, x2, y2,
        palette: pal,
        elapsed: 0,
        duration: dur * 0.85
      });
    } else if (spec.id === 'symbiote-dark') {
      this.effects.push({
        kind: 'symbiote-tendril',
        x1, y1, x2, y2,
        palette: pal,
        elapsed: 0,
        duration: dur
      });
    }

    // Impact / directional particle bursts
    const pKind = spec.id === 'ice-freeze' ? 'shard'
      : spec.id === 'poison-corrosion' ? 'bubble'
      : spec.id === 'fire-burn' ? 'ember'
      : spec.id === 'web-shot' || spec.id === 'web-trap' ? 'web-strand'
      : 'spark';
    const grav = spec.id === 'poison-corrosion' ? -70 : spec.id === 'fire-burn' ? -120 : 210;
    const hitX = spec.sourceAnchor === 'hero:center' ? x1 : x2;
    const hitY = spec.sourceAnchor === 'hero:center' ? y1 : y2;

    const native=this.nativeImpacts.play(spec.id,{xRatio:hitX/this.width,yRatio:hitY/this.height,scale:this.scale,variant,
      limit:this.quality==='low'?8:this.quality==='medium'?16:24});
    if(!native)this.burstParticles(hitX, hitY, spec.id === 'ultimate' ? 28 : 16, pal, {
      speed: spec.id === 'ultimate' ? 260 : 190,
      kind: pKind,
      gravity: grav
    });

    if (spec.impactPreset === 'shockwave-ring' || spec.id === 'critical-hit' || spec.id === 'ultimate') {
      this.effects.push({
        kind: 'shockwave',
        x: hitX, y: hitY,
        palette: pal,
        elapsed: 0,
        duration: 0.36
      });
    }

    this.ensureLoop();
    return {replaceLegacyImpact:native?.replacesLegacy===true};
  }

  playShieldBreak(xRatio, yRatio) {
    if(!this.enabled||this.disposed||document.hidden||this.reduced())return;
    const x = this.px(xRatio), y = this.py(yRatio);
    const native=this.nativeImpacts.play('shield-break',{xRatio,yRatio,scale:this.scale,limit:8});
    if(!native){
      this.effects.push({ kind: 'shield-break', x, y, palette: ['#ffffff', '#72f1b8', '#ffd166'], elapsed: 0, duration: 0.45 });
      this.burstParticles(x, y, 20, ['#ffffff', '#72f1b8', '#7ce8ff'], { kind: 'shard', speed: 240, gravity: 280 });
    }
    this.ensureLoop();
  }

  setPersistentStatuses(actorKey, xRatio, yRatio, statuses = []) {
    if (!statuses.length) {
      this.persistentStatuses.delete(actorKey);
    } else {
      this.persistentStatuses.set(actorKey, { xRatio, yRatio, statuses: statuses.slice(0, 3) });
    }
    if(this.reduced()||!this.enabled)this.paintStaticStatuses();
    else {this.ensureLoop();if(!this.raf&&!document.hidden)this.ctx?.clearRect(0,0,this.width,this.height);}
  }

  tick(ts) {
    if(this.disposed||document.hidden||!this.enabled||this.reduced()){this.raf=0;return;}
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000)) * this.speed;
    this.lastTs = ts;
    this.visualTime += dt;
    const ctx = this.ctx;
    if (!ctx || !this.canvas.isConnected) { this.raf = 0; return; }

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Update & draw active procedural effects
    const nextEffects = [];
    for (const fx of this.effects) {
      fx.elapsed += dt;
      const t = Math.min(1, fx.elapsed / fx.duration);
      this.drawEffect(ctx, fx, t);
      if (fx.elapsed < fx.duration) nextEffects.push(fx);
    }
    this.effects = nextEffects;
    const native=this.nativeImpacts.paint(ctx,dt,this.width,this.height);
    this.canvas.dataset.sourceImpactCount=String(native.drawn);
    if(native.lastClip)this.canvas.dataset.sourceImpact=native.lastClip;

    // 2. Draw persistent status overlays (subtle, non-obscuring)
    for (const entry of this.persistentStatuses.values()) {
      const cx = this.px(entry.xRatio), cy = this.py(entry.yRatio);
      this.drawPersistentStatuses(ctx, cx, cy, entry.statuses, this.visualTime);
    }

    // 3. Update & draw pooled particles
    let activeParticles = 0;
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      activeParticles++;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.kind === 'shard') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 8);
        ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
      } else if (p.kind === 'bubble') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'web-strand') {
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }

    if (this.effects.length || this.nativeImpacts.active || activeParticles > 0 || this.persistentStatuses.size > 0) {
      this.raf = requestAnimationFrame((nextTs) => this.tick(nextTs));
    } else {
      this.raf = 0;
    }
  }

  drawEffect(ctx, fx, t) {
    ctx.save();
    const alpha = t < 0.8 ? 1 : Math.max(0, (1 - t) / 0.2);
    ctx.globalAlpha = alpha;

    if (fx.kind === 'web-shot' || fx.kind === 'electric-web' || fx.kind === 'reinforced-web' || fx.kind === 'symbiote-web') {
      const prog = Math.min(1, t * 2.1);
      const cx = (fx.x1 + fx.x2) / 2;
      const cy = Math.min(fx.y1, fx.y2) - 24;
      const px = (1 - prog) * (1 - prog) * fx.x1 + 2 * (1 - prog) * prog * cx + prog * prog * fx.x2;
      const py = (1 - prog) * (1 - prog) * fx.y1 + 2 * (1 - prog) * prog * cy + prog * prog * fx.y2;
      ctx.strokeStyle = fx.palette[1] || '#d8f6ff';
      ctx.lineWidth = fx.kind === 'reinforced-web' ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(fx.x1, fx.y1);
      ctx.quadraticCurveTo(cx, cy, px, py);
      ctx.stroke();
      // Projectile head + web splat at impact
      ctx.fillStyle = fx.palette[0] || '#fff';
      ctx.beginPath();
      ctx.arc(px, py, 4 * this.scale, 0, Math.PI * 2);
      ctx.fill();
      if (t > 0.45) {
        ctx.strokeStyle = fx.palette[0];
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(fx.x2, fx.y2);
          ctx.lineTo(fx.x2 + Math.cos(a) * 18 * this.scale, fx.y2 + Math.sin(a) * 18 * this.scale);
          ctx.stroke();
        }
      }
    } else if (fx.kind === 'web-pull') {
      const sag = Math.sin(Math.min(1, t * 2) * Math.PI) * 18;
      ctx.strokeStyle = fx.palette[1] || '#d8f6ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx.x1, fx.y1);
      ctx.quadraticCurveTo((fx.x1 + fx.x2) / 2, (fx.y1 + fx.y2) / 2 + (t < 0.45 ? sag : 0), fx.x2, fx.y2);
      ctx.stroke();
    } else if (fx.kind === 'web-trap') {
      const layers = Math.min(4, Math.ceil(t * 5));
      ctx.strokeStyle = fx.palette[0];
      ctx.lineWidth = 2;
      for (let i = 0; i < layers; i++) {
        ctx.beginPath();
        ctx.ellipse(fx.x2, fx.y2 - 8 + i * 5, 22 * this.scale, 9 * this.scale, (i - 1.5) * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === 'web-swing' || fx.kind === 'web-strike') {
      const anchorX = (fx.x1 + fx.x2) * 0.55;
      const anchorY = 0;
      ctx.strokeStyle = fx.palette[1];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx.x1 + (fx.x2 - fx.x1) * t, fx.y1 - Math.sin(t * Math.PI) * 48);
      ctx.lineTo(fx.kind === 'web-swing' ? anchorX : fx.x2, fx.kind === 'web-swing' ? anchorY : fx.y2);
      ctx.stroke();
    } else if (fx.kind === 'lightning-arc') {
      ctx.strokeStyle = fx.palette[0];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx.x1, fx.y1);
      const segs = 6;
      for (let i = 1; i < segs; i++) {
        const p = i / segs;
        ctx.lineTo(
          fx.x1 + (fx.x2 - fx.x1) * p + (Math.random() - 0.5) * 16,
          fx.y1 + (fx.y2 - fx.y1) * p + (Math.random() - 0.5) * 26
        );
      }
      ctx.lineTo(fx.x2, fx.y2);
      ctx.stroke();
    } else if (fx.kind === 'energy-beam') {
      ctx.strokeStyle = fx.palette[1];
      ctx.lineWidth = (1 - t * 0.6) * 12 * this.scale;
      ctx.beginPath();
      ctx.moveTo(fx.x1, fx.y1);
      ctx.lineTo(fx.x2, fx.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (1 - t * 0.6) * 4 * this.scale;
      ctx.stroke();
    } else if (fx.kind === 'symbiote-tendril') {
      ctx.strokeStyle = fx.palette[1];
      ctx.lineWidth = 4 * this.scale;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(fx.x1, fx.y1);
        ctx.bezierCurveTo(
          fx.x1 + (fx.x2 - fx.x1) * 0.35, fx.y1 + s * 32 * Math.sin(t * 9),
          fx.x1 + (fx.x2 - fx.x1) * 0.7, fx.y2 - s * 28 * Math.cos(t * 9),
          fx.x2, fx.y2
        );
        ctx.stroke();
      }
    } else if (fx.kind === 'shield-hex' || fx.kind === 'parry-ring' || fx.kind === 'shockwave' || fx.kind === 'shield-break') {
      const r = (14 + t * (fx.kind === 'shockwave' ? 54 : 30)) * this.scale;
      ctx.strokeStyle = fx.palette[1] || fx.palette[0];
      ctx.lineWidth = fx.kind === 'shield-break' ? 3 : 2.5;
      ctx.beginPath();
      if (fx.kind === 'shield-hex') {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const hx = fx.x + Math.cos(a) * r;
          const hy = fx.y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
      } else {
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPersistentStatuses(ctx, cx, cy, statuses, timeSec) {
    ctx.save();
    for (const st of statuses) {
      const k = String(st.name || st).toLowerCase();
      if (k === 'frozen' || k === 'chill') {
        ctx.strokeStyle = 'rgba(140, 232, 255, 0.75)';
        ctx.fillStyle = 'rgba(120, 220, 255, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 16);
        ctx.lineTo(cx - 10, cy - 22);
        ctx.lineTo(cx + 12, cy - 20);
        ctx.lineTo(cx + 20, cy + 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (k === 'webbed') {
        ctx.strokeStyle = 'rgba(225, 248, 255, 0.8)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 20, 8, 0.25, 0, Math.PI * 2);
        ctx.ellipse(cx, cy - 10, 17, 7, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      } else if (k === 'shielded' || k === 'barrier') {
        ctx.strokeStyle = `rgba(114, 241, 184, ${0.45 + 0.2 * Math.sin(timeSec * 4)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 28, 0, Math.PI * 2);
        ctx.stroke();
      } else if (k === 'burning') {
        ctx.fillStyle = 'rgba(255, 130, 45, 0.75)';
        const bob = Math.sin(timeSec * 10) * 3;
        ctx.fillRect(cx - 12, cy - 22 + bob, 4, 6);
        ctx.fillRect(cx + 8, cy - 18 - bob, 4, 6);
      } else if (k === 'shocked') {
        ctx.strokeStyle = 'rgba(130, 230, 255, 0.85)';
        ctx.lineWidth = 1.5;
        const j = Math.sin(timeSec * 24) * 5;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 14);
        ctx.lineTo(cx - 6, cy - 4 + j);
        ctx.lineTo(cx + 12, cy - 16);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  clearTransient() {
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    this.effects = [];
    this.nativeImpacts.clear();
    for (const p of this.pool) p.active = false;
    this.ctx?.clearRect(0, 0, this.width, this.height);
    this.canvas.dataset.sourceImpactCount='0';
  }
  clear() {
    this.clearTransient();this.persistentStatuses.clear();
  }

  dispose() {
    this.disposed=true;this.clear();
    document.removeEventListener('visibilitychange',this.onVisibility);
    this.motionPreference?.removeEventListener?.('change',this.onMotion);
    this.observer?.disconnect();
    this.canvas.remove();
  }
}
