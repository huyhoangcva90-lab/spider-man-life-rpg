import http from 'node:http';
import { mkdir, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { createPreviewServer } from './preview_server.mjs';
import { fileEvidenceStore, stageLifeEvidence } from '../server/life-evidence-v6.mjs';

const projectRoot = path.resolve(import.meta.dirname, '..');
const fixture = process.env.SPIDER_V6_EVIDENCE_FIXTURE;
const key = process.env.SPIDER_V6_STAGING_KEY;
const privateDir = process.env.SPIDER_V6_PRIVATE_DIR && path.resolve(process.env.SPIDER_V6_PRIVATE_DIR);
const outsideProject = target => {
  const relative = path.relative(projectRoot, target);
  return path.isAbsolute(relative) || relative.split(path.sep)[0] === '..';
};
if (!fixture || !key || key.length < 32 || !privateDir || !outsideProject(privateDir)) {
  throw Error('Cần fixture staging, khóa ít nhất 32 ký tự, và thư mục bằng chứng riêng ngoài dự án.');
}
await mkdir(privateDir, { recursive: true, mode: 0o700 });
const storage = await realpath(privateDir);
if (!outsideProject(storage)) throw Error('Thư mục bằng chứng trỏ vào thư mục web.');
const { sources } = JSON.parse(await readFile(fixture, 'utf8'));
const serveStatic = createPreviewServer().listeners('request')[0];
const put = fileEvidenceStore(storage);
const limit = 4096;

http.createServer(async (request, response) => {
  if (request.url !== '/api/life-v6/evidence') return serveStatic(request, response);
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('Content-Type', 'application/json');
  function send(status, value) { response.writeHead(status).end(JSON.stringify(value)); }
  if (request.method !== 'POST') return send(405, { error: 'Method not allowed' });
  if (request.headers.authorization !== `Bearer ${key}`) return send(401, { error: 'Staging authentication required' });
  if (request.headers['content-type'] !== 'application/json') return send(415, { error: 'JSON metadata required' });
  try {
    const chunks = [];
    let length = 0;
    for await (const chunk of request) {
      length += chunk.length;
      if (length > limit) return send(413, { error: 'Evidence metadata exceeds 4 KB' });
      chunks.push(chunk);
    }
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const data = await stageLifeEvidence(input, { userId: 'qa-staging', put,
      readSource: async (_userId, sourceId) => sources.find(source => source.id === sourceId) });
    send(200, { ok: true, data });
  } catch (error) {
    const status = error.status || (error instanceof SyntaxError ? 400 : 500);
    send(status, { error: status >= 500 ? 'Could not stage evidence' : error.message });
  }
}).listen(Number(process.env.PORT || 4187), '127.0.0.1');
