/**
 * BattleTurnLifecycle — Pure deterministic 10-stage turn-based combat state machine.
 * Completely decoupled from DOM and animation timelines: animation never decides damage.
 * EN is reserved for real-life Hero Vision conversion; combat consumes BP / Focus / Cooldowns.
 */

export const TURN_PHASES = Object.freeze({
  TURN_START: 'TURN_START',
  ACTION_SELECTION: 'ACTION_SELECTION',
  TARGET_SELECTION: 'TARGET_SELECTION',
  ACTION_VALIDATION: 'ACTION_VALIDATION',
  ANIMATION: 'ANIMATION',
  DAMAGE_RESOLUTION: 'DAMAGE_RESOLUTION',
  ENEMY_REACTION: 'ENEMY_REACTION',
  STATUS_PROCESSING: 'STATUS_PROCESSING',
  TURN_END: 'TURN_END',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT'
});

const SHIELD_ABSORB_KEYS = new Set(['barrier', 'shield', 'guarded']);

export function createTurnState({
  hero = {},
  enemies = [],
  round = 1,
  cooldowns = {}
} = {}) {
  return {
    phase: TURN_PHASES.TURN_START,
    round,
    selectedSkillId: null,
    selectedTargetIndex: 0,
    combo: 0,
    hero: {
      hp: hero.hp ?? 120,
      maxHp: hero.maxHp ?? 120,
      bp: hero.bp ?? 5,
      maxBp: hero.maxBp ?? 12,
      focus: hero.focus ?? 0,
      maxFocus: hero.maxFocus ?? 100,
      barrier: hero.barrier ?? 0,
      critChance: hero.critChance ?? 0.15,
      effects: Array.isArray(hero.effects) ? hero.effects.map((e) => ({ ...e })) : []
    },
    enemies: enemies.map((e, index) => ({
      ...e,
      index,
      hp: e.hp ?? e.maxHp ?? 100,
      maxHp: e.maxHp ?? 100,
      armor: e.armor ?? 0,
      damage: e.damage ?? 10,
      barrier: e.barrier ?? 0,
      effects: Array.isArray(e.effects) ? e.effects.map((fx) => ({ ...fx })) : []
    })),
    cooldowns: { ...cooldowns },
    history: [],
    result: null
  };
}

export function hasEffect(actor, name) {
  const key = String(name || '').toLowerCase();
  return (actor?.effects || []).some((e) => String(e.name || '').toLowerCase() === key && (e.remaining ?? 1) > 0);
}

export function applyStatusEffect(actor, effect) {
  if (!actor || !effect?.name) return;
  if (!Array.isArray(actor.effects)) actor.effects = [];
  const key = String(effect.name).toLowerCase();
  const existing = actor.effects.find((e) => String(e.name).toLowerCase() === key);
  if (existing) {
    existing.remaining = Math.max(existing.remaining || 0, effect.remaining || 1);
    if (Number.isFinite(effect.power)) existing.power = Math.max(existing.power || 0, effect.power);
  } else {
    actor.effects.push({ ...effect });
  }
}

export function validateSkillAction(state, skill, targetIndex = state.selectedTargetIndex) {
  if (!state || state.result) return { ok: false, reason: 'Trận đấu đã kết thúc.' };
  if (!skill) return { ok: false, reason: 'Kỹ năng không tồn tại.' };
  if (hasEffect(state.hero, 'stun') || hasEffect(state.hero, 'freeze')) {
    return { ok: false, reason: 'Hero đang bị khống chế, không thể hành động.' };
  }
  const cd = Math.max(0, state.cooldowns[skill.id] || 0);
  if (cd > 0) return { ok: false, reason: `Đang hồi chiêu (${cd} lượt).` };

  const bpCost = Number(skill.bpCost ?? skill['BP Cost'] ?? 0);
  if (bpCost > 0 && state.hero.bp < bpCost) {
    return { ok: false, reason: `Thiếu ${bpCost - state.hero.bp} BP.` };
  }

  const focusCost = Number(skill.focusCost ?? skill['Focus Cost'] ?? 0);
  if (focusCost > 0 && state.hero.focus < focusCost) {
    return { ok: false, reason: `Thiếu ${focusCost - state.hero.focus} Focus.` };
  }

  if (!skill.self && !skill.aoe) {
    const target = state.enemies[targetIndex];
    if (!target || target.hp <= 0) {
      return { ok: false, reason: 'Mục tiêu không hợp lệ hoặc đã bị hạ.' };
    }
  }
  return { ok: true, reason: '' };
}

