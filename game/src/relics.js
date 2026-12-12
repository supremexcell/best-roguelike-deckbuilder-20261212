// Relics: passive treasures that bend a run's plans. Hooks are read by
// combat.js (combatStartBlock, firstTurnEnergy, firstTurnDraw, combatStartStr,
// combatStartPoisonAll, firstAttackBonus, turnStartBlock) and run.js
// (healAfterCombat, goldMul, maxHpBonus).

export const RELICS = {
  barnaclecharm: { name: 'Barnacle Charm', icon: '◉', text: 'Gain 6 Block at the start of combat.', hooks: { combatStartBlock: 6 }, },
  brasscompass: { name: 'Brass Compass', icon: '✦', text: 'Gain 1 extra Energy on your first turn.', hooks: { firstTurnEnergy: 1 }, },
  gullfeather: { name: 'Gull Feather', icon: '≋', text: 'Heal 2 HP after each combat.', hooks: { healAfterCombat: 2 }, },
  captainshook: { name: "Captain's Hook", icon: '⚓', text: 'Your first Attack each combat deals +4 damage.', hooks: { firstAttackBonus: 4 }, },
  saltpouch: { name: 'Salt Pouch', icon: '❖', text: 'Enemies start combat with 2 Poison.', hooks: { combatStartPoisonAll: 2 }, },
  tidechart: { name: 'Tide Chart', icon: '≣', text: 'Draw 1 extra card on your first turn.', hooks: { firstTurnDraw: 1 }, },
  ironkeel: { name: 'Iron Keel', icon: '▣', text: '+8 Max HP. Heal 8 HP now.', hooks: { maxHpBonus: 8 }, },
  stormglass: { name: 'Storm Glass', icon: '◍', text: 'Gain 1 Strength at the start of combat.', hooks: { combatStartStr: 1 }, },
  merchantscale: { name: "Merchant's Scale", icon: '⚖', text: 'Gain 30% more Gold from battles.', hooks: { goldMul: 1.3 }, },
  bellrope: { name: 'Bell Rope', icon: '♪', text: 'Gain 2 Block at the start of each turn.', hooks: { turnStartBlock: 2 }, },
  luckydoubloon: { name: 'Lucky Doubloon', icon: '◉', text: 'Gain 15 Gold after each combat.', hooks: { goldAfterCombat: 15 } },
  glassbuoy: { name: 'Glass Buoy', icon: '◎', text: 'Gain 4 Block at combat start. Draw 1 extra card on turn 1.', hooks: { combatStartBlock: 4, firstTurnDraw: 1 } },
  emberknot: { name: 'Ember Knot', icon: '✸', text: 'Your Attacks deal +1 damage.', hooks: { attackBonus: 1 } },
  secondkeel: { name: 'Second Keel', icon: '▤', text: '+12 Max HP. Heal 12 HP now.', hooks: { maxHpBonus: 12 } },
  whisperconch: { name: 'Whispering Conch', icon: '◠', text: 'Enemies start combat with 1 Weak.', hooks: { combatStartWeakAll: 1 } },
  stormseed: { name: 'Storm Seed', icon: '✿', text: 'Gain 1 Energy whenever you play a Power.', hooks: { powerEnergy: 1 } },
};

export function relicHook(relics, key, fallback = 0) {
  let total = fallback;
  for (const id of relics) {
    const h = RELICS[id].hooks[key];
    if (h !== undefined) total = key === 'goldMul' ? total * h : total + h;
  }
  return total;
}

// Offer relics the sailor does not already carry.
export function rollRelics(rng, owned, count) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  const shuffled = rng.shuffled(pool);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function relicPrice() {
  return 140;
}
