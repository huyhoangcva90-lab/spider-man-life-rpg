/**
 * TurnActionAnimator — Turn-based combat action & camera-shake animations.
 * Powered by vendored GSAP 3.15.1 (/vendor/gsap/index.js).
 */

import { gsap } from '../../vendor/gsap/index.js';

function reducedMotion() {
  return Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.body?.classList?.contains('game-reduce-motion')
  );
}

function measureLunge(heroEl, targetEl, stageEl) {
  if (!heroEl || !targetEl || !stageEl) return 110;
  const h = heroEl.getBoundingClientRect();
  const t = targetEl.getBoundingClientRect();
  if (!h.width || !t.width) return 110;
  return Math.max(40, Math.min(260, t.left - h.right + h.width * 0.35));
}

export class TurnActionAnimator {
  constructor(stage = null) {
    this.stage = stage;
    this.activeTimelines = new Set();
  }

  track(tl) {
    this.activeTimelines.add(tl);
    tl.eventCallback('onComplete', () => this.activeTimelines.delete(tl));
    return tl;
  }

  stopAll() {
    for (const tl of this.activeTimelines) {
      tl.kill();
    }
    this.activeTimelines.clear();
  }

  shakeStage(stage = this.stage, intensity = 5, duration = 0.24) {
    if (!stage || reducedMotion()) return null;
    gsap.killTweensOf(stage, 'x,y');
    const tl = gsap.timeline({
      onComplete: () => gsap.set(stage, { clearProps: 'x,y' })
    });
    const steps = 4;
    const stepDur = duration / (steps + 1);
    for (let i = 0; i < steps; i++) {
      const decay = 1 - i / steps;
      tl.to(stage, {
        x: (i % 2 === 0 ? 1 : -1) * intensity * decay,
        y: (i % 2 === 0 ? -0.6 : 0.6) * intensity * decay,
        duration: stepDur,
        ease: 'power1.inOut'
      });
    }
    tl.to(stage, { x: 0, y: 0, duration: stepDur, ease: 'power2.out' });
    return this.track(tl);
  }

  animateTargetHit({ stage = this.stage, targetEl, heavy = false } = {}) {
    if (!targetEl || reducedMotion()) return null;
    gsap.killTweensOf(targetEl, 'x,y,rotation,filter');
    const kick = heavy ? 16 : 10;
    const tl = gsap.timeline({
      onComplete: () => gsap.set(targetEl, { clearProps: 'x,y,rotation,filter' })
    });
    tl.to(targetEl, {
      x: kick,
      rotation: heavy ? 4 : 2,
      filter: 'brightness(1.45)',
      duration: 0.08,
      ease: 'power2.out'
    })
      .to(targetEl, {
        x: -kick * 0.45,
        rotation: -1.5,
        filter: 'brightness(1.1)',
        duration: 0.09,
        ease: 'power1.inOut'
      })
      .to(targetEl, {
        x: 0,
        rotation: 0,
        filter: 'brightness(1)',
        duration: 0.16,
        ease: 'power2.out'
      });

    if (stage) {
      this.shakeStage(stage, heavy ? 7 : 4, heavy ? 0.28 : 0.2);
    }
    return this.track(tl);
  }

