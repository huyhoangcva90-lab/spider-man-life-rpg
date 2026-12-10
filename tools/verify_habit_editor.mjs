// Browser integration against an isolated Notion fixture; never touches personal records.
// PLAYWRIGHT_MODULE points to an existing Playwright installation when not installed locally.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readHabitEditor, writeHabitDetails } from '../server/habit-editor.mjs';
import { NOTION_GAME_DATABASES as DB } from '../js/integrations/notion/NotionRecords.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'output', 'habit-editor');
await mkdir(output, { recursive: true });
const id = '11111111111111111111111111111111';
const pageData = { id, parent: { database_id: DB.habits }, url: 'https://www.notion.so/' + id, last_edited_time: 'v1', properties: {} };
const schema = {};
for (const [name, type, val, options] of [
  ['Name', 'title', 'Đọc sách mỗi tối'], ['Description', 'rich_text', 'Dành một khoảng yên tĩnh trước khi ngủ.'],
  ['What do I expect at the end?', 'rich_text', 'Đọc đều đặn và ghi nhớ điều hữu ích.'],
  ['Type', 'select', 'Good Habit', ['Good Habit', 'Bad Habit']],
  ['Timeblock', 'select', 'Evening', ['Early morning', 'Afternoon', 'Evening', 'Allday']],
  ['Color', 'select', 'Blue', ['Blue', 'Red', 'Green']],
  ['Priority', 'select', 'Medium', ['High', 'Medium', 'Low']],
  ['Status', 'status', 'In Progress', ['Want to form', 'In Progress', 'Pause', 'Formed']]
]) {
  schema[name] = { type, [type]: { options: options?.map(name => ({ name })) } };
  pageData.properties[name] = { type, [type]: ['title', 'rich_text'].includes(type) ? [{ plain_text: val }] : { name: val } };
}
let patches = 0, failWrite = false;
const transport = async (url, options) => {
  if (url.startsWith('/v1/databases/')) return Response.json({ properties: schema });
  if (options.method === 'PATCH') {
    if (failWrite) return Response.json({}, { status: 503 });
    patches++;
    for (const [key, value] of Object.entries(JSON.parse(options.body).properties)) pageData.properties[key] = { type: Object.keys(value)[0], ...value };
    pageData.last_edited_time = 'v' + (patches + 1);
  }
  return Response.json(pageData);
};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const resolved = path.resolve(root, '.' + decodeURIComponent(pathname));
    if (!resolved.startsWith(root) || pathname.startsWith('/api/')) { res.writeHead(404); res.end(); return; }
    const file = await readFile(resolved);
    const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
    res.writeHead(200, { 'Content-Type': types[path.extname(resolved)] || 'application/octet-stream' }); res.end(file);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) });
  const context = await browser.newContext();
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('**/api/**', async route => {
    const req = route.request(), url = new URL(req.url());
    const reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname === '/api/notion-session') return reply({ configured: true, connected: true });
    if (url.pathname === '/api/habit-editor') {
      try {
        const data = req.method() === 'GET' ? await readHabitEditor(url.searchParams.get('habitId'), transport) : await writeHabitDetails(req.postDataJSON(), transport);
        return reply({ ok: true, data });
      } catch (error) { return reply({ ok: false, error: error.message, partial: !!error.partial }, error.status || 502); }
    }
    if (url.pathname === '/api/notion') {
      const source = url.searchParams.get('path') || '';
      return reply({ ok: true, data: { results: source.includes(DB.habits) ? [pageData] : [], has_more: false } });
    }
    return reply({ ok: false }, 404);
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`http://127.0.0.1:${server.address().port}/life-reset/personal/index.html?tab=reports`);
  await page.getByRole('button', { name: 'Chi tiết Đọc sách mỗi tối', exact: true }).click();
  await page.getByRole('button', { name: 'Chỉnh sửa Habit', exact: true }).click();
  const dialog = page.locator('#detail');
  await page.getByLabel('Tên thói quen', { exact: true }).fill('Đọc 20 trang mỗi tối');
  await page.getByLabel('Màu nhận diện', { exact: true }).selectOption('Red');
  await page.screenshot({ path: path.join(output, 'editor-desktop.png') });
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.getByRole('heading', { name: 'Đọc 20 trang mỗi tối', exact: true }).waitFor();
  assert.equal(patches, 1);
  assert.ok((await page.locator('.app-header').getAttribute('style')).includes('#ed8e95'));

  // Stale edits remain in the form for review instead of silently overwriting another device.
  await page.getByRole('button', { name: 'Chỉnh sửa Habit', exact: true }).click();
  await page.getByLabel('Tên thói quen', { exact: true }).fill('Tên chưa lưu');
  pageData.last_edited_time = 'other-device';
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await dialog.getByRole('status').filter({ hasText: 'đã thay đổi ở nơi khác' }).waitFor();
  assert.equal(patches, 1);
  assert.equal(await page.getByLabel('Tên thói quen', { exact: true }).inputValue(), 'Tên chưa lưu');
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Chỉnh sửa Habit', exact: true }).click();
  await page.getByLabel('Tên thói quen', { exact: true }).waitFor();
  await page.screenshot({ path: path.join(output, 'editor-mobile.png') });
  const fit = await dialog.evaluate(el => ({ left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, overflow: el.scrollWidth > el.clientWidth }));
  assert.ok(fit.left >= 0 && fit.right <= 390 && !fit.overflow);
  const saveBounds = await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).boundingBox();
  assert.ok(saveBounds.y >= 0 && saveBounds.y + saveBounds.height <= 844);
  failWrite = true;
  await page.getByLabel('Mô tả', { exact: true }).fill('Giữ lại nội dung khi mất mạng.');
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await dialog.getByRole('status').filter({ hasText: 'Chưa xác nhận được kết quả' }).waitFor();
  assert.equal(await page.getByLabel('Mô tả', { exact: true }).inputValue(), 'Giữ lại nội dung khi mất mạng.');
  failWrite = false;
  await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(patches, 2);
  assert.deepEqual(errors, []);
  await page.reload();
  await page.getByRole('button', { name: 'Chi tiết Đọc 20 trang mỗi tối', exact: true }).waitFor();
  console.log(JSON.stringify({ passed: true, patches, desktop: '1280x900', mobile: '390x844', errors, screenshots: output }));
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
