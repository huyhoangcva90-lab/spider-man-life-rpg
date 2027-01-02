import { vietnamDay } from '../../core/GameDay.mjs';

const positive = value => Number.isFinite(value) && value > 0;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
export function dateInVietnam(value) {
  if (typeof value !== 'string') return null;
  const time = new Date(value);
  if (!Number.isFinite(+time)) return null;
  if (dayPattern.test(value)) return time.toISOString().slice(0, 10) === value ? value : null;
  return /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? vietnamDay(time) : null;
}

export function eligibleTask(task) {
  return task?.gameEnabled === true && !task.archived && !task.inTrash
    && ![task.status, task.calendar].some(value => /^cancel(?:ed|led)$/i.test(value || ''));
}

export function pizzaOrder(task, catalogEntry) {
  if (catalogEntry?.sceneId !== 'pizza_delivery' || catalogEntry.active !== true) return { state: 'disabled' };
  if (!eligibleTask(task) || !positive(task.plannedMinutes) || task.plannedMinutes > 15 || !task.id) return { state: 'ineligible' };
  return { state: task.done === true && task.status === 'Done' ? 'evidence-pending' : 'route', key: `task:${String(task.id).replaceAll('-', '')}` };
}

export function verifiedFocusMinutes(tasks, startDay, endDay, now = new Date()) {
  if (!dateInVietnam(startDay) || !dateInVietnam(endDay) || startDay > endDay) return null;
  let total = 0;
  const seen = new Set();
  for (const task of tasks) {
    const id = String(task.id || '').replaceAll('-', '');
    if (!id || seen.has(id) || !eligibleTask(task) || task.done !== true || task.status !== 'Done') continue;
    const start = dateInVietnam(task.startedAt), end = dateInVietnam(task.endedAt);
    const duration = (Date.parse(task.endedAt) - Date.parse(task.startedAt)) / 60000;
    if (!start || !end || start < startDay || end > endDay || !(duration > 0) || Date.parse(task.endedAt) > +now) continue;
    if (!positive(task.deepWorkMinutes) || !positive(task.verifiedMinutes) || task.deepWorkMinutes > task.verifiedMinutes || task.verifiedMinutes > duration) continue;
    seen.add(id);
    total += task.deepWorkMinutes;
  }
  return total;
}

export function closedAbstinence(occurrences, explicit, day, today = vietnamDay()) {
  if (!dateInVietnam(day) || day >= today || !Array.isArray(occurrences) || !Array.isArray(explicit)) return false;
  return explicit.includes(day) && !occurrences.includes(day);
}

export function countAnkiReviews(rows, day, now = new Date()) {
  if (dateInVietnam(day) !== day) throw Error('Invalid review day');
  return new Set(rows.filter(row => Array.isArray(row) && Number.isSafeInteger(row[0]) && row[0] > 0 && row[0] <= +now
    && Number.isSafeInteger(row[1]) && row[1] > 0 && [1, 2, 3, 4].includes(row[3])
    && dateInVietnam(new Date(row[0]).toISOString()) === day).map(row => row[1])).size;
}

export function appliedReceipt(receipts, scope) {
  if (!scope.heroId || !scope.key || !scope.complete) return null;
  const matches = receipts.filter(row => row.heroId === scope.heroId && row.key === scope.key && row.mode === 'Live');
  if (matches.length !== 1 || matches[0].status !== 'Applied') return null;
  const result = matches[0];
  if (scope.battleId && (result.battleId !== scope.battleId || !scope.missionId || result.missionId !== scope.missionId)) return null;
  return result;
}

export function pizzaCombo(receipts, heroId, day) {
  if (!heroId || !dateInVietnam(day)) return 0;
  return new Set(receipts.filter(row => row.heroId === heroId && row.mode === 'Live' && row.status === 'Applied'
    && row.activity === 'pizza_delivery' && row.day === day && row.key).map(row => row.key)).size;
}

export function inspectAnkiSummary(value, now = new Date()) {
  const observedDay = dateInVietnam(value?.observedAt);
  if (value?.source !== 'Anki Desktop' || value?.status !== 'pending-review'
    || !observedDay || !value.observedAt.includes('T') || dateInVietnam(value.date) !== value.date
    || value.date > observedDay || Date.parse(value.observedAt) > +now
    || !Number.isSafeInteger(value.reviewedCards) || value.reviewedCards < 0) throw Error('Bản tóm tắt Anki không hợp lệ.');
  return { day: value.date, reviewedCards: value.reviewedCards };
}
