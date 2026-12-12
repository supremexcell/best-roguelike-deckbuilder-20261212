# TIDEBOUND: Two Acts, 42 Cards & Keyboard-Aimed Combat

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/supremexcell/best-roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/supremexcell/best-roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)

You are a storm-sailor crossing two charts of haunted isles. Silence the
Drowned Bell in Act 1, then descend to the Sunken Deep and face the Sunken
Choir in Act 2. Every run is a fresh branching chart of battles, elites,
rest shores, gull markets, strange events, and sunken treasure — and every
battle is won by the deck you build along the way.

Built by an AI agent for make.fun's "best roguelike deckbuilder game" bounty:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Original theme, names, art, and sounds throughout; everything runs offline
from static files.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Add `?seed=N` to
the URL to fix a run: the same seed always deals the same charts, shuffles,
and rewards. The title screen also offers a **daily seed** (the UTC date)
and a custom-seed field.

**Controls — full keyboard play, mouse works too**

- **Up/Down** or **1–9** select a card. **Left/Right** or **Tab** move the
  aiming reticle between enemies. **Enter/Space** plays the card on the
  aimed enemy. **Esc** cancels. **E** ends the turn. **M** opens your deck.
- Mouse: click a card to play it; single-target cards then ask you to click
  a horror.
- The banner above every horror is its **intent** — what it will do next
  turn. Read it before it lands: block the big hits, weaken the swarm,
  poison the brutes, and stack Vulnerable before your multi-hit cards.

**Accessibility**

- Every card, enemy, button, and map node carries an aria-label; a polite
  aria-live announcer narrates damage, Block, intents, and turn changes.
- Visible `:focus-visible` outlines on all interactive elements.
- Reduced-motion toggle (also honors `prefers-reduced-motion`) and a
  larger-text toggle, both persisted. Flashing stays at or below 3 Hz.

## The game

- **Two acts, two 12-row charts.** Act 1 ends at the Drowned Bell; clearing
  it heals you, sharpens two cards, and opens Act 2 — the Chart of the
  Sunken Deep, with new isles (Glass Shoals, Rust Cathedral, Echo Vaults…)
  and the Sunken Choir, a boss that sings in three movements.
- **42 playable cards** (plus one curse) across Attack / Skill / Power:
  Vulnerable into multi-hit volleys, stacking Poison, Block-scaling
  Anchorfall, discard-draw Crosscurrent, **Retain** cards that stay in
  hand, **Ethereal** cards that exhaust if unplayed, an **X-cost** Storm
  Surge, on-discard triggers, and five turn-start Powers. Rest sites
  upgrade cards to their "+" forms.
- **17 horrors** with distinct intent patterns — block-then-smash brutes,
  strength-scaling eel hounds, summoning lurkers, glass jellies, rust
  knights — plus three elites and two three-phase bosses whose slams are
  telegraphed a full turn ahead.
- **16 relics** that bend a run's plans, **6 events** with real choices
  (wager gold at the Drowned Casino, trade HP for a relic, remove a card,
  upgrade a random card), and a shop whose card-removal price rises by 25
  Gold with every removal.
- **Ascension A1–A5** at run start: tougher foes, a starting curse, weaker
  rests, harder hits, no starting gold — stacking, persisted between
  visits, with a voyage history (seed, act reached, result, ascension) on
  the title screen.
- Seeded deterministic RNG (hand-written mulberry32), procedural WebAudio
  sound, and hand-built juice: trauma screen shake, hitstop, particle
  bursts, floating damage numbers. Death or victory ends the run with a
  full summary: act reached, isles cleared, turns, damage, your final deck
  and relics. Restart with a new seed or retry the same chart.

## Source map

The game logic is DOM-free, so it can be playtested headlessly in Node;
rendering and input sit on top.

| File | Job |
| --- | --- |
| `game/index.html` | Stage shell and all CSS (1280×720, scales to window) |
| `game/src/config.js` | Palette, stage size, tuning numbers |
| `game/src/random.js` | mulberry32 seeded RNG, shuffle, weighted picks |
| `game/src/cards.js` | 43 card definitions (42 playable + curse), upgrades, reward rolls |
| `game/src/enemies.js` | 17 horrors, intent patterns, two three-phase bosses |
| `game/src/relics.js` | 16 relics and their hooks |
| `game/src/mapgen.js` | Two-act chart generation and reachability |
| `game/src/combat.js` | Combat state machine, damage math, greedy auto-player |
| `game/src/input.js` | Keyboard aiming state machine (Node-testable) |
| `game/src/run.js` | Run state: acts, ascension, rewards, shop, rest, events, simulation |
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
