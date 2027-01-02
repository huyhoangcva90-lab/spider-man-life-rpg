import { appliedReceipt } from './LifeEvidenceV6.mjs';

// This clock only advances animation phases. Evidence and receipts are input observations.
export class LifeSceneStateV6 {
  constructor() { this.key = null; this.age = 0; }

  observe({ scene, objective, elapsed = 0, focusRunning = false, reducedMotion = false, receipts = [], scope = null }) {
    const key = `${scene?.sceneId || 'idle'}:${objective?.id || ''}`;
    if (key !== this.key) {
      this.key = key;
      this.age = 0;
    }
    this.age += Math.min(.1, Math.max(0, elapsed));
    if (scene?.mode === 'Combat') {
      if (!scope?.battleId || !scope.missionId) return 'pre-combat';
      const receipt = appliedReceipt(receipts, scope);
      if (receipt?.event === 'Defeat') return 'post-combat-defeat';
      if (['Victory', 'Mission Completed'].includes(receipt?.event)) return 'post-combat-victory';
      return 'pre-combat';
    }
    if (scope && appliedReceipt(receipts, scope) && objective?.record?.status === 'Complete') return 'receipt-applied';
    if (objective?.record?.status === 'Complete' || objective?.presentation?.done) return 'evidence-pending';
    if (!scene || !objective && scene.sceneId === 'idle_rooftop') return focusRunning ? 'focus' : 'idle';
    if (!reducedMotion && this.age < .7) return 'travel';
    if (!reducedMotion && this.age < 1.2) return 'enter';
    return focusRunning ? 'focus' : 'activity';
  }
}
