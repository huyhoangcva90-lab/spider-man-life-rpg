import { createHash, randomUUID } from 'node:crypto';
import { link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dateInVietnam, eligibleTask } from '../js/game/life/LifeEvidenceV6.mjs';

const stableId = value => typeof value === 'string' && /^[a-z0-9:_-]{1,128}$/i.test(value);
const types = new Set(['Focus', 'Anki', 'Photo', 'Manual']);
const failure = (message, status) => Object.assign(Error(message), { status });

// Supply a private persistent directory outside the static document root.
export function fileEvidenceStore(directory) {
  return async entry => {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const final = join(directory, `${entry.id}.json`);
    const temp = join(directory, `${randomUUID()}.tmp`);
    try {
      await writeFile(temp, JSON.stringify(entry), { flag: 'wx', mode: 0o600 });
      try { await link(temp, final); }
      catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const previous = JSON.parse(await readFile(final, 'utf8'));
        if (previous.fingerprint !== entry.fingerprint) throw failure('Bằng chứng đã có, cần đối chiếu bản cũ.', 409);
        return previous;
      }
      return entry;
    } finally {
      await unlink(temp).catch(error => { if (error.code !== 'ENOENT') throw error; });
    }
  };
}

export async function stageLifeEvidence(input, { userId, readSource, put, now = new Date() }) {
  if (!stableId(userId)) throw failure('Cần phiên được cấp quyền.', 401);
  if (!input || !stableId(input.sourceId) || !stableId(input.occurrenceId) || !stableId(input.idempotencyKey)
    || !types.has(input.type) || !stableId(input.ref)) throw failure('Bằng chứng không hợp lệ.', 400);
  const day = dateInVietnam(input.observedAt);
  if (!day || !input.observedAt.includes('T') || Date.parse(input.observedAt) > +now) throw failure('Thời điểm bằng chứng không hợp lệ.', 400);
  const source = await readSource(userId, input.sourceId);
  const start = dateInVietnam(source?.startDay), end = dateInVietnam(source?.endDay);
  if (!source || source.id !== input.sourceId || source.occurrenceId !== input.occurrenceId
    || !eligibleTask(source) || !start || !end || day < start || day > end
    || source.evidenceType !== input.type && source.evidenceType !== 'Mixed') throw failure('Nguồn hoặc kỳ bằng chứng không đủ điều kiện.', 409);
  const { ref, observedAt, occurrenceId, type, sourceId } = input;
  if (type === 'Photo' && !/^photo:[a-f0-9]{64}$/.test(ref)) throw failure('Cần mã ảnh hợp lệ.', 400);
  const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const id = digest([userId, sourceId, occurrenceId, type]);
  const fingerprint = digest([userId, sourceId, occurrenceId, type, ref, new Date(observedAt).toISOString()]);
  const stored = await put({ id, fingerprint, userId, sourceId, occurrenceId, type, ref, day, observedAt: new Date(observedAt).toISOString(),
    receivedAt: now.toISOString(), status: 'pending-review', verifiedAt: null });
  return { id: stored.id, status: stored.status, day: stored.day, verifiedAt: stored.verifiedAt };
}
