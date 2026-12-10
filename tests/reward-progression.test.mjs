import test from 'node:test';
import assert from 'node:assert/strict';
import { RewardEngine } from '../js/game/RewardEngine.js';

const engine = new RewardEngine();
const progression = () => ({ xp: 90, totalXp: 90, level: 1, skillPoints: 0, xpToNext: 100 });

test('XP reward carries over across levels and preserves lifetime XP', () => {
  const state = progression();
  engine.gainXp(state, 150);
  assert.deepEqual(state, { xp: 12, totalXp: 240, level: 3, skillPoints: 2, xpToNext: 164 });
});

test('corrupt thresholds and counters are rejected without changing progression', () => {
  for (const patch of [
    { xpToNext: 0 }, { xpToNext: -1 }, { xpToNext: 0.1 }, { xpToNext: Infinity },
    { xp: NaN }, { xp: '90' }, { totalXp: Infinity }, { level: 0 }, { skillPoints: -1 }
  ]) {
    const state = { ...progression(), ...patch };
    const before = structuredClone(state);
    assert.throws(() => engine.gainXp(state, 150), /Invalid XP/);
    assert.deepEqual(state, before);
  }
});

test('invalid rewards and numeric overflow cannot partially update the save', () => {
  for (const amount of [-1, NaN, Infinity, '10', Number.MAX_SAFE_INTEGER + 1]) {
    const state = progression();
    assert.throws(() => engine.gainXp(state, amount), /Invalid XP/);
    assert.deepEqual(state, progression());
  }
  const state = { ...progression(), totalXp: Number.MAX_SAFE_INTEGER };
  const before = structuredClone(state);
  assert.throws(() => engine.gainXp(state, 10), /supported range/);
  assert.deepEqual(state, before);
});

test('older saves without totalXp and fractional Notion XP remain supported', () => {
  const state = progression();
  delete state.totalXp;
  engine.gainXp(state, 0.5);
  assert.equal(state.xp, 90.5);
  assert.equal(state.totalXp, 0.5);
});
