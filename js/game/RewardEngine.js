export class RewardEngine {
  constructor(rewardRegistry) {
    this.rewards = rewardRegistry;
  }

  apply(rewardId, state, rewardMultiplier = 1) {
    const table = this.rewards.get(rewardId);
    if (!table) return { rewardId, applied: [], warning: 'REWARD TABLE MISSING' };
    const applied = [];
    const summary = { xp: 0, coins: 0, skillPoints: 0, items: [] };

    table.guaranteed.forEach((entry) => {
      const amount = ['XP', 'WEB_COINS'].includes(entry.type) ? Math.max(1, Math.round(entry.amount * rewardMultiplier)) : entry.amount;
      if (entry.type === 'XP') {
        this.gainXp(state.progression, amount);
        summary.xp += amount;
      } else if (entry.type === 'WEB_COINS') {
        state.progression.coins += amount;
        summary.coins += amount;
      } else if (entry.type === 'SKILL_POINT') {
        state.progression.skillPoints += amount;
        summary.skillPoints += amount;
      } else if (entry.type === 'ALLY_AFFINITY') {
        state.allyAffinity[entry.allyId] = (state.allyAffinity[entry.allyId] || 0) + amount;
      } else if (entry.type === 'ITEM') {
        const current = state.inventory[entry.itemId]?.count || 0;
        if (entry.unique && current > 0) return;
        state.inventory[entry.itemId] = { name: entry.name, count: entry.unique ? 1 : current + amount, unique: Boolean(entry.unique) };
        summary.items.push({ id: entry.itemId, name: entry.name, amount });
      }
      applied.push({ ...entry, amount });
    });
    return { rewardId, applied, ...summary };
  }

  gainXp(progression, amount) {
    // Imported saves must not turn a reward into an endless level-up loop.
    const next = {
      xp: progression.xp,
      totalXp: progression.totalXp ?? 0,
      level: progression.level,
      skillPoints: progression.skillPoints,
      xpToNext: progression.xpToNext
    };
    const validAmount = (value) => Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
    if (!validAmount(amount) || !Object.values(next).every(validAmount) ||
        !Number.isSafeInteger(next.xpToNext) || next.xpToNext < 1 ||
        !Number.isSafeInteger(next.level) || next.level < 1 ||
        !Number.isSafeInteger(next.skillPoints)) {
      throw new Error('Invalid XP progression');
    }
    next.xp += amount;
    next.totalXp += amount;
    while (next.xp >= next.xpToNext) {
      next.xp -= next.xpToNext;
      next.level += 1;
      next.skillPoints += 1;
      next.xpToNext = Math.round(next.xpToNext * 1.28);
    }
    if (!Object.values(next).every(validAmount)) throw new Error('XP progression exceeds supported range');
    Object.assign(progression, next);
  }
}
