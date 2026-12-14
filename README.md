# makefun-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mytlyy2026/makefun-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mytlyy2026/makefun-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Embergrid Tactics** — an original turn-based tactics game in plain static files. Command the five-strong Azure Company (knight, spear, archer, mage, cleric — each drawn as its own silhouette) against the Crimson Host on a readable 12×9 grid across three maps. Every unit shows its blue move range and red attack range together, the top bar tracks the full turn order, and every shot is previewed before you commit: damage, hit chance, and each modifier line by line — forest cover, hill vantage, long-shot drift, a mage's Mark feeding a knight's Charge, a spear's Guard shielding a neighbour. When a shot misses, the game tells you why. Terrain changes the plan: forests hide, hills stretch bows, rivers funnel both armies onto the bridges, and walls block shots outright. Defeat the whole Crimson Host to clear the map; lose the company and the map is lost. Fully synthesized WebAudio blips (no audio files).

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080 — or just open game/index.html in desktop Chrome
# hand the entry in the way the grader does:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

**Controls:** Click an Azure unit (or Tab to cycle, arrows move the cursor) · click a blue tile to move · click an enemy inside the red dashes to preview the shot · Enter (or click the target again) to strike · W wait · Space end turn · 1–3 switch map · R restart · M mute. The cleric mends allies instead of attacking; the enemy phase plays out unit by unit in speed order.

Source layout (one job per file): `game/src/config.js` board, terrain and class numbers, `random.js` seeded RNG, `map.js` the three maps and line of sight, `units.js` squads and turn order, `path.js` movement and attack ranges, `combat.js` preview maths and hit resolution with miss reasons, `world.js` battle state and turn flow, `ai.js` the Crimson Host's scoring brain, `render.js` grid, overlays, silhouettes and panels, `input.js` keyboard and mouse, `audio.js` synthesized sound, `shots.js` deterministic screenshot scenes, `main.js` wiring and loop.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zesty-walrus-57-9152&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
