/**
 * CombatVfxManager — Unified Combat VFX coordinator.
 * Orchestrates Pixelfx (TurnVfxOverlay), EffekseerForWeb (EffekseerVfxOverlay),
 * GSAP (TurnActionAnimator), floating damage numbers, hit-stop, and target highlights.
 */

import { TurnVfxOverlay } from './TurnVfxOverlay.mjs';
import { EffekseerVfxOverlay } from './EffekseerVfxOverlay.mjs';
import { TurnActionAnimator } from './TurnActionAnimator.mjs';

export const VFX_CATALOG = Object.freeze({
  'melee-impact': { pixel: 'hit', effekseer: 'impact', shake: 4, hitStopMs: 60, heavy: false },
  'web-projectile': { pixel: 'web', effekseer: 'web', shake: 3, hitStopMs: 0, heavy: false },
  'web-pull': { pixel: 'web', effekseer: 'pull', shake: 5, hitStopMs: 50, heavy: false },
  'web-zip': { pixel: 'slash', effekseer: 'dash', shake: 4, hitStopMs: 40, heavy: false },
  'air-launch': { pixel: 'slam', effekseer: 'launch', shake: 7, hitStopMs: 80, heavy: true },
  'dodge': { pixel: 'parry', effekseer: 'dodge', shake: 0, hitStopMs: 0, heavy: false },
  'critical': { pixel: 'crit', effekseer: 'crit', shake: 9, hitStopMs: 90, heavy: true },
  'stun': { pixel: 'stun', effekseer: 'hit', shake: 4, hitStopMs: 40, heavy: false },
  'shield': { pixel: 'shield', effekseer: 'shield', shake: 0, hitStopMs: 0, heavy: false },
  'poison': { pixel: 'poison', effekseer: 'water', shake: 2, hitStopMs: 0, heavy: false },
  'electricity': { pixel: 'lightning', effekseer: 'lightning', shake: 6, hitStopMs: 70, heavy: true },
  'symbiote': { pixel: 'shadow', effekseer: 'barrage', shake: 7, hitStopMs: 70, heavy: true },
  'heal': { pixel: 'heal', effekseer: 'heal', shake: 0, hitStopMs: 0, heavy: false },
  'aura': { pixel: 'blessing', effekseer: 'aura', shake: 0, hitStopMs: 0, heavy: false },
  'ultimate': { pixel: 'arcane', effekseer: 'ultimate', shake: 10, hitStopMs: 100, heavy: true },
  'transformation': { pixel: 'flame', effekseer: 'aura', shake: 6, hitStopMs: 80, heavy: true }
});

const ALIAS_MAP = Object.freeze({
  impact: 'melee-impact',
  hit: 'melee-impact',
  kick: 'melee-impact',
  slash: 'melee-impact',
  web: 'web-projectile',
  pull: 'web-pull',
  dash: 'web-zip',
  swing: 'web-zip',
  launch: 'air-launch',
  crit: 'critical',
  lightning: 'electricity',
  special: 'electricity',
  barrage: 'ultimate',
  shadow: 'symbiote'
});

export function resolveVfxSpec(vfxId = 'melee-impact') {
  const key = ALIAS_MAP[vfxId] || vfxId;
  return { id: key in VFX_CATALOG ? key : 'melee-impact', ...(VFX_CATALOG[key] || VFX_CATALOG['melee-impact']) };
}

export class CombatVfxManager {
  constructor(stage, { enablePixel = true, enableEffekseer = true } = {}) {
    this.stage = stage;
    this.pixel = enablePixel && stage ? new TurnVfxOverlay(stage) : null;
    this.effekseer = enableEffekseer && stage ? new EffekseerVfxOverlay(stage) : null;
    this.animator = stage ? new TurnActionAnimator(stage) : null;
  }

  spawnFloatingText(xRatio = 0.72, yRatio = 0.5, text = '', variant = 'damage') {
    if (!this.stage || !text) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const node = document.createElement('span');
    node.className = `combat-floating-dmg combat-floating-dmg--${variant}`;
    node.textContent = text;
    node.style.left = `${Math.round(xRatio * 100)}%`;
    node.style.top = `${Math.round(yRatio * 100)}%`;
    this.stage.appendChild(node);
    setTimeout(() => node.remove(), 900);
  }

  async play(vfxId, { xRatio = 0.72, yRatio = 0.64, targetEl = null, damageText = '', variant = 'damage', onHitStop = null } = {}) {
    const spec = resolveVfxSpec(vfxId);
    void this.pixel?.play(spec.pixel, xRatio, yRatio);
    void this.effekseer?.play(spec.effekseer, xRatio, yRatio);

    if (targetEl) {
      this.animator?.animateTargetHit({ stage: this.stage, targetEl, heavy: spec.heavy });
    } else if (spec.shake > 0) {
      this.animator?.shakeStage(this.stage, spec.shake);
    }

    if (damageText) {
      this.spawnFloatingText(xRatio, Math.max(0.2, yRatio - 0.14), damageText, variant);
    }

    if (spec.hitStopMs > 0 && typeof onHitStop === 'function') {
      await onHitStop(spec.hitStopMs);
    }
    return spec;
  }

  stopAll() {
    this.effekseer?.stopAll();
    this.animator?.stopAll();
  }

  dispose() {
    this.stopAll();
    this.effekseer?.dispose();
  }
}
