import { ownerNotionRequest } from '../server/owner-notion-transport.mjs';
import { writeHabitCheck } from '../server/habit-check.mjs';
import { STREAK_MILESTONES } from '../server/v4/habit-streak.mjs';
import { remoteBattle } from '../server/v4/remote.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  let origin; try { origin = new URL(req.headers.origin).host; } catch {}
  if (origin !== req.headers.host) return res.status(403).json({ ok: false, error: 'Same-origin action required' });
  try {
    const data = await writeHabitCheck(req.body, (path, options) => ownerNotionRequest(req, path, options));
    if(data.checked && STREAK_MILESTONES.includes(data.streakDays)){
      try {
        const queued=await remoteBattle(req,{action:'record-streak',actionId:crypto.randomUUID(),habitId:req.body.habitId,day:data.day});
        data.milestone = { days: data.streakDays, status: queued.operation?.status ?? 'Queued' };
      } catch {
        data.milestone = { days: data.streakDays, status: 'Not queued' };
      }
    }
    return res.status(200).json({ ok: true, data });
  } catch (error) {
    return res.status(error.status || 502).json({ ok: false, partial: !!error.partial, error: error.message });
  }
}
