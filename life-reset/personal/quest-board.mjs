// One presentation, original Notion write semantics for each source.
export function questBoardItems(store) {
  return (store.data.quests || []).map(q => ({ ...q, kind: 'quests' }));
}

export function safeQuestArt(url, fallback) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) return parsed.href;
  } catch { /* Use bundled Spider art for missing or unsafe URLs. */ }
  return fallback;
}
