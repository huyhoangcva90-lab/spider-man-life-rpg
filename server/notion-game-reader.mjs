import { HERO_PAGE_ID, GAME_LOG_DATABASE_ID, publicGameRecord, propertyValue, relationIds, skillIds, gadgetIds, cleanId } from '../js/integrations/notion/NotionGameAuthority.mjs';
import {encounterWaves,finalMissionVictory,nextEncounterWave} from './v4/encounter.mjs';
import {missionRewardAmounts} from './v4/mission-reward.mjs';
import {localDay} from './v4/combat.mjs';

// Server-side owner-approved display. No arbitrary IDs/paths, private tasks or writes.
export async function readNotionGameState(token, { fetcher = fetch } = {}) {
  const headers = { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' };
  let nextRequestAt = 0;
  async function request(path, body) {
    const startAt = Math.max(Date.now(), nextRequestAt);
    nextRequestAt = startAt + 350;
    if (startAt > Date.now()) await new Promise((resolve) => setTimeout(resolve, startAt - Date.now()));
    const response = await fetcher(`https://api.notion.com/v1/${path}`, { method: body ? 'POST' : 'GET', headers, signal:AbortSignal.timeout(25000), ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok) throw new Error(`Notion game display HTTP ${response.status}`);
    return response.json();
  }
  const data = { metadata: { source: 'Notion', syncedAt: new Date().toISOString() } };
  const heroPage=await request(`pages/${HERO_PAGE_ID}`);
  data.profile = publicGameRecord(heroPage, 'profile');
  const resetDate=heroPage.properties['Energy Reset Date'];
  if(resetDate?.type==='date'){
    const day=localDay(),uses=propertyValue(heroPage.properties['Gadget Uses Today']);
    data.dailyEnergy={day,resetDay:propertyValue(resetDate),budget:propertyValue(heroPage.properties['Daily Energy']),
      gadgetUses:propertyValue(heroPage.properties['Gadget Usage Date'])===day&&Number.isSafeInteger(uses)?uses:null};
  }
  let runtime;
  if(data.profile['Writer Owner']==='spider-v4.1')try{runtime=JSON.parse((heroPage.properties['Battle State']?.rich_text||[]).map(t=>t.plain_text||t.text?.content||'').join(''));}catch{}
  const seen = new Map();
  async function records(kind, ids) {
    const unique = [...new Set(ids.map(cleanId))].filter(Boolean);
    data[kind] = await Promise.all(unique.map(async (id) => {
      if (!seen.has(id)) seen.set(id, request(`pages/${id}`));
      return publicGameRecord(await seen.get(id), kind);
    }));
  }
  const p = data.profile;
  const confirmedRuntime=runtime?.version==='spider-v4.1'&&runtime.battleId===p['Battle ID'];
  if(confirmedRuntime){
    const actor=a=>({id:a.id,cooldowns:Object.fromEntries(Object.entries(a.cooldowns||{}).filter(([,v])=>Number.isSafeInteger(v)&&v>=0)),effects:(a.effects||[]).map(e=>({
      id:e.id,name:e.name,remaining:e.remaining,meter:e.meter,stacks:e.stacks,potency:e.potency,
      ...(e.name==='Frozen'?{skipPending:e.skipPending===true,critPending:e.critPending===true}:{}),
    })),
      ...(Number.isFinite(a.breakMax)&&a.breakMax>0?{breakMax:a.breakMax,breakMeter:a.breakMeter??0}:{})});
    data.runtime={battleId:runtime.battleId,day:runtime.day,closed:runtime.closed===true,hero:actor(runtime.hero),enemies:runtime.enemies.map(actor),formSkillIds:relationIds(runtime.formSkills?.map(skill=>skill.id))};
  }
  await Promise.all([records('missions',relationIds(p['🚨 Missions'])),records('skills',[...skillIds(p),...(data.runtime?.formSkillIds||[])]),records('gadgets',gadgetIds(p)),records('suits',relationIds(p['Equipped Suit'])),records('badges',relationIds(p['🎖️ Badges & Medals']))]);
  if(confirmedRuntime)for(const skill of data.skills){
    const formSkill=runtime.formSkills?.find(item=>cleanId(item.id)===cleanId(skill.id));
    if(formSkill)Object.assign(skill,{'Skill Type':formSkill.type,Target:formSkill.target,'BP Cost':formSkill.bp,'Focus Cost':formSkill.focus,Cooldown:formSkill.cooldown,'Cost Ready':formSkill.ready});
  }
  const mission=data.missions.length===1?data.missions[0]:null;
  if(confirmedRuntime&&mission&&finalMissionVictory(runtime,mission.id,encounterWaves(mission).at(-1))){
    const amounts=missionRewardAmounts(mission,runtime);
    data.runtime.missionReward={status:mission['Reward State'],mode:runtime.missionMode?.name,amounts};
  }
  if(confirmedRuntime&&mission&&runtime.day===localDay()&&runtime.status==='Victory'&&(!runtime.missionId||cleanId(runtime.missionId)===cleanId(mission.id))){
    data.runtime.nextWave=nextEncounterWave(mission,runtime.wave??p['Current Wave'],runtime.enemies)?.number??null;
  }
  await Promise.all([
    records('enemies',[...relationIds(p['👹 Bosses & Minion']),...data.missions.flatMap(m=>[
      ...relationIds(m['Bosses & Minions']),...encounterWaves(m).flatMap(wave=>wave.enemyIds)
    ]),...(confirmedRuntime?runtime.enemies.map(enemy=>enemy.id):[])]),
    records('maps',[...relationIds(p['Current Map']),...data.missions.flatMap(m=>relationIds(m['Arena Map']))])
  ]);
  if(runtime?.version==='spider-v4.1'&&runtime.battleId===p['Battle ID'])for(const enemy of data.enemies){const instance=runtime.enemies?.find(e=>cleanId(e.id)===cleanId(enemy.id));if(instance){enemy['Current HP']=instance.hp;if(Number.isFinite(instance.maxHp))enemy['Max HP']=instance.maxHp;}}
  const logFilters=[{ property: 'Hero', relation: { contains: HERO_PAGE_ID } },{ or: [{ property: 'Combat Skill', relation: { is_not_empty: true } }, { property: 'Boss Skill', relation: { is_not_empty: true } },{property:'Source Event Key',rich_text:{starts_with:'combat-v4:'}},{property:'Source Event Key',rich_text:{starts_with:'mission:'}}] }];
  if(typeof p['Battle ID']==='string'&&p['Battle ID'].trim())logFilters.push({property:'Battle ID',rich_text:{equals:p['Battle ID']}});
  const logs = await request(`databases/${GAME_LOG_DATABASE_ID}/query`, { page_size: 30, filter: { and: logFilters }, sorts: [{ timestamp: 'created_time', direction: 'descending' }] });
  data.logs = logs.results.map((page) => publicGameRecord(page, 'logs'));
  data.metadata.logsWindowTruncated=!!logs.has_more;
  return data;
}
