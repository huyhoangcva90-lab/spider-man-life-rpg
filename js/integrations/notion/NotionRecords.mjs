import { parseHabitStreak } from './NotionHabitHistory.mjs';

export const TECH_SCALING_NODE='3e2d787636c68117adc9e0a405ac1079';

export const NOTION_GAME_DATABASES = {
  cityActivities: '82d6b20536254a23b4b9055c745a3463',
  masterCalendar: '272d787636c681d9ae35d494508b25d0',
  habits: '272d787636c681a29bf8e4d5e588e173',
  goals: '272d787636c681729e4df3566c0d933d',
  heroProfile: '312778043056440d9f8924eae4de7a67',
  arenaMaps: '2d74dc2af9b74b19b55d0d61172abc4b',
  suits: '81960105f430405990f3d3c88916d1a8',
  gadgets: 'e70aff2a0a0b4492bc4631e2753045f3',
  shop: 'af8d787636c68356bc358109eacafedc',
  inventory: '432d787636c681c792f3dbb8bc59cf33',
  combatSkills: '48d57df26e7540d4bf7c74ab40957ec2',
  skillTree: 'f9994d7a584d45b38fa993f3e9551c85',
  badges: 'a9cdb33816314ddfac39c23ba5a095df',
  spiderVerse: '58e3e157b3c14328bb3b8fa706138cd8',
  activeQuests: 'aaad787636c682b1a61b0119fca3398b',
  quests: '4f91990085d3423b8ae3b0a252d55fed',
  missions: '6af7b195bf744e9f9ee429c187a2667b',
  collectibles: '3d8d787636c681fa9ffdca8ad00e62f9',
  workoutPlans: '272d787636c6813cb980c9ec774fdee0',
  exerciseLogs: '272d787636c681a4b176fe8a43775c5f',
  cardioLogs: '272d787636c681bf8d0dd3631b206caa',
  sportLogs: '272d787636c681dc98e2ec70d12d2b2b',
  enemies: '12b9c24c0fa64eff8d1b199c7ee1b3c9',
  timeTracking: '272d787636c681cdb617d94cc1e5d501',
  journal: '272d787636c68155906fc936df1b6b9f'
};

export function notionValue(property) {
  if (!property) return null;
  if (property.type === 'formula') return property.formula?.number ?? property.formula?.string ?? null;
  if (property.type === 'title' || property.type === 'rich_text') return text(property);
  if (property.type === 'number') return property.number;
  if (property.type === 'date') return property.date?.start || null;
  if (property.type === 'checkbox') return property.checkbox;
  if (property.type === 'relation') return property.relation?.map((item) => item.id) || [];
  if (property.type === 'files') return property.files?.[0]?.file?.url || property.files?.[0]?.external?.url || null;
  if (property.type === 'select' || property.type === 'status' || property.type === 'multi_select') return named(property);
  return null;
}

export function normalizeNotionCatalogPage(page) {
  const values = Object.fromEntries(Object.entries(page.properties || {}).map(([key, property]) => [key, notionValue(property)]));
  return {
    ...values,
    id: page.id,
    createdAt: page.created_time || null,
    iconUrl: page.icon?.external?.url || page.icon?.file?.url || null,
    coverUrl: page.cover?.external?.url || page.cover?.file?.url || null,
    sourceUrl: page.url || ''
  };
}

const text = (property) => (property?.title || property?.rich_text || [])
  .map((part) => part.plain_text || part.text?.content || '').join('');
const named = (property) => property?.select?.name || property?.status?.name ||
  property?.multi_select?.map((item) => item.name).join(', ') || '';

// The existing Quest formulas can return booleans or the strings Done/Not Done.
// Missing or unconfigured formulas are unknown, never proof of completion.
export function questFormulaFlag(property) {
  if (typeof property?.formula?.boolean === 'boolean') return property.formula.boolean;
  const value = property?.formula?.string?.trim();
  return value === 'Done' ? true : value === 'Not Done' ? false : null;
}

