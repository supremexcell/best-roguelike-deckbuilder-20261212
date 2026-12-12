// The card pool: every card a storm-sailor can draw, as plain data.
// combat.js interprets the effect list; render.js only reads names and text.
// Effect kinds: dmg (hits = multi-hit), dmgAll, block, blockDmg (damage equal
// to your Block), vuln, weak, vulnAll, weakAll, str, poison, poisonAll, draw,
// energy, heal, discardDraw (discard hand, draw that many +n), power.

export const CARDS = {
  harpoon: {
    name: 'Harpoon Jab', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', motif: 'harpoon',
    text: 'Deal 6 damage.',
    effects: [{ k: 'dmg', n: 6 }],
    up: { text: 'Deal 9 damage.', effects: [{ k: 'dmg', n: 9 }] },
  },
  brace: {
    name: 'Brace', cost: 1, type: 'skill', rarity: 'starter', target: 'self', motif: 'shield',
    text: 'Gain 5 Block.',
    effects: [{ k: 'block', n: 5 }],
    up: { text: 'Gain 8 Block.', effects: [{ k: 'block', n: 8 }] },
  },
  riptide: {
    name: 'Riptide', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', motif: 'wave',
    text: 'Deal 5 damage. Draw 1 card.',
    effects: [{ k: 'dmg', n: 5 }, { k: 'draw', n: 1 }],
    up: { text: 'Deal 8 damage. Draw 1 card.', effects: [{ k: 'dmg', n: 8 }, { k: 'draw', n: 1 }] },
  },
  saltward: {
    name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'starter', target: 'self', motif: 'ward',
    text: 'Gain 7 Block.',
    effects: [{ k: 'block', n: 7 }],
    up: { text: 'Gain 11 Block.', effects: [{ k: 'block', n: 11 }] },
  },
  undertow: {
    name: 'Undertow', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', motif: 'spiral',
    text: 'Deal 4 damage twice.',
    effects: [{ k: 'dmg', n: 4, hits: 2 }],
    up: { text: 'Deal 5 damage twice.', effects: [{ k: 'dmg', n: 5, hits: 2 }] },
  },
  barnacle: {
    name: 'Barnacle Skin', cost: 0, type: 'skill', rarity: 'common', target: 'self', motif: 'shell',
    text: 'Gain 4 Block.',
    effects: [{ k: 'block', n: 4 }],
    up: { text: 'Gain 7 Block.', effects: [{ k: 'block', n: 7 }] },
  },
  gaffhook: {
    name: 'Gaff Hook', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', motif: 'hook',
    text: 'Deal 7 damage. Apply 1 Vulnerable.',
    effects: [{ k: 'dmg', n: 7 }, { k: 'vuln', n: 1 }],
    up: { text: 'Deal 9 damage. Apply 2 Vulnerable.', effects: [{ k: 'dmg', n: 9 }, { k: 'vuln', n: 2 }] },
  },
  squall: {
    name: 'Squall', cost: 1, type: 'attack', rarity: 'common', target: 'all', motif: 'gust',
    text: 'Deal 4 damage to ALL enemies.',
    effects: [{ k: 'dmgAll', n: 4 }],
    up: { text: 'Deal 7 damage to ALL enemies.', effects: [{ k: 'dmgAll', n: 7 }] },
  },
  netcast: {
    name: 'Net Cast', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', motif: 'net',
    text: 'Apply 2 Weak.',
    effects: [{ k: 'weak', n: 2 }],
    up: { text: 'Apply 3 Weak.', effects: [{ k: 'weak', n: 3 }] },
  },
  brineflask: {
    name: 'Brine Flask', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', motif: 'flask',
    text: 'Apply 4 Poison.',
    effects: [{ k: 'poison', n: 4 }],
    up: { text: 'Apply 7 Poison.', effects: [{ k: 'poison', n: 7 }] },
  },
  tailwind: {
    name: 'Tailwind', cost: 0, type: 'skill', rarity: 'common', target: 'self', motif: 'feather', exhaust: true,
    text: 'Draw 2 cards. Exhaust.',
    effects: [{ k: 'draw', n: 2 }],
    up: { text: 'Draw 3 cards. Exhaust.', effects: [{ k: 'draw', n: 3 }] },
  },
  lantern: {
    name: 'Storm Lantern', cost: 1, type: 'skill', rarity: 'common', target: 'self', motif: 'lantern',
    text: 'Gain 1 Energy. Draw 1 card.',
    effects: [{ k: 'energy', n: 1 }, { k: 'draw', n: 1 }],
    up: { text: 'Gain 1 Energy. Draw 2 cards.', effects: [{ k: 'energy', n: 1 }, { k: 'draw', n: 2 }] },
  },
  keelhauler: {
    name: 'Keel Hauler', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', motif: 'keel',
    text: 'Deal 13 damage.',
    effects: [{ k: 'dmg', n: 13 }],
    up: { text: 'Deal 18 damage.', effects: [{ k: 'dmg', n: 18 }] },
  },
  breakwater: {
    name: 'Breakwater', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', motif: 'wall',
    text: 'Gain 12 Block.',
    effects: [{ k: 'block', n: 12 }],
    up: { text: 'Gain 17 Block.', effects: [{ k: 'block', n: 17 }] },
  },
  secondwind: {
    name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', motif: 'wind', exhaust: true,
    text: 'Heal 4 HP. Exhaust.',
    effects: [{ k: 'heal', n: 4 }],
    up: { text: 'Heal 8 HP. Exhaust.', effects: [{ k: 'heal', n: 8 }] },
  },
  venomtide: {
    name: 'Venom Tide', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', motif: 'venom',
    text: 'Apply 3 Poison to ALL enemies.',
    effects: [{ k: 'poisonAll', n: 3 }],
    up: { text: 'Apply 5 Poison to ALL enemies.', effects: [{ k: 'poisonAll', n: 5 }] },
  },
  crosscurrent: {
    name: 'Crosscurrent', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', motif: 'current',
    text: 'Discard your hand. Draw that many cards +1.',
    effects: [{ k: 'discardDraw', n: 1 }],
    up: { text: 'Discard your hand. Draw that many cards +2.', effects: [{ k: 'discardDraw', n: 2 }] },
  },
  anchorfall: {
    name: 'Anchorfall', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', motif: 'anchor',
    text: 'Gain 5 Block. Deal damage equal to your Block.',
    effects: [{ k: 'block', n: 5 }, { k: 'blockDmg', n: 0 }],
    up: { text: 'Gain 8 Block. Deal damage equal to your Block.', effects: [{ k: 'block', n: 8 }, { k: 'blockDmg', n: 0 }] },
  },
  volley: {
    name: 'Harpoon Volley', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', motif: 'volley',
    text: 'Deal 3 damage 3 times.',
    effects: [{ k: 'dmg', n: 3, hits: 3 }],
    up: { text: 'Deal 4 damage 3 times.', effects: [{ k: 'dmg', n: 4, hits: 3 }] },
  },
  fogbank: {
    name: 'Fog Bank', cost: 1, type: 'skill', rarity: 'uncommon', target: 'all', motif: 'fog',
    text: 'Gain 4 Block. Apply 1 Weak to ALL enemies.',
    effects: [{ k: 'block', n: 4 }, { k: 'weakAll', n: 1 }],
    up: { text: 'Gain 6 Block. Apply 2 Weak to ALL enemies.', effects: [{ k: 'block', n: 6 }, { k: 'weakAll', n: 2 }] },
  },
  ripcurrent: {
    name: 'Rip Current', cost: 0, type: 'attack', rarity: 'uncommon', target: 'enemy', motif: 'rip', exhaust: true,
    text: 'Deal 3 damage. Gain 1 Energy. Exhaust.',
    effects: [{ k: 'dmg', n: 3 }, { k: 'energy', n: 1 }],
    up: { text: 'Deal 6 damage. Gain 1 Energy. Exhaust.', effects: [{ k: 'dmg', n: 6 }, { k: 'energy', n: 1 }] },
  },
  glasscalm: {
    name: 'Glass Calm', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', motif: 'glass', exhaust: true,
    text: 'Draw 3 cards. Exhaust.',
    effects: [{ k: 'draw', n: 3 }],
    up: { text: 'Draw 4 cards. Exhaust.', effects: [{ k: 'draw', n: 4 }] },
  },
  maelstrom: {
    name: 'Maelstrom', cost: 3, type: 'attack', rarity: 'rare', target: 'all', motif: 'maelstrom',
    text: 'Deal 12 damage to ALL enemies. Apply 1 Vulnerable to ALL.',
    effects: [{ k: 'dmgAll', n: 12 }, { k: 'vulnAll', n: 1 }],
    up: { text: 'Deal 16 damage to ALL enemies. Apply 2 Vulnerable to ALL.', effects: [{ k: 'dmgAll', n: 16 }, { k: 'vulnAll', n: 2 }] },
  },
  leviathan: {
    name: "Leviathan's Bite", cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', motif: 'bite',
    text: 'Deal 24 damage.',
    effects: [{ k: 'dmg', n: 24 }],
    up: { text: 'Deal 31 damage.', effects: [{ k: 'dmg', n: 31 }] },
  },
  stormheart: {
    name: 'Stormheart', cost: 1, type: 'power', rarity: 'rare', target: 'self', motif: 'heart',
    text: 'POWER: at the start of your turn, gain 1 Strength.',
    effects: [{ k: 'power', power: 'stormheart', n: 1 }],
    up: { cost: 0, text: 'POWER: at the start of your turn, gain 1 Strength.', effects: [{ k: 'power', power: 'stormheart', n: 1 }] },
  },
  tidepool: {
    name: 'Tidepool Charm', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', motif: 'pool',
    text: 'POWER: at the start of your turn, gain 4 Block.',
    effects: [{ k: 'power', power: 'tidepool', n: 4 }],
    up: { text: 'POWER: at the start of your turn, gain 7 Block.', effects: [{ k: 'power', power: 'tidepool', n: 7 }] },
  },
  brineheart: {
    name: 'Brineheart', cost: 2, type: 'power', rarity: 'rare', target: 'self', motif: 'brineheart',
    text: 'POWER: at the start of your turn, apply 2 Poison to ALL enemies.',
    effects: [{ k: 'power', power: 'brineheart', n: 2 }],
    up: { text: 'POWER: at the start of your turn, apply 3 Poison to ALL enemies.', effects: [{ k: 'power', power: 'brineheart', n: 3 }] },
  },
};

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  uidCounter += 1;
  return { uid: uidCounter, id, upgraded };
}

