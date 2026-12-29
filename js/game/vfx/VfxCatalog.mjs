/**
 * VfxCatalog — Centralized, reusable 7-phase VFX configuration manifest.
 * Every skill/effect maps to a structured preset with anchors, palette,
 * particle/trail/impact/persistent/camera/sound presets, and quality tier.
 */

export const VFX_PHASES = Object.freeze([
  'anticipation',
  'cast',
  'travel',
  'impact',
  'reaction',
  'persistent',
  'dissolve'
]);

export const QUALITY_LEVELS = Object.freeze({
  low: { particleMult: 0.4, allowEffekseer: false, allowTrails: false, allowLighting: false },
  medium: { particleMult: 0.75, allowEffekseer: true, allowTrails: true, allowLighting: true },
  high: { particleMult: 1.0, allowEffekseer: true, allowTrails: true, allowLighting: true }
});

const PALETTES = Object.freeze({
  physical: ['#fff4d2', '#ffbe55', '#ff6b4a'],
  crit: ['#ffffff', '#ffe066', '#ff3b5c'],
  web: ['#ffffff', '#d8f6ff', '#8bd9f5'],
  electricWeb: ['#ffffff', '#7ce8ff', '#2b95ff'],
  reinforcedWeb: ['#f2f6fa', '#b0c4d8', '#607d99'],
  symbioteWeb: ['#e2c8ff', '#5e2b97', '#140c1f'],
  ice: ['#ffffff', '#a8f0ff', '#3bb2ff'],
  electric: ['#ffffff', '#a6f4ff', '#3d7eff'],
  fire: ['#fff3b0', '#ff8c24', '#e62e1b'],
  poison: ['#e8ffb8', '#8ce639', '#3b8c22'],
  symbiote: ['#d6b3ff', '#6a1b9a', '#160b24'],
  cosmic: ['#ffffff', '#94e2ff', '#a875ff'],
  heal: ['#ffffff', '#8effc1', '#22c55e'],
  shield: ['#e6fff8', '#72f1b8', '#2bb89a']
});

function preset(id, overrides) {
  return Object.freeze({
    id,
    category: 'physical',
    sourceAnchor: 'hero:hand',
    targetAnchor: 'target:center',
    duration: 560,
    scale: 1,
    rotation: 0,
    palette: PALETTES.physical,
    particlePreset: 'sparks',
    trailPreset: 'none',
    impactPreset: 'hit-burst',
    persistentEffect: null,
    cameraPreset: 'light-shake',
    soundEvent: 'PUNCH_LIGHT',
    qualityLevel: 'medium',
    pixel: 'hit',
    effekseer: 'impact',
    hitStopMs: 55,
    ...overrides
  });
}

