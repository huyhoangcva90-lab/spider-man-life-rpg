/**
 * GameCombatHud — Dedicated combat HUD for HP, BP, Focus, Barrier, Buffs, Debuffs & Cooldowns.
 * Reads authoritative Notion/runtime state without inventing fake combat values.
 */

const BUFF_NAMES = new Set([
  'barrier', 'shield', 'spider-sense', 'spidersense', 'guarded',
  'regeneration', 'regen', 'haste', 'focus', 'empower', 'evade', 'dodge'
]);

const EFFECT_LABELS = {
  'barrier': 'Lá chắn',
  'shield': 'Khiên',
  'spider-sense': 'Giác quan nhện',
  'guarded': 'Phòng thủ',
  'regeneration': 'Hồi phục',
  'webbed': 'Trói tơ',
  'burn': 'Thiêu đốt',
  'shock': 'Giật điện',
  'freeze': 'Đóng băng',
  'stun': 'Choáng',
  'bleed': 'Chảy máu',
  'poison': 'Trúng độc',
  'vulnerable': 'Suy yếu',
  'explosion': 'Nổ'
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function num(value, fallback = '—') {
  return Number.isFinite(value) ? String(value) : fallback;
}

export function classifyEffect(effect) {
  const name = String(effect?.name || effect || '').trim();
  const key = name.toLowerCase();
  const kind = BUFF_NAMES.has(key) ? 'buff' : 'debuff';
  const label = EFFECT_LABELS[key] || name;
  const remaining = Number.isFinite(effect?.remaining) ? effect.remaining : null;
  return { name, key, kind, label, remaining };
}

export function parseRuntimeSnapshot(profile) {
  const raw = profile?.['Runtime State'] || profile?.Runtime;
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function renderEffectPills(effects = [], emptyText = 'Không có hiệu ứng') {
  const list = Array.isArray(effects) ? effects.filter(Boolean) : [];
  if (!list.length) {
    return `<span class="combat-hud__empty">${esc(emptyText)}</span>`;
  }
  return list.map((raw) => {
    const fx = classifyEffect(raw);
    const turns = fx.remaining !== null && fx.remaining > 0 ? `<em>${fx.remaining}T</em>` : '';
    return `<span class="combat-hud__pill combat-hud__pill--${fx.kind}" title="${esc(fx.name)}">${esc(fx.label)}${turns}</span>`;
  }).join('');
}

export function skillCooldownValue(skill, runtimeCooldowns = {}) {
  const byId = runtimeCooldowns?.[skill?.id];
  if (Number.isFinite(byId) && byId > 0) return byId;
  const direct = skill?.['Remaining Cooldown'] ?? skill?.remainingCooldown;
  if (Number.isFinite(direct) && direct > 0) return direct;
  return 0;
}

export function formatSkillCosts(skill) {
  const parts = [];
  if (Number.isFinite(skill?.['Energy Cost']) && skill['Energy Cost'] > 0) parts.push(`${skill['Energy Cost']} EN`);
  if (Number.isFinite(skill?.['BP Cost']) && skill['BP Cost'] > 0) parts.push(`${skill['BP Cost']} BP`);
  if (Number.isFinite(skill?.['Focus Cost']) && skill['Focus Cost'] > 0) parts.push(`${skill['Focus Cost']} FC`);
  if (Number.isFinite(skill?.Cooldown) && skill.Cooldown > 0) parts.push(`CD ${skill.Cooldown}`);
  return parts.join(' · ');
}

export class GameCombatHud {
  constructor(root = document.getElementById('action-rpg-screen')) {
    this.root = root;
  }

  ensureHeroStrip() {
    if (!this.root) return null;
    const stage = this.root.querySelector('#action-combat-stage');
    if (!stage) return null;
    let hud = stage.querySelector('.combat-hud-overlay');
    if (!hud) {
      hud = document.createElement('div');
      hud.className = 'combat-hud-overlay';
      hud.setAttribute('aria-label', 'Chỉ số chiến đấu Hero');
      stage.appendChild(hud);
    }
    return hud;
  }

  ensureEnemyEffectsBox() {
    if (!this.root) return null;
    const panel = this.root.querySelector('.combat-info-panel');
    if (!panel) return null;
    let box = panel.querySelector('.combat-hud-enemy-effects');
    if (!box) {
      box = document.createElement('div');
      box.className = 'combat-hud-enemy-effects';
      box.setAttribute('aria-label', 'Hiệu ứng trên mục tiêu');
      const logLine = panel.querySelector('#combat-log-line');
      if (logLine) panel.insertBefore(box, logLine);
      else panel.appendChild(box);
    }
    return box;
  }

  render({ profile = {}, vitals = {}, selectedEnemy = null, enemies = [], gadgets = [], logs = [], runtime = null } = {}) {
    const heroHud = this.ensureHeroStrip();
    const rt = runtime || parseRuntimeSnapshot(profile);
    const hpPct = Number.isFinite(vitals.percent) ? Math.max(0, Math.min(100, vitals.percent)) : 0;
    const maxEn = Number(profile['Max Energy']) || 0;
    const en = Number(profile.Energy) || 0;
    const enPct = maxEn > 0 ? Math.max(0, Math.min(100, (en / maxEn) * 100)) : 0;
    const bp = profile['Battle Point'];
    const focus = profile.Focus;
    const barrier = profile.Barrier ?? rt?.hero?.barrier;
    const heroEffects = rt?.hero?.effects || [];
    const turnQueue = [
      { label: profile.Hero || 'SPIDER', active: !vitals.ko, dead: !!vitals.ko, side: 'hero' },
      ...enemies.slice(0, 3).map((foe) => {
        const hp = Number(foe['Current HP'] ?? foe.HP ?? foe.hp);
        return { label: foe.Boss || foe.name || 'Enemy', active: false, dead: Number.isFinite(hp) && hp <= 0, side: 'enemy' };
      })
    ];

    if (heroHud) {
      heroHud.innerHTML = `
        <div class="combat-hud__turn-order" aria-label="Thứ tự lượt">
          <small>TURN ${num(profile['Combat Turn'], '1')}</small>
          ${turnQueue.map((unit) => `<span class="combat-hud__turn-chip combat-hud__turn-chip--${unit.side} ${unit.active ? 'is-active' : ''} ${unit.dead ? 'is-dead' : ''}">${esc(unit.label)}</span>`).join('')}
        </div>
        <div class="combat-hud__vitals">
          <div class="combat-hud__bar combat-hud__bar--hp ${hpPct <= 30 ? 'is-low' : ''}">
            <div class="combat-hud__bar-head"><span>HP</span><strong>${vitals.known ? `${num(vitals.hp)} / ${num(vitals.max)}` : '—'}</strong></div>
            <i style="width:${hpPct}%"></i>
          </div>
          <div class="combat-hud__bar combat-hud__bar--en">
            <div class="combat-hud__bar-head"><span>ENERGY</span><strong>${num(en)} / ${num(maxEn)}</strong></div>
            <i style="width:${enPct}%"></i>
          </div>
          <div class="combat-hud__counters">
            <span class="combat-hud__stat combat-hud__stat--bp" title="Battle Point"><small>BP</small><strong>${num(bp, '0')}</strong></span>
            <span class="combat-hud__stat combat-hud__stat--focus" title="Focus"><small>FOCUS</small><strong>${num(focus, '0')}</strong></span>
            ${Number.isFinite(barrier) && barrier > 0 ? `<span class="combat-hud__stat combat-hud__stat--barrier" title="Lá chắn"><small>SHIELD</small><strong>${barrier}</strong></span>` : ''}
          </div>
        </div>
        <div class="combat-hud__effects" aria-label="Buff và Debuff của Hero">
          ${renderEffectPills(heroEffects, 'Không có Buff / Debuff')}
        </div>
        ${gadgets.length ? `<div class="combat-hud__gadgets" aria-label="Gadget đang trang bị">${gadgets.slice(0, 2).map((g) => `<span class="combat-hud__gadget-chip">${esc(g.Gadget || g.Name || 'Gadget')} <em>×${num(g.Stock, '0')}</em></span>`).join('')}</div>` : ''}
        ${logs.length ? `<details class="combat-hud__log"><summary>Nhật ký (${logs.length})</summary><ul>${logs.slice(0, 4).map((l) => `<li>${esc(l.Outcome || l['Resolution Status'] || 'Log')}${Number.isFinite(l['Direct Damage']) ? ` · ${l['Direct Damage']} DMG` : ''}</li>`).join('')}</ul></details>` : ''}
      `;
    }

    const enemyBox = this.ensureEnemyEffectsBox();
    if (enemyBox) {
      const rtEnemy = rt?.enemies?.find((item) => item.id === selectedEnemy?.id);
      const enemyEffects = rtEnemy?.effects || selectedEnemy?.effects || [];
      enemyBox.innerHTML = `
        <span class="combat-hud__enemy-label">HIỆU ỨNG MỤC TIÊU</span>
        <div class="combat-hud__effects">${renderEffectPills(enemyEffects, 'Bình thường')}</div>
      `;
    }
  }
}
