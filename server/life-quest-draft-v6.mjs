import { dateInVietnam, eligibleTask } from '../js/game/life/LifeEvidenceV6.mjs';
import { notionId } from '../js/game/life/LifeCatalogV6.mjs';

// Draft only. There is deliberately no Notion transport or claim operation here.
export function draftDailyQuests({ day, heroId, habits, existing, catalogComplete }) {
  if (!catalogComplete || dateInVietnam(day) !== day || !/^[a-f0-9]{32}$/.test(notionId(heroId))) return [];
  const eligible = habits.filter(habit => {
    const id = notionId(habit.id);
    if (!/^[a-f0-9]{32}$/.test(id) || habit.gameEnabled !== true || habit.archived || !['Critical','High'].includes(habit.priority)
      || ['Pause','Want to form'].includes(habit.status) || (habit.startsOn && (!dateInVietnam(habit.startsOn) || dateInVietnam(habit.startsOn) > day))) return false;
    // dueDate is a date-specific observation, not a fabricated weekly schedule.
    return (habit.plans || []).some(plan => !plan.archived && dateInVietnam(plan.start) && dateInVietnam(plan.end)
      && dateInVietnam(plan.start) <= day && day < dateInVietnam(plan.end) && plan.due === true && plan.dueDate === day)
      || habit.standalone === true && habit.due === true && habit.dueDate === day;
  });
  const emitted = new Set();
  const drafts = [];
  for (const habit of eligible) {
    const habitId = notionId(habit.id);
    const instanceKey = `daily:${habitId}:${day}`;
    const rewardKey = `habit:${habitId}:${day}`;
    if (emitted.has(instanceKey) || existing.some(row => row.instanceKey === instanceKey || row.rewardKey === rewardKey
      || dateInVietnam(row.day) === day && notionId(row.heroId) === notionId(heroId) && (row.habitIds || []).map(notionId).includes(habitId))) continue;
    emitted.add(instanceKey);
    drafts.push({ instanceKey, rewardKey, day, deadline: `${day}T23:59:59+07:00`, heroId: notionId(heroId), habitId,
      evidenceType: habit.evidenceType || 'Habit', rewardReady: false });
  }
  return drafts;
}

export function draftSideQuest(task, { day, heroId, knownRewardKeys }) {
  const taskId = notionId(task?.id);
  if (!eligibleTask(task) || task.done !== false || !/^[a-f0-9]{32}$/.test(taskId)
    || dateInVietnam(day) !== day || !/^[a-f0-9]{32}$/.test(notionId(heroId)) || !(knownRewardKeys instanceof Set)) return null;
  const occurrence = task.occurrenceId;
  if (task.repeats && !/^[a-zA-Z0-9_-]{1,80}$/.test(occurrence || '')) return null;
  const instanceKey = `task:${taskId}${occurrence ? `:${occurrence}` : ''}`;
  const relatedHabit = task.canonicalHabitId ? notionId(task.canonicalHabitId) : null;
  if (relatedHabit && !/^[a-f0-9]{32}$/.test(relatedHabit)) return null;
  const rewardKey = relatedHabit ? `habit:${relatedHabit}:${day}` : instanceKey;
  if (knownRewardKeys.has(rewardKey)) return null;
  return { instanceKey, rewardKey, taskId, heroId: notionId(heroId), day, rewardReady: false };
}
