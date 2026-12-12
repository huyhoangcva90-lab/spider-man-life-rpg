import { cleanId, relationIds } from '../../js/integrations/notion/NotionGameAuthority.mjs';

export function encounterWaves(mission) {
  const waves = [];
  for (let number = 1; number <= 6; number++) {
    const enemyIds = relationIds(mission?.[`Wave ${number}`]);
    if (enemyIds.length) waves.push({number, enemyIds});
  }
  return waves;
}

export function nextEncounterWave(mission, wave, enemies) {
  if (!mission || !['Available','In Progress'].includes(mission.Status)) return null;
  const waves = encounterWaves(mission);
  const current = waves.find(entry => entry.number === wave);
  const normalize = ids => [...new Set(ids.map(cleanId))].sort().join(',');
  if (!current || normalize(current.enemyIds) !== normalize(enemies.map(enemy => enemy.id))) return null;
  return waves.find(entry => entry.number > wave) || null;
}
