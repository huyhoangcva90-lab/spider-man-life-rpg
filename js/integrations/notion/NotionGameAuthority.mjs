// The web is a display. Only Notion determines selected skills and combat outcomes.
export const HERO_PAGE_ID = '3d2d7876-36c6-8160-915e-cd84c823577f';
export const GAME_LOG_DATABASE_ID = 'd16b025b84594aa98c9df1856e5e8d48';
export const cleanId = (id) => String(id || '').replace(/-/g, '').toLowerCase();
export const sameId = (a, b) => Boolean(a && b && cleanId(a) === cleanId(b));
export const relationIds = (value) => Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
export const linkedRecords = (records, ids) => relationIds(ids).map((id) => (records || []).find((record) => sameId(record.id, id))).filter(Boolean);
export const skillIds = (profile) => [...new Set(Object.entries(profile || {}).filter(([key]) => /^(Skill Slot \d+|Skills|Combat Skills|Ultimate)$/i.test(key)).flatMap(([, ids]) => relationIds(ids)))];
export const gadgetIds = profile => [1,2].flatMap(slot=>relationIds(profile?.[`Gadgets Slot ${slot}`]));
export function encounterWaves(mission) {
  const waves = [];
  for (let number = 1; number <= 6; number++) {
    const enemyIds = relationIds(mission?.[`Wave ${number}`]);
    if (enemyIds.length) waves.push({ number, enemyIds });
  }
  return waves;
}
export const logFingerprint = (log) => log ? JSON.stringify([log.id, log['Resolution Status'], log.Outcome, log['Boss Outcome'], log['Direct Damage'], log['Boss Direct Damage'], log['HP Δ'], log['Enemy HP Δ']]) : '';

// Public scope explicitly approved by the owner: selected game state only.
export const GAME_FIELDS = {
  profile: ['Hero', 'Level', 'Exp', 'HP', 'Max HP', 'Energy', 'Max Energy', 'Focus', 'Barrier', 'Battle Status', 'Battle ID', 'Battle Point', 'Combat Turn', 'Current Wave', 'Engine Enabled', 'Writer Owner', 'Equipped Suit', 'Current Map', '🎖️ Badges & Medals', '👹 Bosses & Minion', '🚨 Missions'],
  skills: ['Skill', 'Description', 'Skill Type', 'Target', 'Energy Cost', 'BP Cost', 'Focus Cost', 'Cost Ready', 'Cooldown', 'image', 'Animation Key', 'Animation Effect', 'Animation Source'],
  suits: ['Suit', 'Image', 'Suit Preview'],
  // The owner separately requested the selected Notion map to drive the public app.
  maps: ['Map', 'Map Key', 'District', 'Weather', 'Battle Background', 'Battle Pixel Background'],
  gadgets: ['Gadget', 'Description', 'Gameplay Effect', 'Image', 'Charges', 'Status', 'Rules Ready', 'Uses Left', 'Stock', 'Combat Skill', 'Combat Target', 'Off-turn', 'Gadget Use'],
  badges: ['Medal', 'Image', 'Requirement', 'Unlocked', 'Equipped'],
  missions: ['Encounter', 'Status', 'Arena Map', 'Bosses & Minions', 'Wave 1', 'Wave 2', 'Wave 3', 'Wave 4', 'Wave 5', 'Wave 6', 'Reward Ready', 'Reward State', 'Reward XP', 'Reward Gold', 'Turn 1 (Wave 1)', 'Turn 2 (Wave 2)', 'Turn 3 (Boss / Climax)', 'Turn 4 (Bonus / Phase 2)'],
  enemies: ['Boss', 'Image', 'Idle Pose', 'Spider Battle Sprite', 'Spider Battle Idle', 'Max HP', 'Current HP', 'HP - (1)', 'ATK', 'DEF', 'Enemy Role', 'Enemy Class', 'Combat Turn'],
  logs: ['Turn', 'Battle ID', 'Source Event Key', 'Mode', 'Combat Skill', 'Boss Skill', '👹 Bosses & Minion', 'Outcome', 'Boss Outcome', 'Resolution Status', 'Direct Damage', 'Boss Direct Damage', 'Effect Tick Damage', 'HP Δ', 'EXP Δ', 'Gold Δ', 'Energy Δ', 'Battle Point Δ', 'Focus Δ', 'Enemy HP Δ']
};

