// Battle state and turn flow: select, move, preview, strike, end turn.
// Rendering reads this state; input and the enemy AI both drive it through
// the same functions, so screenshots staged with them are real game states.
import { BOARD } from './config.js';
import { MAPS } from './map.js';
import { makeRng } from './random.js';
import { createUnits, living, unitAt } from './units.js';
import { pathTo, stopTiles } from './path.js';
import { previewAttack, previewHeal, resolveAttack, resolveHeal } from './combat.js';

export function createWorld(seed = 1, mapIndex = 0) {
  const map = MAPS[mapIndex % MAPS.length];
  return {
    cols: BOARD.cols, rows: BOARD.rows,
    mapIndex, mapName: map.name, mapBlurb: map.blurb,
    grid: map.rows.map((r) => [...r]),
    units: createUnits(),
    rng: makeRng(seed),
    seed,
    turn: 1,
    phase: 'player', // player | enemy | won | lost
    mode: 'idle', // idle | move | attack | preview
    selectedId: null,
    moveSet: null,
    path: null,
    cursor: { x: 1, y: 4 },
    hover: null,
    targetId: null,
    preview: null,
    log: [`Turn 1 — ${map.name}. Defeat the Crimson Host.`],
    floats: [],
    stats: { shots: { player: 0, enemy: 0 }, hits: { player: 0, enemy: 0 }, misses: { player: 0, enemy: 0 }, kills: { player: 0, enemy: 0 } },
    enemyQueue: [],
    enemyTimer: 0,
    banner: null,
    muted: false,
  };
}

export function selected(world) {
  return world.units.find((u) => u.id === world.selectedId) || null;
}

export function target(world) {
  return world.units.find((u) => u.id === world.targetId) || null;
}

export function selectUnit(world, unit) {
  if (!unit || world.phase !== 'player') return false;
  world.selectedId = unit.id;
  world.cursor = { x: unit.x, y: unit.y };
  world.targetId = null;
  world.preview = null;
  world.path = null;
  if (unit.team === 'player' && !unit.acted && !unit.moved) {
    world.mode = 'move';
    world.moveSet = stopTiles(world, unit);
  } else if (unit.team === 'player' && !unit.acted) {
    world.mode = 'attack';
    world.moveSet = null;
  } else {
    world.mode = 'idle';
    world.moveSet = null;
  }
  return true;
}

export function deselect(world) {
  world.selectedId = null;
  world.mode = 'idle';
  world.moveSet = null;
  world.path = null;
  world.targetId = null;
  world.preview = null;
}

export function hoverTile(world, x, y) {
  world.hover = { x, y };
  world.cursor = { x, y };
  const unit = selected(world);
  if (!unit) return;
  if (world.mode === 'move' && world.moveSet && world.moveSet.has(`${x},${y}`)) {
    world.path = pathTo(world, unit, x, y);
  } else if (world.mode === 'move') {
    world.path = null;
  }
  if (world.mode === 'attack' || world.mode === 'preview') {
    const t = unitAt(world, x, y);
    if (t && t.id !== unit.id) aimAt(world, t);
  }
}

export function aimAt(world, t) {
  const unit = selected(world);
  if (!unit) return false;
  world.targetId = t.id;
  if (unit.cls === 'cleric' && t.team === unit.team) {
    world.preview = { kind: 'heal', ...previewHeal(world, unit, t) };
  } else if (t.team !== unit.team) {
    world.preview = { kind: 'attack', ...previewAttack(world, unit, t) };
  } else {
    world.preview = null;
    return false;
  }
  world.mode = 'preview';
  world.cursor = { x: t.x, y: t.y };
  return true;
}

export function moveSelectedTo(world, x, y) {
  const unit = selected(world);
  if (!unit || world.mode !== 'move' || !world.moveSet) return false;
  if (!world.moveSet.has(`${x},${y}`)) return false;
  const path = pathTo(world, unit, x, y);
  unit.x = x; unit.y = y;
  unit.moved = true;
  unit.movedTiles = path ? path.length - 1 : 0;
  world.moveSet = null;
  world.path = path;
  world.mode = 'attack';
  world.log.push(`${unit.name} moves ${unit.movedTiles} tile${unit.movedTiles === 1 ? '' : 's'}${unit.cls === 'knight' && unit.movedTiles >= 3 ? ' — Charge ready (+3 damage)' : ''}.`);
  return true;
}

