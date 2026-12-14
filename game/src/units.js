// Unit creation and small queries. Each class has its own silhouette in
// render.js; here they are just the numbers from config.js made flesh.
import { CLASSES, NAMES } from './config.js';

const PLAYER_SQUAD = [
  { cls: 'knight', x: 1, y: 4 },
  { cls: 'spear', x: 1, y: 3 },
  { cls: 'archer', x: 0, y: 2 },
  { cls: 'mage', x: 0, y: 6 },
  { cls: 'cleric', x: 1, y: 5 },
];

const ENEMY_SQUAD = [
  { cls: 'knight', x: 10, y: 4 },
  { cls: 'spear', x: 10, y: 5 },
  { cls: 'archer', x: 11, y: 2 },
  { cls: 'mage', x: 11, y: 6 },
  { cls: 'knight', x: 10, y: 3 },
];

function makeUnit(team, spec, i) {
  const c = CLASSES[spec.cls];
  return {
    id: `${team}-${i}`,
    team,
    cls: spec.cls,
    name: NAMES[team][i],
    x: spec.x, y: spec.y,
    hp: c.hp, maxHp: c.hp,
    alive: true,
    moved: false, acted: false,
    movedTiles: 0,
    marked: false,
  };
}

export function createUnits() {
  return [
    ...PLAYER_SQUAD.map((s, i) => makeUnit('player', s, i)),
    ...ENEMY_SQUAD.map((s, i) => makeUnit('enemy', s, i)),
  ];
}

export function unitAt(world, x, y) {
  return world.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function living(world, team) {
  return world.units.filter((u) => u.alive && (team === undefined || u.team === team));
}

// Activation order within a phase: fastest first. The top bar draws this.
export function turnOrder(world) {
  return [...world.units]
    .filter((u) => u.alive)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id.localeCompare(b.id));
}

export function classOf(unit) { return CLASSES[unit.cls]; }
