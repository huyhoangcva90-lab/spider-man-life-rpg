/**
 * BattleCamera2D — Dedicated 2D combat camera controller.
 * Supports focusAttacker, focusTarget, dynamic zoom, directional impact shake,
 * cinematic focus, and returnToNeutral while keeping targets visible on mobile.
 */

import { gsap } from '../../../vendor/gsap/index.js';

function isReduced() {
  return Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.body?.classList?.contains('game-reduce-motion')
  );
}

export class BattleCamera2D {
  constructor(stage) {
    this.stage = stage;
    this.enabled = true;
    this.activeTween = null;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) this.returnToNeutral(0.15);
  }

  focusPoint(xRatio = 0.5, yRatio = 0.55, zoom = 1.08, duration = 0.28) {
    if (!this.stage || !this.enabled || isReduced()) return;
    const clampedZoom = Math.min(1.18, Math.max(1, zoom));
    const maxOffsetX = (clampedZoom - 1) * 180;
    const maxOffsetY = (clampedZoom - 1) * 80;
    const offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, (0.5 - xRatio) * 240));
    const offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, (0.55 - yRatio) * 120));

    this.activeTween?.kill();
    this.activeTween = gsap.to(this.stage, {
      scale: clampedZoom,
      x: offsetX,
      y: offsetY,
      transformOrigin: '50% 55%',
      duration,
      ease: 'power2.out'
    });
  }

  focusAttacker(xRatio = 0.24) {
    this.focusPoint(xRatio, 0.6, 1.06, 0.22);
  }

  focusTarget(xRatio = 0.72) {
    this.focusPoint(xRatio, 0.6, 1.08, 0.24);
  }

  cinematicZoom(xRatio = 0.5, yRatio = 0.55) {
    this.focusPoint(xRatio, yRatio, 1.15, 0.32);
  }

  impactShake(preset = 'light-shake') {
    if (!this.stage || !this.enabled || isReduced() || preset === 'none') return;
    const map = {
      'micro-shake': { mag: 2.5, dur: 0.14 },
      'light-shake': { mag: 4, dur: 0.18 },
      'crisp-shake': { mag: 5.5, dur: 0.2 },
      'medium-shake': { mag: 6.5, dur: 0.22 },
      'directional-punch': { mag: 7.5, dur: 0.22 },
      'pull-snap': { mag: 6, dur: 0.2 },
      'upward-punch': { mag: 7, dur: 0.24 },
      'heavy-shake': { mag: 10, dur: 0.28 },
      'cinematic-zoom': { mag: 11, dur: 0.32 }
    };
    const cfg = map[preset] || map['light-shake'];
    const tl = gsap.timeline({
      onComplete: () => gsap.set(this.stage, { clearProps: 'x,y' })
    });
    for (let i = 0; i < 4; i++) {
      const decay = 1 - i / 4;
      tl.to(this.stage, {
        x: (i % 2 === 0 ? 1 : -1) * cfg.mag * decay,
        y: (i % 2 === 0 ? -0.5 : 0.5) * cfg.mag * decay,
        duration: cfg.dur / 5,
        ease: 'power1.inOut'
      });
    }
    tl.to(this.stage, { x: 0, y: 0, duration: cfg.dur / 5, ease: 'power2.out' });
  }

  returnToNeutral(duration = 0.3) {
    if (!this.stage) return;
    this.activeTween?.kill();
    this.activeTween = gsap.to(this.stage, {
      scale: 1,
      x: 0,
      y: 0,
      duration,
      ease: 'power2.inOut',
      onComplete: () => gsap.set(this.stage, { clearProps: 'transform' })
    });
  }
}
