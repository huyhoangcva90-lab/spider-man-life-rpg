import { queryAllNotionPages } from '../../integrations/notion/NotionGameData.js';
import { NOTION_GAME_DATABASES } from '../../integrations/notion/NotionRecords.mjs';

export const notionId = value => String(value || '').replace(/^notion_/, '').replaceAll('-', '').toLowerCase();
const knownId = value => /^[0-9a-f]{32}$/.test(value);
const rich = field => (field?.rich_text || []).map(part => part.plain_text ?? part.text?.content ?? '').join('');
let snapshotPromise;

export function indexLifeCatalog(records) {
  const pages = new Map();
  const scenes = new Map();
  for (const record of records) {
    const id = notionId(record.id);
    if (!knownId(id) || pages.has(id) || !/^[a-z][a-z0-9_]+$/.test(record.sceneId)) throw Error('Invalid scene catalog');
    const existing = scenes.get(record.sceneId);
    if (existing && (existing.kind === 'city' || record.kind === 'city' || existing.profile !== record.profile)) throw Error('Duplicate scene');
    pages.set(id, record);
    if (!existing) scenes.set(record.sceneId, record);
  }
  return { pages, scenes, city: records.filter(record => record.kind === 'city'), syncedAt: null };
}

export function getLifeCatalog() {
  snapshotPromise ||= fetch(new URL('../../../data/life-scenes-v6.json', import.meta.url)).then(async response => {
    if (!response.ok) throw Error('Không tải được danh mục hoạt cảnh');
    return indexLifeCatalog((await response.json()).records);
  }).catch(error => { snapshotPromise = null; throw error; });
  return snapshotPromise;
}

export async function readLiveCityCatalog(snapshot, fetcher = fetch) {
  const pages = await queryAllNotionPages(NOTION_GAME_DATABASES.cityActivities, fetcher);
  const city = [];
  for (const page of pages) {
    if (page.archived || page.in_trash) continue;
    const fields = page.properties || {};
    const sceneId = rich(fields['Scene ID']);
    const known = snapshot.scenes.get(sceneId);
    const id = notionId(page.id);
    const mode = fields['Scene Mode']?.select?.name;
    if (!knownId(id) || !sceneId || !['Combat', 'Ambient'].includes(mode)) continue;
    const knownProfile = known?.kind === 'city' && known.mode === mode ? known.profile : null;
    city.push({ ...known, kind: 'city', id, sceneId, mode, cueName: known?.name,
      name: (Object.values(fields).find(field => field.type === 'title')?.title || []).map(part => part.plain_text ?? part.text?.content ?? '').join('') || sceneId,
      active: fields.Active?.checkbox === true, profile: mode === 'Combat' ? 'existing-combat' : knownProfile || 'neutral',
      evidence: fields['Evidence Type']?.select?.name || null,
      suitGroup: fields['Suit Group']?.select?.name || 'Civilian' });
  }
  if (!city.length || new Set(city.map(row => row.id)).size !== city.length) throw Error('Notion chưa trả danh mục City hợp lệ');
  return { ...snapshot, city, syncedAt: new Date().toISOString() };
}

export function findLifeScene(catalog, objective, activity) {
  const record = objective?.record;
  const pickCity = ids => (ids || []).map(notionId).map(id => catalog.city.find(row => row.id === id && row.active)).find(Boolean);
  const scenesFor = ids => (ids || []).map(notionId).map(id => catalog.pages.get(id)).find(Boolean);
  if (!record) return activity;
  if (record.sceneId) {
    const scene = catalog.scenes.get(record.sceneId);
    return scene && scene.kind !== 'city' ? scene : activity;
  }
  return pickCity(record.cityActivityIds) || scenesFor(record.plannerIds) || scenesFor(record.habitIds)
    || (objective.kind === 'habits' || objective.kind === 'habitPlans' ? catalog.pages.get(notionId(record.rawId || record.id)) : null)
    || activity;
}

export function chooseActiveQuest(objectives) {
  const priority = new Map([['Main', 0], ['Story Quest', 0], ['Side', 1], ['Side Quest', 1], ['Daily', 2], ['Daily Quest', 2]]);
  const active = objectives.filter(item => item.record?.status === 'Active' && !item.presentation.done);
  return active.sort((a, b) => (priority.get(a.record.type) ?? 3) - (priority.get(b.record.type) ?? 3)
    || String(a.record.startedAt || '9999').localeCompare(String(b.record.startedAt || '9999'))
    || a.id.localeCompare(b.id))[0] || null;
}
