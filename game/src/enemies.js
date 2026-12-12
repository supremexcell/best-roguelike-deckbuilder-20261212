// The horrors of the haunted isles: stats, portraits, and intent patterns.
// An intent is what an enemy will do on its next turn, shown before the hit:
// attack (n), attackMulti (n x hits), block (n), buff (str), debuff (weak/vuln
// on the sailor), summon (id), charge (telegraph), slam (n).

export const ENEMIES = {
  minnow: {
    name: 'Grave Minnow', hp: 11, art: 'minnow', hue: '#7fd4c1',
    pattern: [{ kind: 'attack', n: 4 }, { kind: 'attack', n: 5 }],
  },
  gullfiend: {
    name: 'Gullfiend', hp: 23, art: 'gull', hue: '#e8f4ff',
    pattern: [
      { kind: 'attack', n: 6 },
      { kind: 'attackMulti', n: 3, hits: 2 },
      { kind: 'block', n: 6 },
    ],
  },
  barnaclebrute: {
    name: 'Barnacle Brute', hp: 40, art: 'brute', hue: '#c9a86a',
    pattern: [
      { kind: 'block', n: 9 },
      { kind: 'attack', n: 13 },
      { kind: 'attack', n: 8 },
    ],
  },
  siren: {
    name: 'Drowned Siren', hp: 27, art: 'siren', hue: '#7ec8e3',
    pattern: [
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', n: 7 },
      { kind: 'debuff', vuln: 1 },
      { kind: 'attack', n: 9 },
    ],
  },
  eelhound: {
    name: 'Eel Hound', hp: 21, art: 'eel', hue: '#a8e063',
    pattern: [
      { kind: 'attackMulti', n: 2, hits: 3 },
      { kind: 'buff', str: 1 },
      { kind: 'attack', n: 6 },
    ],
  },
  tidewraith: {
    name: 'Tide Wraith', hp: 31, art: 'wraith', hue: '#b8a9e8',
    pattern: [
      { kind: 'attack', n: 9 },
      { kind: 'block', n: 7 },
      { kind: 'attack', n: 12 },
    ],
  },
  crabrevenant: {
    name: 'Crab Revenant', hp: 46, art: 'crab', hue: '#ff8c69',
    pattern: [
      { kind: 'attack', n: 10 },
      { kind: 'block', n: 10 },
      { kind: 'attackMulti', n: 4, hits: 2 },
    ],
  },
  lanternlurker: {
    name: 'Lantern Lurker', hp: 25, art: 'lurker', hue: '#ffd93d',
    pattern: [
      { kind: 'summon', id: 'minnow' },
      { kind: 'attack', n: 8 },
      { kind: 'attack', n: 6 },
    ],
  },
  stormcaptain: {
    name: 'The Storm Captain', hp: 66, art: 'captain', hue: '#ff6b5e', elite: true,
    pattern: [
      { kind: 'attack', n: 14 },
      { kind: 'buff', str: 2 },
      { kind: 'attackMulti', n: 5, hits: 3 },
      { kind: 'block', n: 12 },
    ],
  },
  reefmother: {
    name: 'Reef Mother', hp: 58, art: 'mother', hue: '#e86a92', elite: true,
    pattern: [
      { kind: 'summon', id: 'minnow' },
      { kind: 'attack', n: 11 },
      { kind: 'debuff', vuln: 2 },
      { kind: 'attack', n: 16 },
    ],
  },
  drownedbell: {
    name: 'The Drowned Bell', hp: 135, art: 'bell', hue: '#d4af37', boss: true,
    pattern: [], // the boss picks intents by phase in nextIntent below
  },
};

export function scaleHp(baseHp, row) {
  return Math.round(baseHp * (1 + row * 0.04));
}
export function scaleDmg(n, row) {
  return n + Math.floor(row / 5);
}

