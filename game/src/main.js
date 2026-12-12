// Boot, routing, input, animation. Logic lives in combat.js/run.js;
// this file turns event queues into motion/sound and stages ?shot= scenes.
import { STAGE_W, STAGE_H } from './config.js';
import { cardDef, makeCard, CARDS } from './cards.js';
import { createCombat, playCard, endTurn, autoPlayTurn, simulateCombat, livingEnemies, canPlay } from './combat.js';
import { intentDamage } from './enemies.js';
import { newRun, moveTo, nextNodes, startNodeCombat, applyCombatVictory, gainRelic, restHeal, restUpgrade, shopStock, treasureRelic, rollEvent, applyEventChoice, chooseNextNode, advanceAct } from './run.js';
import { newUi, handleCombatKey } from './input.js';
import { titleHtml, mapHtml, combatHtml, rewardHtml, restHtml, shopHtml, eventHtml, treasureHtml, summaryHtml, deckOverlayHtml } from './render.js';
import { Juice } from './juice.js';
import { initAudio, sfx } from './audio.js';
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const BASE_SEED = Number(params.get('seed') || 7) >>> 0;
const stageEl = document.getElementById('stage');
const scaleEl = document.getElementById('stage-scale');
const screenEl = document.getElementById('screen');
const juice = new Juice(stageEl, document.getElementById('fx-canvas'), document.getElementById('floater-layer'));
if (SHOT) juice.reduced = true; // still frames must not drift
function loadJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function saveJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}
const settings = loadJson('tidebound-settings', {
  reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  bigText: false,
});
let history = loadJson('tidebound-history', []);
const G = {
  seed: BASE_SEED,
  ascension: loadJson('tidebound-ascension', 0),
  run: null,
  combat: null,
  screen: 'title',
  reward: null,
  stock: null,
  event: null,
  eventResult: null,
  treasure: null,
  eventCombat: false,
  shopRemoving: false,
  restUpgrading: false,
  deckOpen: false,
  recorded: false,
  startTime: 0,
  ui: newUi(),
};
function applySettings() {
  document.body.classList.toggle('reduced-motion', !!settings.reduced);
  document.body.classList.toggle('big-text', !!settings.bigText);
  juice.reduced = !!settings.reduced || !!SHOT;
  saveJson('tidebound-settings', settings);
}
applySettings();
function announce(msg) {
  const el = document.getElementById('announcer');
  if (el) el.textContent = msg;
}
function intentSummary() {
  if (!G.combat) return '';
  return livingEnemies(G.combat).map((e) => `${e.name}: ${e.intent ? e.intent.kind : 'waiting'}`).join('. ');
}
function fitStage() {
  const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  scaleEl.style.transform = `translate(-50%, -50%) scale(${s})`;
  scaleEl.dataset.scale = String(s);
}
window.addEventListener('resize', fitStage);
fitStage();
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  juice.update(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.addEventListener('pointerdown', () => initAudio(), { once: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function centerOf(el) {
  const s = Number(scaleEl.dataset.scale || 1);
  const stageRect = stageEl.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: (r.left + r.width / 2 - stageRect.left) / s,
    y: (r.top + r.height / 2 - stageRect.top) / s,
  };
}
function enemyEl(uid) {
  return screenEl.querySelector(`.enemy-unit[data-uid="${uid}"] .enemy-portrait`)
    || screenEl.querySelector(`.enemy-unit[data-uid="${uid}"]`);
}
// ---------- mounting ----------
function mount(html) {
  screenEl.innerHTML = html;
  const deckBtn = document.getElementById('deck-btn');
  if (deckBtn) deckBtn.addEventListener('click', () => toggleDeck(true));
}
function toggleDeck(open) {
  const existing = document.getElementById('deck-overlay');
  if (existing) existing.remove();
  G.deckOpen = open && !!G.run;
  if (G.deckOpen) {
    stageEl.insertAdjacentHTML('beforeend', deckOverlayHtml(G.run));
    document.getElementById('deck-close-btn').addEventListener('click', () => toggleDeck(false));
  }
}
function dailySeed() {
  const d = new Date();
  return Number(`${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`);
}
function showTitle() {
  G.screen = 'title';
  mount(titleHtml({ seed: G.seed, ascension: G.ascension, settings, history }));
  document.getElementById('start-btn').addEventListener('click', () => startRun(G.seed));
  document.getElementById('daily-btn').addEventListener('click', () => { G.seed = dailySeed(); startRun(G.seed); });
  document.getElementById('seed-btn').addEventListener('click', () => {
    G.seed = (G.seed + 1) >>> 0;
    showTitle();
  });
  document.getElementById('seed-use-btn').addEventListener('click', () => {
    const v = Number(document.getElementById('seed-input').value);
    if (Number.isFinite(v) && v >= 0) { G.seed = v >>> 0; showTitle(); }
  });
  screenEl.querySelectorAll('[data-asc]').forEach((el) => {
    el.addEventListener('click', () => {
      G.ascension = Number(el.dataset.asc);
      saveJson('tidebound-ascension', G.ascension);
      showTitle();
    });
  });
  document.getElementById('motion-toggle').addEventListener('click', () => { settings.reduced = !settings.reduced; applySettings(); showTitle(); });
  document.getElementById('text-toggle').addEventListener('click', () => { settings.bigText = !settings.bigText; applySettings(); showTitle(); });
}
function startRun(seed) {
  G.run = newRun(seed, G.ascension);
  G.recorded = false;
  G.startTime = Date.now();
  announce(`Act 1. ${G.run.map.chartName}. Choose your first isle.`);
  showMap();
}
function showMap() {
  G.screen = 'map';
  G.combat = null;
  G.ui = newUi();
  mount(mapHtml(G.run));
  screenEl.querySelectorAll('.map-node.reachable').forEach((el) => {
    el.addEventListener('click', () => enterNode(el.dataset.node));
  });
}
function enterNode(nodeId) {
  const node = moveTo(G.run, nodeId);
  G.run.stats.roomsCleared += 1;
  resolveNode(node);
}
function resolveNode(node) {
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    G.eventCombat = false;
    beginCombat(node);
  } else if (node.type === 'rest') {
    G.restUpgrading = false;
    showRest();
  } else if (node.type === 'shop') {
    G.stock = shopStock(G.run);
    G.shopRemoving = false;
    showShop();
  } else if (node.type === 'event') {
    G.event = rollEvent(G.run);
    G.eventResult = null;
    showEvent();
  } else if (node.type === 'treasure') {
    G.treasure = treasureRelic(G.run);
    showTreasure();
  }
}
// ---------- combat ----------
function beginCombat(node) {
  G.combat = startNodeCombat(G.run, node);
  G.screen = 'combat';
  G.ui = newUi();
  renderCombat();
  if (node.type === 'boss') sfx.bell();
  showBanner(node.type === 'boss' ? G.run.map.bossName : 'YOUR TURN');
  announce(`Combat at ${node.name || 'the isle'}. ${intentSummary()}. Your turn.`);
}
function renderCombat() {
  mount(combatHtml(G.run, G.combat, G.ui));
  bindCombat();
}
function bindCombat() {
  screenEl.querySelectorAll('[data-hand]').forEach((el) => {
    el.addEventListener('click', () => onCardClick(Number(el.dataset.hand)));
  });
  screenEl.querySelectorAll('.enemy-unit').forEach((el) => {
    el.addEventListener('click', () => {
      if (G.ui.targeting && G.ui.selectedIndex >= 0) {
        playFlow(G.ui.selectedIndex, Number(el.dataset.uid));
      }
    });
  });
  const endBtn = document.getElementById('end-turn-btn');
  if (endBtn) endBtn.addEventListener('click', endTurnFlow);
}
function showBanner(text) {
  const banner = document.getElementById('turn-banner');
  if (!banner) return;
  banner.textContent = text;
  banner.classList.remove('show');
  void banner.offsetWidth;
  banner.classList.add('show');
}
function onCardClick(index) {
  if (G.ui.animating || G.combat.phase !== 'player') return;
  const inst = G.combat.hand[index];
  if (!inst) return;
  const def = cardDef(inst);
  G.ui.focusIndex = index;
  if (!canPlay(G.combat, inst)) { sfx.select(); renderCombat(); return; }
  sfx.select();
  if (def.target === 'enemy' && livingEnemies(G.combat).length > 1) {
    G.ui.selectedIndex = index;
    G.ui.targeting = true;
    G.ui.targetIndex = 0;
    renderCombat();
    announce(`${def.name} selected. Aiming at ${livingEnemies(G.combat)[0].name}. Arrow keys change target, Enter plays.`);
    return;
  }
  const target = def.target === 'enemy' ? livingEnemies(G.combat)[0] : null;
  playFlow(index, target ? target.uid : null);
}
async function flyCard(fromEl, toEl) {
  if (!fromEl || !toEl || juice.reduced) return;
  const s = Number(scaleEl.dataset.scale || 1);
  const stageRect = stageEl.getBoundingClientRect();
  const r = fromEl.getBoundingClientRect();
  const clone = fromEl.cloneNode(true);
  clone.classList.add('card-flying');
  clone.style.left = `${(r.left - stageRect.left) / s}px`;
  clone.style.top = `${(r.top - stageRect.top) / s}px`;
  clone.style.width = `${r.width / s}px`;
  stageEl.appendChild(clone);
  const from = centerOf(fromEl);
  const to = centerOf(toEl);
  const anim = clone.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(0.45)`, opacity: 0.2 },
  ], { duration: 260, easing: 'cubic-bezier(.3,.7,.4,1)' });
  await anim.finished.catch(() => {});
  clone.remove();
}
async function animateEvents(events, pace = 1) {
  for (const ev of events) {
    if (ev.t === 'hit') {
      const foe = G.combat.enemies.find((e) => e.uid === ev.uid);
      announce(ev.hpLoss > 0 ? `${foe ? foe.name : 'Enemy'} takes ${ev.hpLoss} damage.` : `${foe ? foe.name : 'Enemy'} blocked the hit.`);
      const el = enemyEl(ev.uid);
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 30, ev.hpLoss > 0 ? `-${ev.hpLoss}` : 'BLOCKED', ev.hpLoss >= 12 ? 'floater-big' : 'floater-dmg');
        if (ev.blocked > 0) juice.floater(c.x, c.y + 14, `⛨ ${ev.blocked}`, 'floater-block');
        juice.burst(c.x, c.y, '#ff6b5e', ev.hpLoss >= 12 ? 22 : 12);
        el.classList.add('hit-flash');
        setTimeout(() => el.classList.remove('hit-flash'), 200);
      }
      juice.addTrauma(ev.hpLoss >= 12 ? 0.35 : 0.18);
      juice.hitstop(ev.hpLoss >= 12 ? 0.07 : 0.03);
      if (ev.hpLoss >= 12) sfx.bigHit(); else sfx.hit();
      await sleep(210 * pace);
    } else if (ev.t === 'playerHit') {
      announce(ev.hpLoss > 0 ? `You take ${ev.hpLoss} damage. ${G.combat.player.hp} HP left.` : 'Your Block absorbed the hit.');
      const el = screenEl.querySelector('.player-portrait');
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 30, ev.hpLoss > 0 ? `-${ev.hpLoss}` : 'BLOCKED', 'floater-player');
        if (ev.blocked > 0) juice.floater(c.x, c.y + 14, `⛨ ${ev.blocked}`, 'floater-block');
        el.classList.add('hit-flash');
        setTimeout(() => el.classList.remove('hit-flash'), 200);
      }
      if (ev.hpLoss > 0) {
        stageEl.classList.add('hurt');
        setTimeout(() => stageEl.classList.remove('hurt'), 260);
        juice.addTrauma(0.3);
        sfx.hit();
      } else sfx.block();
      await sleep(230 * pace);
    } else if (ev.t === 'block') {
      if (ev.who === 'player') announce(`Block ${G.combat.player.block}.`);
      const el = ev.who === 'player' ? screenEl.querySelector('.player-portrait') : enemyEl(ev.uid);
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 24, `⛨ +${ev.amount}`, 'floater-block');
      }
      sfx.block();
      await sleep(120 * pace);
    } else if (ev.t === 'poison' || ev.t === 'poisonTick') {
      const el = ev.who === 'player' ? screenEl.querySelector('.player-portrait') : enemyEl(ev.uid);
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 24, `☠ ${ev.amount}`, 'floater-poison');
        juice.burst(c.x, c.y, '#3ddc84', 8, 120);
      }
      sfx.poison();
      await sleep(140 * pace);
    } else if (ev.t === 'debuff' || ev.t === 'playerDebuff') {
      const el = ev.t === 'playerDebuff' ? screenEl.querySelector('.player-portrait') : enemyEl(ev.uid);
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 24, `${ev.kind === 'vuln' ? 'VULN' : 'WEAK'} +${ev.amount}`, 'floater-debuff');
      }
      await sleep(120 * pace);
    } else if (ev.t === 'heal') {
      const el = screenEl.querySelector('.player-portrait');
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x, c.y - 24, `+${ev.amount} HP`, 'floater-heal');
      }
      sfx.heal();
      await sleep(140 * pace);
    } else if (ev.t === 'death') {
      const el = enemyEl(ev.uid);
      if (el) {
        const c = centerOf(el);
        juice.burst(c.x, c.y, '#cfeef5', 26, 280);
      }
      sfx.death();
      await sleep(240 * pace);
    } else if (ev.t === 'enemyAct') {
      const el = enemyEl(ev.uid);
      if (el) {
        el.classList.add('acting');
        setTimeout(() => el.classList.remove('acting'), 240);
      }
      await sleep(150 * pace);
    } else if (ev.t === 'charge') {
      sfx.bell();
      await sleep(200 * pace);
    } else if (ev.t === 'power') {
      const el = screenEl.querySelector('.player-portrait');
      if (el) {
        const c = centerOf(el);
        juice.burst(c.x, c.y, '#9b7ede', 18, 180);
        juice.floater(c.x, c.y - 30, 'POWER!', 'floater-power');
      }
      sfx.heal();
      await sleep(160 * pace);
    } else if (ev.t === 'summon') {
      sfx.poison();
      await sleep(160 * pace);
    }
  }
}
async function playFlow(handIndex, targetUid) {
  if (G.ui.animating) return;
  const cardEl = screenEl.querySelector(`[data-hand="${handIndex}"]`);
  const targetEl = targetUid ? enemyEl(targetUid) : screenEl.querySelector('.player-portrait');
  G.ui.animating = true;
  G.ui.targeting = false;
  G.ui.selectedIndex = -1;
  const before = G.combat.events.length;
  const ok = playCard(G.combat, handIndex, targetUid);
  if (!ok) { G.ui.animating = false; renderCombat(); return; }
  sfx.playCard();
  await flyCard(cardEl, targetEl);
  renderCombat();
  await animateEvents(G.combat.events.slice(before));
  G.ui.animating = false;
  renderCombat();
  await afterAction();
}
async function endTurnFlow() {
  if (G.ui.animating || G.combat.phase !== 'player') return;
  G.ui.animating = true;
  G.ui.targeting = false;
  G.ui.selectedIndex = -1;
  showBanner('ENEMY TURN');
  sfx.turn();
  await sleep(320);
  const before = G.combat.events.length;
  endTurn(G.combat);
  renderCombat();
  await animateEvents(G.combat.events.slice(before), 1.1);
  G.ui.animating = false;
  renderCombat();
  if (G.combat.phase === 'player') { showBanner('YOUR TURN'); announce(`Your turn. ${intentSummary()}.`); }
  await afterAction();
}
async function afterAction() {
  if (G.combat.phase === 'won') {
    sfx.victory();
    await sleep(500);
    const node = G.run.map.nodes.get(G.run.currentId);
    const rewardNode = G.eventCombat ? { ...node, type: 'elite' } : node;
    const reward = applyCombatVictory(G.run, G.combat, rewardNode);
    if (G.eventCombat) { G.run.gold += reward.gold; G.eventCombat = false; }
    if (node.type === 'boss' && !reward.actCleared) {
      G.run.outcome = 'victory';
      showSummary();
      return;
    }
    if (reward.actCleared) announce('Act 1 cleared. The Drowned Bell falls silent. Descend to Act 2.');
    G.reward = reward;
    showReward();
  } else if (G.combat.phase === 'lost') {
    sfx.defeat();
    G.run.hp = 0;
    G.run.outcome = 'defeat';
    await sleep(600);
    showSummary();
  }
}
// ---------- reward / rest / shop / event / treasure ----------
function showReward() {
  G.screen = 'reward';
  mount(rewardHtml(G.run, G.reward));
  const claim = document.getElementById('claim-relic-btn');
  if (claim) claim.addEventListener('click', () => {
    gainRelic(G.run, G.reward.relic);
    G.reward.relic = null;
    sfx.coin();
    showReward();
  });
  const finishReward = () => {
    if (G.reward.actCleared) {
      advanceAct(G.run);
      announce(`Act 2. ${G.run.map.chartName}. The Sunken Choir waits.`);
    }
    showMap();
  };
  screenEl.querySelectorAll('[data-reward]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = G.reward.cards[Number(el.dataset.reward)];
      G.run.deck.push(makeCard(id));
      sfx.coin();
      finishReward();
    });
  });
  document.getElementById('skip-reward-btn').addEventListener('click', finishReward);
}
function showRest() {
  G.screen = 'rest';
  mount(restHtml(G.run, G.restUpgrading));
  if (G.restUpgrading) {
    screenEl.querySelectorAll('[data-upgrade]').forEach((el) => {
      el.addEventListener('click', () => {
        restUpgrade(G.run, Number(el.dataset.upgrade));
        sfx.heal();
        showMap();
      });
    });
    document.getElementById('rest-back-btn').addEventListener('click', () => { G.restUpgrading = false; showRest(); });
  } else {
    document.getElementById('rest-heal-btn').addEventListener('click', () => { restHeal(G.run); sfx.heal(); showMap(); });
    document.getElementById('rest-upgrade-btn').addEventListener('click', () => { G.restUpgrading = true; showRest(); });
  }
}
function showShop() {
  G.screen = 'shop';
  mount(shopHtml(G.run, G.stock, G.shopRemoving));
  if (G.shopRemoving) {
    screenEl.querySelectorAll('[data-remove]').forEach((el) => {
      el.addEventListener('click', () => {
        const uid = Number(el.dataset.remove);
        const idx = G.run.deck.findIndex((c) => c.uid === uid);
        if (idx >= 0 && G.run.gold >= G.stock.removePrice) {
          G.run.deck.splice(idx, 1);
          G.run.gold -= G.stock.removePrice;
          G.run.removals += 1;
          G.stock.removePrice = 75 + G.run.removals * 25;
          sfx.coin();
        }
        G.shopRemoving = false;
        showShop();
      });
    });
    document.getElementById('shop-back-btn').addEventListener('click', () => { G.shopRemoving = false; showShop(); });
    return;
  }
  screenEl.querySelectorAll('[data-buy]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = G.stock.cards[Number(el.dataset.buy)];
      if (!item.sold && G.run.gold >= item.price) {
        G.run.gold -= item.price;
        item.sold = true;
        G.run.deck.push(makeCard(item.id));
        sfx.coin();
        showShop();
      }
    });
  });
  const buyRelic = document.getElementById('buy-relic-btn');
  if (buyRelic) buyRelic.addEventListener('click', () => {
    if (G.stock.relic && !G.stock.relic.sold && G.run.gold >= G.stock.relic.price) {
      G.run.gold -= G.stock.relic.price;
      G.stock.relic.sold = true;
      gainRelic(G.run, G.stock.relic.id);
      sfx.coin();
      showShop();
    }
  });
  const removeBtn = document.getElementById('shop-remove-btn');
  if (removeBtn) removeBtn.addEventListener('click', () => { G.shopRemoving = true; showShop(); });
  document.getElementById('shop-leave-btn').addEventListener('click', showMap);
}
function showEvent() {
  G.screen = 'event';
  mount(eventHtml(G.run, G.event, G.eventResult));
  if (G.eventResult) {
    document.getElementById('event-continue-btn').addEventListener('click', showMap);
    return;
  }
  screenEl.querySelectorAll('[data-event-choice]').forEach((el) => {
    el.addEventListener('click', () => {
      const result = applyEventChoice(G.run, G.event, Number(el.dataset.eventChoice));
      if (result.combat === 'elite') {
        G.eventCombat = true;
        const node = G.run.map.nodes.get(G.run.currentId);
        beginCombat({ ...node, type: 'elite' });
        return;
      }
      G.eventResult = result;
      showEvent();
    });
  });
}
function showTreasure() {
  G.screen = 'treasure';
  mount(treasureHtml(G.run, G.treasure));
  document.getElementById('treasure-claim-btn').addEventListener('click', () => {
    if (G.treasure) gainRelic(G.run, G.treasure);
    else G.run.gold += 60;
    sfx.coin();
    showMap();
  });
}
function showSummary() {
  G.screen = 'summary';
  if (!G.recorded && G.run) {
    G.recorded = true;
    history = [{ seed: G.run.seed, act: G.run.act, result: G.run.outcome, asc: G.run.ascension }, ...history].slice(0, 8);
    saveJson('tidebound-history', history);
  }
  const elapsed = Math.max(0, Math.floor((Date.now() - G.startTime) / 1000));
  mount(summaryHtml(G.run, elapsed));
  document.getElementById('new-run-btn').addEventListener('click', () => {
    G.seed = (Math.random() * 0xffffffff) >>> 0;
    startRun(G.seed);
  });
  document.getElementById('retry-btn').addEventListener('click', () => startRun(G.run.seed));
}
// ---------- keyboard ----------
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return; // custom seed field
  if (e.key === 'm' || e.key === 'M') { toggleDeck(!G.deckOpen); return; }
  if (e.key === 'Escape' && G.deckOpen) { toggleDeck(false); return; }
  if (G.screen === 'map' && (e.key === 'Enter' || e.key === ' ')) {
    const focused = document.activeElement;
    if (focused && focused.dataset && focused.dataset.node) { e.preventDefault(); enterNode(focused.dataset.node); return; }
  }
  if (G.screen !== 'combat') return;
  if (['Tab', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  const result = handleCombatKey(G.ui, G.combat, e.key);
  if (result.action === 'play') { sfx.select(); playFlow(result.handIndex, result.targetUid); return; }
  if (result.action === 'endTurn') { endTurnFlow(); return; }
  if (result.changed) {
    renderCombat();
    if (G.ui.targeting) {
      const foes = livingEnemies(G.combat);
      const aimed = foes[Math.min(G.ui.targetIndex, foes.length - 1)];
      if (aimed) announce(`Aiming at ${aimed.name}, ${aimed.hp} HP. Enter plays, arrows change target, Escape cancels.`);
    } else if (G.combat.hand[G.ui.focusIndex]) {
      const inst = G.combat.hand[G.ui.focusIndex];
      announce(`${cardDef(inst).name} selected. ${cardDef(inst).text}`);
    }
  }
});
// ---------- screenshot staging ----------
function autoPick(run, reward) {
  if (reward.relic) gainRelic(run, reward.relic);
  if (reward.cards.length === 0) return;
  const rank = { rare: 3, uncommon: 2, common: 1, starter: 0 };
  const best = reward.cards.slice().sort((a, b) => rank[CARDS[b].rarity] - rank[CARDS[a].rarity])[0];
  if (run.deck.length < 18 || rank[CARDS[best].rarity] >= 2) run.deck.push(makeCard(best));
}
function autoAdvance(run, hooks = {}) {
  for (let step = 0; step < 200; step += 1) {
    const node = chooseNextNode(run);
    if (!node) return 'stuck';
    moveTo(run, node.id);
    run.stats.roomsCleared += 1;
    if (hooks.onNode && hooks.onNode(run, node)) return 'stopped';
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const combat = startNodeCombat(run, node);
      if (hooks.onCombatStart && hooks.onCombatStart(run, node, combat)) {
        G.combat = combat;
        return 'combat';
      }
      const phase = simulateCombat(combat);
      if (phase !== 'won') { run.outcome = 'defeat'; return 'defeat'; }
      const reward = applyCombatVictory(run, combat, node);
      if (node.type === 'boss') {
        if (reward.actCleared) {
          autoPick(run, reward);
          advanceAct(run);
          if (hooks.onMap && hooks.onMap(run)) return 'map';
          continue;
        }
        run.outcome = 'victory'; return 'victory';
      }
      if (hooks.onReward && hooks.onReward(run, reward)) { G.reward = reward; return 'reward'; }
      autoPick(run, reward);
      if (hooks.onMap && hooks.onMap(run)) return 'map';
    } else if (node.type === 'rest') {
      if (run.hp / run.maxHp < 0.55) restHeal(run);
      else {
        const up = run.deck.filter((c) => !c.upgraded);
        if (up.length) restUpgrade(run, run.rng.pick(up).uid); else restHeal(run);
      }
      if (hooks.onMap && hooks.onMap(run)) return 'map';
    } else if (node.type === 'shop') {
      if (hooks.onShop && hooks.onShop(run, node)) return 'shop';
      const stock = shopStock(run);
      for (const item of stock.cards) {
        if (run.gold >= item.price + 20 && CARDS[item.id].rarity !== 'common') {
          run.gold -= item.price; run.deck.push(makeCard(item.id));
        }
      }
      if (stock.relic && run.gold >= stock.relic.price) { run.gold -= stock.relic.price; gainRelic(run, stock.relic.id); }
      if (hooks.onMap && hooks.onMap(run)) return 'map';
    } else if (node.type === 'treasure') {
      const relic = treasureRelic(run);
      if (relic) gainRelic(run, relic);
      if (hooks.onMap && hooks.onMap(run)) return 'map';
    } else if (node.type === 'event') {
      const event = rollEvent(run);
      const result = applyEventChoice(run, event, run.hp / run.maxHp < 0.55 ? 0 : Math.min(1, event.choices.length - 1));
      if (result.combat === 'elite') {
        const fakeNode = { ...node, type: 'elite' };
        const combat = startNodeCombat(run, fakeNode);
        const phase = simulateCombat(combat);
        if (phase !== 'won') { run.outcome = 'defeat'; return 'defeat'; }
        const reward = applyCombatVictory(run, combat, fakeNode);
        run.gold += reward.gold;
        autoPick(run, reward);
      }
      if (hooks.onMap && hooks.onMap(run)) return 'map';
    }
  }
  return 'stuck';
}
function stageCover() {
  for (let off = 0; off < 400; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    gainRelic(run, 'barnaclecharm');
    gainRelic(run, 'bellrope');
    let staged = null;
    const result = autoAdvance(run, {
      onCombatStart: (r, node, combat) => {
        const foes = livingEnemies(combat);
        const hasRiptide = combat.hand.some((c) => c.id === 'riptide');
        const bigIntent = Math.max(...foes.map((e) => intentDamage(e.intent, e.str)));
        if (node.row >= 3 && (foes.length >= 2 || node.type === 'elite') && hasRiptide && bigIntent >= 10) {
          staged = { node, combat };
          return true;
        }
        return false;
      },
    });
    if (result !== 'combat' || !staged) continue;
    G.run = run;
    G.startTime = Date.now() - 240000;
    const combat = staged.combat;
    const riptideIdx = combat.hand.findIndex((c) => c.id === 'riptide');
    const target = livingEnemies(combat).slice()
      .sort((a, b) => intentDamage(b.intent, b.str) - intentDamage(a.intent, a.str))[0];
    const before = combat.events.length;
    playCard(combat, riptideIdx, target.uid);
    const hit = combat.events.slice(before).find((e) => e.t === 'hit');
    G.ui = newUi();
    const aimIdx = combat.hand.findIndex((c) => cardDef(c).target === 'enemy' && canPlay(combat, c));
    if (aimIdx >= 0) {
      G.ui.focusIndex = aimIdx;
      G.ui.selectedIndex = aimIdx;
      G.ui.targeting = true;
      G.ui.targetIndex = Math.max(0, livingEnemies(combat).indexOf(target));
    }
    G.screen = 'combat';
    renderCombat();
    const el = enemyEl(target.uid);
    if (el && hit) {
      const c = centerOf(el);
      juice.floater(c.x + 66, c.y - 18, `-${hit.hpLoss}`, 'floater-big', true);
      el.classList.add('staged-hit');
    }
    return;
  }
}
function stageMap() {
  for (let off = 0; off < 400; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    const result = autoAdvance(run, {
      onMap: (r) => r.act === 2 && r.visited.length >= 5,
    });
    if (result === 'map') {
      G.run = run;
      G.startTime = Date.now() - 600000;
      showMap();
      return;
    }
  }
}
function stageShop() {
  for (let off = 0; off < 400; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    const result = autoAdvance(run, {
      onShop: (r) => r.gold >= 100 && r.deck.length >= 12,
    });
    if (result === 'shop') {
      G.run = run;
      G.startTime = Date.now() - 420000;
      G.stock = shopStock(run);
      G.shopRemoving = false;
      showShop();
      return;
    }
  }
}
function stageReward() {
  for (let off = 0; off < 200; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    let wins = 0;
    const result = autoAdvance(run, {
      onReward: () => { wins += 1; return wins >= 2; },
    });
    if (result === 'reward') {
      G.run = run;
      G.startTime = Date.now() - 180000;
      showReward();
      return;
    }
  }
}
function stageBoss() {
  for (let off = 0; off < 400; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    let bossCombat = null;
    const result = autoAdvance(run, {
      onCombatStart: (r, node, combat) => {
        if (node.type === 'boss' && r.act === 2) { bossCombat = combat; return true; }
        return false;
      },
    });
    if (result !== 'combat' || !bossCombat) continue;
    let lastHit = null;
    let ok = false;
    for (let t = 0; t < 40 && bossCombat.phase === 'player'; t += 1) {
      const boss = bossCombat.enemies.find((e) => e.boss);
      if (boss && (boss.intent.kind === 'charge' || boss.intent.kind === 'slam') && bossCombat.powers.length >= 1) {
        ok = true;
        break;
      }
      const before = bossCombat.events.length;
      autoPlayTurn(bossCombat);
      const hits = bossCombat.events.slice(before).filter((e) => e.t === 'hit');
      if (hits.length) lastHit = hits[hits.length - 1];
      bossCombat.events.length = 0;
    }
    if (!ok) continue;
    G.run = run;
    G.combat = bossCombat;
    G.startTime = Date.now() - 720000;
    G.screen = 'combat';
    renderCombat();
    const boss = bossCombat.enemies.find((e) => e.boss);
    if (boss && lastHit) {
      const el = enemyEl(boss.uid);
      if (el) {
        const c = centerOf(el);
        juice.floater(c.x + 74, c.y - 8, `-${lastHit.hpLoss}`, 'floater-big', true);
        el.classList.add('staged-hit');
      }
    }
    return;
  }
  for (let off = 0; off < 200; off += 1) {
    const run = newRun((BASE_SEED + off) >>> 0);
    const result = autoAdvance(run);
    if (result === 'victory') {
      G.run = run;
      G.startTime = Date.now() - 720000;
      showSummary();
      return;
    }
  }
}
// ---------- boot ----------
if (SHOT === 'cover') stageCover();
else if (SHOT === 'map') stageMap();
else if (SHOT === 'shop') stageShop();
else if (SHOT === 'reward') stageReward();
else if (SHOT === 'boss') stageBoss();
else showTitle();