export function confirmAction(world) {
  const unit = selected(world);
  const t = target(world);
  if (!unit || !t || !world.preview || !world.preview.ok) return false;
  if (world.preview.kind === 'heal') resolveHeal(world, unit, t);
  else resolveAttack(world, unit, t);
  world.targetId = null;
  world.preview = null;
  world.mode = 'idle';
  world.moveSet = null;
  world.path = null;
  checkEnd(world);
  return true;
}

export function waitSelected(world) {
  const unit = selected(world);
  if (!unit || unit.team !== 'player') return false;
  unit.acted = true;
  unit.moved = true;
  world.log.push(`${unit.name} waits.`);
  deselect(world);
  return true;
}

export function cancelMode(world) {
  if (world.mode === 'preview') {
    world.targetId = null;
    world.preview = null;
    world.mode = 'attack';
  } else {
    deselect(world);
  }
}

export function endPlayerTurn(world) {
  if (world.phase !== 'player') return false;
  deselect(world);
  world.phase = 'enemy';
  world.banner = { text: 'ENEMY PHASE', sub: 'The Crimson Host advances', age: 0 };
  world.enemyQueue = living(world, 'enemy').map((u) => u.id);
  world.enemyTimer = 0.55;
  world.log.push(`— Turn ${world.turn}: enemy phase —`);
  return true;
}

export function startPlayerTurn(world) {
  world.turn += 1;
  world.phase = 'player';
  for (const u of world.units) { u.moved = false; u.acted = false; u.movedTiles = 0; }
  world.banner = { text: `TURN ${world.turn}`, sub: 'Your phase — Azure Company', age: 0 };
  world.log.push(`— Turn ${world.turn}: your phase —`);
  checkEnd(world);
}

export function checkEnd(world) {
  if (world.phase === 'won' || world.phase === 'lost') return world.phase;
  if (living(world, 'enemy').length === 0) {
    world.phase = 'won';
    world.banner = { text: 'VICTORY', sub: `Crimson Host defeated in ${world.turn} turns`, age: 0 };
    world.log.push(`Victory! The Crimson Host is defeated on turn ${world.turn}.`);
  } else if (living(world, 'player').length === 0) {
    world.phase = 'lost';
    world.banner = { text: 'DEFEAT', sub: 'The Azure Company has fallen', age: 0 };
    world.log.push('Defeat. The Azure Company has fallen.');
  }
  return world.phase;
}

export function clickTile(world, x, y) {
  if (world.phase !== 'player') return;
  world.cursor = { x, y };
  const unit = selected(world);
  const clicked = unitAt(world, x, y);
  if (world.mode === 'preview' && clicked && clicked.id === world.targetId) { confirmAction(world); return; }
  if (unit && (world.mode === 'attack' || world.mode === 'preview') && clicked && clicked.id !== unit.id) {
    if (aimAt(world, clicked)) return;
  }
  if (unit && world.mode === 'move' && world.moveSet && world.moveSet.has(`${x},${y}`) && !(clicked && clicked.id !== unit.id)) {
    moveSelectedTo(world, x, y);
    return;
  }
  if (clicked) selectUnit(world, clicked);
  else if (unit && world.mode === 'attack') waitSelected(world);
}

export function cycleUnit(world) {
  const ready = living(world, 'player').filter((u) => !u.acted);
  if (!ready.length) return;
  const idx = ready.findIndex((u) => u.id === world.selectedId);
  selectUnit(world, ready[(idx + 1) % ready.length]);
}

export function stepFloats(world, dt) {
  for (const f of world.floats) f.age += dt;
  world.floats = world.floats.filter((f) => f.age < 1.6);
  if (world.banner) {
    world.banner.age += dt;
    if (world.banner.age > 2.2 && world.phase !== 'won' && world.phase !== 'lost') world.banner = null;
  }
}