  /**
   * Play a turn-based hero action timeline on DOM elements.
   * Returns a Promise that resolves when the timeline finishes.
   */
  animateHeroSkill({
    stage = this.stage,
    heroEl,
    targetEl,
    effect = 'impact',
    duration = 0.62,
    impact = true
  } = {}) {
    if (reducedMotion()) return Promise.resolve();

    const targets = [heroEl, targetEl].filter(Boolean);
    if (targets.length) {
      gsap.killTweensOf(targets, 'x,y,rotation,scale,skewX,opacity,filter');
    }

    const lunge = measureLunge(heroEl, targetEl, stage);
    const tl = gsap.timeline({
      onComplete: () => {
        if (heroEl) gsap.set(heroEl, { clearProps: 'x,y,rotation,scale,skewX,opacity' });
      }
    });

    if (heroEl) {
      if (effect === 'dodge') {
        tl.to(heroEl, { x: -34, skewX: -6, opacity: 0.86, duration: 0.14, ease: 'power2.out' })
          .to(heroEl, { x: 0, skewX: 0, opacity: 1, duration: 0.24, ease: 'power2.inOut' });
      } else if (effect === 'shield' || effect === 'heal' || effect === 'aura') {
        tl.to(heroEl, { y: -8, scale: 1.06, duration: 0.18, ease: 'power2.out' })
          .to(heroEl, { y: 0, scale: 1, duration: 0.26, ease: 'power2.inOut' });
      } else if (effect === 'web' || effect === 'pull') {
        tl.to(heroEl, { x: -10, duration: 0.1, ease: 'power2.out' })
          .to(heroEl, { x: 14, duration: 0.12, ease: 'power3.out' })
          .to(heroEl, { x: 0, duration: 0.22, ease: 'power2.inOut' });
      } else if (effect === 'swing' || effect === 'launch') {
        const leap = Math.max(0.24, duration * 0.42);
        tl.to(heroEl, { x: lunge * 0.78, y: -44, rotation: -6, duration: leap, ease: 'power2.out' })
          .to(heroEl, { x: 0, y: 0, rotation: 0, duration: Math.max(0.22, duration * 0.45), ease: 'power2.inOut' });
      } else if (effect === 'barrage') {
        const strike = Math.max(0.18, duration * 0.28);
        tl.to(heroEl, { x: lunge * 0.9, duration: strike, ease: 'power3.out' })
          .to(heroEl, { x: lunge * 0.78, y: -8, duration: 0.08, yoyo: true, repeat: 3, ease: 'power1.inOut' })
          .to(heroEl, { x: 0, y: 0, duration: Math.max(0.22, duration * 0.34), ease: 'power2.inOut' });
      } else {
        // impact, kick, dash, slash
        const windup = Math.min(0.12, duration * 0.18);
        const strike = Math.max(0.16, duration * 0.32);
        const recover = Math.max(0.2, duration * 0.42);
        tl.to(heroEl, { x: -10, duration: windup, ease: 'power2.out' })
          .to(heroEl, { x: lunge, duration: strike, ease: 'power3.out' })
          .to(heroEl, { x: 0, duration: recover, ease: 'power2.inOut' });
      }
    }

    if (targetEl && impact && !['dodge', 'shield', 'heal', 'aura'].includes(effect)) {
      const hitAt = Math.min(duration * 0.5, 0.34);
      tl.add(() => {
        this.animateTargetHit({
          stage,
          targetEl,
          heavy: effect === 'barrage' || effect === 'launch' || effect === 'crit'
        });
      }, hitAt);
    }

    this.track(tl);
    return new Promise((resolve) => tl.eventCallback('onComplete', () => {
      this.activeTimelines.delete(tl);
      resolve();
    }));
  }

  animateEnemyCounter({ stage = this.stage, attackerEl, heroEl, evaded = false } = {}) {
    if (reducedMotion()) return Promise.resolve();
    const tl = gsap.timeline();

    if (attackerEl) {
      gsap.killTweensOf(attackerEl, 'x,y');
      tl.to(attackerEl, { x: -26, duration: 0.14, ease: 'power2.out' })
        .to(attackerEl, {
          x: 0,
          duration: 0.22,
          ease: 'power2.inOut',
          onComplete: () => gsap.set(attackerEl, { clearProps: 'x,y' })
        });
    }

    if (heroEl) {
      if (evaded) {
        tl.to(heroEl, { x: -30, opacity: 0.85, duration: 0.12, ease: 'power2.out' }, 0.08)
          .to(heroEl, {
            x: 0,
            opacity: 1,
            duration: 0.2,
            ease: 'power2.inOut',
            onComplete: () => gsap.set(heroEl, { clearProps: 'x,opacity' })
          });
      } else {
        tl.add(() => this.animateTargetHit({ stage, targetEl: heroEl, heavy: false }), 0.12);
      }
    }

    this.track(tl);
    return new Promise((resolve) => tl.eventCallback('onComplete', () => {
      this.activeTimelines.delete(tl);
      resolve();
    }));
  }
}