function applyDamageWithBarrier(actor, rawDamage) {
  let remaining = Math.max(0, Math.round(rawDamage));
  let absorbed = 0;
  if (actor.barrier > 0 && remaining > 0) {
    absorbed = Math.min(actor.barrier, remaining);
    actor.barrier -= absorbed;
    remaining -= absorbed;
  }
  const before = actor.hp;
  actor.hp = Math.max(0, actor.hp - remaining);
  return { damage: before - actor.hp, absorbed, defeated: actor.hp === 0 };
}

export function resolveSkillDamage(state, skill, targetIndex = state.selectedTargetIndex, rng = Math.random) {
  state.phase = TURN_PHASES.DAMAGE_RESOLUTION;
  const bpCost = Number(skill.bpCost ?? skill['BP Cost'] ?? 0);
  const focusCost = Number(skill.focusCost ?? skill['Focus Cost'] ?? 0);
  const bpGain = Number(skill.bpGain ?? 0);
  const focusGain = Number(skill.focusGain ?? (bpCost === 0 ? 12 : 8));
  const cooldown = Number(skill.cooldown ?? skill.Cooldown ?? 0);

  state.hero.bp = Math.max(0, Math.min(state.hero.maxBp, state.hero.bp - bpCost + bpGain));
  state.hero.focus = Math.max(0, Math.min(state.hero.maxFocus, state.hero.focus - focusCost + focusGain));
  if (cooldown > 0) state.cooldowns[skill.id] = cooldown;

  if (skill.barrierGain) {
    state.hero.barrier += skill.barrierGain;
    applyStatusEffect(state.hero, { name: 'Barrier', remaining: 2 });
  }
  if (skill.heal) {
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + skill.heal);
  }
  if (skill.selfBuff) {
    applyStatusEffect(state.hero, skill.selfBuff);
  }

  const hits = [];
  if (!skill.self) {
    const indices = skill.aoe
      ? state.enemies.filter((e) => e.hp > 0).map((e) => e.index)
      : [targetIndex];

    const baseDamage = Number(skill.damage ?? 0);
    if (baseDamage > 0) state.combo += 1;

    for (const idx of indices) {
      const enemy = state.enemies[idx];
      if (!enemy || enemy.hp <= 0) continue;

      const vulnerableMult = hasEffect(enemy, 'vulnerable') ? 1.25 : 1;
      const comboMult = 1 + Math.min(0.3, Math.max(0, state.combo - 1) * 0.05);
      const isCrit = baseDamage > 0 && (hasEffect(enemy, 'frozen') || rng() < (skill.critChance ?? state.hero.critChance));
      const critMult = isCrit ? 1.5 : 1;
      const raw = baseDamage > 0
        ? Math.max(1, Math.round(baseDamage * vulnerableMult * comboMult * critMult) - (skill.pierce ? 0 : enemy.armor))
        : 0;

      const outcome = applyDamageWithBarrier(enemy, raw);
      if (enemy.hp > 0 && Array.isArray(skill.inflict)) {
        for (const eff of skill.inflict) applyStatusEffect(enemy, eff);
      }
      hits.push({
        targetIndex: idx,
        targetId: enemy.id,
        damage: outcome.damage,
        absorbed: outcome.absorbed,
        crit: isCrit,
        combo: state.combo,
        defeated: outcome.defeated
      });
    }
  }

  if (state.enemies.every((e) => e.hp <= 0)) {
    state.result = 'victory';
    state.phase = TURN_PHASES.VICTORY;
  }
  return hits;
}

