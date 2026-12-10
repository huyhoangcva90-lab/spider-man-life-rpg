// One presentation, original Notion write semantics for each source.
export function questBoardItems(store, { habitsOnly = false } = {}) {
  const habits = (store.data.habits || []).map(h => ({ ...h, kind: 'habits', type: 'daily', done: store.checked(h) }));
  return habitsOnly ? habits : [...(store.data.activeQuests || []).map(q => ({ ...q, kind: 'activeQuests' })), ...habits];
}

export function safeQuestArt(url, fallback) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return parsed.href;
  } catch { /* Use bundled Spider art for missing or unsafe URLs. */ }
  return fallback;
}
