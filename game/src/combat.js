// Combat: pure turn-based state machine, no DOM. Actions append to
// state.events for render.js to animate; the greedy auto-player below
// drives playtests and screenshot staging.
import { cardDef, effectiveCost } from './cards.js';
import { ENEMIES, nextIntent, intentDamage, scaleHp, scaleDmg } from './enemies.js';
import { relicHook } from './relics.js';
import { TUNING } from './config.js';
let enemyUid = 1;
export function makeEnemy(id, row, hpMul = 1) {
  const def = ENEMIES[id];
  enemyUid += 1;
  const hp = Math.round(scaleHp(def.hp, row) * hpMul);
  return {
    uid: enemyUid, id, name: def.name, art: def.art, hue: def.hue,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp,
    block: 0, str: 0, weak: 0, vuln: 0, poison: 0,
    step: 0, charged: false, intent: null, alive: true,
  };
}
export function createCombat({ deck, hp, maxHp, relics, enemyIds, row, rng, mods = {} }) {
  const state = {
    rng, row, relics: relics.slice(), mods,
    player: { hp, maxHp, block: 0, str: 0, weak: 0, vuln: 0, poison: 0 },
    enemies: enemyIds.map((id) => makeEnemy(id, row, mods.hpMul || 1)),
    drawPile: rng.shuffled(deck),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: TUNING.baseEnergy,
    turn: 0, phase: 'player',
    powers: [],
    firstAttackUsed: false,
    events: [],
    stats: { damageDealt: 0, cardsPlayed: 0, turnsTaken: 0 },
    minEnergySeen: 99,
    deckSize: deck.length,
  };
  state.player.str += relicHook(relics, 'combatStartStr');
  const startPoison = relicHook(relics, 'combatStartPoisonAll');
  const startWeak = relicHook(relics, 'combatStartWeakAll');
  for (const e of state.enemies) {
    e.poison += startPoison;
    e.weak += startWeak;
    e.intent = pickIntent(state, e);
  }
  beginPlayerTurn(state, true);
  return state;
}
function pickIntent(state, enemy) {
  const def = ENEMIES[enemy.id];
  const intent = nextIntent(def, enemy.step, enemy, state.rng);
  if (intent.kind === 'attack' || intent.kind === 'attackMulti' || intent.kind === 'slam') {
    intent.n = scaleDmg(intent.n, state.row) + (state.mods.dmgBonus || 0);
  }
  return intent;
}
function emit(state, ev) {
  state.events.push(ev);
}
export function livingEnemies(state) {
  return state.enemies.filter((e) => e.alive);
}
function drawCards(state, n) {
  for (let i = 0; i < n && state.hand.length < 10; i += 1) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = state.rng.shuffled(state.discardPile);
      state.discardPile = [];
      emit(state, { t: 'reshuffle' });
    }
    state.hand.push(state.drawPile.pop());
    emit(state, { t: 'draw' });
  }
}
function beginPlayerTurn(state, first = false) {
  const p = state.player;
  state.turn += 1;
  state.stats.turnsTaken = state.turn;
  if (p.poison > 0) {
    p.hp -= p.poison;
    emit(state, { t: 'poisonTick', who: 'player', amount: p.poison });
    p.poison -= 1;
    if (p.hp <= 0) { p.hp = 0; state.phase = 'lost'; emit(state, { t: 'defeat' }); return; }
  }
  p.block = 0;
  if (first) p.block += relicHook(state.relics, 'combatStartBlock');
  p.block += relicHook(state.relics, 'turnStartBlock');
  state.energy = state.maxEnergy + (first ? relicHook(state.relics, 'firstTurnEnergy') : 0);
  state.minEnergySeen = Math.min(state.minEnergySeen, state.energy);
  let powerDraw = 0;
  for (const pw of state.powers) {
    if (pw.power === 'stormheart') { p.str += pw.n; emit(state, { t: 'powerTick', power: pw.power }); }
    if (pw.power === 'tidepool') { p.block += pw.n; emit(state, { t: 'block', who: 'player', amount: pw.n }); }
    if (pw.power === 'tidecaller') powerDraw += pw.n;
    if (pw.power === 'ironlung') { const h = Math.min(pw.n, p.maxHp - p.hp); p.hp += h; emit(state, { t: 'heal', amount: h }); }
    if (pw.power === 'brineheart') {
      for (const e of livingEnemies(state)) { e.poison += pw.n; emit(state, { t: 'poison', uid: e.uid, amount: pw.n }); }
    }
  }
  const drawN = TUNING.handSize + powerDraw + (first ? relicHook(state.relics, 'firstTurnDraw') : 0);
  drawCards(state, drawN);
  state.phase = 'player';
  emit(state, { t: 'turn', who: 'player', turn: state.turn });
}
function strike(state, attacker, target, base) {
  let dmg = base + (attacker ? attacker.str : 0);
  if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(target.block, dmg);
  target.block -= blocked;
  const hpLoss = dmg - blocked;
  target.hp -= hpLoss;
  return { dmg, blocked, hpLoss };
}
function damageEnemy(state, enemy, base, isAttackCard) {
  let bonus = isAttackCard ? relicHook(state.relics, 'attackBonus') : 0;
  if (isAttackCard && !state.firstAttackUsed) {
    bonus += relicHook(state.relics, 'firstAttackBonus');
    state.firstAttackUsed = true;
  }
  const r = strike(state, state.player, enemy, base + bonus);
  state.stats.damageDealt += r.hpLoss;
  emit(state, { t: 'hit', uid: enemy.uid, amount: r.dmg, blocked: r.blocked, hpLoss: r.hpLoss });
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.hp = 0;
    enemy.alive = false;
    emit(state, { t: 'death', uid: enemy.uid });
  }
}
function damagePlayer(state, enemy, base) {
  const r = strike(state, enemy, state.player, base);
  emit(state, { t: 'playerHit', amount: r.dmg, blocked: r.blocked, hpLoss: r.hpLoss });
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.phase = 'lost';
    emit(state, { t: 'defeat' });
  }
}
function discardOne(state, inst) {
  const def = cardDef(inst);
  if (def.onDiscard) for (const eff of def.onDiscard) applyEffect(state, eff, null, false);
  state.discardPile.push(inst);
}
function applyEffect(state, eff, target, isAttackCard) {
  const p = state.player;
  switch (eff.k) {
    case 'dmg': {
      const hits = eff.hits || 1;
      for (let i = 0; i < hits && target.alive; i += 1) damageEnemy(state, target, eff.n, isAttackCard);
      break;
    }
    case 'dmgAll':
      for (const e of livingEnemies(state)) damageEnemy(state, e, eff.n, isAttackCard);
      break;
    case 'xDmg': {
      const hits = state.xSpent || 0;
      for (let i = 0; i < hits && target.alive; i += 1) damageEnemy(state, target, eff.n, isAttackCard);
      break;
    }
    case 'blockDmg':
      if (target.alive) damageEnemy(state, target, p.block, isAttackCard);
      break;
    case 'block':
      p.block += eff.n;
      emit(state, { t: 'block', who: 'player', amount: eff.n });
      break;
    case 'vuln': target.vuln += eff.n; emit(state, { t: 'debuff', uid: target.uid, kind: 'vuln', amount: eff.n }); break;
    case 'weak': target.weak += eff.n; emit(state, { t: 'debuff', uid: target.uid, kind: 'weak', amount: eff.n }); break;
    case 'vulnAll': for (const e of livingEnemies(state)) { e.vuln += eff.n; emit(state, { t: 'debuff', uid: e.uid, kind: 'vuln', amount: eff.n }); } break;
    case 'weakAll': for (const e of livingEnemies(state)) { e.weak += eff.n; emit(state, { t: 'debuff', uid: e.uid, kind: 'weak', amount: eff.n }); } break;
    case 'str': p.str += eff.n; emit(state, { t: 'buff', who: 'player', amount: eff.n }); break;
    case 'poison': target.poison += eff.n; emit(state, { t: 'poison', uid: target.uid, amount: eff.n }); break;
    case 'poisonAll': for (const e of livingEnemies(state)) { e.poison += eff.n; emit(state, { t: 'poison', uid: e.uid, amount: eff.n }); } break;
    case 'draw': drawCards(state, eff.n); break;
    case 'energy': state.energy += eff.n; emit(state, { t: 'energy', amount: eff.n }); break;
    case 'heal': {
      const healed = Math.min(eff.n, p.maxHp - p.hp);
      p.hp += healed;
      emit(state, { t: 'heal', amount: healed });
      break;
    }
    case 'discardDraw': {
      const held = state.hand;
      state.hand = [];
      for (const c of held) discardOne(state, c);
      emit(state, { t: 'discardAll', count: held.length });
      drawCards(state, held.length + eff.n);
      break;
    }
    case 'power': {
      state.powers.push({ power: eff.power, n: eff.n });
      emit(state, { t: 'power', power: eff.power });
      const bonus = relicHook(state.relics, 'powerEnergy');
      if (bonus > 0) { state.energy += bonus; emit(state, { t: 'energy', amount: bonus }); }
      break;
    }
    default: break;
  }
}
export function canPlay(state, inst) {
  const def = cardDef(inst);
  if (state.phase !== 'player' || def.unplayable) return false;
  return def.xcost ? state.energy >= 1 : def.cost <= state.energy;
}
export function playCard(state, handIndex, targetUid) {
  if (state.phase !== 'player') return false;
  const inst = state.hand[handIndex];
  if (!inst) return false;
  const def = cardDef(inst);
  if (!canPlay(state, inst)) return false;
  let target = null;
  if (def.target === 'enemy') {
    target = livingEnemies(state).find((e) => e.uid === targetUid) || livingEnemies(state)[0];
    if (!target) return false;
  }
  state.xSpent = effectiveCost(def, state.energy);
  state.energy -= state.xSpent;
  state.minEnergySeen = Math.min(state.minEnergySeen, state.energy);
  state.hand.splice(handIndex, 1);
  state.stats.cardsPlayed += 1;
  emit(state, { t: 'play', cardUid: inst.uid, cardId: inst.id, targetUid: target ? target.uid : null });
  for (const eff of def.effects) applyEffect(state, eff, target, def.type === 'attack');
  if (def.type === 'power' || def.exhaust) state.exhaustPile.push(inst);
  else state.discardPile.push(inst);
  if (livingEnemies(state).length === 0 && state.phase === 'player') {
    state.phase = 'won';
    emit(state, { t: 'victory' });
  }
  return true;
}
function resolveIntent(state, enemy) {
  const intent = enemy.intent;
  const p = state.player;
  emit(state, { t: 'enemyAct', uid: enemy.uid, kind: intent.kind });
  switch (intent.kind) {
    case 'attack': damagePlayer(state, enemy, intent.n); break;
    case 'attackMulti':
      for (let i = 0; i < intent.hits && state.phase !== 'lost'; i += 1) damagePlayer(state, enemy, intent.n);
      break;
    case 'slam': damagePlayer(state, enemy, intent.n); enemy.charged = false; break;
    case 'charge': enemy.charged = true; emit(state, { t: 'charge', uid: enemy.uid }); break;
    case 'block': enemy.block += intent.n; emit(state, { t: 'block', uid: enemy.uid, amount: intent.n }); break;
    case 'buff': enemy.str += intent.str; emit(state, { t: 'buff', uid: enemy.uid, amount: intent.str }); break;
    case 'debuff':
      if (intent.weak) { p.weak += intent.weak; emit(state, { t: 'playerDebuff', kind: 'weak', amount: intent.weak }); }
      if (intent.vuln) { p.vuln += intent.vuln; emit(state, { t: 'playerDebuff', kind: 'vuln', amount: intent.vuln }); }
      break;
    case 'summon': {
      if (livingEnemies(state).length < 4) {
        const add = makeEnemy(intent.id, state.row, state.mods.hpMul || 1);
        add.intent = pickIntent(state, add);
        state.enemies.push(add);
        emit(state, { t: 'summon', uid: add.uid });
      }
      break;
    }
    default: break;
  }
}
export function endTurn(state) {
  if (state.phase !== 'player') return;
  const kept = [];
  for (const inst of state.hand) {
    const def = cardDef(inst);
    if (def.retain) kept.push(inst);
    else if (def.ethereal) { state.exhaustPile.push(inst); emit(state, { t: 'ethereal', cardUid: inst.uid }); }
    else discardOne(state, inst);
  }
  state.hand = kept;
  emit(state, { t: 'turn', who: 'enemy', turn: state.turn });
  const actors = livingEnemies(state).slice();
  for (const enemy of actors) {
    if (state.phase === 'lost') break;
    if (!enemy.alive) continue;
    enemy.block = 0; // last turn's guard drops as it acts
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      emit(state, { t: 'poisonTick', uid: enemy.uid, amount: enemy.poison });
      enemy.poison -= 1;
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        enemy.alive = false;
        emit(state, { t: 'death', uid: enemy.uid });
        continue;
      }
    }
    resolveIntent(state, enemy);
    enemy.step += 1;
    if (enemy.alive) enemy.intent = pickIntent(state, enemy);
  }
  const p = state.player;
  if (p.weak > 0) p.weak -= 1;
  if (p.vuln > 0) p.vuln -= 1;
  for (const e of state.enemies) {
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
  }
  if (state.phase === 'lost') return;
  if (livingEnemies(state).length === 0) {
    state.phase = 'won';
    emit(state, { t: 'victory' });
    return;
  }
  beginPlayerTurn(state);
}
export function conservedCards(state) {
  return state.drawPile.length + state.hand.length + state.discardPile.length + state.exhaustPile.length;
}
// greedy auto-player (playtests + staging)
function expectedDamage(state, def, target) {
  let total = 0;
  for (const eff of def.effects) {
    if (eff.k === 'dmg') {
      let per = eff.n + state.player.str;
      if (state.player.weak > 0) per = Math.floor(per * 0.75);
      if (target && target.vuln > 0) per = Math.floor(per * 1.5);
      total += per * (eff.hits || 1);
    } else if (eff.k === 'dmgAll') {
      total += eff.n * livingEnemies(state).length;
    } else if (eff.k === 'xDmg') {
      let per = eff.n + state.player.str;
      if (state.player.weak > 0) per = Math.floor(per * 0.75);
      if (target && target.vuln > 0) per = Math.floor(per * 1.5);
      total += per * state.energy;
    } else if (eff.k === 'blockDmg') {
      total += state.player.block;
    }
  }
  return total;
}
function scoreCard(state, def, target) {
  const incoming = livingEnemies(state).reduce((s, e) => s + intentDamage(e.intent, e.str), 0);
  const incomingAfterBlock = Math.max(0, incoming - state.player.block);
  let score = 0;
  for (const eff of def.effects) {
    switch (eff.k) {
      case 'power': score += 55; break;
      case 'draw': score += 42; break;
      case 'energy': score += 38; break;
      case 'discardDraw': score += 20; break;
      case 'dmg': case 'dmgAll': case 'blockDmg': case 'xDmg': {
        const dmg = expectedDamage(state, def, target);
        score += 26 + dmg;
        if (target && dmg >= target.hp + target.block) score += 120; // lethal
        else if (eff.k === 'xDmg') score -= 14; // spend X last, after cheaper plays
        break;
      }
      case 'block': {
        score += incomingAfterBlock > 0 ? 40 + Math.min(eff.n, incomingAfterBlock) * 1.5 : 4;
        if (state.player.hp <= incomingAfterBlock + 6) score += 90; // survival first
        break;
      }
      case 'vuln': case 'vulnAll': score += 24; break;
      case 'weak': case 'weakAll': score += incoming > 6 ? 26 : 12; break;
      case 'poison': case 'poisonAll': score += 22 + eff.n; break;
      case 'str': score += 30; break;
      case 'heal': score += state.player.hp < state.player.maxHp * 0.6 ? 36 : 3; break;
      default: break;
    }
  }
  return score;
}
function bestTarget(state, def) {
  const foes = livingEnemies(state);
  if (foes.length === 0) return null;
  if (def.target !== 'enemy') return foes[0];
  return foes.slice().sort((a, b) => {
    const ea = a.hp + a.block - (a.vuln > 0 ? 6 : 0);
    const eb = b.hp + b.block - (b.vuln > 0 ? 6 : 0);
    return ea - eb;
  })[0];
}
export function autoPlayTurn(state) {
  let played = 0;
  for (let guard = 0; guard < 40 && state.phase === 'player'; guard += 1) {
    let best = null;
    for (let i = 0; i < state.hand.length; i += 1) {
      const inst = state.hand[i];
      if (!canPlay(state, inst)) continue;
      const def = cardDef(inst);
      const target = bestTarget(state, def);
      const score = scoreCard(state, def, target);
      if (!best || score > best.score) best = { i, score, target };
    }
    if (!best || best.score < 6) break;
    if (!playCard(state, best.i, best.target ? best.target.uid : null)) break;
    played += 1;
  }
  if (state.phase === 'player') endTurn(state);
  return played;
}
export function simulateCombat(state, maxTurns = 120) {
  let guard = 0;
  while (state.phase === 'player' && guard < maxTurns) {
    autoPlayTurn(state);
    guard += 1;
    state.events.length = 0; // playtests do not animate
  }
  return state.phase;
}
