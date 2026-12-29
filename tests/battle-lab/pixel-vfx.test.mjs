import test from 'node:test';
import assert from 'node:assert/strict';
import { PixelStatusVFX, PIXEL_STATUS_REGISTRY } from '../../battle-lab/PixelStatusVFX.mjs';
import { liveBattleView } from '../../battle-lab/live-notion.mjs';
import { enemyHUDCenters } from '../../battle-lab/EnemyStatusHUD.mjs';

function drawingContext() {
  let marks = 0;
  return { get marks() { return marks; }, save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() { marks++; }, fillRect() { marks++; } };
}

test('status visuals persist, trigger and expire independently for each actor', () => {
  const visuals = new PixelStatusVFX();
  const context = drawingContext();
  const webbed = { name: 'Webbed', remaining: 2, stacks: 2 };
  const frozen = { name: 'Frozen', critPending: true };
  visuals.paint(context, 'a', [webbed, frozen], 400, 300, 1);
  assert.ok(context.marks > 0);
  assert.equal(visuals.actors.get('a').states.size, 2);
  visuals.trigger('a', 'Burn', 1.1);
  visuals.paint(context, 'a', [webbed], 400, 300, 1.2);
  assert.equal(visuals.actors.get('a').states.get('Frozen').end, 1.2);
  assert.equal(visuals.actors.get('a').triggers.size, 1);
  visuals.paint(context, 'a', [webbed], 410, 300, 1.6);
  assert.equal(visuals.actors.get('a').states.has('Frozen'), false);
  assert.equal(visuals.actors.get('a').triggers.size, 0);
  visuals.paint(context, 'b', [frozen], 620, 300, 1.6, { reduced: true });
  visuals.retain(new Set(['b']));
  assert.deepEqual([...visuals.actors.keys()], ['b']);
  visuals.paint(context, 'b', [frozen], 620, 300, 1.8, { alive: false });
  assert.equal(visuals.actors.size, 0);
});

test('core combat statuses resolve to distinct pixel treatments', () => {
  const names = ['Webbed', 'Frozen', 'Burn', 'Shock', 'Poison', 'Bleed', 'Stun', 'Barrier', 'Regeneration'];
  assert.equal(new Set(names.map(name => PIXEL_STATUS_REGISTRY[name].family)).size, names.length);
});

test('enemy HUDs keep distinct lanes as actors cross and reach either edge', () => {
  assert.deepEqual(enemyHUDCenters([50, 70, 90], 12, 1), [50, 70, 90]);
  for (const positions of [[55,55,55,55],[96,97,98,99],[-8,0,2,3],[60,25,55,21]]) {
    const centers = enemyHUDCenters(positions,12,1).sort((a,b)=>a-b);
    assert.ok(centers[0]>=6);
    assert.ok(centers.at(-1)<=94);
    assert.ok(centers.every((center,index)=>!index||center-centers[index-1]>=13));
  }
});

test('enemy detail exposes available modifiers while preserving unknown stagger', () => {
  const state = liveBattleView({
    profile: { HP: 30, 'Max HP': 40, '👹 Bosses & Minion': ['foe'] },
    enemies: [{ id: 'foe', Boss: 'Fixture', 'Max HP': 40, 'Current HP': 0, DEF: 0, 'Fire Resist': -20, 'Web Resist': 10, 'Immune Effects': ['Shock'] }],
    skills: []
  }, { records: [] });
  const [enemy] = state.enemies;
  assert.equal(enemy.hp, 0);
  assert.equal(enemy.armor, 0);
  assert.equal(enemy.stagger, undefined);
  assert.deepEqual(enemy.weaknesses, ['Fire -20%']);
  assert.deepEqual(enemy.resistances, ['Web +10%']);
  assert.deepEqual(enemy.immunities, ['Shock']);
});
