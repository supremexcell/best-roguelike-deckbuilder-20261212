// Chart generation: a branching map of haunted isles, twelve rows deep,
// with the Drowned Bell waiting above the last row. Paths are walked from
// the bottom row to the top so every isle is reachable and the boss can
// always be reached from any start.

import { TUNING } from './config.js';

export const NODE_TYPES = {
  battle: { label: 'Battle', icon: '⚔' },
  elite: { label: 'Elite', icon: '☠' },
  rest: { label: 'Rest', icon: '✚' },
  shop: { label: 'Shop', icon: '$' },
  event: { label: 'Event', icon: '?' },
  treasure: { label: 'Treasure', icon: '◆' },
  boss: { label: 'The Drowned Bell', icon: '🔔' },
};

export function generateMap(rng) {
  const rows = TUNING.mapRows;
  const cols = TUNING.mapCols;
  const nodes = new Map(); // key "row,col" -> node
  const key = (r, c) => `${r},${c}`;

  const ensureNode = (r, c) => {
    const k = key(r, c);
    if (!nodes.has(k)) {
      nodes.set(k, {
        id: k, row: r, col: c,
        x: (c + 0.5) / cols + rng.float() * 0.04 - 0.02,
        y: r / rows,
        type: 'battle',
        next: [],
      });
    }
    return nodes.get(k);
  };

  // Walk several wandering paths from row 0 up to the last row.
  const pathCount = rng.int(4, 5);
  for (let p = 0; p < pathCount; p += 1) {
    let col = rng.int(0, cols - 1);
    let prev = ensureNode(0, col);
    for (let r = 1; r < rows; r += 1) {
      col = Math.max(0, Math.min(cols - 1, col + rng.int(-1, 1)));
      const node = ensureNode(r, col);
      if (!prev.next.includes(node.id)) prev.next.push(node.id);
      prev = node;
    }
  }

  // The boss sits alone above the final row; every last-row isle leads to it.
  const boss = { id: 'boss', row: rows, col: 2, x: 0.5, y: 1, type: 'boss', next: [] };
  nodes.set('boss', boss);
  for (const node of nodes.values()) {
    if (node.row === rows - 1) node.next.push('boss');
  }

  assignTypes(nodes, rows, rng);
  return { nodes, rows, cols, bossId: 'boss' };
}

function assignTypes(nodes, rows, rng) {
  const list = [...nodes.values()].filter((n) => n.type !== 'boss');
  for (const node of list) {
    if (node.row === 0) { node.type = 'battle'; continue; }
    if (node.row === rows - 1) { node.type = 'rest'; continue; } // a calm shore before the Bell
    node.type = rng.weighted([
      { value: 'battle', weight: 52 },
      { value: 'event', weight: 14 },
      { value: 'rest', weight: 10 },
      { value: 'shop', weight: 8 },
      { value: 'elite', weight: node.row >= 3 ? 10 : 0 },
      { value: 'treasure', weight: 6 },
    ]);
  }
  // Guarantee the chart holds the stops a run needs.
  const ensure = (type, rowMin, rowMax) => {
    if (list.some((n) => n.type === type)) return;
    const candidates = list.filter((n) => n.row >= rowMin && n.row <= rowMax && n.type === 'battle');
    if (candidates.length > 0) rng.pick(candidates).type = type;
  };
  ensure('shop', 2, rows - 3);
  ensure('treasure', 3, rows - 3);
  ensure('elite', 4, rows - 3);
  ensure('rest', 3, rows - 3);
  ensure('event', 1, rows - 2);
}

// Nodes the sailor may move to next from `currentId` (null = run start).
export function reachableFrom(map, currentId) {
  if (currentId === null) {
    return [...map.nodes.values()].filter((n) => n.row === 0).map((n) => n.id);
  }
  const cur = map.nodes.get(currentId);
  return cur ? cur.next.slice() : [];
}

// Breadth-first proof that the boss can be reached from some start node.
export function bossReachable(map) {
  const seen = new Set();
  const queue = reachableFrom(map, null);
  while (queue.length > 0) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === map.bossId) return true;
    const node = map.nodes.get(id);
    if (node) queue.push(...node.next);
  }
  return false;
}