export const VFX_CATALOG = Object.freeze({
  // --- Spider Web Family ---
  'web-shot': preset('web-shot', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 520,
    palette: PALETTES.web,
    particlePreset: 'web-splat',
    trailPreset: 'web-arc',
    impactPreset: 'web-burst',
    persistentEffect: 'webbed',
    cameraPreset: 'micro-shake',
    soundEvent: 'WEB_SHOOT',
    pixel: 'web',
    effekseer: 'web',
    hitStopMs: 30
  }),
  'web-pull': preset('web-pull', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 680,
    palette: PALETTES.web,
    particlePreset: 'dust-recoil',
    trailPreset: 'web-taut',
    impactPreset: 'web-yank',
    cameraPreset: 'pull-snap',
    soundEvent: 'WEB_SHOOT',
    pixel: 'web',
    effekseer: 'pull',
    hitStopMs: 55
  }),
  'web-strike': preset('web-strike', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 640,
    palette: PALETTES.web,
    particlePreset: 'speed-sparks',
    trailPreset: 'afterimage-zip',
    impactPreset: 'heavy-web-hit',
    cameraPreset: 'directional-punch',
    soundEvent: 'PUNCH_HEAVY',
    pixel: 'slash',
    effekseer: 'dash',
    hitStopMs: 70
  }),
  'web-trap': preset('web-trap', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 720,
    palette: PALETTES.reinforcedWeb,
    particlePreset: 'web-cocoon',
    trailPreset: 'web-arc',
    impactPreset: 'web-bind',
    persistentEffect: 'webbed',
    cameraPreset: 'micro-shake',
    soundEvent: 'GADGET_DEPLOY',
    pixel: 'web',
    effekseer: 'web',
    hitStopMs: 45
  }),
  'web-swing': preset('web-swing', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    targetAnchor: 'sky:anchor',
    duration: 760,
    palette: PALETTES.web,
    particlePreset: 'wind-streaks',
    trailPreset: 'swing-arc',
    impactPreset: 'aerial-kick',
    cameraPreset: 'follow-arc',
    soundEvent: 'WEB_SHOOT',
    pixel: 'slash',
    effekseer: 'swing',
    hitStopMs: 50
  }),
  'electric-web': preset('electric-web', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 620,
    palette: PALETTES.electricWeb,
    particlePreset: 'electric-web-sparks',
    trailPreset: 'web-electric-arc',
    impactPreset: 'shock-burst',
    persistentEffect: 'shocked',
    cameraPreset: 'medium-shake',
    soundEvent: 'ALLY_CALL',
    pixel: 'lightning',
    effekseer: 'lightning',
    hitStopMs: 65
  }),
  'reinforced-web': preset('reinforced-web', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 600,
    palette: PALETTES.reinforcedWeb,
    particlePreset: 'web-splat',
    trailPreset: 'web-taut',
    impactPreset: 'heavy-web-hit',
    persistentEffect: 'webbed',
    cameraPreset: 'medium-shake',
    soundEvent: 'GADGET_DEPLOY',
    pixel: 'web',
    effekseer: 'web',
    hitStopMs: 65
  }),
  'symbiote-web': preset('symbiote-web', {
    category: 'web',
    sourceAnchor: 'hero:wrist',
    duration: 680,
    palette: PALETTES.symbioteWeb,
    particlePreset: 'symbiote-droplets',
    trailPreset: 'symbiote-tendril',
    impactPreset: 'symbiote-splat',
    persistentEffect: 'webbed',
    cameraPreset: 'medium-shake',
    soundEvent: 'PUNCH_HEAVY',
    pixel: 'shadow',
    effekseer: 'barrage',
    hitStopMs: 70
  }),

  // --- Elemental Family ---
  'ice-freeze': preset('ice-freeze', {
    category: 'elemental',
    duration: 680,
    palette: PALETTES.ice,
    particlePreset: 'ice-shards',
    trailPreset: 'frost-mist',
    impactPreset: 'ice-shatter',
    persistentEffect: 'frozen',
    cameraPreset: 'crisp-shake',
    soundEvent: 'GADGET_DEPLOY',
    pixel: 'ice',
    effekseer: 'water',
    hitStopMs: 75
  }),
  'electric-shock': preset('electric-shock', {
    category: 'elemental',
    duration: 620,
    palette: PALETTES.electric,
    particlePreset: 'electric-arcs',
    trailPreset: 'lightning-bolt',
    impactPreset: 'shock-burst',
    persistentEffect: 'shocked',
    cameraPreset: 'medium-shake',
    soundEvent: 'ALLY_CALL',
    pixel: 'lightning',
    effekseer: 'lightning',
    hitStopMs: 70
  }),
  'fire-burn': preset('fire-burn', {
    category: 'elemental',
    duration: 640,
    palette: PALETTES.fire,
    particlePreset: 'fire-embers',
    trailPreset: 'flame-streak',
    impactPreset: 'heat-flash',
    persistentEffect: 'burning',
    cameraPreset: 'medium-shake',
    soundEvent: 'PUNCH_HEAVY',
    pixel: 'fire',
    effekseer: 'crit',
    hitStopMs: 65
  }),
  'poison-corrosion': preset('poison-corrosion', {
    category: 'elemental',
    duration: 620,
    palette: PALETTES.poison,
    particlePreset: 'poison-bubbles',
    trailPreset: 'toxic-mist',
    impactPreset: 'acid-splash',
    persistentEffect: 'poisoned',
    cameraPreset: 'micro-shake',
    soundEvent: 'WEB_SHOOT',
    pixel: 'poison',
    effekseer: 'water',
    hitStopMs: 35
  }),
  'symbiote-dark': preset('symbiote-dark', {
    category: 'elemental',
    duration: 720,
    palette: PALETTES.symbiote,
    particlePreset: 'symbiote-tendrils',
    trailPreset: 'symbiote-tendril',
    impactPreset: 'symbiote-splat',
    persistentEffect: 'vulnerable',
    cameraPreset: 'heavy-shake',
    soundEvent: 'PUNCH_HEAVY',
    pixel: 'shadow',
    effekseer: 'barrage',
    hitStopMs: 75
  }),
  'energy-cosmic': preset('energy-cosmic', {
    category: 'elemental',
    duration: 760,
    palette: PALETTES.cosmic,
    particlePreset: 'cosmic-motes',
    trailPreset: 'cosmic-beam',
    impactPreset: 'nova-ring',
    persistentEffect: 'aura',
    cameraPreset: 'heavy-shake',
    soundEvent: 'ULTIMATE',
    pixel: 'arcane',
    effekseer: 'special',
    hitStopMs: 80
  }),

  // --- Physical Combat Family ---
  'melee-impact': preset('melee-impact', { category: 'physical', impactPreset: 'hit-burst', pixel: 'hit', effekseer: 'impact' }),
  'punch': preset('punch', { category: 'physical', duration: 420, impactPreset: 'hit-burst', pixel: 'hit', effekseer: 'impact', hitStopMs: 55 }),
  'kick': preset('kick', { category: 'physical', duration: 480, impactPreset: 'directional-slash', cameraPreset: 'directional-punch', pixel: 'slash', effekseer: 'kick', hitStopMs: 65 }),
  'uppercut': preset('uppercut', { category: 'physical', duration: 540, rotation: -65, particlePreset: 'uppercut-sparks', trailPreset: 'afterimage-zip', impactPreset: 'launcher-burst', cameraPreset: 'upward-punch', pixel: 'uppercut', effekseer: 'launch', hitStopMs: 75 }),
  'slam': preset('slam', { category: 'physical', duration: 600, targetAnchor: 'target:ground', particlePreset: 'ground-dust', impactPreset: 'shockwave-ring', cameraPreset: 'heavy-shake', pixel: 'slam', effekseer: 'launch', hitStopMs: 85 }),
  'slash': preset('slash', { category: 'physical', duration: 460, trailPreset: 'blade-arc', impactPreset: 'directional-slash', pixel: 'slash', effekseer: 'slash', hitStopMs: 60 }),
  'dash': preset('dash', { category: 'physical', duration: 480, particlePreset: 'dust-recoil', trailPreset: 'afterimage-zip', impactPreset: 'hit-burst', pixel: 'slash', effekseer: 'dash', hitStopMs: 55 }),
  'air-launch': preset('air-launch', { category: 'physical', duration: 620, particlePreset: 'uppercut-sparks', impactPreset: 'launcher-burst', cameraPreset: 'upward-punch', pixel: 'slam', effekseer: 'launch', hitStopMs: 80 }),
  'knockback': preset('knockback', { category: 'physical', duration: 540, particlePreset: 'dust-recoil', impactPreset: 'heavy-hit', cameraPreset: 'directional-punch', pixel: 'blunt', effekseer: 'impact', hitStopMs: 70 }),
  'air-combo': preset('air-combo', { category: 'physical', duration: 720, particlePreset: 'speed-sparks', trailPreset: 'afterimage-zip', impactPreset: 'multi-burst', cameraPreset: 'medium-shake', pixel: 'slash', effekseer: 'barrage', hitStopMs: 75 }),
  'ground-impact': preset('ground-impact', { category: 'physical', duration: 580, targetAnchor: 'target:ground', particlePreset: 'ground-dust', impactPreset: 'shockwave-ring', cameraPreset: 'heavy-shake', pixel: 'slam', effekseer: 'launch', hitStopMs: 80 }),
  'block': preset('block', { category: 'defense', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 360, palette: PALETTES.shield, particlePreset: 'shield-sparks', impactPreset: 'shield-ripple', cameraPreset: 'micro-shake', pixel: 'shield', effekseer: 'shield', hitStopMs: 35 }),
  'parry': preset('parry', { category: 'defense', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 440, palette: PALETTES.crit, particlePreset: 'parry-flash', impactPreset: 'parry-ring', cameraPreset: 'crisp-shake', pixel: 'parry', effekseer: 'dodge', hitStopMs: 85 }),
  'dodge': preset('dodge', { category: 'defense', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 380, palette: PALETTES.web, particlePreset: 'wind-streaks', trailPreset: 'afterimage-zip', impactPreset: 'none', cameraPreset: 'none', pixel: 'parry', effekseer: 'dodge', hitStopMs: 0 }),
  'perfect-dodge': preset('perfect-dodge', { category: 'defense', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 480, palette: PALETTES.electricWeb, particlePreset: 'sense-ring', trailPreset: 'afterimage-zip', impactPreset: 'parry-ring', cameraPreset: 'crisp-shake', pixel: 'parry', effekseer: 'dodge', hitStopMs: 70 }),
  'critical-hit': preset('critical-hit', { category: 'physical', duration: 600, scale: 1.25, palette: PALETTES.crit, particlePreset: 'crit-burst', impactPreset: 'crit-star', cameraPreset: 'heavy-shake', pixel: 'crit', effekseer: 'crit', hitStopMs: 95 }),

  // --- Status & Support ---
  'stun': preset('stun', { category: 'status', duration: 500, palette: PALETTES.crit, particlePreset: 'stun-stars', persistentEffect: 'stunned', cameraPreset: 'micro-shake', pixel: 'stun', effekseer: 'hit', hitStopMs: 40 }),
  'shield': preset('shield', { category: 'defense', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 520, palette: PALETTES.shield, particlePreset: 'shield-form', impactPreset: 'shield-hex', persistentEffect: 'shielded', cameraPreset: 'none', pixel: 'shield', effekseer: 'shield', hitStopMs: 0 }),
  'heal': preset('heal', { category: 'support', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 560, palette: PALETTES.heal, particlePreset: 'heal-motes', impactPreset: 'heal-ring', cameraPreset: 'none', pixel: 'heal', effekseer: 'heal', hitStopMs: 0 }),
  'aura': preset('aura', { category: 'support', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 620, palette: PALETTES.cosmic, particlePreset: 'aura-rise', impactPreset: 'nova-ring', persistentEffect: 'aura', cameraPreset: 'none', pixel: 'blessing', effekseer: 'aura', hitStopMs: 0 }),
  'ultimate': preset('ultimate', { category: 'ultimate', duration: 1200, scale: 1.35, palette: PALETTES.crit, particlePreset: 'ultimate-storm', trailPreset: 'afterimage-zip', impactPreset: 'ultimate-nova', cameraPreset: 'cinematic-zoom', soundEvent: 'ULTIMATE', qualityLevel: 'high', pixel: 'arcane', effekseer: 'ultimate', hitStopMs: 100 }),
  'transformation': preset('transformation', { category: 'ultimate', sourceAnchor: 'hero:center', targetAnchor: 'hero:center', duration: 980, scale: 1.25, palette: PALETTES.symbiote, particlePreset: 'aura-rise', impactPreset: 'nova-ring', cameraPreset: 'cinematic-zoom', soundEvent: 'ULTIMATE', qualityLevel: 'high', pixel: 'flame', effekseer: 'aura', hitStopMs: 80 })
});

const ALIASES = Object.freeze({
  impact: 'melee-impact',
  hit: 'melee-impact',
  web: 'web-shot',
  pull: 'web-pull',
  swing: 'web-swing',
  launch: 'air-launch',
  launcher: 'air-launch',
  crit: 'critical-hit',
  lightning: 'electric-shock',
  electric: 'electric-shock',
  special: 'energy-cosmic',
  barrage: 'ultimate',
  shadow: 'symbiote-dark',
  symbiote: 'symbiote-dark',
  poison: 'poison-corrosion',
  electricity: 'electric-shock',
  freeze: 'ice-freeze',
  ice: 'ice-freeze',
  fire: 'fire-burn',
  burn: 'fire-burn',
  'web-zip': 'web-strike',
  'web-projectile': 'web-shot',
  'ground-impact': 'ground-impact'
});

export function resolveVfxSpec(vfxId = 'melee-impact') {
  const key = ALIASES[vfxId] || vfxId;
  return VFX_CATALOG[key] || VFX_CATALOG['melee-impact'];
}
