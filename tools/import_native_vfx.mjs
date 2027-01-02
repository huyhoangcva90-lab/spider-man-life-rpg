import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { decodeAnimator, decodeTexture } from './cosmic-source.mjs';
import { encodeRgbaPng } from './lib/rgba-png.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const game = process.env.COSMIC_GAME_ROOT || 'D:/Game offline/MARVEL.Cosmic.Invasion';
const packs = {
  dust: 'Dust/Dust', hit: 'Hit/Hit', webbed: 'Status/Webbed/Webbed',
  regen: 'Status/Regen/Regen', slowed: 'Status/Slowed/Slowed', stagger: 'Status/Stagger/Stagger',
  pickup: 'Pickup/Pickup', flight: 'Flight/Flight', fumes: 'Fumes/Fumes',
  special: 'Special/Special', cosmic: 'Status/Cosmic/Cosmic', leeched: 'Status/Leeched/Leeched',
  burn: 'Status/Burn/Burn', swap: 'Swap/Swap', symbiosis: 'Symbiosis/Symbiosis'
};
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const output = path.join(root, 'assets/source-vfx');
await fs.mkdir(output, { recursive: true });
const manifest = {
  version: 1, sourceGame: 'MARVEL Cosmic Invasion',
  method: 'Existing read-only raw-deflate/XNB and Animator2d decoder; PNG contains identical source RGBA.',
  rightsStatus: 'Owner-provided local material; redistribution permission unverified.',
  omitted: [
    { id: 'speedlines', reason: 'Frame duration is zero in source; requires its original parameter-driven presentation. No invented FPS.' },
    { id: 'cosmic-hold', reason: 'Source texture is 2x2 and all frames are empty markers; not a standalone visible animation.' }
  ], packs: {}
};
for (const [id, relative] of Object.entries(packs)) {
  const stem = path.join(game, 'Content/Animations/FX', relative);
  const animationBytes = await fs.readFile(stem + '.zpbn');
  const textureBytes = await fs.readFile(stem + 'Texture.zxnb');
  const animator = decodeAnimator(animationBytes), texture = decodeTexture(textureBytes);
  if (animator.textures.length !== 1) throw Error('Unsupported multi-texture pack: ' + id);
  const clips = {};
  for (const clip of animator.animations) {
    const frames = clip.frames.map(frame => {
      const [x, y, width, height] = frame.rect;
      if (frame.textureId !== 0 || x < 0 || y < 0 || width < 1 || height < 1 ||
          x + width > texture.width || y + height > texture.height || frame.duration <= 0) {
        throw Error('Unsupported source frame: ' + id + '/' + clip.name);
      }
      return { rect: frame.rect, pos: frame.pos, duration: frame.duration, anchors: frame.anchors, textureId: frame.textureId };
    });
    clips[clip.name] = { loopFrame: clip.loopFrame, cycleOnLastFrame: clip.cycleOnLastFrame,
      duration: frames.reduce((sum, frame) => sum + frame.duration, 0),
      visible: frames.some(frame => frame.rect[2] * frame.rect[3] > 4), frames };
  }
  const bytes = encodeRgbaPng(texture), image = `assets/source-vfx/${id}.png`;
  await fs.writeFile(path.join(root, image), bytes);
  manifest.packs[id] = { image, width: texture.width, height: texture.height, bytes: bytes.length,
    source: 'Content/Animations/FX/' + relative, animationSHA256: digest(animationBytes),
    textureSHA256: digest(textureBytes), rgbaSHA256: digest(texture.rgba), pngSHA256: digest(bytes), clips };
}
await fs.writeFile(path.join(root, 'data/source-vfx-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
const rows = Object.entries(manifest.packs).map(([id, pack]) => ({
  id, image: pack.image, dimensions: [pack.width, pack.height], bytes: pack.bytes,
  clips: Object.keys(pack.clips).length, frames: Object.values(pack.clips).reduce((sum, clip) => sum + clip.frames.length, 0)
}));
console.log(JSON.stringify({ packs: rows, totalBytes: rows.reduce((sum, row) => sum + row.bytes, 0) }, null, 2));
