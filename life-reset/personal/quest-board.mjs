// One presentation, original Notion write semantics for each source.
export function questBoardItems(store) {
  return (store.data.activeQuests || []).map(q => ({ ...q, kind: 'activeQuests' }));
}

export function safeQuestArt(url, fallback) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return parsed.href;
  } catch { /* Use bundled Spider art for missing or unsafe URLs. */ }
  return fallback;
}
