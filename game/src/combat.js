// Combat: pure turn-based state machine, no DOM. Actions append to
// state.events for render.js to animate; the greedy auto-player drives
// playtests and screenshot staging. v3 systems: Momentum, Echo, Splash,
// Forecast, Thorns, Banked Energy, elite modifiers, tide surges, classes.
import { cardDef } from './cards.js';
import { ENEMIES, ELITE_MODS, nextIntent, intentDamage, scaleHp, scaleDmg } from './enemies.js';
import { relicHook } from './relics.js';
import { TUNING } from './config.js';
let enemyUid = 1;
export function makeEnemy(id, row, hpMul = 1) {
const def = ENEMIES[id]; enemyUid += 1; const hp = Math.round(scaleHp(def.hp, row) * hpMul);
return { uid: enemyUid, id, name: def.name, art: def.art, hue: def.hue, elite: !!def.elite, boss: !!def.boss, hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, poison: 0, thorns: 0, mod: null, step: 0, charged: false, intent: null, alive: true };
}
export function createCombat({ deck, hp, maxHp, relics, enemyIds, row, rng, mods = {}, classId = 'sailor' }) {
const state = { rng, row, relics: relics.slice(), mods, classId, player: { hp, maxHp, block: 0, str: 0, weak: 0, vuln: 0, poison: 0, thorns: 0 }, enemies: enemyIds.map((id) => makeEnemy(id, row, mods.hpMul || 1)), drawPile: rng.shuffled(deck), hand: [], discardPile: [], exhaustPile: [], energy: 0, maxEnergy: TUNING.baseEnergy, bankCap: 0, banked: 0, turn: 0, turnPlays: 0, phase: 'player', powers: [], firstAttackUsed: false, lastPlayed: null, forecast: null, forecastDraw: 0, surge: null, surgeFirst: rng.chance(0.5) ? 'high' : 'low', surgeCount: 0, surgeStr: 0, surgeDmg: 0, events: [], minEnergySeen: 99, deckSize: deck.length, stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, turnsTaken: 0, biggestHit: 0, surgeTurns: [], bankedTotal: 0, mech: { momentum: 0, echo: 0, splash: 0, forecast: 0, thorns: 0, bank: 0 } } };
state.player.str += relicHook(relics, 'combatStartStr');
const startPoison = relicHook(relics, 'combatStartPoisonAll'); const startWeak = relicHook(relics, 'combatStartWeakAll');
for (const e of state.enemies) {
e.poison += startPoison; e.weak += startWeak;
if (e.elite) { e.mod = rng.pick(Object.keys(ELITE_MODS)); if (e.mod === 'swift') e.block += 3; if (e.mod === 'thorny') e.thorns = 3; }
e.intent = pickIntent(state, e);
}
beginPlayerTurn(state, true); return state;
}
function pickIntent(state, enemy) {
const intent = nextIntent(ENEMIES[enemy.id], enemy.step, enemy, state.rng);
if (intent.kind === 'attack' || intent.kind === 'attackMulti' || intent.kind === 'slam') intent.n = scaleDmg(intent.n, state.row) + (state.mods.dmgBonus || 0) + (enemy.mod === 'frenzied' ? 2 : 0);
return intent;
}
export function refreshIntent(state, enemy) { enemy.intent = pickIntent(state, enemy); return enemy.intent; }
function emit(state, ev) { state.events.push(ev); }
export function livingEnemies(state) { return state.enemies.filter((e) => e.alive); }
function reshuffle(state) {
if (state.discardPile.length === 0) return false;
state.drawPile = state.rng.shuffled(state.discardPile); state.discardPile = []; emit(state, { t: 'reshuffle' }); return true;
}
function drawCards(state, n) {
for (let i = 0; i < n && state.hand.length < 10; i += 1) {
if (state.drawPile.length === 0 && !reshuffle(state)) return;
state.hand.push(state.drawPile.pop()); emit(state, { t: 'draw' });
}
}
function beginPlayerTurn(state, first = false) {
const p = state.player; state.turn += 1; state.turnPlays = 0; state.stats.turnsTaken = state.turn;
if (p.poison > 0) {
p.hp -= p.poison; state.stats.damageTaken += p.poison; emit(state, { t: 'poisonTick', who: 'player', amount: p.poison }); p.poison -= 1;
if (p.hp <= 0) { p.hp = 0; state.phase = 'lost'; emit(state, { t: 'defeat' }); return; }
}
p.block = 0;
if (first) { p.block += relicHook(state.relics, 'combatStartBlock'); if (state.classId === 'captain') p.block += 6; }
p.block += relicHook(state.relics, 'turnStartBlock');
if (state.surgeStr) { p.str -= state.surgeStr; state.surgeStr = 0; }
state.surgeDmg = 0; state.surge = null; let surgeDraw = 0;
if (state.turn % 3 === 0) {
const kind = state.surgeCount % 2 === 0 ? state.surgeFirst : state.surgeFirst === 'high' ? 'low' : 'high';
state.surgeCount += 1; state.surge = { kind, turn: state.turn }; state.stats.surgeTurns.push(state.turn); emit(state, { t: 'surge', kind });
if (kind === 'high') { p.str += 1; state.surgeStr = 1; state.surgeDmg = 2; }
else { surgeDraw = 1; for (const e of livingEnemies(state)) { e.weak += 1; emit(state, { t: 'debuff', uid: e.uid, kind: 'weak', amount: 1 }); } }
}
state.energy = state.maxEnergy + state.banked + (first ? relicHook(state.relics, 'firstTurnEnergy') : 0);
state.minEnergySeen = Math.min(state.minEnergySeen, state.energy);
let powerDraw = 0;
for (const pw of state.powers) {
if (pw.power === 'stormheart') { p.str += pw.n; emit(state, { t: 'powerTick', power: pw.power }); }
if (pw.power === 'tidepool') { p.block += pw.n; emit(state, { t: 'block', who: 'player', amount: pw.n }); }
if (pw.power === 'tidecaller') powerDraw += pw.n;
if (pw.power === 'ironlung') { const h = Math.min(pw.n, p.maxHp - p.hp); p.hp += h; emit(state, { t: 'heal', amount: h }); }
if (pw.power === 'brineheart') for (const e of livingEnemies(state)) { e.poison += pw.n; emit(state, { t: 'poison', uid: e.uid, amount: pw.n }); }
}
drawCards(state, TUNING.handSize + powerDraw + surgeDraw + (first ? relicHook(state.relics, 'firstTurnDraw') : 0));
state.phase = 'player'; emit(state, { t: 'turn', who: 'player', turn: state.turn });
}
function strike(attacker, target, base) {
let dmg = base + (attacker ? attacker.str : 0);
if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
dmg = Math.max(0, dmg); const blocked = Math.min(target.block, dmg); target.block -= blocked;
const hpLoss = dmg - blocked; target.hp -= hpLoss; return { dmg, blocked, hpLoss };
}
function killCheck(state, enemy) { if (enemy.hp <= 0 && enemy.alive) { enemy.hp = 0; enemy.alive = false; emit(state, { t: 'death', uid: enemy.uid }); } }
function reflectToPlayer(state, amount) {
const p = state.player; const blocked = Math.min(p.block, amount); p.block -= blocked;
const hpLoss = amount - blocked; p.hp -= hpLoss; state.stats.damageTaken += hpLoss; emit(state, { t: 'thornsPlayer', amount, hpLoss });
if (p.hp <= 0) { p.hp = 0; state.phase = 'lost'; emit(state, { t: 'defeat' }); }
}
function damageEnemy(state, enemy, base, isAttackCard) {
if (!enemy.alive) return;
let bonus = isAttackCard ? relicHook(state.relics, 'attackBonus') : 0;
if (isAttackCard && !state.firstAttackUsed) { bonus += relicHook(state.relics, 'firstAttackBonus'); state.firstAttackUsed = true; }
let b = base + bonus; if (enemy.mod === 'armored') b = Math.max(0, b - 2);
const r = strike(state.player, enemy, b);
state.stats.damageDealt += r.hpLoss; state.stats.biggestHit = Math.max(state.stats.biggestHit, r.hpLoss);
emit(state, { t: 'hit', uid: enemy.uid, amount: r.dmg, blocked: r.blocked, hpLoss: r.hpLoss });
killCheck(state, enemy);
if (enemy.thorns > 0 && r.hpLoss > 0 && state.phase === 'player') reflectToPlayer(state, enemy.thorns);
}
function damagePlayer(state, enemy, base) {
const r = strike(enemy, state.player, base + state.surgeDmg);
state.stats.damageTaken += r.hpLoss; emit(state, { t: 'playerHit', amount: r.dmg, blocked: r.blocked, hpLoss: r.hpLoss });
if (state.player.hp <= 0) { state.player.hp = 0; state.phase = 'lost'; emit(state, { t: 'defeat' }); return; }
if (enemy && state.player.thorns > 0 && r.dmg > 0 && enemy.alive) {
const t = state.player.thorns; const blocked = Math.min(enemy.block, t); enemy.block -= blocked;
const hpLoss = t - blocked; enemy.hp -= hpLoss; state.stats.damageDealt += hpLoss; state.stats.mech.thorns += 1;
emit(state, { t: 'thorns', uid: enemy.uid, amount: t, hpLoss }); killCheck(state, enemy);
}
}
function discardOne(state, inst) {
const def = cardDef(inst);
if (def.onDiscard) for (const eff of def.onDiscard) applyEffect(state, eff, null, false, 0);
state.discardPile.push(inst);
}
function applyEffect(state, eff, target, isAttackCard, playsBefore) {
const p = state.player;
switch (eff.k) {
case 'dmg': for (let i = 0; i < (eff.hits || 1) && target.alive; i += 1) damageEnemy(state, target, eff.n, isAttackCard); break;
case 'dmgAll': for (const e of livingEnemies(state)) damageEnemy(state, e, eff.n, isAttackCard); break;
case 'xDmg': for (let i = 0; i < (state.xSpent || 0) && target.alive; i += 1) damageEnemy(state, target, eff.n, isAttackCard); break;
case 'blockDmg': if (target.alive) damageEnemy(state, target, p.block + (eff.n || 0), isAttackCard); break;
case 'mom': state.stats.mech.momentum += 1; if (target.alive) damageEnemy(state, target, eff.n + eff.per * playsBefore, isAttackCard); break;
case 'momBlock': state.stats.mech.momentum += 1; p.block += eff.n + eff.per * playsBefore; emit(state, { t: 'block', who: 'player', amount: eff.n + eff.per * playsBefore }); break;
case 'splash': {
state.stats.mech.splash += 1;
if (target.alive) damageEnemy(state, target, eff.n, isAttackCard);
for (const e of livingEnemies(state)) if (e !== target) damageEnemy(state, e, eff.s, isAttackCard);
break;
}
case 'echo': {
state.stats.mech.echo += 1;
const last = state.lastPlayed; const foe = target && target.alive ? target : livingEnemies(state)[0];
if (last && last.dmgDealt > 0 && foe) damageEnemy(state, foe, Math.max(1, Math.floor(last.dmgDealt * eff.pct / 100)), isAttackCard);
else if (last && last.blockGained > 0) { const g = Math.max(1, Math.floor(last.blockGained * eff.pct / 100)); p.block += g; emit(state, { t: 'block', who: 'player', amount: g }); }
else if (foe) damageEnemy(state, foe, eff.n, isAttackCard);
break;
}
case 'forecast': {
if (state.drawPile.length === 0) reshuffle(state);
state.forecast = { cards: state.drawPile.slice(-eff.n).reverse() }; state.stats.mech.forecast += 1; emit(state, { t: 'forecast', count: state.forecast.cards.length });
break;
}
case 'forecastDraw': if (state.forecast) state.forecastDraw += eff.n; else drawCards(state, eff.n); break;
case 'thorns': p.thorns += eff.n; emit(state, { t: 'thornsGain', amount: eff.n }); break;
case 'bank': state.bankCap = Math.max(state.bankCap, eff.n); emit(state, { t: 'bank', amount: state.bankCap }); break;
case 'poisonSpread': {
if (target.alive) { target.poison += eff.n; emit(state, { t: 'poison', uid: target.uid, amount: eff.n }); }
for (const e of livingEnemies(state)) if (e !== target) { e.poison += eff.s; emit(state, { t: 'poison', uid: e.uid, amount: eff.s }); }
break;
}
case 'block': p.block += eff.n; emit(state, { t: 'block', who: 'player', amount: eff.n }); break;
case 'vuln': target.vuln += eff.n; emit(state, { t: 'debuff', uid: target.uid, kind: 'vuln', amount: eff.n }); break;
case 'weak': target.weak += eff.n; emit(state, { t: 'debuff', uid: target.uid, kind: 'weak', amount: eff.n }); break;
case 'vulnAll': for (const e of livingEnemies(state)) { e.vuln += eff.n; emit(state, { t: 'debuff', uid: e.uid, kind: 'vuln', amount: eff.n }); } break;
case 'weakAll': for (const e of livingEnemies(state)) { e.weak += eff.n; emit(state, { t: 'debuff', uid: e.uid, kind: 'weak', amount: eff.n }); } break;
case 'str': p.str += eff.n; emit(state, { t: 'buff', who: 'player', amount: eff.n }); break;
case 'poison': target.poison += eff.n; emit(state, { t: 'poison', uid: target.uid, amount: eff.n }); break;
case 'poisonAll': for (const e of livingEnemies(state)) { e.poison += eff.n; emit(state, { t: 'poison', uid: e.uid, amount: eff.n }); } break;
case 'draw': drawCards(state, eff.n); break;
case 'energy': state.energy += eff.n; emit(state, { t: 'energy', amount: eff.n }); break;
case 'heal': { const h = Math.min(eff.n, p.maxHp - p.hp); p.hp += h; emit(state, { t: 'heal', amount: h }); break; }
case 'discardDraw': {
const held = state.hand; state.hand = [];
for (const c of held) discardOne(state, c);
emit(state, { t: 'discardAll', count: held.length }); drawCards(state, held.length + eff.n);
break;
}
case 'power': {
state.powers.push({ power: eff.power, n: eff.n }); emit(state, { t: 'power', power: eff.power });
const bonus = relicHook(state.relics, 'powerEnergy');
if (bonus > 0) { state.energy += bonus; emit(state, { t: 'energy', amount: bonus }); }
break;
}
default: break;
}
}
export function forecastResolve(state, idx, discard = false) {
if (!state.forecast) return false;
const inst = state.forecast.cards[idx]; if (!inst) return false;
const at = state.drawPile.findIndex((c) => c.uid === inst.uid);
if (at >= 0) state.drawPile.splice(at, 1);
if (discard) discardOne(state, inst); else state.drawPile.push(inst);
state.forecast = null; emit(state, { t: 'forecastResolve', discard });
if (state.forecastDraw > 0) { const n = state.forecastDraw; state.forecastDraw = 0; drawCards(state, n); }
return true;
}
export function costOf(state, inst) {
const def = cardDef(inst);
if (def.xcost) return state.energy;
const discount = state.classId === 'sailor' && state.stats.cardsPlayed === 0 ? 1 : 0;
return Math.max(0, def.cost - discount);
}
export function canPlay(state, inst) {
const def = cardDef(inst);
if (state.phase !== 'player' || def.unplayable) return false;
return def.xcost ? state.energy >= 1 : costOf(state, inst) <= state.energy;
}
export function playCard(state, handIndex, targetUid) {
if (state.phase !== 'player') return false;
const inst = state.hand[handIndex]; if (!inst || !canPlay(state, inst)) return false;
const def = cardDef(inst); let target = null;
if (def.target === 'enemy') {
target = livingEnemies(state).find((e) => e.uid === targetUid) || livingEnemies(state)[0];
if (!target) return false;
}
const playsBefore = state.turnPlays; const dmgBefore = state.stats.damageDealt; const blockBefore = state.player.block;
state.xSpent = costOf(state, inst); state.energy -= state.xSpent;
state.minEnergySeen = Math.min(state.minEnergySeen, state.energy);
state.hand.splice(handIndex, 1); state.stats.cardsPlayed += 1; state.turnPlays += 1;
emit(state, { t: 'play', cardUid: inst.uid, cardId: inst.id, targetUid: target ? target.uid : null });
for (const eff of def.effects) applyEffect(state, eff, target, def.type === 'attack', playsBefore);
const isEcho = def.effects.some((e) => e.k === 'echo');
if (!isEcho) state.lastPlayed = { dmgDealt: state.stats.damageDealt - dmgBefore, blockGained: Math.max(0, state.player.block - blockBefore), targetUid: target ? target.uid : null };
if (def.type === 'power' || def.exhaust) state.exhaustPile.push(inst); else state.discardPile.push(inst);
if (livingEnemies(state).length === 0 && state.phase === 'player') { state.phase = 'won'; emit(state, { t: 'victory' }); }
return true;
}
function resolveIntent(state, enemy) {
const intent = enemy.intent; const p = state.player;
emit(state, { t: 'enemyAct', uid: enemy.uid, kind: intent.kind });
switch (intent.kind) {
case 'attack': damagePlayer(state, enemy, intent.n); break;
case 'attackMulti': for (let i = 0; i < intent.hits && state.phase !== 'lost'; i += 1) damagePlayer(state, enemy, intent.n); break;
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
add.intent = pickIntent(state, add); state.enemies.push(add); emit(state, { t: 'summon', uid: add.uid });
}
break;
}
default: break;
}
}
export function endTurn(state) {
if (state.phase !== 'player') return;
state.banked = Math.min(state.energy, state.bankCap);
if (state.banked > 0) { state.stats.mech.bank += 1; state.stats.bankedTotal += state.banked; }
state.forecast = null; state.forecastDraw = 0;
const kept = [];
for (const inst of state.hand) {
const def = cardDef(inst);
if (def.retain) kept.push(inst);
else if (def.ethereal) { state.exhaustPile.push(inst); emit(state, { t: 'ethereal', cardUid: inst.uid }); }
else discardOne(state, inst);
}
state.hand = kept; emit(state, { t: 'turn', who: 'enemy', turn: state.turn });
const actors = livingEnemies(state).slice().sort((a, b) => (b.mod === 'swift' ? 1 : 0) - (a.mod === 'swift' ? 1 : 0));
for (const enemy of actors) {
if (state.phase === 'lost') break;
if (!enemy.alive) continue;
enemy.block = 0;
if (enemy.mod === 'regenerating' && enemy.hp < enemy.maxHp) {
const h = Math.min(4, enemy.maxHp - enemy.hp); enemy.hp += h; emit(state, { t: 'regen', uid: enemy.uid, amount: h });
}
if (enemy.poison > 0) {
const tick = enemy.poison + (state.classId === 'witch' ? 1 : 0);
enemy.hp -= tick; emit(state, { t: 'poisonTick', uid: enemy.uid, amount: tick }); enemy.poison -= 1;
if (enemy.hp <= 0) { enemy.hp = 0; enemy.alive = false; emit(state, { t: 'death', uid: enemy.uid }); continue; }
}
resolveIntent(state, enemy); enemy.step += 1;
if (enemy.alive) enemy.intent = pickIntent(state, enemy);
}
const p = state.player;
if (p.weak > 0) p.weak -= 1;
if (p.vuln > 0) p.vuln -= 1;
for (const e of state.enemies) { if (e.weak > 0) e.weak -= 1; if (e.vuln > 0) e.vuln -= 1; }
if (state.phase === 'lost') return;
if (livingEnemies(state).length === 0) { state.phase = 'won'; emit(state, { t: 'victory' }); return; }
beginPlayerTurn(state);
}
export function conservedCards(state) { return state.drawPile.length + state.hand.length + state.discardPile.length + state.exhaustPile.length; }
// greedy auto-player (playtests + staging)
function expectedDamage(state, def, target) {
let total = 0;
for (const eff of def.effects) {
if (eff.k === 'dmg') {
let per = eff.n + state.player.str;
if (state.player.weak > 0) per = Math.floor(per * 0.75);
if (target && target.vuln > 0) per = Math.floor(per * 1.5);
if (target && target.mod === 'armored') per = Math.max(0, per - 2);
total += per * (eff.hits || 1);
} else if (eff.k === 'dmgAll') total += eff.n * livingEnemies(state).length;
else if (eff.k === 'mom') total += eff.n + eff.per * state.turnPlays;
else if (eff.k === 'splash') total += eff.n + eff.s * Math.max(0, livingEnemies(state).length - 1);
else if (eff.k === 'echo') total += state.lastPlayed ? Math.floor(state.lastPlayed.dmgDealt * eff.pct / 100) : eff.n;
else if (eff.k === 'xDmg') {
let per = eff.n + state.player.str;
if (state.player.weak > 0) per = Math.floor(per * 0.75);
if (target && target.vuln > 0) per = Math.floor(per * 1.5);
total += per * state.energy;
} else if (eff.k === 'blockDmg') total += state.player.block + (eff.n || 0);
}
return total;
}
function scoreCard(state, def, target) {
const incoming = livingEnemies(state).reduce((s, e) => s + intentDamage(e.intent, e.str), 0) + (state.surgeDmg ? livingEnemies(state).length * state.surgeDmg : 0);
const incomingAfterBlock = Math.max(0, incoming - state.player.block);
let score = 0;
for (const eff of def.effects) {
switch (eff.k) {
case 'power': score += 55; break;
case 'forecast': score += 46; break;
case 'forecastDraw': score += 20; break;
case 'bank': score += state.bankCap >= eff.n ? 4 : 34; break;
case 'thorns': score += incoming > 0 ? 24 + eff.n * 2 : 10; break;
case 'draw': score += 42; break;
case 'energy': score += 38; break;
case 'discardDraw': score += 20; break;
case 'momBlock': score += incomingAfterBlock > 0 ? 30 + eff.per * state.turnPlays : 6; break;
case 'dmg': case 'dmgAll': case 'blockDmg': case 'xDmg': case 'mom': case 'splash': case 'echo': {
const dmg = expectedDamage(state, def, target); score += 26 + dmg;
if (eff.k === 'mom' && state.turnPlays === 0) score -= 10;
if (eff.k === 'echo' && (!state.lastPlayed || state.lastPlayed.dmgDealt === 0)) score -= 16;
if (target && dmg >= target.hp + target.block) score += 120;
else if (eff.k === 'xDmg') score -= 14;
break;
}
case 'block': {
score += incomingAfterBlock > 0 ? 40 + Math.min(eff.n, incomingAfterBlock) * 1.5 : 4;
if (state.player.hp <= incomingAfterBlock + 6) score += 90;
break;
}
case 'vuln': case 'vulnAll': score += 24; break;
case 'weak': case 'weakAll': score += incoming > 6 ? 26 : 12; break;
case 'poison': case 'poisonAll': case 'poisonSpread': score += 22 + eff.n; break;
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
return foes.slice().sort((a, b) => (a.hp + a.block - (a.vuln > 0 ? 6 : 0)) - (b.hp + b.block - (b.vuln > 0 ? 6 : 0)))[0];
}
function autoForecast(state) {
if (!state.forecast) return;
const cards = state.forecast.cards;
const bad = cards.findIndex((c) => cardDef(c).unplayable);
if (bad >= 0) { forecastResolve(state, bad, true); return; }
let bestIdx = 0; let bestScore = -1;
cards.forEach((c, i) => {
const def = cardDef(c); const s = scoreCard(state, def, bestTarget(state, def));
if (s > bestScore) { bestScore = s; bestIdx = i; }
});
forecastResolve(state, bestIdx, false);
}
export function autoPlayTurn(state) {
let played = 0;
for (let guard = 0; guard < 40 && state.phase === 'player'; guard += 1) {
if (state.forecast) { autoForecast(state); continue; }
let best = null;
for (let i = 0; i < state.hand.length; i += 1) {
const inst = state.hand[i];
if (!canPlay(state, inst)) continue;
const def = cardDef(inst); const target = bestTarget(state, def); const score = scoreCard(state, def, target);
if (!best || score > best.score) best = { i, score, target };
}
if (!best || best.score < 6) break;
if (!playCard(state, best.i, best.target ? best.target.uid : null)) break;
played += 1;
}
if (state.forecast) autoForecast(state);
if (state.phase === 'player') endTurn(state);
return played;
}
export function simulateCombat(state, maxTurns = 120) {
let guard = 0;
while (state.phase === 'player' && guard < maxTurns) { autoPlayTurn(state); guard += 1; state.events.length = 0; }
return state.phase;
}
