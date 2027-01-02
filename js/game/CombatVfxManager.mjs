/**
 * CombatVfxManager — Unified 7-phase Combat VFX coordinator.
 * Orchestrates VfxCatalog, ProceduralCombatCanvas (pooled particles, Web/Elemental/Shield),
 * Pixelfx (TurnVfxOverlay), EffekseerForWeb (EffekseerVfxOverlay),
 * GSAP (TurnActionAnimator), BattleCamera2D, UltimateCinematic, and Floating Combat Text.
 */

import { VFX_CATALOG, VFX_PHASES, QUALITY_LEVELS, resolveVfxSpec } from './vfx/VfxCatalog.mjs';
import { ProceduralCombatCanvas } from './vfx/ProceduralCombatCanvas.mjs';
import { BattleCamera2D } from './vfx/BattleCamera2D.mjs';
import { UltimateCinematic } from './vfx/UltimateCinematic.mjs';
import { TurnVfxOverlay } from './TurnVfxOverlay.mjs';
import { EffekseerVfxOverlay } from './EffekseerVfxOverlay.mjs';
import { TurnActionAnimator } from './TurnActionAnimator.mjs';

export { VFX_CATALOG, VFX_PHASES, QUALITY_LEVELS, resolveVfxSpec };

export class CombatVfxManager {
  constructor(stage, { enablePixel = true, enableEffekseer = true, quality = 'high' } = {}) {
    this.stage = stage;
    this.quality = QUALITY_LEVELS[quality] ? quality : 'high';
    this.speed = 1;
    this.scale = 1;
    this.lastTimingMs = 0;

    this.procedural = stage ? new ProceduralCombatCanvas(stage, { quality: this.quality }) : null;
    this.pixel = enablePixel && stage ? new TurnVfxOverlay(stage) : null;
    this.effekseer = enableEffekseer && stage ? new EffekseerVfxOverlay(stage) : null;
    this.animator = stage ? new TurnActionAnimator(stage) : null;
    this.camera = stage ? new BattleCamera2D(stage) : null;
    this.ultimate = stage ? new UltimateCinematic(stage) : null;
  }

  setQuality(level) {
    if (!QUALITY_LEVELS[level]) return;
    this.quality = level;
    this.procedural?.setQuality(level);
  }

  setParticlesEnabled(flag) {
    this.procedural?.setEnabled(flag);
  }

  setCameraEnabled(flag) {
    this.camera?.setEnabled(flag);
  }

  setScale(scale) {
    const val = Math.max(0.4, Math.min(2.5, Number(scale) || 1));
    this.scale = val;
    if (this.procedural) this.procedural.scale = val;
  }

  setSpeed(speed) {
    const val = Math.max(0.25, Math.min(3, Number(speed) || 1));
    this.speed = val;
    if (this.procedural) this.procedural.speed = val;
  }

  /**
   * Spawn floating combat text with distinct style per damage/feedback type:
   * damage | crit | blocked | absorbed | miss | dodged | heal | shield | dot | combo | status
   */
  spawnFloatingText(xRatio = 0.72, yRatio = 0.5, text = '', variant = 'damage') {
    if (!this.stage || !text) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const node = document.createElement('span');
    node.className = `combat-floating-dmg combat-floating-dmg--${variant}`;
    node.textContent = text;
    node.style.left = `${Math.round(xRatio * 100)}%`;
    node.style.top = `${Math.round(yRatio * 100)}%`;
    this.stage.appendChild(node);
    setTimeout(() => node.remove(), Math.round(920 / Math.max(0.5, this.speed)));
  }

  setPersistentStatuses(actorKey, xRatio, yRatio, statuses = []) {
    this.procedural?.setPersistentStatuses(actorKey, xRatio, yRatio, statuses);
  }

  playShieldBreak(xRatio = 0.24, yRatio = 0.62) {
    this.procedural?.playShieldBreak(xRatio, yRatio);
    this.spawnFloatingText(xRatio, Math.max(0.2, yRatio - 0.14), 'SHIELD BREAK!', 'blocked');
  }

  /**
   * Play a complete VFX sequence with optional phase callbacks (anticipation..dissolve).
   */
  async play(vfxId, {
    xRatio = 0.72,
    yRatio = 0.64,
    sourceX = 0.24,
    sourceY = 0.62,
    targetEl = null,
    damageText = '',
    variant = 'damage',
    skillName = '',
    onPhase = null,
    onHitStop = null
  } = {}) {
    const startMs = performance.now();
    const spec = resolveVfxSpec(vfxId);
    const tier = QUALITY_LEVELS[this.quality] || QUALITY_LEVELS.high;

    if (typeof onPhase === 'function') onPhase('anticipation', spec);

    if (spec.category === 'ultimate' && skillName) {
      this.camera?.cinematicZoom(xRatio, yRatio);
      await this.ultimate?.play({ skillName, speed: this.speed });
    }

    if (typeof onPhase === 'function') onPhase('cast', spec);
    if (typeof onPhase === 'function') onPhase('travel', spec);

    const sourceImpact=this.procedural?.playPreset(spec, { sx: sourceX, sy: sourceY, tx: xRatio, ty: yRatio, variant });

    if (tier.allowEffekseer && !sourceImpact?.replaceLegacyImpact) {
      void this.effekseer?.play(spec.effekseer, xRatio, yRatio, { scale: this.scale, speed: this.speed });
    }
    if(!sourceImpact?.replaceLegacyImpact)void this.pixel?.play(spec.pixel, xRatio, yRatio);

    if (typeof onPhase === 'function') onPhase('impact', spec);

    if (targetEl) {
      this.animator?.animateTargetHit({
        stage: this.stage,
        targetEl,
        heavy: spec.hitStopMs >= 70
      });
    }
    if (spec.cameraPreset && spec.cameraPreset !== 'none') {
      this.camera?.impactShake(spec.cameraPreset);
    }

    if (damageText) {
      this.spawnFloatingText(xRatio, Math.max(0.2, yRatio - 0.14), damageText, variant);
    }

    if (typeof onPhase === 'function') onPhase('reaction', spec);

    if (spec.hitStopMs > 0 && typeof onHitStop === 'function') {
      await onHitStop(Math.round(spec.hitStopMs / Math.max(0.5, this.speed)));
    }

    if (spec.category === 'ultimate') {
      this.camera?.returnToNeutral(0.28);
    }

    if (typeof onPhase === 'function') onPhase('dissolve', spec);
    this.lastTimingMs = Math.round((performance.now() - startMs) * 100) / 100;
    return spec;
  }

  stopAll() {
    this.ultimate?.skip();
    this.camera?.returnToNeutral(0.15);
    this.procedural?.clear();
    this.effekseer?.stopAll();
    this.animator?.stopAll();
  }

  dispose() {
    this.stopAll();
    this.procedural?.dispose();
    this.effekseer?.dispose();
  }
}
