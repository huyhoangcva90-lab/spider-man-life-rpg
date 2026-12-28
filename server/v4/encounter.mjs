import { cleanId, encounterWaves, sameId } from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {VERSION} from './combat.mjs';

const rosterKey=ids=>ids.map(cleanId).sort().join(',');

export { encounterWaves };

export function nextEncounterWave(mission, wave, enemies) {
  if (!mission || !['Available','In Progress'].includes(mission.Status)) return null;
  const waves = encounterWaves(mission);
  const current = waves.find(entry => entry.number === wave);
  const normalize=ids=>rosterKey([...new Set(ids.map(cleanId))]);
  if (!current || normalize(current.enemyIds) !== normalize(enemies.map(enemy => enemy.id))) return null;
  return waves.find(entry => entry.number > wave) || null;
}

export function finalMissionVictory(state,missionId,lastWave){
  return !!lastWave&&state?.version===VERSION&&sameId(state.missionId,missionId)&&
    state.status==='Victory'&&state.wave===lastWave.number&&Array.isArray(state.enemies)&&
    state.enemies.length>0&&state.enemies.every(enemy=>enemy?.id&&enemy.hp===0)&&
    rosterKey(state.enemies.map(enemy=>enemy.id))===rosterKey(lastWave.enemyIds);
}