export function normalizeNotionPage(page, kind) {
  const properties = page.properties || {};
  const titleProperty = properties.Name || properties.Title || properties.Task || properties.Habit ||
    Object.values(properties).find((property) => property?.type === 'title');
  const title = text(titleProperty) || 'Chưa có tên';
  const status = named(properties.Status);
  const base = { id: page.id, title, name: title, sourceUrl: page.url || '', editedAt: page.last_edited_time || null, imageUrl: notionValue(properties['Ảnh Quest']) || page.cover?.external?.url || page.cover?.file?.url || null };
  if (kind === 'quests') return {
    ...base, status, type: named(properties.Type),
    v6: { instanceKey: text(properties['Quest Instance Key']), evidenceType: named(properties['Evidence Type']),
      evidenceRef: text(properties['Evidence Ref']), verifiedAt: properties['Evidence Verified At']?.date?.start || null,
      rewardKey: text(properties['Activity Reward Key']), battleId: text(properties['Combat Instance ID']) },
    done: questFormulaFlag(properties.Done) === true || status === 'Complete',
    targetAmount: properties['Target Amount']?.number ?? null,
    currentAmount: properties['Current Amount']?.number ?? null,
    progressUnit: named(properties['Progress Unit']), difficulty:named(properties.Difficulty),
    repeatFrequency:properties['Repeat Frequency']?.number ?? null,repeatUnit:named(properties['Repeat Unit']),
    completedAt:properties['Completed At']?.date?.start||null,
    completionVerified: questFormulaFlag(properties.Done),
    rewardState: properties['Reward State']?.formula?.string?.trim() || null,
    xp: properties['Reward XP']?.number || 0,
    dueDate: properties.Deadline?.date?.start || properties.Date?.date?.start || null,
    scheduledDate: properties.Date?.date?.start || null,
    description: text(properties['Quest Brief']),
    focusTarget: properties['Focus Target']?.number ?? null,
    streakTarget: properties['Streak Target']?.number ?? null,
    scene: named(properties['Focus Scene']),
    playMode: named(properties['Play Mode']),
    gold: properties['Reward Gold']?.number ?? 0,
    gems: properties['Reward Gem']?.number ?? 0,
    objectiveChecks: Object.fromEntries([['focus','Focus Done'],['habit','Habit Done'],['task','Task Done'],['planner','Planner Done'],['mission','Mission Done']].map(([key,name])=>[key,questFormulaFlag(properties[name])])),
    cityActivityIds: notionValue(properties['City Activity']) || [],
    collectibleIds: notionValue(properties['Collectible Reward']) || [],
    unlockMapIds: notionValue(properties['Arena Maps']) || [],
    unlockFormIds: notionValue(properties['Spider-Verse']) || [],
    unlockSuitIds: notionValue(properties['Spider Suits']) || [],
    gameLogIds: notionValue(properties['Game Logs']) || [],
    plannerIds: notionValue(properties['Habit Planner']) || [], missionIds: notionValue(properties.Mission) || [],
    taskIds: notionValue(properties.Tasks) || [], habitIds: notionValue(properties.Habits) || []
  };
  if (kind === 'activeQuests') return {
    ...base,
    done: Boolean(properties.Completed?.checkbox),
    xp: properties.EXP?.number || 0,
    frequency: named(properties.Frequency),
    type: named(properties.Type) || named(properties.Category) || '',
    dueDate: properties['Due Date']?.date?.start || null,
    description: text(properties.Remaining)
  };
  if (kind === 'goals') return {
    ...base,
    status: status || 'Chưa rõ',
    date: properties.Date?.date?.start || properties.Deadline?.date?.start || null,
    achieved: Boolean(properties['Achieved/Competive']?.checkbox || properties.Done?.checkbox || /^(done|completed|complete|achieved)$/i.test(status)),
    description: text(properties.Description),
    priority: named(properties.Priority)
  };
  if (kind === 'habits') return {
    ...base,
    sceneId: text(properties['Scene ID']),
    evidenceType: named(properties['Evidence Type']),
    status,
    category: named(properties.Type) || named(properties.Category) || 'Habit',
    priority: named(properties.Priority),
    timeBlock: named(properties.Timeblock) || named(properties.TimeBlock) || named(properties.Time) || 'Cả ngày',
    description: text(properties.Description),
    outcome: text(properties['What do I expect at the end?']),
    today: Boolean(properties.Today?.checkbox),
    done: Boolean(properties.Today?.checkbox),
    streak: parseHabitStreak(notionValue(properties.Streak)).current,
    bestStreak: parseHabitStreak(notionValue(properties.Streak)).best,
    color: named(properties.Color),
    gameEnabled: Boolean(properties['Game Enabled']?.checkbox),
    xp: properties['XP / Check']?.number ?? 1
  };
  return {
    ...base,
    status,
    date: properties.Date?.date?.start || properties.Start?.date?.start || null,
    done: Boolean(properties.Done?.checkbox || /^(done|completed|complete)$/i.test(status)),
    priority: named(properties.Priority) || 'Bình thường',
    type: named(properties.Type) || 'Work',
    gameEnabled: Boolean(properties['Game Enabled']?.checkbox),
    archived: Boolean(properties.Archived?.checkbox),
    calendar: named(properties.Calendar),
    plannedMinutes: properties['Planned Minutes']?.number ?? null,
    verifiedMinutes: properties['Verified Minutes']?.number ?? null,
    deepWorkMinutes: properties['Deep Work Minutes']?.number ?? null,
    startedAt: properties.Start?.date?.start || null,
    endedAt: properties.End?.date?.start || null,
    cityActivityIds: notionValue(properties['City Activity']) || [],
    gameXp: properties['Game XP']?.number ?? null,
    coverUrl: page.cover?.external?.url || page.cover?.file?.url || null
  };
}

