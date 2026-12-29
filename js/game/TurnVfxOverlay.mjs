/**
 * TurnVfxOverlay — Lightweight procedural pixel-art VFX overlay for turn-based combat.
 * Powered by vendored MIT-licensed `pixelfx` (/vendor/pixelfx).
 */

const CORE_PATH = '/vendor/pixelfx/src/core/index.js';

const EFFECT_MAP = {
  hit: 'impacts/hit-spark.js',
  blunt: 'impacts/blunt-hit.js',
  crit: 'impacts/crit-hit.js',
  slam: 'impacts/ground-slam.js',
  parry: 'impacts/parry.js',
  shield: 'impacts/shield-block.js',
  slash: 'melee/double-slash.js',
  claw: 'melee/claw-swipe.js',
  uppercut: 'melee/uppercut.js',
  lightning: 'lightning/lightning-strike.js',
  zap: 'lightning/zap-hit.js',
  charge: 'lightning/charge-up.js',
  fire: 'fire/fireball.js',
  flame: 'fire/flame-pillar.js',
  ice: 'ice/frost-nova.js',
  freeze: 'ice/freeze.js',
  arcane: 'arcane/mana-burst.js',
  web: 'arcane/magic-circle-cast.js',
  heal: 'holy/heal.js',
  blessing: 'holy/blessing.js',
  shadow: 'shadow/dark-explosion.js',
  curse: 'shadow/curse.js',
  burn: 'status/burning.js',
  stun: 'status/stunned.js',
  bleed: 'status/bleeding.js',
  poison: 'status/poisoned.js',
  antivenom: 'ice/frost-nova.js',
  cleanse: 'holy/heal.js',
  break: 'impacts/ground-slam.js',
  spidersense: 'holy/halo.js'
};

const PRESET_OPTIONS = {
  antivenom: { palette: ['#0b1117', '#1e293b', '#38bdf8', '#bae6fd', '#f0f9ff', '#ffffff'] },
  cleanse: { palette: ['#0f172a', '#38bdf8', '#bae6fd', '#ffffff'] },
  spidersense: { palette: ['#7c2d12', '#f59e0b', '#fde047', '#ffffff'] }
};

export class TurnVfxOverlay {
  constructor(container, { width = 320, height = 180 } = {}) {
    this.container = container;
    this.width = width;
    this.height = height;
    this.active = [];
    this.core = null;
    this.modules = new Map();
    this.raf = 0;
    this.lastTs = 0;

    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.canvas.className = 'turn-vfx-overlay';
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      imageRendering: 'pixelated',
      zIndex: '12'
    });
    this.ctx = this.canvas.getContext('2d');
    this.frame = null;
    this.imgData = null;

    if (container && getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container?.appendChild(this.canvas);
  }

  async ensureCore() {
    if (!this.core) {
      this.core = await import(CORE_PATH);
      this.frame = this.core.createFrame(this.width, this.height);
      this.imgData = this.ctx.createImageData(this.width, this.height);
    }
    return this.core;
  }

  async loadEffect(kind) {
    const rel = EFFECT_MAP[kind] || (kind.includes('/') ? `${kind}.js` : EFFECT_MAP.hit);
    if (!this.modules.has(rel)) {
      this.modules.set(rel, import(`/vendor/pixelfx/src/fx/${rel}`));
    }
    return this.modules.get(rel);
  }

  /**
   * Play a turn-based pixel VFX at normalized arena coordinates (xRatio, yRatio in 0..1).
   */
  async play(kind, xRatio = 0.72, yRatio = 0.68, options = {}) {
    if (!this.canvas.isConnected) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try {
      const [core, mod] = await Promise.all([this.ensureCore(), this.loadEffect(kind)]);
      const x = Math.round(xRatio * this.width);
      const y = Math.round(yRatio * this.height);
      const fx = core.createFx(mod, { x, y, ...(PRESET_OPTIONS[kind] || {}), ...options });
      const duration = Number(mod.meta?.duration) || 0.75;
      this.active.push({ fx, elapsed: 0, duration });
      if (!this.raf) {
        this.lastTs = performance.now();
        this.raf = requestAnimationFrame(ts => this.tick(ts));
      }
    } catch {
      // Non-critical visual enhancement: ignore if asset fails to load
    }
  }

  tick(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const { clearFrame, composite } = this.core;
    clearFrame(this.frame);

    const remaining = [];
    for (const item of this.active) {
      item.elapsed += dt;
      item.fx.update(dt);
      item.fx.draw(this.frame, 'back');
      item.fx.draw(this.frame, 'front');
      if (item.elapsed < item.duration) {
        remaining.push(item);
      }
    }
    this.active = remaining;

    if (this.active.length === 0) {
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.raf = 0;
      return;
    }

    // Composite onto transparent background ([0, 0, 0, 0])
    const data = this.imgData.data;
    const col = this.frame.color;
    const lit = this.frame.light;
    const len = this.width * this.height;
    for (let i = 0; i < len; i++) {
      const p = i * 4;
      const c = col[i];
      const l = lit[i];
      if (!c && !l) {
        data[p] = data[p + 1] = data[p + 2] = data[p + 3] = 0;
        continue;
      }
      const r = ((c >>> 24) & 255) + ((l >>> 24) & 255);
      const g = ((c >>> 16) & 255) + ((l >>> 16) & 255);
      const b = ((c >>> 8) & 255) + ((l >>> 8) & 255);
      const a = Math.max(c & 255, l & 255);
      data[p] = r > 255 ? 255 : r;
      data[p + 1] = g > 255 ? 255 : g;
      data[p + 2] = b > 255 ? 255 : b;
      data[p + 3] = a > 255 ? 255 : (a || 255);
    }
    this.ctx.putImageData(this.imgData, 0, 0);
    this.raf = requestAnimationFrame(nextTs => this.tick(nextTs));
  }
}
