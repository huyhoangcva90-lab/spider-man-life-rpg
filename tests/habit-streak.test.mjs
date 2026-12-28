import assert from 'node:assert/strict';
import test from 'node:test';
import { DAILY_DATABASE_ID } from '../js/integrations/notion/NotionHabitHistory.mjs';
import { NOTION_GAME_DATABASES } from '../js/integrations/notion/NotionRecords.mjs';
import { gameLogKind } from '../server/game-log-schema.mjs';
import { makeStreakPlan } from '../server/v4/habit-streak.mjs';
import { createLog, logProperties } from '../server/v4/notion.mjs';

const habitId = '1234567890abcdef1234567890abcdef';
const day = '2026-01-30';
const sourceKey = `habit-streak:${habitId}:${day}`;
const noReceipt = async () => null;
const row = (n, checked = true) => ({
  parent: { database_id: DAILY_DATABASE_ID },
  properties: {
    Date: { type: 'date', date: { start: '2026-01-' + String(n).padStart(2, '0') } },
    Habits: { type: 'relation', relation: checked ? [{ id: habitId }] : [] },
  },
});
const source = (rows) => async (path) => path.startsWith('/v1/pages/')
  ? { parent: { database_id: NOTION_GAME_DATABASES.habits } }
  : { results: rows, has_more: false };

test('records an exact milestone with a historical day count and no unearned reward', async () => {
  for (const days of [3, 7, 14, 30]) {
    const plan = await makeStreakPlan(source(Array.from({ length: days }, (_, i) => row(30 - i))), { habitId, day }, noReceipt);
    assert.equal(plan.days, days);
    assert.equal(plan.sourceKey, sourceKey);
    const op = { plan, input: { actionId: 'check-in' }, fingerprint: '{}' };
    const applied = logProperties(op, 'Applied');
    assert.equal(applied['Streak Days'].number, days);
    assert.equal(applied['Gem Δ'], undefined);
    assert.equal(applied['Gold Δ'], undefined);
    const result = await createLog(async (path, method, body) => ({ path, method, ...body }), op);
    assert.equal(result.path, '/v1/pages');
    assert.equal(result.properties.Habit.relation[0].id, habitId);
    assert.equal(result.properties.Date.date.start, day);
    assert.equal(gameLogKind({ key: sourceKey }), 'Streak Completed');
  }
});

test('gaps, a streak beyond a milestone, and conflicting history do not create a milestone', async () => {
  const input = { habitId, day };
  await assert.rejects(makeStreakPlan(source([row(30), row(29, false), row(28)]), input, noReceipt), /chưa đạt mốc/);
  await assert.rejects(makeStreakPlan(source([row(30), row(29), row(28), row(27)]), input, noReceipt), /chưa đạt mốc/);
  await assert.rejects(makeStreakPlan(source([row(30), row(30)]), input, noReceipt), /đối chiếu/);
});

test('returns the same receipt on a repeated check-in', async () => {
  const receipt = { id: 'original' };
  const result = await makeStreakPlan(source([]), { habitId, day }, async (key) => {
    assert.equal(key, sourceKey);
    return receipt;
  });
  assert.deepEqual(result, { replayedLog: receipt });
});