// The effective definition of a card instance, with "+" numbers folded in.
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.upgraded) return base;
  return {
    ...base,
    cost: base.up.cost !== undefined ? base.up.cost : base.cost,
    text: base.up.text,
    effects: base.up.effects,
  };
}

export function cardName(inst) {
  return CARDS[inst.id].name + (inst.upgraded ? '+' : '');
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 4; i += 1) deck.push(makeCard('harpoon'));
  for (let i = 0; i < 4; i += 1) deck.push(makeCard('brace'));
  deck.push(makeCard('riptide'));
  deck.push(makeCard('saltward'));
  return deck;
}

// Reward offers: three distinct cards, rarity-weighted. Elites skew richer.
export function rollCardRewards(rng, elite = false) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const weights = elite
    ? { common: 40, uncommon: 40, rare: 20 }
    : { common: 60, uncommon: 30, rare: 10 };
  const offers = [];
  let guard = 0;
  while (offers.length < 3 && guard < 60) {
    guard += 1;
    const rarity = rng.weighted([
      { value: 'common', weight: weights.common },
      { value: 'uncommon', weight: weights.uncommon },
      { value: 'rare', weight: weights.rare },
    ]);
    const id = rng.pick(pool.filter((c) => CARDS[c].rarity === rarity));
    if (!offers.includes(id)) offers.push(id);
  }
  return offers;
}

export function cardPrice(id) {
  const rarity = CARDS[id].rarity;
  if (rarity === 'rare') return 150;
  if (rarity === 'uncommon') return 85;
  return 50;
}
