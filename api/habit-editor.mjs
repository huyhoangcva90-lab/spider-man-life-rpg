import { ownerNotionRequest } from '../server/owner-notion-transport.mjs';
import { readHabitEditor, writeHabitDetails } from '../server/habit-editor.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Cookie');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (req.method === 'POST') {
    let origin; try { origin = new URL(req.headers.origin).host; } catch {}
    if (origin !== req.headers.host) return res.status(403).json({ ok: false, error: 'Same-origin action required' });
    if (!req.headers['content-type']?.startsWith('application/json')) return res.status(415).json({ ok: false, error: 'JSON required' });
    if (JSON.stringify(req.body || {}).length > 18000) return res.status(413).json({ ok: false, error: 'Request too large' });
  }
  try {
    const request = (path, options) => ownerNotionRequest(req, path, options);
    const data = req.method === 'GET' ? await readHabitEditor(req.query?.habitId, request) : await writeHabitDetails(req.body, request);
    return res.status(200).json({ ok: true, data });
  } catch (error) {
    return res.status(error.status || 502).json({ ok: false, partial: !!error.partial, error: error.message });
  }
}
