import { NOTION_GAME_DATABASES } from '../js/integrations/notion/NotionRecords.mjs';

const clean = value => String(value || '').replaceAll('-', '').toLowerCase();
const database = NOTION_GAME_DATABASES.habits;
const source = '272d787636c68186a928000baf0dc5cb';
const fields = {
  name: ['Name', 'title'], description: ['Description', 'rich_text'],
  outcome: ['What do I expect at the end?', 'rich_text'],
  type: ['Type', 'select'], timeBlock: ['Timeblock', 'select'],
  color: ['Color', 'select'], priority: ['Priority', 'select'], status: ['Status', 'status']
};
const locks = new Map();
const fail = (message, status = 502, partial = false) => Object.assign(new Error(message), { status, partial });
const text = p => (p?.title || p?.rich_text || []).map(t => t.plain_text ?? t.text?.content ?? '').join('');
const value = (p, type) => ['title', 'rich_text'].includes(type) ? text(p) : p?.[type]?.name ?? '';

function client(request) {
  return async (path, method = 'GET', body) => {
    const response = await request(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok) throw fail('Chưa xác nhận được dữ liệu Notion.', [401, 403, 404].includes(response.status) ? response.status : 502);
    return response.json();
  };
}

function habitId(input) {
  const id = clean(input);
  if (!/^[a-f0-9]{32}$/.test(id)) throw fail('Habit không hợp lệ.', 400);
  return id;
}

function verifyPage(page) {
  const parent = page.parent || {};
  if (page.archived || page.in_trash ||
      !(clean(parent.database_id) === clean(database) || clean(parent.data_source_id) === source)) {
    throw fail('Bản ghi không phải Habit đang dùng.', 400);
  }
}

function editor(page, schema) {
  verifyPage(page);
  const values = {}, options = {}, available = [];
  for (const [key, [property, type]] of Object.entries(fields)) {
    if (schema[property]?.type !== type || page.properties?.[property]?.type !== type) continue;
    available.push(key);
    values[key] = value(page.properties[property], type);
    if (type === 'select' || type === 'status') options[key] = (schema[property][type]?.options || []).map(o => o.name);
  }
  if (!available.includes('name')) throw fail('Schema tên Habit đã thay đổi. Cần làm mới cấu hình.', 409);
  return { habitId: page.id, editedAt: page.last_edited_time, values, options, available };
}

export async function readHabitEditor(id, request) {
  const call = client(request);
  // Both the page and the live schema are authenticated reads, not cached UI metadata.
  const [page, db] = await Promise.all([call('/v1/pages/' + habitId(id)), call('/v1/databases/' + database)]);
  return editor(page, db.properties || {});
}

export async function writeHabitDetails(input, request) {
  const id = habitId(input?.habitId);
  const previous = locks.get(id) || Promise.resolve();
  const pending = previous.catch(() => {}).then(async () => {
    if (typeof input.expectedEditedAt !== 'string' || !input.expectedEditedAt ||
        !input.changes || typeof input.changes !== 'object' || Array.isArray(input.changes)) throw fail('Yêu cầu sửa Habit không hợp lệ.', 400);
    const keys = Object.keys(input.changes);
    if (!keys.length || keys.some(k => !Object.hasOwn(fields, k))) throw fail('Chỉ sửa thông tin Habit được hỗ trợ.', 400);
    const current = await readHabitEditor(id, request);
    const properties = {};
    for (const key of keys) {
      const desired = input.changes[key];
      const [property, type] = fields[key];
      if (!current.available.includes(key)) throw fail('Trường Habit đã thay đổi. Đọc lại trước khi lưu.', 409);
      if (typeof desired !== 'string' || desired.length > (key === 'name' ? 200 : 2000) ||
          (key === 'name' && (!desired.trim() || desired !== desired.trim()))) throw fail('Kiểm tra tên và độ dài nội dung Habit.', 400);
      if ((type === 'select' || type === 'status') && desired && !current.options[key].includes(desired)) throw fail('Lựa chọn không còn trong Notion. Đọc lại trước khi lưu.', 409);
      if (desired === current.values[key]) continue;
      properties[property] = ['title', 'rich_text'].includes(type)
        ? { [type]: desired ? [{ text: { content: desired } }] : [] }
        : { [type]: desired ? { name: desired } : null };
    }
    // Retry after a lost response is a read-only success when the desired values already exist.
    if (!Object.keys(properties).length) return { ...current, alreadyApplied: true };
    if (current.editedAt !== input.expectedEditedAt) throw fail('Habit đã thay đổi ở nơi khác. Đọc lại để xem trước khi lưu.', 409);
    const call = client(request);
    try {
      await call('/v1/pages/' + id, 'PATCH', { properties });
      const confirmed = await readHabitEditor(id, request);
      if (keys.some(k => confirmed.values[k] !== input.changes[k])) throw fail('Kết quả đọc lại khác nội dung vừa gửi. Đọc lại để đối chiếu.', 409, true);
      return confirmed;
    } catch (error) {
      // A network failure can occur after Notion has committed. Keep the fixed-value intent.
      error.partial = true;
      throw error;
    }
  });
  locks.set(id, pending);
  try { return await pending; } finally { if (locks.get(id) === pending) locks.delete(id); }
}