export function resolveEnemyReactions(state) {
  if (state.result) return [];
  state.phase = TURN_PHASES.ENEMY_REACTION;
  const reactions = [];
  const heroEvading = hasEffect(state.hero, 'spider-sense') || hasEffect(state.hero, 'evade');
  const heroGuarded = hasEffect(state.hero, 'guarded') || hasEffect(state.hero, 'shield') || hasEffect(state.hero, 'barrier') || state.hero.barrier > 0;

  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    if (hasEffect(enemy, 'stun') || hasEffect(enemy, 'freeze') || hasEffect(enemy, 'webbed')) {
      reactions.push({ enemyIndex: enemy.index, skipped: true, reason: 'controlled', damage: 0 });
      continue;
    }
    if (heroEvading) {
      reactions.push({ enemyIndex: enemy.index, evaded: true, damage: 0 });
      continue;
    }
    const raw = Math.ceil(enemy.damage * (heroGuarded ? 0.65 : 1));
    const outcome = applyDamageWithBarrier(state.hero, raw);
    reactions.push({ enemyIndex: enemy.index, damage: outcome.damage, absorbed: outcome.absorbed, heroKo: outcome.defeated });
    if (outcome.defeated) {
      state.result = 'defeat';
      state.phase = TURN_PHASES.DEFEAT;
      break;
    }
  }
  return reactions;
}

export function processStatusEffects(state) {
  if (state.result) return [];
  state.phase = TURN_PHASES.STATUS_PROCESSING;
  const ticks = [];

  const tickActor = (actor, who) => {
    if (!actor || actor.hp <= 0) return;
    const next = [];
    for (const fx of actor.effects || []) {
      const key = String(fx.name || '').toLowerCase();
      if (['burn', 'bleed', 'poison', 'shock'].includes(key)) {
        const dot = Math.max(1, Number(fx.power || 5));
        const res = applyDamageWithBarrier(actor, dot);
        ticks.push({ who, id: actor.id, effect: fx.name, damage: res.damage, defeated: res.defeated });
      } else if (key === 'regeneration') {
        const heal = Math.max(1, Number(fx.power || 6));
        actor.hp = Math.min(actor.maxHp, actor.hp + heal);
        ticks.push({ who, id: actor.id, effect: fx.name, heal });
      }
      const rem = (fx.remaining ?? 1) - 1;
      if (rem > 0) next.push({ ...fx, remaining: rem });
    }
    actor.effects = next;
  };

  tickActor(state.hero, 'hero');
  for (const enemy of state.enemies) tickActor(enemy, 'enemy');

  if (state.hero.hp <= 0) {
    state.result = 'defeat';
    state.phase = TURN_PHASES.DEFEAT;
  } else if (state.enemies.every((e) => e.hp <= 0)) {
    state.result = 'victory';
    state.phase = TURN_PHASES.VICTORY;
  }
  return ticks;
}

export function endTurnAndAdvance(state) {
  if (state.result) return state;
  state.phase = TURN_PHASES.TURN_END;
  for (const key of Object.keys(state.cooldowns)) {
    state.cooldowns[key] = Math.max(0, state.cooldowns[key] - 1);
    if (state.cooldowns[key] === 0) delete state.cooldowns[key];
  }
  state.round += 1;
  if (state.enemies[state.selectedTargetIndex]?.hp <= 0) {
    const nextIdx = state.enemies.findIndex((e) => e.hp > 0);
    if (nextIdx >= 0) state.selectedTargetIndex = nextIdx;
  }
  state.phase = TURN_PHASES.TURN_START;
  return state;
}

/**
 * Execute a complete turn deterministically.
 * `onAnimate` is purely observational and never alters damage or resource outcomes.
 */
export async function executeTurn(state, { skill, targetIndex = state.selectedTargetIndex, onAnimate = null, rng = Math.random } = {}) {
  state.phase = TURN_PHASES.ACTION_SELECTION;
  state.selectedSkillId = skill?.id || null;
  state.phase = TURN_PHASES.TARGET_SELECTION;
  state.selectedTargetIndex = targetIndex;

  state.phase = TURN_PHASES.ACTION_VALIDATION;
  const check = validateSkillAction(state, skill, targetIndex);
  if (!check.ok) {
    state.phase = TURN_PHASES.ACTION_SELECTION;
    return { ok: false, reason: check.reason };
  }

  state.phase = TURN_PHASES.ANIMATION;
  if (typeof onAnimate === 'function') {
    await onAnimate({ phase: TURN_PHASES.ANIMATION, skill, targetIndex });
  }

  const hits = resolveSkillDamage(state, skill, targetIndex, rng);
  const reactions = resolveEnemyReactions(state);
  const statusTicks = processStatusEffects(state);
  endTurnAndAdvance(state);

  const summary = { ok: true, round: state.round, hits, reactions, statusTicks, result: state.result };
  state.history.push(summary);
  return summary;
}
