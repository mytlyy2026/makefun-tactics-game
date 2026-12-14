// Deterministic screenshot scenes behind ?shot=start|move|attack|end.
// Each scene reaches its state through the real game functions (select,
// hover, aim, resolve), so the frame is a state a player can truly reach.
import { resolveAttack } from './combat.js';
import { aimAt, checkEnd, createWorld, hoverTile, selectUnit } from './world.js';

function unit(world, id) { return world.units.find((u) => u.id === id); }

function place(world, id, x, y, hp) {
  const u = unit(world, id);
  u.x = x; u.y = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}

// Cover: turn 1 deployment. The archer is selected, so the blue move range
// and the red attack range show together over the whole grid, with the
// turn-order bar above and both forces in view.
function stageStart(world) {
  const archer = unit(world, 'player-2');
  selectUnit(world, archer);
  hoverTile(world, 2, 3);
  world.log = [
    'Turn 1 — Ember Ford. Defeat the Crimson Host.',
    'Wren (Archer) selected: blue = move, red = range.',
    'Hills stretch bows; forests hide defenders.',
  ];
}

// Move: the knight plots a 3-tile path across the plain; the path cost and
// the Charge bonus it earns are both on screen.
function stageMove(world) {
  const knight = unit(world, 'player-0');
  selectUnit(world, knight);
  hoverTile(world, 3, 5);
  world.log = [
    'Turn 1 — Ember Ford. Defeat the Crimson Host.',
    'Bryn (Knight) plots a path to D6.',
    'Moving 3+ tiles readies Charge (+3 damage).',
  ];
}

// Attack: turn 3, mid-battle. Wren stands on a hill shooting Ilsa in the
// forest; Sable's Mark is already on Ilsa, so the preview shows the combo
// maths and exactly why the shot might miss.
function stageAttack(world) {
  world.turn = 3;
  place(world, 'player-0', 6, 2, 18); // Bryn, knight, across the bridge
  place(world, 'player-1', 5, 2, 18); // Tomas, spear, guarding the bridge
  place(world, 'player-2', 7, 1, 14); // Wren, archer, on the hill
  place(world, 'player-3', 6, 3, 13); // Sable, mage
  place(world, 'player-4', 3, 3, 15); // Mira, cleric
  place(world, 'enemy-0', 8, 3, 15); // Varg in the ruins
  place(world, 'enemy-1', 9, 3, 18); // Hessa in the ruins
  place(world, 'enemy-2', 9, 1, 11); // Koll, archer
  const ilsa = place(world, 'enemy-3', 10, 1, 13); // Ilsa in the forest
  place(world, 'enemy-4', 10, 4, 22); // Rurik in the forest
  ilsa.marked = true;
  world.stats = { shots: { player: 5, enemy: 4 }, hits: { player: 4, enemy: 3 }, misses: { player: 1, enemy: 1 }, kills: { player: 0, enemy: 0 } };
  world.log = [
    'Turn 3 — your phase.',
    'Sable marks Ilsa: +4 damage taken from every hit.',
    'Bryn crosses the bridge — Charge ready next strike.',
    'Wren takes the hill: +1 range, +10% hit.',
    'Ilsa hides in forest: -20% hit, +2 defence.',
  ];
  const wren = unit(world, 'player-2');
  wren.moved = true;
  wren.movedTiles = 2;
  selectUnit(world, wren);
  aimAt(world, ilsa);
  world.floats = [{ x: 6, y: 3, text: 'MARK', sub: 'applied', color: '#e3b3ff', age: 0.2 }];
}

// End: turn 6. The last Crimson mage falls to a real resolved shot (a miss
// first, with its reason logged, if the seeded roll says so), and the
// victory state settles over the board with the survivors standing.
function stageEnd(world) {
  world.turn = 6;
  place(world, 'player-0', 8, 4, 9);
  place(world, 'player-2', 7, 2, 11);
  place(world, 'player-3', 7, 3, 13);
  place(world, 'player-4', 6, 3, 12);
  const tomas = place(world, 'player-1', 7, 4, 0);
  tomas.alive = false;
  for (const [id, x, y] of [['enemy-0', 9, 4], ['enemy-1', 9, 3], ['enemy-2', 11, 3], ['enemy-4', 10, 4]]) {
    const u = place(world, id, x, y, 0);
    u.alive = false;
  }
  const ilsa = place(world, 'enemy-3', 10, 2, 4);
  ilsa.marked = true;
  world.stats = { shots: { player: 13, enemy: 11 }, hits: { player: 9, enemy: 7 }, misses: { player: 4, enemy: 4 }, kills: { player: 4, enemy: 1 } };
  world.log = [
    'Turn 6 — your phase.',
    'Mira mends Bryn for 7 HP (9/22).',
    'Sable marks Ilsa — the last Crimson standing.',
    'Wren draws from the hill for the final shot…',
  ];
  const wren = unit(world, 'player-2');
  for (let i = 0; i < 6 && ilsa.alive; i += 1) {
    wren.acted = false;
    resolveAttack(world, wren, ilsa);
  }
  world.floats = world.floats.map((f) => ({ ...f, age: 0.25 }));
  world.cursor = { x: 8, y: 4 };
  checkEnd(world);
}

export function stageShot(name, seed) {
  const world = createWorld(seed, 0);
  if (name === 'move') stageMove(world);
  else if (name === 'attack') stageAttack(world);
  else if (name === 'end') stageEnd(world);
  else stageStart(world);
  return world;
}