export function propertyValue(property) {
  if (!property) return null;
  const text = (parts) => (parts || []).map((part) => part.plain_text || part.text?.content || '').join('');
  switch (property.type) {
    case 'title': return text(property.title);
    case 'rich_text': return text(property.rich_text);
    case 'number': return property.number;
    case 'date': return property.date?.start ?? null;
    case 'checkbox': return property.checkbox;
    case 'formula': return property.formula?.number ?? property.formula?.string ?? property.formula?.boolean ?? null;
    case 'select': return property.select?.name || '';
    case 'status': return property.status?.name || '';
    case 'multi_select': return (property.multi_select || []).map((item) => item.name);
    case 'relation': return (property.relation || []).map((item) => item.id);
    case 'rollup': return property.rollup?.type==='number'?property.rollup.number:null;
    case 'files': return property.files?.[0]?.external?.url || property.files?.[0]?.file?.url || '';
    default: return null;
  }
}

export function publicGameRecord(page, kind) {
  const allowed = new Set(GAME_FIELDS[kind] || []);
  const entries = Object.entries(page.properties || {}).filter(([key]) => allowed.has(key) || (kind === 'profile' && /^(Skill|Gadgets) Slot \d+$/.test(key)));
  const actorCode=kind==='enemies'?String(propertyValue(page.properties?.Notes)||'').match(/mã nội bộ ([a-zA-Z0-9]+)/)?.[1]:null;
  let combat;
  if(kind==='logs'&&String(propertyValue(page.properties?.['Source Event Key'])||'').startsWith('combat-v4:'))try{
    const raw=JSON.parse(propertyValue(page.properties?.['Combat Result'])||'null');
    if(raw){combat={};for(const [key,fields]of Object.entries({hits:['targetId','skillId','outcome','damage','absorbed','accuracy','dodgeChance'],counters:['attackerId','targetId','skillId','outcome','damage','absorbed','accuracy','dodgeChance'],effectEvents:['targetId','name','potency','remaining','stacks','meter','maxMeter','threshold','consumed','energyLoss'],ticks:['targetId','name','damage','healing'],skipped:['targetId','reason']}))combat[key]=(Array.isArray(raw[key])?raw[key]:[]).slice(0,100).map(row=>Object.fromEntries(fields.filter(k=>['string','number','boolean'].includes(typeof row?.[k])).map(k=>[k,row[k]])));}
  }catch{}
  return { id: page.id, sourceUrl: `https://www.notion.so/${cleanId(page.id)}`, ...(kind==='logs'&&page.created_time?{createdAt:page.created_time}:{}),...(actorCode?{actorCode}:{}),...(combat?{combat}:{}), ...Object.fromEntries(entries.map(([key, value]) => [key, propertyValue(value)])) };
}

export function selectedGameView(data) {
  const profile = data.profile || {};
  const missions = linkedRecords(data.missions, profile['🚨 Missions']);
  const heroEnemyIds = relationIds(profile['👹 Bosses & Minion']);
  return {
    profile,
    skills: linkedRecords(data.skills, skillIds(profile)),
    suit: linkedRecords(data.suits, profile['Equipped Suit'])[0] || null,
    map: linkedRecords(data.maps, missions.length===1&&missions[0]['Arena Map']?.length?missions[0]['Arena Map']:profile['Current Map'])[0] || null,
    badges: linkedRecords(data.badges, profile['🎖️ Badges & Medals']),
    missions,
    enemies: linkedRecords(data.enemies, data.runtime?.battleId===profile['Battle ID']&&data.runtime?.enemies?.length?data.runtime.enemies.map(enemy=>enemy.id):heroEnemyIds.length ? heroEnemyIds : [...new Set(missions.flatMap(mission => relationIds(mission['Bosses & Minions'])))])
  };
}
