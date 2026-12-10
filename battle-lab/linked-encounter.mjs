import { propertyValue, relationIds } from '../js/integrations/notion/NotionGameAuthority.mjs';
import { resolveEnemyAsset } from './enemy-asset-resolver.mjs';

export const subwayMissionId = '417d787636c681de935fd01b8c026d0a';
const mapKeys = new Set(['rooftop', 'subway', 'lab']);
const minionSprites = new Map([
  ['3cbd787636c681f29f26c2562631e453', 'Street_Thug.png'],
  ['3ccd787636c681d48ef9e545a49ba5d5', 'Street_Thug_Gunner.png'],
  ['3ccd787636c6811f8ab1e87549d290b3', 'Street_Thug_Brute.png'],
]);
const cleanId = (id) => id.replaceAll('-', '').toLowerCase();
const value = (page, key) => propertyValue(page.properties?.[key]);

export async function loadLinkedEncounter(fetcher = fetch) {
  async function readPage(id) {
    const path = '/v1/pages/' + cleanId(id);
    const response = await fetcher('/api/notion?path=' + encodeURIComponent(path), {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Không đọc được Notion. Kiểm tra phiên đăng nhập và quyền truy cập.');
    const { ok, data } = await response.json();
    if (!ok || !data?.properties) throw new Error('Dữ liệu Notion chưa sẵn sàng.');
    return data;
  }

  const mission = await readPage(subwayMissionId);
  const mapId = relationIds(value(mission, 'Arena Map'))[0];
  const enemyIds = relationIds(value(mission, 'Bosses & Minions'));
  if (!mapId || !enemyIds.length || enemyIds.length > 3) {
    throw new Error('Mission cần một map và 1–3 boss/minion.');
  }
  const [map, ...enemies] = await Promise.all([mapId, ...enemyIds].map(readPage));
  const registryResponse = await fetcher('../data/enemy-assets.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!registryResponse.ok) throw new Error('Chưa đọc được danh mục asset boss/minion.');
  const registry = await registryResponse.json();
  const key = value(map, 'Map Key');
  if (!mapKeys.has(key)) throw new Error('Map Notion chưa có nền trong Battle Lab.');
  return {
    map: { key, label: value(map, 'District') || value(map, 'Map'), weather: value(map, 'Weather') },
    enemies: enemies.map((enemy, index) => {
      const maxHp = value(enemy, 'Max HP');
      const damage = value(enemy, 'ATK');
      const name = value(enemy, 'Boss');
      const role = value(enemy, 'Enemy Role');
      const code = String(value(enemy, 'Notes') || '').match(/mã nội bộ ([a-zA-Z0-9]+)/)?.[1];
      const asset = resolveEnemyAsset(registry.records, { pageId: enemy.id, actorCode: code, name });
      const legacy = minionSprites.get(cleanId(enemyIds[index]));
      const sprite = asset?.sprite || (legacy ? '../assets/sprites/minions/' + legacy : null);
      if (!sprite) throw new Error(`${name || 'Enemy'}: chưa có sprite chiến đấu (${code || cleanId(enemy.id)}). Ảnh thẻ không thay thế sprite.`);
      if (!name || !['Melee', 'Ranged', 'Brute', 'Summoner', 'Beast', 'Flying', 'Drone', 'Swarm', 'Tank', 'Shield', 'Assassin', 'Caster', 'Support', 'Sniper'].includes(role) ||
          !Number.isFinite(maxHp) || maxHp <= 0 || !Number.isFinite(damage) || damage < 0) {
        throw new Error('Minion thiếu vai trò, HP hoặc ATK hợp lệ.');
      }
      return {
        id: role === 'Ranged' ? 'aim' : 'bug',
        name, maxHp, damage, armor: 0, hp: maxHp, bound: 0, airborne: 0,
        sprite,
      };
    }),
  };
}
