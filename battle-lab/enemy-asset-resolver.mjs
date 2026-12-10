const clean = value => String(value || '').replaceAll('-', '').toLowerCase();

export function resolveEnemyAsset(records, { pageId, battleId, name }) {
  const rows = Array.isArray(records) ? records : [];
  const code = String(battleId || '').trim();
  const coded = code ? rows.filter(row => String(row.battleId || '').trim() === code) : [];
  if (coded.length > 1) throw Error(`${name}: mã boss ${code} bị trùng trong danh mục asset.`);
  const byPage = rows.find(row => clean(row.pageId) === clean(pageId));
  if (byPage?.battleId && code && String(byPage.battleId).trim() !== code) {
    throw Error(`${name}: mã boss đã thay đổi; cần cập nhật danh mục asset.`);
  }
  const record = byPage || coded[0];
  if (record?.sprite && !/^\/assets\/(?:sprites\/minions|notion-actors)\/[a-zA-Z0-9_.-]+\.(?:png|webp|svg)$/.test(record.sprite)) {
    throw Error(`${name}: đường dẫn sprite không hợp lệ.`);
  }
  return record || null;
}
