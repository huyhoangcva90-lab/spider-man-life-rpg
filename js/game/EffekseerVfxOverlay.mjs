/**
 * EffekseerVfxOverlay — WebGL EffekseerForWeb particle/skill VFX overlay.
 * Powered by vendored MIT-licensed `EffekseerForWeb` (/vendor/effekseer).
 */

const EFFEKSEER_MODULE = '/vendor/effekseer/effekseer.js';
const WEBGL_SCRIPT_PATH = '/vendor/effekseer/effekseer-webgl.js';
const WEBGL_WASM_PATH = '/vendor/effekseer/effekseer-webgl.wasm';
const RESOURCE_BASE = '/vendor/effekseer/Resources';

const WORLD_HEIGHT = 24;

export const EFFEKSEER_SKILL_MAP = Object.freeze({
  impact: { path: `${RESOURCE_BASE}/00_Basic/Simple_Ribbon_Sword.efkefc`, scale: 1.25, speed: 1.25 },
  hit: { path: `${RESOURCE_BASE}/00_Basic/Simple_Turbulence_Particles.efkefc`, scale: 1.2, speed: 1.25 },
  crit: { path: `${RESOURCE_BASE}/00_Basic/Simple_Turbulence_Fireworks.efkefc`, scale: 1.15, speed: 1.3 },
  kick: { path: `${RESOURCE_BASE}/00_Basic/Simple_Ribbon_Sword.efkefc`, scale: 1.3, speed: 1.3 },
  launch: { path: `${RESOURCE_BASE}/00_Version16/ForceFieldTornado.efkefc`, scale: 0.9, speed: 1.35 },
  barrage: { path: `${RESOURCE_BASE}/00_Basic/Simple_Ribbon_Sword.efkefc`, scale: 1.2, speed: 1.4 },
  slash: { path: `${RESOURCE_BASE}/00_Basic/Simple_Ribbon_Sword.efkefc`, scale: 1.15, speed: 1.3 },
  dash: { path: `${RESOURCE_BASE}/00_Basic/Simple_Track1.efkefc`, scale: 1.1, speed: 1.35 },
  pull: { path: `${RESOURCE_BASE}/00_Basic/Laser02.efkefc`, scale: 0.95, speed: 1.3 },
  web: { path: `${RESOURCE_BASE}/00_Basic/Laser01.efkefc`, scale: 0.95, speed: 1.25 },
  swing: { path: `${RESOURCE_BASE}/00_Basic/Simple_Ring_Shape1.efkefc`, scale: 1.1, speed: 1.3 },
  lightning: { path: `${RESOURCE_BASE}/00_Basic/Laser03.efkefc`, scale: 1.1, speed: 1.25 },
  special: { path: `${RESOURCE_BASE}/02_Tktk03/Light.efkefc`, scale: 1.2, speed: 1.2 },
  ultimate: { path: `${RESOURCE_BASE}/00_Version16/ForceFieldTornado.efkefc`, scale: 1.1, speed: 1.25 },
  shield: { path: `${RESOURCE_BASE}/00_Version16/Barrior01.efkefc`, scale: 1.15, speed: 1.25 },
  dodge: { path: `${RESOURCE_BASE}/00_Version16/Barrior02.efkefc`, scale: 1.0, speed: 1.4 },
  heal: { path: `${RESOURCE_BASE}/00_Version16/Aura01.efkefc`, scale: 1.15, speed: 1.15 },
  aura: { path: `${RESOURCE_BASE}/00_Version16/Aura01.efkefc`, scale: 1.15, speed: 1.1 },
  water: { path: `${RESOURCE_BASE}/02_Tktk03/ToonWater.efkefc`, scale: 1.15, speed: 1.2 }
});

let sharedApiPromise = null;
let runtimeInitPromise = null;

async function ensureEffekseerRuntime() {
  if (!sharedApiPromise) {
    sharedApiPromise = import(EFFEKSEER_MODULE);
  }
  const api = await sharedApiPromise;
  if (!runtimeInitPromise) {
    runtimeInitPromise = api.initRuntime({
      backend: 'webgl',
      scriptPath: WEBGL_SCRIPT_PATH,
      wasmPath: WEBGL_WASM_PATH
    }).catch((err) => {
      runtimeInitPromise = null;
      throw err;
    });
  }
  await runtimeInitPromise;
  return api;
}

