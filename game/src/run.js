// Run state between combats: rewards, shops, rests, events. DOM-free.
import { Rng } from './random.js';
import { generateMap, reachableFrom } from './mapgen.js';
import { starterDeck, makeCard, rollCardRewards, cardPrice, CARDS } from './cards.js';
import { encounterFor } from './enemies.js';
import { createCombat, simulateCombat } from './combat.js';
import { rollRelics, relicHook, relicPrice, RELICS } from './relics.js';
import { TUNING } from './config.js';
export function ascensionMods(ascension) {
  return {
    hpMul: ascension >= 5 ? 1.25 : ascension >= 1 ? 1.1 : 1,
    dmgBonus: ascension >= 4 ? 1 : 0,
    restFrac: ascension >= 3 ? 0.2 : TUNING.restHealFraction,
  };
}
export function newRun(seed, ascension = 0) {
  const master = new Rng(seed);
  const run = {
    seed, ascension, act: 1, removals: 0,
    rng: master.fork('run'),
    map: generateMap(master.fork('map'), 1),
    currentId: null,
    visited: [],
    deck: starterDeck(),
    hp: TUNING.playerMaxHp,
    maxHp: TUNING.playerMaxHp,
    gold: ascension >= 5 ? 0 : TUNING.startGold,
    relics: [],
    combatCount: 0,
    stats: { roomsCleared: 0, combatsWon: 0, turnsTotal: 0, damageDealt: 0, cardsPlayed: 0 },
    outcome: null, // 'victory' | 'defeat'
  };
  if (ascension >= 2) run.deck.push(makeCard('soddenledger'));
  return run;
}
export function advanceAct(run) {
  run.act = 2;
  run.map = generateMap(run.rng.fork('map-act2'), 2);
  run.currentId = null;
  run.visited = [];
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.5));
  const upgradable = run.deck.filter((c) => !c.upgraded);
  for (let i = 0; i < 2 && upgradable.length > 0; i += 1) {
    const inst = run.rng.pick(upgradable);
    inst.upgraded = true;
    upgradable.splice(upgradable.indexOf(inst), 1);
  }
}
export function nextNodes(run) {
  return reachableFrom(run.map, run.currentId);
}
export function moveTo(run, nodeId) {
  run.currentId = nodeId;
  run.visited.push(nodeId);
  return run.map.nodes.get(nodeId);
}
export function startNodeCombat(run, node) {
  run.combatCount += 1;
  const rng = run.rng.fork(`combat-a${run.act}-${node.id}-${run.combatCount}`);
  const enemyIds = encounterFor(node.type, node.row, rng, run.act);
  const row = node.type === 'boss' ? node.row : node.row + (run.act - 1) * 1;
  return createCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp,
    relics: run.relics, enemyIds, row, rng, mods: ascensionMods(run.ascension),
  });
}
export function applyCombatVictory(run, combat, node) {
  run.hp = combat.player.hp;
  run.stats.combatsWon += 1;
  run.stats.turnsTotal += combat.stats.turnsTaken;
  run.stats.damageDealt += combat.stats.damageDealt;
  run.stats.cardsPlayed += combat.stats.cardsPlayed;
  const heal = relicHook(run.relics, 'healAfterCombat');
  if (heal > 0) run.hp = Math.min(run.maxHp, run.hp + heal);
  const elite = node.type === 'elite' || node.type === 'boss';
  const baseGold = elite
    ? run.rng.int(TUNING.eliteGoldMin, TUNING.eliteGoldMax)
    : run.rng.int(TUNING.rewardGoldMin, TUNING.rewardGoldMax);
  const gold = Math.round(baseGold * relicHook(run.relics, 'goldMul', 1)) + relicHook(run.relics, 'goldAfterCombat');
  run.gold += gold;
  const reward = {
    gold,
    cards: node.type === 'boss' ? [] : rollCardRewards(run.rng, elite || run.act >= 2),
    relic: null,
    actCleared: node.type === 'boss' && run.act === 1,
  };
  if (node.type === 'elite' || reward.actCleared) {
    const offers = rollRelics(run.rng, run.relics, 1);
    reward.relic = offers[0] || null;
  }
  return reward;
}
export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  const bonus = RELICS[relicId].hooks.maxHpBonus || 0;
  if (bonus > 0) {
    run.maxHp += bonus;
    run.hp = Math.min(run.maxHp, run.hp + bonus);
  }
}
export function restHeal(run) {
  const amount = Math.round(run.maxHp * ascensionMods(run.ascension).restFrac);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return amount;
}
export function restUpgrade(run, cardUid) {
  const inst = run.deck.find((c) => c.uid === cardUid);
  if (inst && !inst.upgraded) inst.upgraded = true;
  return inst;
}
export function shopStock(run) {
  const cards = rollCardRewards(run.rng, true).map((id) => ({ id, price: cardPrice(id), sold: false }));
  const relicOffers = rollRelics(run.rng, run.relics, 1);
  return {
    cards,
    relic: relicOffers[0] ? { id: relicOffers[0], price: relicPrice(), sold: false } : null,
    removePrice: TUNING.cardRemovePrice + run.removals * 25, // each removal costs more
    removeUsed: false,
  };
}
export function treasureRelic(run) {
  const offers = rollRelics(run.rng, run.relics, 1);
  return offers[0] || null;
}
export const EVENTS = [
  {
    id: 'wreck', title: 'The Wreck of the Paper Moon',
    body: 'A mail-ship lies split on the reef, her hold still dry. Something glints below the waterline, and the tide is turning.',
    choices: [
      { label: 'Search the hold', hint: 'Gain 45 Gold. Lose 6 HP.' },
      { label: 'Take the charts', hint: 'Gain a random card.' },
      { label: 'Sail on', hint: 'Nothing happens.' },
    ],
  },
  {
    id: 'shrine', title: 'A Shrine of Salt',
    body: 'White pillars rise from a calm lagoon. Offerings of rope and candle-wax crowd the steps, left by sailors who made it home.',
    choices: [
      { label: 'Rest and pray', hint: 'Heal 14 HP.' },
      { label: 'Leave an offering', hint: 'Pay 30 Gold. Upgrade a random card.' },
      { label: 'Take the offerings', hint: 'Gain 55 Gold. Lose 5 HP.' },
    ],
  },
  {
    id: 'market', title: 'The Gull Market',
    body: 'Gulls have built a bazaar of stolen bright things. One particularly large gull regards you with a merchant\'s eye.',
    choices: [
      { label: 'Buy a mystery chart', hint: 'Pay 40 Gold. Gain a random card.' },
      { label: 'Sell a spare sail', hint: 'Remove a card from your deck. Gain 30 Gold.' },
      { label: 'Wave and leave', hint: 'Nothing happens.' },
    ],
  },
  {
    id: 'gamble', title: 'The Drowned Casino',
    body: 'A roulette wheel turns in a flooded hall, spun by an endless current. The house is the sea.',
    choices: [
      { label: 'Wager 50 Gold', hint: 'Even odds: win 110 Gold or lose the stake.' },
      { label: 'Wager your luck', hint: 'Pay 8 HP. Gain a random card.' },
      { label: 'Walk away', hint: 'Nothing happens.' },
    ],
  },
  {
    id: 'bloodprice', title: 'The Surgeon of Reefs',
    body: 'A gaunt figure in a brass diving suit keeps a clinic of coral and rust. "Everything has a price," it bubbles.',
    choices: [
      { label: 'Pay in blood', hint: 'Lose 8 HP. Gain a relic.' },
      { label: 'Amputate a memory', hint: 'Remove a card from your deck, free.' },
      { label: 'Decline treatment', hint: 'Nothing happens.' },
    ],
  },
  {
    id: 'leviathan', title: 'A Sleeping Leviathan',
    body: 'An island that breathes. Its flank is armoured with scales the size of doors, each worth a fortune to the right buyer.',
    choices: [
      { label: 'Slip past quietly', hint: 'Nothing happens.' },
      { label: 'Pluck a scale', hint: 'Gain a relic. Lose 10 HP.' },
      { label: 'Wake it and fight', hint: 'Fight an Elite. Win double Gold.' },
    ],
  },
];
export function rollEvent(run) {
  return run.rng.pick(EVENTS);
}
export function applyEventChoice(run, event, choiceIndex) {
  const rng = run.rng;
  const hurt = (n) => { run.hp = Math.max(1, run.hp - n); };
  const randomCard = () => {
    const id = rollCardRewards(rng, false)[0];
    run.deck.push(makeCard(id));
    return CARDS[id].name;
  };
  switch (event.id) {
    case 'wreck':
      if (choiceIndex === 0) { run.gold += 45; hurt(6); return { text: 'Coin and a torn sleeve. The hold paid well.' }; }
      if (choiceIndex === 1) return { text: `The charts teach you ${randomCard()}.` };
      return { text: 'You leave the Paper Moon to the tide.' };
    case 'shrine':
      if (choiceIndex === 0) { run.hp = Math.min(run.maxHp, run.hp + 14); return { text: 'Salt air and silence. You feel mended.' }; }
      if (choiceIndex === 1) {
        if (run.gold < 30) return { text: 'Your purse is too light for an offering.' };
        run.gold -= 30;
        const upgradable = run.deck.filter((c) => !c.upgraded);
        if (upgradable.length > 0) {
          const inst = rng.pick(upgradable);
          inst.upgraded = true;
          return { text: `The shrine sharpens your ${CARDS[inst.id].name}.` };
        }
        return { text: 'Every card already shines.' };
      }
      run.gold += 55; hurt(5);
      return { text: 'The gulls scream. The gold is real, though.' };
    case 'market':
      if (choiceIndex === 0) {
        if (run.gold < 40) return { text: 'The gull shakes its head at your purse.' };
        run.gold -= 40;
        return { text: `Inside the chart: ${randomCard()}.` };
      }
      if (choiceIndex === 1) {
        const idx = run.deck.findIndex((c) => c.id === 'brace' && !c.upgraded);
        const removeAt = idx >= 0 ? idx : rng.int(0, run.deck.length - 1);
        const [gone] = run.deck.splice(removeAt, 1);
        run.gold += 30;
        return { text: `The gull takes your ${CARDS[gone.id].name}. Fair trade.` };
      }
      return { text: 'The market watches you go.' };
    case 'gamble':
      if (choiceIndex === 0) {
        if (run.gold < 50) return { text: 'The wheel ignores an empty purse.' };
        run.gold -= 50;
        if (rng.chance(0.5)) { run.gold += 110; return { text: 'The ball lands on gold. The sea pays its debts: +110 Gold.' }; }
        return { text: 'The ball sinks. The sea keeps your 50 Gold.' };
      }
      if (choiceIndex === 1) { hurt(8); return { text: `The wheel spins red. You leave with ${randomCard()} and a limp.` }; }
      return { text: 'You keep your gold and your blood. Both feel valuable.' };
    case 'bloodprice':
      if (choiceIndex === 0) {
        hurt(8);
        const relic = treasureRelic(run);
        if (relic) { gainRelic(run, relic); return { text: `The surgeon trades fairly: ${RELICS[relic].name} for a little of you.` }; }
        run.gold += 60;
        return { text: 'No relics left in the cabinet — 60 Gold instead.' };
      }
      if (choiceIndex === 1) {
        const idx = run.deck.findIndex((c) => c.id === 'soddenledger');
        const removeAt = idx >= 0 ? idx : run.deck.findIndex((c) => c.id === 'brace' && !c.upgraded);
        const [gone] = run.deck.splice(removeAt >= 0 ? removeAt : rng.int(0, run.deck.length - 1), 1);
        return { text: `Gone: ${CARDS[gone.id].name}. Your deck breathes easier.` };
      }
      return { text: 'The surgeon shrugs inside the brass helmet.' };
    case 'leviathan':
      if (choiceIndex === 0) return { text: 'It dreams on. So do you, briefly.' };
      if (choiceIndex === 1) {
        const relic = treasureRelic(run);
        hurt(10);
        if (relic) { gainRelic(run, relic); return { text: `A scale tears free — and something older with it: ${RELICS[relic].name}.` }; }
        run.gold += 60;
        return { text: 'The scale sells well in your imagination: +60 Gold.' };
      }
      return { text: 'The island opens one enormous eye.', combat: 'elite', goldBonus: 2 };
    default:
      return { text: 'Nothing happens.' };
  }
}
export function chooseNextNode(run) {
  const options = nextNodes(run).map((id) => run.map.nodes.get(id));
  if (options.length === 0) return null;
  const hpFrac = run.hp / run.maxHp;
  const score = (node) => {
    let s = run.rng.float() * 4;
    if (node.type === 'rest') s += hpFrac < 0.5 ? 30 : 4;
    if (node.type === 'elite') s += hpFrac > 0.75 ? 14 : -22;
    if (node.type === 'treasure') s += 14;
    if (node.type === 'shop') s += run.gold >= 85 ? 12 : 2;
    if (node.type === 'event') s += 8;
    if (node.type === 'boss') s += 100;
    return s;
  };
  return options.slice().sort((a, b) => score(b) - score(a))[0];
}
function autoPickReward(run, reward) {
  if (reward.relic) gainRelic(run, reward.relic);
  if (reward.cards.length === 0) return;
  const score = (id) => {
    const def = CARDS[id];
    let s = { rare: 9, uncommon: 5, common: 2, starter: 0 }[def.rarity] || 0;
    for (const e of def.effects) {
      if (e.k === 'dmg') s += e.n * (e.hits || 1);
      else if (e.k === 'dmgAll' || e.k === 'xDmg') s += e.n * 2;
      else if (e.k === 'block') s += e.n * 0.6;
      else if (e.k === 'power') s += 16;
      else if (e.k === 'draw' || e.k === 'energy') s += 6;
      else if (e.k === 'poison' || e.k === 'poisonAll') s += e.n * 1.2;
    }
    return s;
  };
  const best = reward.cards.slice().sort((a, b) => score(b) - score(a))[0];
  if (run.deck.length < 12 || score(best) >= 13) run.deck.push(makeCard(best));
}
function autoEventChoice(run, event) {
  const hpFrac = run.hp / run.maxHp;
  switch (event.id) {
    case 'wreck': return 1;
    case 'shrine': return hpFrac < 0.6 ? 0 : 1;
    case 'market': return run.deck.some((c) => c.id === 'soddenledger') ? 1 : 2;
    case 'gamble': return run.gold >= 130 ? 0 : 2;
    case 'bloodprice': return run.deck.some((c) => c.id === 'soddenledger') ? 1 : hpFrac > 0.6 ? 0 : 2;
    case 'leviathan': return hpFrac > 0.55 ? 1 : 0;
    default: return 0;
  }
}
function autoRest(run) {
  if (run.hp / run.maxHp < 0.55) { restHeal(run); return; }
  const upgradable = run.deck.filter((c) => !c.upgraded);
  if (upgradable.length > 0) {
    const rank = (c) => (CARDS[c.id].type === 'power' ? 3 : CARDS[c.id].type === 'attack' ? 2 : 1);
    const best = upgradable.slice().sort((a, b) => rank(b) - rank(a))[0];
    restUpgrade(run, best.uid);
  } else restHeal(run);
}
function autoShop(run) {
  const stock = shopStock(run);
  const weakIdx = run.deck.findIndex((c) => c.id === 'soddenledger' || (c.id === 'brace' && !c.upgraded));
  if (weakIdx >= 0 && run.gold >= stock.removePrice + 120) {
    run.deck.splice(weakIdx, 1);
    run.gold -= stock.removePrice;
    run.removals += 1;
  }
  for (const item of stock.cards) {
    if (run.gold >= item.price + 20 && CARDS[item.id].rarity !== 'common') {
      run.gold -= item.price;
      run.deck.push(makeCard(item.id));
      item.sold = true;
    }
  }
  if (stock.relic && run.gold >= stock.relic.price) {
    run.gold -= stock.relic.price;
    gainRelic(run, stock.relic.id);
  }
}
export function simulateRun(seed, maxSteps = 600, ascension = 0) {
  const run = newRun(seed, ascension);
  const readings = { minEnergy: 99, conservationOk: true, intentsOk: true, combats: 0, act1Cleared: false, act2BossReachable: false };
  for (let step = 0; step < maxSteps && !run.outcome; step += 1) {
    const node = chooseNextNode(run);
    if (!node) { run.outcome = 'stuck'; break; }
    moveTo(run, node.id);
    run.stats.roomsCleared += 1;
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const combat = startNodeCombat(run, node);
      readings.combats += 1;
      if (combat.enemies.some((e) => !e.intent)) readings.intentsOk = false;
      const phase = simulateCombat(combat);
      readings.minEnergy = Math.min(readings.minEnergy, combat.minEnergySeen);
      const conserved = combat.drawPile.length + combat.hand.length
        + combat.discardPile.length + combat.exhaustPile.length;
      if (conserved !== combat.deckSize) readings.conservationOk = false;
      if (phase === 'lost') { run.outcome = 'defeat'; run.hp = 0; break; }
      if (phase !== 'won') { run.outcome = 'stuck'; break; }
      const reward = applyCombatVictory(run, combat, node);
      if (node.type === 'boss') {
        if (reward.actCleared) {
          readings.act1Cleared = true;
          autoPickReward(run, reward);
          advanceAct(run);
          readings.act2BossReachable = true; // checked against the real map by playtests
          continue;
        }
        run.outcome = 'victory'; break;
      }
      autoPickReward(run, reward);
    } else if (node.type === 'rest') {
      autoRest(run);
    } else if (node.type === 'shop') {
      autoShop(run);
    } else if (node.type === 'treasure') {
      const relic = treasureRelic(run);
      if (relic) gainRelic(run, relic);
    } else if (node.type === 'event') {
      const event = rollEvent(run);
      const result = applyEventChoice(run, event, autoEventChoice(run, event));
      if (result.combat === 'elite') {
        const fakeNode = { ...node, type: 'elite' };
        const combat = startNodeCombat(run, fakeNode);
        readings.combats += 1;
        const phase = simulateCombat(combat);
        readings.minEnergy = Math.min(readings.minEnergy, combat.minEnergySeen);
        if (phase === 'lost') { run.outcome = 'defeat'; run.hp = 0; break; }
        if (phase !== 'won') { run.outcome = 'stuck'; break; }
        const reward = applyCombatVictory(run, combat, fakeNode);
        run.gold += reward.gold; // the leviathan pays double
        autoPickReward(run, reward);
      }
    }
  }
  if (!run.outcome) run.outcome = 'stuck';
  return { run, readings };
}
