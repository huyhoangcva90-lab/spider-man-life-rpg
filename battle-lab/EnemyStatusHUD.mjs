import { cueIcon, effectTooltip } from './battle-cues.mjs';
import { PIXEL_STATUS_REGISTRY } from './PixelStatusVFX.mjs';

const display = value => Number.isFinite(value) ? String(value) : '—';
const ratio = (value, max) => Number.isFinite(value) && max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0;
const familyIcon={web:'Webbed',ice:'Frozen',electric:'Shock',fire:'Burn',poison:'Poison',blood:'Bleed',stun:'Stun',shield:'Barrier',heal:'Regeneration',aura:'Spider-Sense',motion:'Airborne',smoke:'Smoke',fracture:'Break'};

export function enemyHUDCenters(anchors, width, gap) {
  const half = width / 2;
  const distance = width + gap;
  const ordered = anchors.map((anchor, index) => ({index,x:Math.min(100-half,Math.max(half,anchor))})).sort((a,b)=>a.x-b.x);
  for (let i = 1; i < ordered.length; i++) ordered[i].x = Math.max(ordered[i].x, ordered[i-1].x + distance);
  const last = ordered.at(-1);
  if (last && last.x > 100-half) {
    last.x = 100-half;
    for (let i = ordered.length-2; i >= 0; i--) ordered[i].x = Math.min(ordered[i].x, ordered[i+1].x-distance);
  }
  const centers = [];
  for (const {index,x} of ordered) centers[index] = x;
  return centers;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderStatusChips(container, effects) {
  const previous = new Map([...container.children].map(chip => [chip.dataset.effectKey, chip]));
  const ordered = effects.map((effect,index) => {
    const key = effect.id || effect.name || String(index);
    const chip = previous.get(key) || element('button', 'v4-effect-chip');
    previous.delete(key);
    chip.dataset.effectKey = key;
    chip.type = 'button';
    let icon = cueIcon(document, {effect: effect.name});
    const family=PIXEL_STATUS_REGISTRY[effect.name]?.family;
    if(icon.dataset.cue==='neutral'&&familyIcon[family])icon=cueIcon(document,{effect:familyIcon[family]});
    chip.dataset.tone = icon.dataset.cue;
    const tip = effectTooltip(effect);
    chip.title = tip;
    chip.dataset.tooltip = tip;
    chip.setAttribute('aria-label', tip);
    const badges = [icon];
    if (effect.remaining > 0) badges.push(element('span', 'v4-effect-turn', String(effect.remaining)));
    if (effect.stacks > 1) badges.push(element('span', 'v4-effect-stack', `×${effect.stacks}`));
    if (effect.meter > 0 && !effect.remaining) badges.push(element('span', 'v4-effect-meter', `${Math.round(effect.meter)}/${effect.maxMeter ?? 100}`));
    chip.replaceChildren(...badges);
    chip.onclick = () => chip.focus({preventScroll:true});
    return chip;
  });
  for (const chip of previous.values()) chip.remove();
  ordered.forEach((chip, index) => {
    if (container.children[index] !== chip) container.insertBefore(chip, container.children[index] || null);
  });
}

function meter(label, value, max) {
  const row = element('div', 'enemy-hud-meter');
  const track = element('i', 'enemy-hud-track');
  const fill = element('em');
  fill.style.width = `${ratio(value, max)}%`;
  track.append(fill);
  row.append(element('span', '', label), track, element('small', '', `${display(value)} / ${display(max)}`));
  return row;
}

export function enemyStatusHUD(enemy, selected, previous) {
  const plate = previous || element('div', 'enemy-status-hud');
  plate.classList.toggle('is-target', selected);
  plate.classList.toggle('is-dead', enemy.hp === 0);
  const heading = plate.firstElementChild || element('strong');
  heading.textContent = enemy.name;
  if (!heading.parentNode) plate.append(heading);
  const effects = enemy.effects || [];
  const breakEffect = effects.find(effect => effect.name === 'Break');
  const breakMax = enemy.breakMax ?? breakEffect?.maxMeter;
  const meters = [['HP', enemy.hp, enemy.maxHp]];
  if (enemy.staggerMax > 0) meters.push(['Stagger', enemy.stagger, enemy.staggerMax]);
  if (breakMax > 0) meters.push(['Phá giáp', enemy.breakMeter ?? breakEffect?.meter ?? 0, breakMax]);
  const chips = plate.querySelector('.v4-enemy-effects') || element('div', 'v4-enemy-effects');
  if (!chips.parentNode) plate.append(chips);
  const oldMeters = new Map([...plate.querySelectorAll('.enemy-hud-meter')].map(row => [row.firstElementChild.textContent, row]));
  for (const [label,value,max] of meters) {
    const row = oldMeters.get(label);
    if (!row) { plate.insertBefore(meter(label,value,max),chips); continue; }
    oldMeters.delete(label);
    row.querySelector('em').style.width = `${ratio(value,max)}%`;
    row.querySelector('small').textContent = `${display(value)} / ${display(max)}`;
  }
  for (const row of oldMeters.values()) row.remove();
  renderStatusChips(chips, effects.filter(effect => effect !== breakEffect || !(breakMax > 0)));
  return plate;
}

export function openEnemyDetails(card, enemy, restoreFocus, {focus = true} = {}) {
  const close = card.querySelector('.foe-detail-head button') || element('button', '', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Đóng chi tiết quái');
  let head = card.querySelector('.foe-detail-head');
  if (!head) {
    head = element('div', 'foe-detail-head');
    head.append(element('strong'), close);
    card.replaceChildren(head);
  }
  head.querySelector('strong').textContent = enemy.name;
  const meta = element('div', 'foe-detail-meta');
  meta.append(element('span', '', `HP: ${display(enemy.hp)} / ${display(enemy.maxHp)}`));
  if (Number.isFinite(enemy.armor)) meta.append(element('span', '', `Giáp: ${enemy.armor}`));
  for (const [label, values] of [['Điểm yếu', enemy.weaknesses], ['Kháng', enemy.resistances], ['Miễn nhiễm', enemy.immunities]]) {
    if (values?.length) meta.append(element('span', '', `${label}: ${values.join(' · ')}`));
  }
  const effects = enemy.effects || [];
  meta.append(element('span', '', effects.length ? effects.map(effectTooltip).join(' · ') : 'Không có hiệu ứng'));
  card.querySelector('.foe-detail-meta')?.remove();
  card.append(meta);
  card.hidden = false;
  const dismiss = () => { card.hidden = true; restoreFocus()?.focus(); };
  close.onclick = dismiss;
  card.onkeydown = event => { if (event.key === 'Escape') { event.stopPropagation(); dismiss(); } };
  if (focus) close.focus({preventScroll: true});
}
