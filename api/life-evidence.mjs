import { fileEvidenceStore, stageLifeEvidence } from '../server/life-evidence-v6.mjs';
import { ownerNotionRequest } from '../server/owner-notion-transport.mjs';

const store = fileEvidenceStore('/tmp/spidey-life-evidence');

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Cookie');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  let origin;
  try { origin = new URL(req.headers.origin).host; } catch {}
  if (origin !== req.headers.host) return res.status(403).json({ ok: false, error: 'Same-origin action required' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const userId = 'owner';
    const readSource = async (_uid, sourceId) => {
      const page = await ownerNotionRequest(req, `/pages/${encodeURIComponent(sourceId)}`, { method: 'GET' });
      const props = page?.properties || {};
      const dateProp = props.Date?.date || props['Start']?.date || {};
      const startDay = (dateProp.start || new Date().toISOString()).slice(0, 10);
      const endDay = (dateProp.end || dateProp.start || new Date().toISOString()).slice(0, 10);
      return {
        id: sourceId,
        occurrenceId: body.occurrenceId,
        gameEnabled: Boolean(props['Game Enabled']?.checkbox ?? true),
        archived: Boolean(page?.archived),
        inTrash: Boolean(page?.in_trash),
        status: props.Status?.status?.name || props.Status?.select?.name || 'Active',
        calendar: props.Calendar?.select?.name || '',
        startDay,
        endDay
      };
    };
    const staged = await stageLifeEvidence(body, { userId, readSource, put: store });
    return res.status(202).json({ ok: true, staged });
  } catch (error) {
    return res.status(error.status || 502).json({ ok: false, error: error.message });
  }
}
