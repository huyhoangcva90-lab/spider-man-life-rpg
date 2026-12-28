import { HERO_PAGE_ID, cleanId, propertyValue, sameId } from '../../js/integrations/notion/NotionGameAuthority.mjs';
import { DAILY_DATABASE_ID } from '../../js/integrations/notion/NotionHabitHistory.mjs';
import { NOTION_GAME_DATABASES } from '../../js/integrations/notion/NotionRecords.mjs';
import { fail, localDay } from './combat.mjs';
import { relation } from './quest.mjs';

export const STREAK_MILESTONES = [3, 7, 14, 30];

function shiftDay(day, offset) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export async function makeStreakPlan(call, input, findReceipt) {
  const habitId = cleanId(input.habitId);
  const { day } = input;
  const date = new Date(day + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day || day > localDay()) {
    throw fail('Ngày ghi streak không hợp lệ.');
  }
  const habit = await call('/v1/pages/' + habitId);
  if (habit.archived || habit.in_trash || !sameId(habit.parent?.database_id, NOTION_GAME_DATABASES.habits)) {
    throw fail('Habit không còn thuộc bảng đang dùng.');
  }
  const sourceKey = `habit-streak:${habitId}:${day}`;
  const receipt = await findReceipt(sourceKey);
  if (receipt) return { replayedLog: receipt };

  const oldest = shiftDay(day, -STREAK_MILESTONES.at(-1));
  const daily = await call('/v1/databases/' + DAILY_DATABASE_ID + '/query', 'POST', {
    page_size: 100,
    filter: { and: [
      { property: 'Date', date: { on_or_after: oldest } },
      { property: 'Date', date: { on_or_before: day } },
    ] },
  });
  if (!Array.isArray(daily.results) || daily.has_more) throw fail('Chưa xác nhận đủ lịch sử streak.');
  const seen = new Set();
  const checked = new Set();
  for (const row of daily.results) {
    if (row.archived || row.in_trash) continue;
    const date = propertyValue(row.properties?.Date);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '') && date >= oldest && date <= day;
    if (!sameId(row.parent?.database_id, DAILY_DATABASE_ID) || !validDate || seen.has(date)) {
      throw fail('Cần đối chiếu ngày check-in trước khi ghi streak.');
    }
    seen.add(date);
    if ((await relation(call, row, 'Habits')).includes(habitId)) checked.add(date);
  }
  let days = 0;
  while (checked.has(shiftDay(day, -days))) days++;
  if (!STREAK_MILESTONES.includes(days)) throw fail('Ngày check-in này chưa đạt mốc streak.');
  return { kind: 'habit-streak', sourceKey, habitId, day, days, heroId: HERO_PAGE_ID };
}
