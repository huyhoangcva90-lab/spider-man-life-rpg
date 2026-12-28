import test from 'node:test';
import assert from 'node:assert/strict';
import { VFX_CATALOG, resolveVfxSpec } from '../js/game/CombatVfxManager.mjs';

test('VFX_CATALOG and resolveVfxSpec cover all 16 required combat effect groups', () => {
  const required = [
    'melee-impact', 'web-projectile', 'web-pull', 'web-zip', 'air-launch',
    'dodge', 'critical', 'stun', 'shield', 'poison', 'electricity',
    'symbiote', 'heal', 'aura', 'ultimate', 'transformation'
  ];
  for (const id of required) {
    const spec = resolveVfxSpec(id);
    assert.ok(spec && spec.id && VFX_CATALOG[spec.id], `Missing VFX group: ${id}`);
  }
});

test('resolveVfxSpec maps aliases and falls back safely', () => {
  assert.equal(resolveVfxSpec('barrage').id, 'ultimate');
  assert.equal(resolveVfxSpec('crit').id, 'critical-hit');
  assert.equal(resolveVfxSpec('unknown-vfx').id, 'melee-impact');
});
