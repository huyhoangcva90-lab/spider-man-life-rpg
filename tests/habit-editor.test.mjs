import test from 'node:test';
import assert from 'node:assert/strict';
import { readHabitEditor, writeHabitDetails } from '../server/habit-editor.mjs';
import handler from '../api/habit-editor.mjs';
import worker from '../cloudflare/_worker.js';
import { createHash } from 'node:crypto';
import { NOTION_GAME_DATABASES as DB } from '../js/integrations/notion/NotionRecords.mjs';

const id = '11111111111111111111111111111111';
function fixture() {
  const page = { id, parent: { database_id: DB.habits }, last_edited_time: 'v1', properties: {
    Name: { type: 'title', title: [{ plain_text: 'Đọc sách' }] },
    Description: { type: 'rich_text', rich_text: [{ plain_text: 'Mỗi tối' }] },
    Color: { type: 'select', select: { name: 'Blue' } },
    Status: { type: 'status', status: { name: 'In Progress' } },
    Today: { type: 'checkbox', checkbox: true }, Days: { type: 'relation', relation: [{ id: 'daily' }] },
    'XP / Check': { type: 'number', number: 10 }
  } };
  const schema = { Name: { type: 'title' }, Description: { type: 'rich_text' },
    Color: { type: 'select', select: { options: [{ name: 'Blue' }, { name: 'Red' }] } },
    Status: { type: 'status', status: { options: [{ name: 'In Progress' }, { name: 'Pause' }] } } };
  const calls = [];
  let loseResponse = false, failReadback = false;
  const request = async (path, options) => {
    calls.push({ path, ...options });
    if (path.startsWith('/v1/databases/')) return Response.json({ properties: schema });
    if (options.method === 'PATCH') {
      const patch = JSON.parse(options.body).properties;
      for (const [key, value] of Object.entries(patch)) page.properties[key] = { type: Object.keys(value)[0], ...value };
      page.last_edited_time = 'v2';
      if (loseResponse) { loseResponse = false; throw Error('Response lost'); }
      return Response.json(page);
    }
    if (failReadback && page.last_edited_time === 'v2') return Response.json({}, { status: 503 });
    return Response.json(page);
  };
  return { page, schema, calls, request, loseResponse: () => { loseResponse = true; }, failReadback: () => { failReadback = true; } };
}
const input = changes => ({ habitId: id, expectedEditedAt: 'v1', changes });
const patches = f => f.calls.filter(c => c.method === 'PATCH');

test('editor reads live schema options and never exposes reward fields', async () => {
  const f = fixture(), data = await readHabitEditor(id, f.request);
  assert.equal(data.values.name, 'Đọc sách');
  assert.deepEqual(data.options.color, ['Blue', 'Red']);
  assert.equal(data.values.Today, undefined);
  assert.equal(data.values['XP / Check'], undefined);
  assert.equal(data.editedAt, 'v1');
});

test('save updates only changed metadata and reads it back without changing activity/rewards', async () => {
  const f = fixture(), preserved = structuredClone(f.page.properties.Days);
  const data = await writeHabitDetails(input({ name: 'Đọc 20 trang', color: 'Red', description: '' }), f.request);
  assert.equal(data.values.name, 'Đọc 20 trang');
  assert.equal(data.values.description, '');
  assert.equal(data.editedAt, 'v2');
  assert.deepEqual(f.page.properties.Days, preserved);
  assert.equal(f.page.properties.Today.checkbox, true);
  assert.equal(f.page.properties['XP / Check'].number, 10);
  assert.equal(f.calls.at(-2).method, 'GET');
  assert.deepEqual(Object.keys(JSON.parse(patches(f)[0].body).properties), ['Name', 'Color', 'Description']);
});

test('a lost PATCH response reconciles fixed values on retry without a second edit', async () => {
  const f = fixture(); f.loseResponse();
  await assert.rejects(() => writeHabitDetails(input({ name: 'Đọc 20 trang' }), f.request), e => e.partial);
  const data = await writeHabitDetails(input({ name: 'Đọc 20 trang' }), f.request);
  assert.equal(data.alreadyApplied, true);
  assert.equal(patches(f).length, 1);
});

