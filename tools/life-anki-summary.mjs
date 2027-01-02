import { pathToFileURL } from 'node:url';
import { vietnamDay } from '../js/core/GameDay.mjs';
import { countAnkiReviews } from '../js/game/life/LifeEvidenceV6.mjs';

export async function readAnkiSummary({ decks, day = vietnamDay(), request, now = new Date() }) {
  if (!Array.isArray(decks) || !decks.length || decks.length > 20 || decks.some(deck => typeof deck !== 'string' || !deck.trim())) throw Error('Cần danh sách deck được duyệt.');
  const start = Date.parse(`${day}T00:00:00+07:00`);
  if (!Number.isFinite(start) || vietnamDay(new Date(start)) !== day || start > +now) throw Error('Ngày Việt Nam không hợp lệ.');
  const version = await request('version', {});
  if (!Number.isInteger(version) || version < 6) throw Error('Cần AnkiConnect API v6.');
  const available = await request('deckNames', {});
  if (!Array.isArray(available) || decks.some(deck => !available.includes(deck))) throw Error('Một deck đã chọn không tồn tại.');
  const reviews = [];
  for (const deck of new Set(decks)) {
    const rows = await request('cardReviews', { deck, startID: start - 1 });
    if (!Array.isArray(rows)) throw Error('Không đọc được review log.');
    for (const row of rows) reviews.push(row);
  }
  return { date: day, reviewedCards: countAnkiReviews(reviews, day, now), observedAt: now.toISOString(), source: 'Anki Desktop', status: 'pending-review' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] !== '--read-local' || !process.env.SPIDER_ANKI_DECKS) {
    console.error('Dùng --read-local với SPIDER_ANKI_DECKS là mảng JSON các deck đã duyệt.');
    process.exitCode = 2;
  } else {
    try {
      const summary = await readAnkiSummary({ decks: JSON.parse(process.env.SPIDER_ANKI_DECKS), day: process.argv[3], request: async (action, params) => {
        const response = await fetch('http://127.0.0.1:8765', {method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
          body: JSON.stringify({ action, version: 6, params, ...(process.env.SPIDER_ANKI_KEY ? { key: process.env.SPIDER_ANKI_KEY } : {}) })});
        const data = await response.json();
        if (!response.ok || data.error) throw Error(`AnkiConnect ${action} không khả dụng.`);
        return data.result;
      } });
      console.log(JSON.stringify(summary));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
