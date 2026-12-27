const clean = value => String(value || '').replaceAll('-', '').toLowerCase();

export function resolveEnemyAsset(records, { pageId, actorCode, name }) {
  const rows = Array.isArray(records) ? records : [];
  const code = String(actorCode || '').trim();
  const byPage = pageId ? rows.find(row => clean(row.pageId) === clean(pageId)) : undefined;
  if (byPage?.actorCode && code && String(byPage.actorCode).trim() !== code) {
    throw Error(`${name}: mã boss đã thay đổi; cần cập nhật danh mục asset.`);
  }
  const coded = code ? rows.filter(row => String(row.actorCode || '').trim() === code) : [];
  if (!byPage && new Set(coded.map(row => row.sprite || null)).size > 1) {
    throw Error(`${name}: mã nhân vật ${code} trỏ tới nhiều sprite khác nhau.`);
  }
  const record = byPage || coded[0];
  if (record?.sprite && !/^\/assets\/(?:sprites\/(?:minions|generated-idle)|notion-actors)\/[a-zA-Z0-9_.-]+\.(?:png|webp|svg)$/.test(record.sprite)) {
    throw Error(`${name}: đường dẫn sprite không hợp lệ.`);
  }
  const idle=record?.animated;
  if(idle&&(!/^\/assets\/notion-actors\/[a-zA-Z0-9_.-]+\.png$/.test(idle.path)||![idle.width,idle.height,idle.frames].every(value=>Number.isSafeInteger(value)&&value>0&&value<=2048))) {
    throw Error(`${name}: strip idle không hợp lệ.`);
  }
  return record || null;
}