export class EffekseerVfxOverlay {
  constructor(container) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'effekseer-vfx-overlay';
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      mixBlendMode: 'screen',
      zIndex: '13'
    });

    this.gl = null;
    this.context = null;
    this.contextPromise = null;
    this.effects = new Map();
    this.handles = [];
    this.raf = 0;
    this.lastTs = 0;
    this.aspect = 16 / 9;

    if (container && getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container?.appendChild(this.canvas);

    this.observer = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => this.resize())
      : null;
    if (this.observer && container) {
      this.observer.observe(container);
    }
    this.resize();
  }

  resize() {
    const box = this.container?.getBoundingClientRect?.();
    const cssW = box && box.width > 0 ? box.width : 320;
    const cssH = box && box.height > 0 ? box.height : 180;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
    this.aspect = cssW / cssH;
    this.updateCamera();
  }

  updateCamera() {
    if (!this.context || !this.gl) return;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.context.setProjectionOrthographic(WORLD_HEIGHT * this.aspect, WORLD_HEIGHT, -500, 500);
    this.context.setCameraLookAt(0, 0, 100, 0, 0, 0, 0, 1, 0);
  }

  async ensureContext() {
    if (this.context) return this.context;
    if (!this.contextPromise) {
      this.contextPromise = (async () => {
        const gl =
          this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: true }) ||
          this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
        if (!gl) throw new Error('WebGL unavailable for EffekseerVfxOverlay');
        this.gl = gl;
        const api = await ensureEffekseerRuntime();
        const context = await api.createContext({
          backend: 'webgl',
          graphicsContext: gl
        });
        context.setRestorationOfStatesFlag(false);
        this.context = context;
        this.resize();
        return context;
      })().catch((err) => {
        this.contextPromise = null;
        throw err;
      });
    }
    return this.contextPromise;
  }

  resolveEffectEntry(kind) {
    if (typeof kind === 'string' && kind.endsWith('.efkefc')) {
      return { path: kind.startsWith('/') ? kind : `${RESOURCE_BASE}/${kind}`, scale: 1.2, speed: 1.2 };
    }
    return EFFEKSEER_SKILL_MAP[kind] || EFFEKSEER_SKILL_MAP.impact;
  }

  async loadEffect(entry) {
    const context = await this.ensureContext();
    if (!this.effects.has(entry.path)) {
      this.effects.set(
        entry.path,
        context.loadEffect(entry.path, entry.scale || 1.0)
      );
    }
    return this.effects.get(entry.path);
  }

  /**
   * Play an Effekseer skill effect at normalized arena coordinates (xRatio, yRatio in 0..1).
   */
  async play(kind, xRatio = 0.72, yRatio = 0.65, options = {}) {
    if (!this.canvas.isConnected) return null;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
    try {
      const entry = this.resolveEffectEntry(kind);
      const [context, effect] = await Promise.all([
        this.ensureContext(),
        this.loadEffect(entry)
      ]);
      if (!this.canvas.isConnected) return null;
      const worldX = (xRatio - 0.5) * WORLD_HEIGHT * this.aspect;
      const worldY = (0.5 - yRatio) * WORLD_HEIGHT;
      const handle = context.play(effect, worldX, worldY, options.z ?? 0);
      if (!handle) return null;
      const speed = options.speed ?? entry.speed ?? 1.2;
      if (speed !== 1) handle.setSpeed(speed);
      if (options.scale && options.scale !== 1) {
        handle.setScale(options.scale, options.scale, options.scale);
      }
      this.handles.push(handle);
      if (!this.raf) {
        this.lastTs = performance.now();
        this.raf = requestAnimationFrame((ts) => this.tick(ts));
      }
      return handle;
    } catch {
      return null;
    }
  }

  tick(ts) {
    if (!this.context || !this.gl || !this.canvas.isConnected) {
      this.raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const deltaFrames = dt * 60;

    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);

    this.context.update(deltaFrames);
    this.context.draw();

    this.handles = this.handles.filter((h) => h.exists);
    if (this.handles.length > 0) {
      this.raf = requestAnimationFrame((nextTs) => this.tick(nextTs));
    } else {
      this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
      this.raf = 0;
    }
  }

  stopAll() {
    if (this.context) {
      this.context.stopAll();
    }
    this.handles = [];
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    if (this.gl) {
      this.gl.clearColor(0, 0, 0, 0);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    }
  }

  dispose() {
    this.stopAll();
    this.observer?.disconnect();
    for (const promise of this.effects.values()) {
      Promise.resolve(promise).then((eff) => eff?.release?.()).catch(() => {});
    }
    this.effects.clear();
    this.context?.release?.();
    this.context = null;
    this.canvas.remove();
  }
}
