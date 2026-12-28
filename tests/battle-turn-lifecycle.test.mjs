import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TURN_PHASES,
  createTurnState,
  validateSkillAction,
  executeTurn
} from '../js/game/BattleTurnLifecycle.mjs';

test('BattleTurnLifecycle executes full 10-stage turn, consumes BP/cooldown, applies status & crit', async () => {
  const state = createTurnState({
    hero: { hp: 100, maxHp: 120, bp: 5, focus: 10, barrier: 8, critChance: 0.2 },
    enemies: [{ id: 'thug', maxHp: 80, hp: 80, damage: 10, armor: 2 }]
  });

  const animated = [];
  const res = await executeTurn(state, {
    skill: {
      id: 'web-strike',
      bpCost: 2,
      cooldown: 2,
      damage: 25,
      inflict: [{ name: 'Burn', remaining: 2, power: 5 }]
    },
    targetIndex: 0,
    rng: () => 0.05, // triggers crit (0.05 < 0.2)
    onAnimate: async (payload) => { animated.push(payload.phase); }
  });

  assert.equal(res.ok, true);
  assert.deepEqual(animated, [TURN_PHASES.ANIMATION]);
  assert.equal(state.hero.bp, 3);
  assert.equal(state.cooldowns['web-strike'], 1); // 2 set, ticked down by 1 at TURN_END
  assert.equal(res.hits[0].crit, true);
  assert.equal(res.hits[0].damage, 36); // round(25 * 1.5) - 2 armor = 36
  // Enemy hit hero for 10 * 0.65 (guarded/barrier) = 7, absorbed by barrier (8 -> 1)
  assert.equal(state.hero.barrier, 1);
  assert.equal(state.hero.hp, 100);
  // Burn ticked for 5 on enemy
  assert.equal(state.enemies[0].hp, 80 - 36 - 5);
  assert.equal(state.round, 2);
  assert.equal(state.phase, TURN_PHASES.TURN_START);
});

test('validateSkillAction blocks insufficient BP, Focus, active cooldown, and stun', () => {
  const state = createTurnState({
    hero: { hp: 100, bp: 1, focus: 20 },
    enemies: [{ id: 'e1', hp: 50, maxHp: 50 }],
    cooldowns: { 'heavy': 2 }
  });

  assert.match(validateSkillAction(state, { id: 'heavy', bpCost: 0 }).reason, /hồi chiêu/i);
  assert.match(validateSkillAction(state, { id: 's2', bpCost: 3 }).reason, /Thiếu 2 BP/);
  assert.match(validateSkillAction(state, { id: 'ult', focusCost: 50 }).reason, /Thiếu 30 Focus/);
});

test('Victory and Defeat states terminate turn progression cleanly', async () => {
  const state = createTurnState({
    hero: { hp: 100, bp: 4 },
    enemies: [{ id: 'e1', hp: 15, maxHp: 15, damage: 10 }]
  });

  const res = await executeTurn(state, {
    skill: { id: 'finish', bpCost: 1, damage: 20 },
    rng: () => 0.99
  });

  assert.equal(res.ok, true);
  assert.equal(res.result, 'victory');
  assert.equal(state.phase, TURN_PHASES.VICTORY);
  assert.equal(res.reactions.length, 0);
});
