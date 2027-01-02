const ROOT = new URL('../../../', import.meta.url);
const sharedResources = { manifest: null, manifestPromise: null, ready: new Map(), loads: new Map(), failures: new Map() };
const defaultImageLoader = url => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('Không tải được atlas VFX: ' + url));
  image.src = url;
});

export function sourceClipDuration(clip) {
  if (!clip?.frames?.length || clip.frames.some(frame => !Number.isFinite(frame.duration) || frame.duration <= 0)) return 0;
  return clip.frames.reduce((sum, frame) => sum + frame.duration, 0);
}

// Preserve source frame durations and loop point. Zero-duration shader markers
// are not converted into invented fixed-FPS animations.
export function sampleSourceFrame(clip, elapsed, { loop = clip?.cycleOnLastFrame === true } = {}) {
  const duration = sourceClipDuration(clip);
  if (!duration || !Number.isFinite(elapsed)) return null;
  let time = Math.max(0, elapsed);
  if (time >= duration) {
    if (!loop) return null;
    const loopFrame = Number.isInteger(clip.loopFrame) ? Math.max(0, Math.min(clip.frames.length - 1, clip.loopFrame)) : 0;
    const intro = clip.frames.slice(0, loopFrame).reduce((sum, frame) => sum + frame.duration, 0);
    time = intro + (time - intro) % (duration - intro);
  }
  for (const frame of clip.frames) {
    time -= frame.duration;
    if (time < 0) return frame;
  }
  return clip.frames.at(-1);
}

export const SOURCE_STATUS_BINDINGS = Object.freeze({
  Webbed: Object.freeze({ pack: 'webbed', offsetY: -76, scale: 2.1 }),
  Regeneration: Object.freeze({ pack: 'regen', offsetY: -45, scale: 1.8 }),
  Slowed: Object.freeze({ pack: 'slowed', offsetY: 0, scale: 1.9 }),
  Stagger: Object.freeze({ pack: 'stagger', offsetY: -125, scale: 1.8 })
});

// Owns images and visual timing only. It never reads battle/quest state, applies
// a status, resolves an action, or invokes an on-complete gameplay callback.
export class SourceVfxAtlas {
  constructor({ fetcher = (...args) => globalThis.fetch(...args), imageLoader = defaultImageLoader, resources = sharedResources } = {}) {
    this.fetcher = fetcher; this.imageLoader = imageLoader; this.resources = resources;
  }
  async manifest() {
    const store = this.resources;
    if (store.manifest) return store.manifest;
    if (!store.manifestPromise) store.manifestPromise = Promise.resolve().then(async () => {
      const response = await this.fetcher(new URL('data/source-vfx-manifest.json', ROOT));
      if (!response.ok) throw Error('Không tải được manifest VFX gốc');
      const data = await response.json();
      if (data.version !== 1 || !data.packs || Array.isArray(data.packs)) throw Error('Manifest VFX không hợp lệ');
      store.manifest = data;
      return data;
    });
    return store.manifestPromise;
  }
  preload(id) {
    const store = this.resources;
    if (store.loads.has(id)) return store.loads.get(id);
    const pending = Promise.resolve().then(async () => {
      const manifest = await this.manifest(), pack = manifest.packs[id];
      if (!pack || !/^assets\/source-vfx\/[a-z-]+\.png$/.test(pack.image)) throw Error('Không có atlas VFX: ' + id);
      const image = await this.imageLoader(new URL(pack.image, ROOT).href);
      const asset = { pack, image };
      store.ready.set(id, asset); store.failures.delete(id);
      return asset;
    }).catch(error => { store.failures.set(id, error.message); throw error; });
    store.loads.set(id, pending);
    return pending;
  }
  // Retrying is explicit; a missing atlas never causes a request every frame.
  retry(id) {
    this.resources.loads.delete(id); this.resources.failures.delete(id);
    if (!this.resources.manifest) this.resources.manifestPromise = null;
    return this.preload(id);
  }
  peek(id) { return this.resources.ready.get(id) || null; }
  request(id) {
    if (!this.peek(id) && !this.resources.loads.has(id) && (this.imageLoader !== defaultImageLoader || typeof Image !== 'undefined')) {
      void this.preload(id).catch(() => {});
    }
  }
  draw(ctx, id, clipName, elapsed, x, y, { scale = 1, loop, alpha = 1, mirror = false } = {}) {
    const asset = this.peek(id);
    if (!asset) { this.request(id); return false; }
    const clip = asset.pack.clips[clipName];
    if (!clip?.visible) return false;
    const frame = sampleSourceFrame(clip, elapsed, loop === undefined ? {} : { loop });
    if (!frame) return false;
    const [sx, sy, sw, sh] = frame.rect, [px, py] = frame.pos;
    const size = Number.isFinite(scale) ? Math.max(.1, Math.min(8, scale)) : 1;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    if (mirror) { ctx.translate(Math.round(x), Math.round(y)); ctx.scale(-1, 1); x = 0; y = 0; }
    ctx.drawImage(asset.image, sx, sy, sw, sh, Math.round(x + px * size), Math.round(y + py * size), Math.round(sw * size), Math.round(sh * size));
    ctx.restore();
    return true;
  }
  drawStatus(ctx, name, x, y, { age = 0, phase = 'loop', reduced = false } = {}) {
    const binding = SOURCE_STATUS_BINDINGS[name];
    if (!binding) return false;
    const asset = this.peek(binding.pack);
    if (!asset) { this.request(binding.pack); return false; }
    const clips = asset.pack.clips;
    if (!clips.Active?.visible) return false;
    let clip = 'Active', time = reduced ? 0 : Math.max(0, age), loop = true;
    if (!reduced && phase === 'expire' && clips.End?.visible) { clip = 'End'; loop = false; }
    else if (!reduced && phase !== 'expire' && phase !== 'trigger' && clips.Start?.visible) {
      const duration = sourceClipDuration(clips.Start);
      if (time < duration) { clip = 'Start'; loop = false; } else time -= duration;
    }
    this.draw(ctx, binding.pack, clip, time, x, y + binding.offsetY, { scale: binding.scale, loop });
    // A finished source End clip is still handled: do not flash back to a
    // procedural placeholder after the native dissolve finishes.
    return true;
  }
}