test('a failed readback never reports success; repeating the intent is still read-only', async () => {
  const f = fixture(); f.failReadback();
  await assert.rejects(() => writeHabitDetails(input({ color: 'Red' }), f.request), e => e.partial);
  assert.equal(patches(f).length, 1);
});

test('concurrent repeat clicks serialize to one edit', async () => {
  const f = fixture();
  const results = await Promise.all([writeHabitDetails(input({ color: 'Red' }), f.request), writeHabitDetails(input({ color: 'Red' }), f.request)]);
  assert.equal(patches(f).length, 1);
  assert.equal(results[1].alreadyApplied, true);
});

test('stale state, unknown options and schema changes cannot write', async () => {
  for (const configure of [f => { f.page.last_edited_time = 'other'; }, f => { f.schema.Color.select.options = []; }, f => { f.schema.Color.type = 'formula'; }]) {
    const f = fixture(); configure(f);
    await assert.rejects(() => writeHabitDetails(input({ color: 'Red' }), f.request), e => e.status === 409);
    assert.equal(patches(f).length, 0);
  }
});

test('another database, archived pages, invalid IDs and reward changes are rejected', async () => {
  const f = fixture(); f.page.parent.database_id = '22222222222222222222222222222222';
  await assert.rejects(() => readHabitEditor(id, f.request), e => e.status === 400);
  const archived = fixture(); archived.page.archived = true;
  await assert.rejects(() => readHabitEditor(id, archived.request), e => e.status === 400);
  await assert.rejects(() => readHabitEditor('../secret', f.request), e => e.status === 400);
  for (const changes of [{ 'XP / Check': '100' }, { name: ' ' }, { name: 3 }, { description: 'x'.repeat(2001) }]) {
    const bad = fixture();
    await assert.rejects(() => writeHabitDetails(input(changes), bad.request), e => e.status === 400);
    assert.equal(patches(bad).length, 0);
  }
});

test('API rejects foreign-origin writes and non-JSON without contacting Notion', async () => {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await handler({ method: 'POST', headers: { host: 'spider.test', origin: 'https://other.test' } }, res);
  assert.equal(res.code, 403);
  await handler({ method: 'POST', headers: { host: 'spider.test', origin: 'https://spider.test' } }, res);
  assert.equal(res.code, 415);
});

test('Cloudflare route requires private login and same origin, then verifies the edit', async () => {
  const f = fixture(), original = globalThis.fetch;
  const env = { NOTION_TOKEN: 'fixture-only', APP_SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
    APP_LOGIN_PASSWORD_HASH: createHash('sha256').update('fixture-password').digest('hex') };
  const origin = 'https://spider.test';
  try {
    globalThis.fetch = (url, options) => f.request(new URL(url).pathname, options);
    assert.equal((await worker.fetch(new Request(origin + '/api/habit-editor?habitId=' + id), env)).status, 401);
    const login = await worker.fetch(new Request(origin + '/login', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'password=fixture-password' }), env);
    const cookie = login.headers.get('Set-Cookie').split(';')[0];
    const read = await worker.fetch(new Request(origin + '/api/habit-editor?habitId=' + id, { headers: { Cookie: cookie } }), env);
    assert.equal((await read.json()).data.values.name, 'Đọc sách');
    const post = (from) => new Request(origin + '/api/habit-editor', { method: 'POST', headers: { Cookie: cookie, Origin: from, 'Content-Type': 'application/json' }, body: JSON.stringify(input({ color: 'Red' })) });
    assert.equal((await worker.fetch(post('https://other.test'), env)).status, 403);
    const saved = await worker.fetch(post(origin), env);
    assert.equal(saved.status, 200);
    assert.equal((await saved.json()).data.values.color, 'Red');
    assert.equal(patches(f).length, 1);
  } finally { globalThis.fetch = original; }
});
