import {encounterWaves,relationIds,sameId} from '../integrations/notion/NotionGameAuthority.mjs';
import {combatResolution} from './CombatLogPlayback.mjs';

// Presentation only: every slot, wave and outcome must already exist in Notion.
export function skillLoadout(profile={},catalog=[]){
 return Object.keys(profile).filter(key=>/^Skill Slot \d+$/.test(key)).sort((a,b)=>Number(a.match(/\d+/)[0])-Number(b.match(/\d+/)[0])).map(slot=>({slot,items:(Array.isArray(profile[slot])?profile[slot]:[]).map(id=>({id,record:catalog.find(record=>sameId(record.id,id))||null}))}));
}
export const MISSION_WAVES=[['Turn 1 (Wave 1)','ĐỢT 1'],['Turn 2 (Wave 2)','ĐỢT 2'],['Turn 3 (Boss / Climax)','BOSS / CAO TRÀO'],['Turn 4 (Bonus / Phase 2)','ĐỢT BỔ SUNG']];
export function missionBrief(mission,enemies=[],targets=enemies){
 const configured=encounterWaves(mission);
 const planned=[...relationIds(mission?.['Bosses & Minions']),...configured.flatMap(wave=>wave.enemyIds)];
 const waveText=value=>Array.isArray(value)?value.map(id=>enemies.find(enemy=>sameId(enemy.id,id))?.Boss||'Đối thủ chưa tải · xem trong Notion').join(' · '):typeof value==='string'?value.trim():'';
 const waves=configured.length?configured.map(({number,enemyIds})=>({label:'ĐỢT '+number,text:waveText(enemyIds)})):
  MISSION_WAVES.map(([field,label])=>({label,text:waveText(mission?.[field])})).filter(wave=>wave.text);
 return {waves,mismatch:planned.length>0&&targets.some(enemy=>!planned.some(id=>sameId(id,enemy.id)))};
}
export function combatLogView(log={},enemies=[]){
 const resolution=combatResolution(log),boss=!(log['Combat Skill']||[]).length&&(log['Boss Skill']||[]).length>0;
 const damage=boss?log['Boss Direct Damage']:log['Direct Damage'];
 return {pending:resolution!=='applied',resolution,targets:(log['👹 Bosses & Minion']||[]).map(id=>enemies.find(enemy=>sameId(id,enemy.id))).filter(Boolean),outcome:log.Outcome||log['Boss Outcome']||log['Resolution Status']||'Chưa xác nhận',damage:Number.isFinite(damage)?damage:null};
}
