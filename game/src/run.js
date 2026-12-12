// Run state: the chart, the deck, the gold, and everything between combats —
// rewards, shops, rest sites, and strange isles. DOM-free; main.js routes
// screens, render.js draws them.

import { Rng } from './random.js';
import { generateMap, reachableFrom } from './mapgen.js';
import { starterDeck, makeCard, rollCardRewards, cardPrice, CARDS } from './cards.js';
import { encounterFor } from './enemies.js';
import { createCombat, simulateCombat } from './combat.js';
import { rollRelics, relicHook, relicPrice, RELICS } from './relics.js';
import { TUNING } from './config.js';

export function newRun(seed) {
  const master = new Rng(seed);
  const run = {
    seed,
    rng: master.fork('run'),
    map: generateMap(master.fork('map')),
    currentId: null,
    visited: [],
    deck: starterDeck(),
    hp: TUNING.playerMaxHp,
    maxHp: TUNING.playerMaxHp,
    gold: TUNING.startGold,
    relics: [],
    combatCount: 0,
    stats: { roomsCleared: 0, combatsWon: 0, turnsTotal: 0, damageDealt: 0, cardsPlayed: 0 },
    outcome: null, // 'victory' | 'defeat'
  };
  return run;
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
  const rng = run.rng.fork(`combat-${node.id}-${run.combatCount}`);
  const enemyIds = encounterFor(node.type, node.row, rng);
  return createCombat({
    deck: run.deck, hp: run.hp, maxHp: run.maxHp,
    relics: run.relics, enemyIds, row: node.row, rng,
  });
}

// Fold a finished combat back into the run; returns the reward bundle.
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
  const gold = Math.round(baseGold * relicHook(run.relics, 'goldMul', 1));
  run.gold += gold;
  const reward = {
    gold,
    cards: node.type === 'boss' ? [] : rollCardRewards(run.rng, elite),
    relic: null,
  };
  if (node.type === 'elite') {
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
  const amount = Math.round(run.maxHp * TUNING.restHealFraction);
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
    removePrice: TUNING.cardRemovePrice,
    removeUsed: false,
  };
}

export function treasureRelic(run) {
  const offers = rollRelics(run.rng, run.relics, 1);
  return offers[0] || null;
}

// ---- events: strange isles with real choices ----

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

// Applies a choice; returns { text, combat } where combat asks main.js to
// start a fight ('elite') before the run continues.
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

// ---- greedy full-run simulation (node playtests + screenshot staging) ----

export function chooseNextNode(run) {
  const options = nextNodes(run).map((id) => run.map.nodes.get(id));
  if (options.length === 0) return null;
  const hpFrac = run.hp / run.maxHp;
  const score = (node) => {
    let s = run.rng.float() * 4;
    if (node.type === 'rest') s += hpFrac < 0.5 ? 30 : 4;
    if (node.type === 'elite') s += hpFrac > 0.65 ? 16 : -18;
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
  // Take the strongest offer while the deck is still lean; skip late bloat.
  const rank = { rare: 3, uncommon: 2, common: 1, starter: 0 };
  const best = reward.cards.slice().sort((a, b) => rank[CARDS[b].rarity] - rank[CARDS[a].rarity])[0];
  if (run.deck.length < 18 || rank[CARDS[best].rarity] >= 2) run.deck.push(makeCard(best));
}

function autoRest(run) {
  if (run.hp / run.maxHp < 0.55) { restHeal(run); return; }
  const upgradable = run.deck.filter((c) => !c.upgraded);
  if (upgradable.length > 0) restUpgrade(run, run.rng.pick(upgradable).uid);
  else restHeal(run);
}

function autoShop(run) {
  const stock = shopStock(run);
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

// Plays a whole run greedily. Returns the finished run plus per-combat
// invariant readings so playtests can assert on them.
export function simulateRun(seed, maxSteps = 400) {
  const run = newRun(seed);
  const readings = { minEnergy: 99, conservationOk: true, intentsOk: true, combats: 0 };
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
      if (node.type === 'boss') { run.outcome = 'victory'; break; }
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
      const result = applyEventChoice(run, event, run.rng.int(0, event.choices.length - 1));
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
