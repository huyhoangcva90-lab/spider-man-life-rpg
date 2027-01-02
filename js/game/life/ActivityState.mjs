export const ACTIVITY_STATES = Object.freeze(['Idle', 'Preparing', 'Traveling', 'Arriving', 'Working', 'Thinking',
  'Break', 'Paused', 'Completing', 'Success', 'Failed', 'Returning', 'Resting']);

export function objectiveProgress(quest) {
  if (quest?.targetAmount == null || quest?.currentAmount == null) return null;
  const target = Number(quest?.targetAmount), current = Number(quest?.currentAmount);
  return Number.isFinite(target) && target > 0 && Number.isFinite(current)
    ? Math.max(0, Math.min(1, current / target)) : null;
}

// View state only. No writers, reward engines, combat callbacks or business timers.
export class ActivityStateMachine {
  constructor() { this.key = ''; this.elapsed = 0; this.base = 'Idle'; this.state = 'Idle'; }
  update({ quest = null, paused = false, resting = false, breakTime = false, reducedMotion = false } = {}, delta = 0) {
    const base = !quest ? 'Idle' : quest.done === true || quest.status === 'Complete' ? 'Success'
      : ['Failed', 'Expired'].includes(quest.status) ? 'Failed'
      : quest.status === 'Active' ? 'Working' : 'Idle';
    const key = `${quest?.id || ''}:${base}`;
    if (this.key !== key) { this.key = key; this.elapsed = 0; }
    this.base = base;
    if (!paused && !breakTime) this.elapsed += Math.max(0, Math.min(Number(delta) || 0, 0.1));
    this.state = paused ? 'Paused' : resting ? 'Resting' : breakTime ? 'Break'
      : reducedMotion ? base
      : base === 'Working' ? this.elapsed < 0.9 ? 'Preparing' : this.elapsed < 3.6 ? 'Traveling'
        : this.elapsed < 4.4 ? 'Arriving' : 'Working'
      : base === 'Success' && this.elapsed < 0.9 ? 'Completing' : base;
    return this.state;
  }
  snapshot() { return { state: this.state, base: this.base, elapsed: this.elapsed }; }
}

export { webSwingPose, SWING_CYCLE } from './WebSwingMotion.mjs';

export function frameAt(clip, seconds, loop = true) {
  const frames = clip?.frames || [];
  if (!frames.length) return null;
  const duration = frames.reduce((sum, frame) => sum + Math.max(0.01, frame.duration || 0.1), 0);
  let time = loop ? Math.max(0, seconds) % duration : Math.min(Math.max(0, seconds), duration - 0.00001);
  for (const frame of frames) { time -= Math.max(0.01, frame.duration || 0.1); if (time < 0) return frame; }
  return frames.at(-1);
}