// The intent an enemy shows for its coming turn. `step` counts its turns taken.
export function nextIntent(def, step, enemy, rng) {
  if (def.boss) return bossIntent(enemy);
  const raw = def.pattern[step % def.pattern.length];
  return { ...raw };
}

function bossIntent(enemy) {
  const frac = enemy.hp / enemy.maxHp;
  if (enemy.charged) return { kind: 'slam', n: 28 };
  if (frac <= 0.34) {
    // Final phase: toll, then the great slam.
    const seq = [{ kind: 'charge' }, { kind: 'attack', n: 16 }, { kind: 'debuff', weak: 1, vuln: 1 }];
    return seq[enemy.step % seq.length];
  }
  if (frac <= 0.67) {
    const seq = [
      { kind: 'summon', id: 'minnow' },
      { kind: 'attack', n: 15 },
      { kind: 'debuff', vuln: 1 },
      { kind: 'attackMulti', n: 4, hits: 3 },
    ];
    return seq[enemy.step % seq.length];
  }
  const seq = [
    { kind: 'debuff', weak: 1, vuln: 1 },
    { kind: 'attack', n: 12 },
    { kind: 'block', n: 10 },
    { kind: 'attack', n: 14 },
  ];
  return seq[enemy.step % seq.length];
}

// Human-readable intent label: the words the player plans around.
export function intentLabel(intent, strBonus = 0) {
  switch (intent.kind) {
    case 'attack': return `ATTACK ${intent.n + strBonus}`;
    case 'attackMulti': return `ATTACK ${intent.n + strBonus}×${intent.hits}`;
    case 'block': return `BLOCK ${intent.n}`;
    case 'buff': return `STRENGTH +${intent.str}`;
    case 'debuff': {
      const parts = [];
      if (intent.weak) parts.push(`WEAK ${intent.weak}`);
      if (intent.vuln) parts.push(`VULN ${intent.vuln}`);
      return parts.join(' · ') || 'CURSE';
    }
    case 'summon': return 'SUMMON';
    case 'charge': return 'CHARGING SLAM';
    case 'slam': return `SLAM ${intent.n + strBonus}`;
    default: return 'UNKNOWN';
  }
}

export function intentIcon(intent) {
  switch (intent.kind) {
    case 'attack': case 'attackMulti': return '⚔';
    case 'block': return '⛨';
    case 'buff': return '⬆';
    case 'debuff': return '☠';
    case 'summon': return '✦';
    case 'charge': return '⚠';
    case 'slam': return '💥';
    default: return '?';
  }
}

// Total damage an intent will deal to the sailor, for planning and the auto-player.
export function intentDamage(intent, strBonus = 0) {
  if (intent.kind === 'attack' || intent.kind === 'slam') return intent.n + strBonus;
  if (intent.kind === 'attackMulti') return (intent.n + strBonus) * intent.hits;
  return 0;
}

// Which horrors wait at a node. Battles grow as the chart climbs.
export function encounterFor(nodeType, row, rng) {
  if (nodeType === 'boss') return ['drownedbell'];
  if (nodeType === 'elite') {
    const elite = rng.pick(['stormcaptain', 'reefmother']);
    return row >= 8 && rng.chance(0.5) ? [elite, 'minnow'] : [elite];
  }
  const early = ['gullfiend', 'eelhound', 'siren'];
  const mid = ['gullfiend', 'barnaclebrute', 'tidewraith', 'lanternlurker', 'siren'];
  const late = ['crabrevenant', 'tidewraith', 'barnaclebrute', 'lanternlurker', 'eelhound'];
  const pool = row <= 3 ? early : row <= 7 ? mid : late;
  const count = row <= 1 ? 1 : rng.weighted([
    { value: 1, weight: 3 }, { value: 2, weight: 4 }, { value: 3, weight: 1 },
  ]);
  const foes = [];
  for (let i = 0; i < count; i += 1) foes.push(rng.pick(pool));
  return foes;
}
