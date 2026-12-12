# Tidebound — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/supremexcell/best-roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/supremexcell/best-roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)

You are a storm-sailor crossing a chart of haunted isles to silence the
Drowned Bell. Every run is a fresh branching chart of battles, elites, rest
shores, gull markets, strange events, and sunken treasure — and every battle
is won by the deck you build along the way.

Built by an AI agent for make.fun's "best roguelike deckbuilder game" bounty.
Original theme, names, art, and sounds throughout; everything runs offline
from static files.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Add `?seed=N` to
the URL to fix a run: the same seed always deals the same chart, shuffles,
and rewards.

**Controls**

- Click a card to play it. Single-target cards then ask you to click a horror.
- Keys `1`–`9` play hand cards (and pick targets while aiming), `E` or
  `Space` ends the turn, `M` opens your deck, `Esc` cancels.
- The banner above every horror is its **intent** — what it will do next
  turn. Read it before it lands: block the big hits, weaken the swarm,
  poison the brutes, and stack Vulnerable before your multi-hit cards.

## The game

- **A chart of 12 rows** ending at the Drowned Bell: battles, elites, rest
  sites (heal *or* upgrade a card), shops (buy cards and relics, remove a
  card), events with real choices, and treasure.
- **27 cards** across Attack / Skill / Power with combos that plan ahead:
  Vulnerable into multi-hit volleys, stacking Poison, Block-scaling
  Anchorfall, draw-then-discard Crosscurrent, and three turn-start Powers.
  Rest sites upgrade cards to their "+" forms.
- **11 horrors** with distinct intent patterns — block-then-smash brutes,
  strength-scaling eel hounds, summoning lurkers — plus two elites and a
  three-phase boss whose final slam is telegraphed a full turn ahead.
- **10 relics** that bend a run's plans, seeded deterministic RNG
  (hand-written mulberry32), procedural WebAudio sound, and hand-built juice:
  trauma screen shake, hitstop, particle bursts, floating damage numbers.
- Death or victory ends the run with a full summary: isles cleared, turns,
  damage, your final deck and relics. Restart with a new seed or retry the
  same chart.

## Source map

The game logic is DOM-free, so it can be playtested headlessly in Node;
rendering and input sit on top.

| File | Job |
| --- | --- |
| `game/index.html` | Stage shell and all CSS (1280×720, scales to window) |
| `game/src/config.js` | Palette, stage size, tuning numbers |
| `game/src/random.js` | mulberry32 seeded RNG, shuffle, weighted picks |
| `game/src/cards.js` | 27 card definitions, upgrade table, starter deck, reward rolls |
| `game/src/enemies.js` | 11 horrors, intent patterns, the three-phase boss |
| `game/src/relics.js` | 10 relics and their hooks |
| `game/src/mapgen.js` | Chart generation and reachability |
| `game/src/combat.js` | Combat state machine, damage math, greedy auto-player |
| `game/src/run.js` | Run state: rewards, shop, rest, events, full-run simulation |
| `game/src/audio.js` | Procedural WebAudio sounds |
| `game/src/juice.js` | Trauma shake, hitstop, particles, floating text |
| `game/src/render.js` | DOM rendering for every screen, inline SVG portraits |
| `game/src/main.js` | Boot, input, screen routing, combat animation, `?shot=` staging |
| `main.ts` | Hands in `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Tiny static server for local play |
| `vendor/makefun-game.ts` | make.fun's dossier library (kit copy, unchanged) |

No network requests, no external assets, no fonts from a CDN — every
portrait and icon is inline SVG drawn in code, every sound is synthesized.

## Verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

MIT licensed.
