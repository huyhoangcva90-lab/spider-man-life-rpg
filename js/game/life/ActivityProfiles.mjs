export const ANIMATION_PROFILES = Object.freeze({
  'web-swing': { title: 'Web Swing', location: 'Manhattan · New York', ready: true, phase: 1 },
  'study-room': { title: 'ESU Study Room', location: 'Empire State University', ready: true },
  laboratory: { title: 'Octavius Laboratory', location: 'Octavius Industries', ready: true },
  pizza: { title: "Joe’s Pizza", location: 'Greenwich Village', ready: true },
  photography: { title: 'Daily Bugle Photography', location: 'Manhattan · New York', ready: true },
  hacking: { title: 'KAREN Hacking Station', location: 'KAREN Station', ready: true },
  sound: { title: 'Sound Sample', location: 'Harlem', ready: true },
  training: { title: 'Spider Training', location: 'Rooftop Gym', ready: true },
  workshop: { title: 'Suit Workshop', location: 'Parker Workshop', ready: true },
  surveillance: { title: 'Surveillance and Investigation', location: 'Manhattan Rooftop', ready: true },
  community: { title: 'FEAST and Community', location: 'FEAST Center', ready: true },
  rest: { title: 'Rest and Recovery', location: 'Queens Home', ready: true },
  reflection: { title: 'Rooftop Reflection', location: 'Manhattan Rooftop', ready: true },
  'existing-combat': { title: 'Turn-Based Combat', location: 'Arena đang chọn trong Notion', existing: true, phase: 0 }
});

export const cleanId = value => String(value || '').replace(/-/g, '').toLowerCase();
export function activityProfile(activity = {}) {
  const name = activity.name || activity.Activity || '';
  const modules = Array.isArray(activity.modules) ? activity.modules : [];
  // Explicit activities take precedence over broad module combinations.
  if (/Black Cat|Hunter Blind|Surveillance Tower|Stealth/i.test(name)) return 'surveillance';
  if (/Underground Cache|Tech Crate|Web Repair/i.test(name)) return 'workshop';
  if (/Prowler Stash|Signal Scan/i.test(name)) return 'hacking';
  if (/Sound Sample/i.test(name)) return 'sound';
  if (/Time Capsule|Marko.*Memory|Postcard/i.test(name)) return 'reflection';
  if (/Photo|Landmark/i.test(name)) return 'photography';
  if (/Octavius|Research Station|EMF Experiment/i.test(name)) return 'laboratory';
  if (/Brooklyn Visions/i.test(name)) return 'study-room';
  if (/FNSM Request|Cultural Museum/i.test(name)) return 'community';
  if (modules.includes('Turn-Based Combat')) return 'existing-combat';
  if (/Bomb Challenge/i.test(name)) return 'training';
  if (modules.some(module => ['Web Swing', 'Chase'].includes(module))) return 'web-swing';
  if (modules.includes('Photography')) return 'photography';
  if (modules.includes('Circuit Puzzle')) return 'laboratory';
  return 'reflection';
}

export function mapActivities(activities) {
  return activities.map(activity => ({ ...activity, profile: activityProfile(activity) }));
}

export function questProfile(quest, activities) {
  const activity = activities.find(item => (quest?.cityActivityIds || []).some(id => cleanId(id) === cleanId(item.id)));
  if (activity) return activityProfile(activity);
  return ({ 'Peter Science Lab': 'laboratory', 'ESU Study Room': 'study-room', 'Spider Training': 'training',
    'Miles Bedroom': 'sound', 'Rooftop Patrol': 'web-swing', 'FEAST Center': 'community',
    'Suit Workshop': 'workshop', 'Queens Home': 'rest' })[quest?.scene] || null;
}
