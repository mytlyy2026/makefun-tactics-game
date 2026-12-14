// Enemy AI: each Crimson unit scores every reachable firing position by
// expected damage, kill value and terrain safety, then acts. It drives the
// same move/attack functions the player uses, one unit per timed step.
import { TERRAIN } from './config.js';
import { manhattan, terrainAt } from './map.js';
import { attackTilesFrom, canHitFrom, pathTo, stopTiles } from './path.js';
import { previewAttack, resolveAttack } from './combat.js';
import { classOf, living } from './units.js';
import { checkEnd, startPlayerTurn } from './world.js';

function exposure(world, unit, x, y) {
  let danger = 0;
  for (const foe of living(world, 'player')) {
    if (attackTilesFrom(world, foe, foe.x, foe.y).some((t) => t.x === x && t.y === y)) danger += 1;
  }
  return danger;
}

function scoreShot(world, unit, x, y, foe) {
  const probe = { ...unit, x, y, movedTiles: Math.abs(x - unit.x) + Math.abs(y - unit.y) };
  const p = previewAttack(world, probe, foe);
  if (!p.ok) return -Infinity;
  const expected = (p.hit / 100) * p.damage;
  const killBonus = p.damage >= foe.hp ? 9 : 0;
  const terrainBonus = TERRAIN[terrainAt(world, x, y)].cover / 10 + TERRAIN[terrainAt(world, x, y)].defence * 0.6;
  return expected + killBonus + terrainBonus - exposure(world, unit, x, y) * 1.1;
}

export function planEnemyAction(world, unit) {
  const stops = stopTiles(world, unit);
  let best = null;
  for (const node of stops.values()) {
    for (const foe of living(world, 'player')) {
      const hit = canHitFrom(world, unit, node.x, node.y, foe);
      if (!hit.ok) continue;
      const score = scoreShot(world, unit, node.x, node.y, foe) - node.cost * 0.05;
      if (!best || score > best.score) best = { score, x: node.x, y: node.y, targetId: foe.id };
    }
  }
  if (best) return best;
  // No shot available: advance on the nearest Azure unit, preferring cover.
  const foes = living(world, 'player');
  let move = null;
  for (const node of stops.values()) {
    const nearest = Math.min(...foes.map((f) => manhattan(node, f)));
    const score = -nearest + TERRAIN[terrainAt(world, node.x, node.y)].cover / 20 - exposure(world, unit, node.x, node.y);
    if (!move || score > move.score) move = { score, x: node.x, y: node.y, targetId: null };
  }
  return move;
}

export function actEnemyUnit(world, unit) {
  const plan = planEnemyAction(world, unit);
  if (!plan) { unit.acted = true; return; }
  const path = pathTo(world, unit, plan.x, plan.y);
  unit.x = plan.x; unit.y = plan.y;
  unit.moved = true;
  unit.movedTiles = path ? path.length - 1 : 0;
  if (plan.targetId) {
    const foe = world.units.find((u) => u.id === plan.targetId);
    if (foe && foe.alive) resolveAttack(world, unit, foe);
  } else {
    unit.acted = true;
    world.log.push(`${unit.name} advances to ${'ABCDEFGHIJKL'[unit.x]}${unit.y + 1}.`);
  }
  world.cursor = { x: unit.x, y: unit.y };
  checkEnd(world);
}

// Advance the enemy phase; called from the main loop with real time.
export function stepEnemyPhase(world, dt) {
  if (world.phase !== 'enemy') return;
  world.enemyTimer -= dt;
  if (world.enemyTimer > 0) return;
  world.enemyTimer = 0.5;
  const nextId = world.enemyQueue.shift();
  if (!nextId || nextId === '__done__') { startPlayerTurn(world); return; }
  const unit = world.units.find((u) => u.id === nextId);
  if (unit && unit.alive && world.phase === 'enemy') actEnemyUnit(world, unit);
  if (world.phase === 'enemy' && world.enemyQueue.length === 0) {
    world.enemyTimer = 0.45;
    world.enemyQueue = ['__done__'];
  }
}
