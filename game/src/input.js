// Keyboard aiming state machine (pure, Node-testable): ↑/↓/1–9 select,
// ←/→/Tab aim, Enter/Space play, Esc cancel, E end turn.

import { cardDef } from './cards.js';
import { canPlay, livingEnemies } from './combat.js';

export function newUi() {
  return { selectedIndex: -1, targeting: false, animating: false, focusIndex: 0, targetIndex: 0 };
}

function clampFocus(ui, combat) {
  const n = combat.hand.length;
  ui.focusIndex = n === 0 ? 0 : ((ui.focusIndex % n) + n) % n;
}

function activate(ui, combat, index) {
  const inst = combat.hand[index];
  if (!inst || !canPlay(combat, inst)) return { action: 'none', changed: true };
  const def = cardDef(inst);
  ui.focusIndex = index;
  if (def.target === 'enemy') {
    ui.selectedIndex = index;
    ui.targeting = true;
    ui.targetIndex = Math.min(ui.targetIndex || 0, Math.max(0, livingEnemies(combat).length - 1));
    return { action: 'aim', changed: true };
  }
  ui.selectedIndex = -1;
  ui.targeting = false;
  return { action: 'play', handIndex: index, targetUid: null, changed: true };
}

export function handleCombatKey(ui, combat, key) {
  if (key === 'Escape') {
    const was = ui.targeting || ui.selectedIndex >= 0;
    ui.targeting = false;
    ui.selectedIndex = -1;
    return { action: 'none', changed: was };
  }
  if (!combat || combat.phase !== 'player' || ui.animating) return { action: 'none', changed: false };
  const foes = livingEnemies(combat);
  if (key === 'e' || key === 'E') {
    ui.targeting = false;
    ui.selectedIndex = -1;
    return { action: 'endTurn', changed: true };
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    ui.focusIndex += key === 'ArrowDown' ? 1 : -1;
    clampFocus(ui, combat);
    if (ui.targeting) return activate(ui, combat, ui.focusIndex);
    return { action: 'none', changed: true };
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Tab') {
    const dir = key === 'ArrowLeft' ? -1 : 1;
    if (ui.targeting && foes.length > 0) {
      ui.targetIndex = ((ui.targetIndex + dir) % foes.length + foes.length) % foes.length;
      return { action: 'aim', changed: true };
    }
    ui.focusIndex += dir;
    clampFocus(ui, combat);
    return { action: 'none', changed: true };
  }
  if (key === 'Enter' || key === ' ') {
    if (ui.targeting && ui.selectedIndex >= 0) {
      const target = foes[Math.min(ui.targetIndex, foes.length - 1)];
      if (!target) return { action: 'none', changed: false };
      const handIndex = ui.selectedIndex;
      ui.targeting = false;
      ui.selectedIndex = -1;
      return { action: 'play', handIndex, targetUid: target.uid, changed: true };
    }
    clampFocus(ui, combat);
    return activate(ui, combat, ui.focusIndex);
  }
  const n = Number(key);
  if (n >= 1 && n <= 9) {
    if (ui.targeting) {
      if (foes[n - 1]) {
        const handIndex = ui.selectedIndex;
        ui.targeting = false;
        ui.selectedIndex = -1;
        return { action: 'play', handIndex, targetUid: foes[n - 1].uid, changed: true };
      }
      return { action: 'none', changed: false };
    }
    if (combat.hand[n - 1]) return activate(ui, combat, n - 1);
  }
  return { action: 'none', changed: false };
}
