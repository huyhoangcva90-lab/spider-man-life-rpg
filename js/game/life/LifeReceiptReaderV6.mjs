import { queryAllNotionPages } from '../../integrations/notion/NotionGameData.js';
import { GAME_LOG_DATABASE_ID, HERO_PAGE_ID } from '../../integrations/notion/NotionGameAuthority.mjs';
import { notionValue } from '../../integrations/notion/NotionRecords.mjs';
import { notionId } from './LifeCatalogV6.mjs';
import { dateInVietnam, pizzaCombo } from './LifeEvidenceV6.mjs';
import { vietnamDay } from '../../core/GameDay.mjs';

const heroId = notionId(HERO_PAGE_ID);
const compactQuest = id => `quest:${id}:claim`;
const dottedQuest = id => compactQuest(id.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'));

export const lifeReceiptScope = (quest, combat) => {
  const key = quest?.v6?.rewardKey;
  const id = notionId(quest?.id);
  if (!key || !/^[a-f0-9]{32}$/.test(id)) return null;
  const battleId = combat ? quest.v6.battleId : null;
  const missionId = combat && quest.missionIds?.length === 1 ? notionId(quest.missionIds[0]) : null;
  if (combat && (!battleId || !missionId)) return null;
  return { heroId, key, id, battleId, missionId };
};

export async function readLifeReceipts(scope, fetcher = fetch) {
  const keys = [{ property: 'Activity Reward Key', rich_text: { equals: scope.key } },
    ...[compactQuest(scope.id), dottedQuest(scope.id)].map(key => ({ property: 'Source Event Key', rich_text: { equals: key } }))];
  if (scope.battleId) keys.push({ property: 'Battle ID', rich_text: { equals: scope.battleId } });
  const pages = await queryAllNotionPages(GAME_LOG_DATABASE_ID, fetcher, {
    and: [{ property: 'Hero', relation: { contains: HERO_PAGE_ID } }, { property: 'Mode', select: { equals: 'Live' } }, { or: keys }]
  });
  const rows = [];
  for (const page of pages) {
    if (page.archived || page.in_trash) continue;
    const props = page.properties || {};
    const get = key => notionValue(props[key]);
    if (props.Hero?.has_more || props.Mission?.has_more) throw Error('Quan hệ biên nhận chưa đầy đủ');
    const heroes = get('Hero') || [];
    if (heroes.length !== 1 || notionId(heroes[0]) !== heroId || get('Mode') !== 'Live') continue;
    const rawKey = get('Activity Reward Key');
    const legacy = get('Source Event Key');
    const battleId = get('Battle ID');
    const missions = get('Mission') || [];
    const event = get('Event Key');
    const battleResult = scope.battleId && scope.battleId === battleId && missions.length === 1
      && notionId(missions[0]) === scope.missionId && ['Victory','Mission Completed','Defeat'].includes(event);
    if (rawKey !== scope.key && ![compactQuest(scope.id), dottedQuest(scope.id)].includes(legacy) && !battleResult) continue;
    rows.push({ id: page.id, heroId, mode: 'Live', key: scope.key, status: get('Resolution Status'),
      battleId, missionId: missions.length === 1 ? notionId(missions[0]) : null, event, day: dateInVietnam(get('Date')) });
  }
  return { rows, scope: { ...scope, complete: true } };
}

export async function readPizzaCombo(activity, fetcher = fetch, day = vietnamDay()) {
  if (activity?.sceneId !== 'pizza_delivery' || !activity.active) return null;
  const pages = await queryAllNotionPages(GAME_LOG_DATABASE_ID, fetcher, { and: [
    { property: 'Hero', relation: { contains: HERO_PAGE_ID } },
    { property: 'City Activity', relation: { contains: activity.id } },
    { property: 'Mode', select: { equals: 'Live' } },
    { property: 'Resolution Status', select: { equals: 'Applied' } },
    { property: 'Date', date: { on_or_after: `${day}T00:00:00+07:00` } }
  ] });
  return pizzaCombo(pages.filter(page => !page.archived && !page.in_trash).map(page => {
    const props = page.properties || {};
    const get = key => notionValue(props[key]);
    const hero = get('Hero') || [];
    return { heroId: hero.length === 1 && !props.Hero?.has_more ? notionId(hero[0]) : null, mode: get('Mode'),
      status: get('Resolution Status'), day: dateInVietnam(get('Date')), key: get('Activity Reward Key'),
      activity: (get('City Activity') || []).map(notionId).includes(activity.id) ? 'pizza_delivery' : null };
  }), heroId, day);
}
