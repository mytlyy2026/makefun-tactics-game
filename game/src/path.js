// Movement ranges (Dijkstra over terrain costs) and attack ranges.
// Allies may be passed through but not stopped on; enemies block a tile.
import { TERRAIN } from './config.js';
import { inBounds, lineBlocked, manhattan, terrainAt } from './map.js';
import { classOf, unitAt } from './units.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function key(x, y) { return `${x},${y}`; }

// Map of "x,y" -> {x, y, cost, from} for every tile the unit can end on,
// plus pass-through tiles kept for path reconstruction.
export function reachableTiles(world, unit) {
  const budget = classOf(unit).move;
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, from: null };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(world, nx, ny)) continue;
      const step = TERRAIN[terrainAt(world, nx, ny)].cost;
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(world, nx, ny);
      if (occupant && occupant.team !== unit.team) continue;
      const cost = cur.cost + step;
      if (cost > budget) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x: nx, y: ny, cost, from: key(cur.x, cur.y) };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  return best;
}

// Tiles the unit may actually stop on: reachable and unoccupied (or home).
export function stopTiles(world, unit) {
  const reach = reachableTiles(world, unit);
  const stops = new Map();
  for (const [k, node] of reach) {
    const occ = unitAt(world, node.x, node.y);
    if (!occ || occ.id === unit.id) stops.set(k, node);
  }
  return stops;
}

export function pathTo(world, unit, tx, ty) {
  const reach = reachableTiles(world, unit);
  const target = reach.get(key(tx, ty));
  if (!target) return null;
  const path = [];
  let node = target;
  while (node) {
    path.unshift({ x: node.x, y: node.y, cost: node.cost });
    node = node.from ? reach.get(node.from) : null;
  }
  return path;
}

// Effective attack range from a tile: hills stretch ranged weapons by 1.
export function rangeFrom(world, unit, x, y) {
  const c = classOf(unit);
  const bonus = c.ranged && terrainAt(world, x, y) === 'H' ? 1 : 0;
  return { min: c.rangeMin, max: c.rangeMax + bonus };
}

// Every tile the unit could attack from (x, y), walls respected.
export function attackTilesFrom(world, unit, x, y) {
  const { min, max } = rangeFrom(world, unit, x, y);
  const tiles = [];
  for (let ty = 0; ty < world.rows; ty += 1) {
    for (let tx = 0; tx < world.cols; tx += 1) {
      const d = manhattan({ x, y }, { x: tx, y: ty });
      if (d < min || d > max) continue;
      if (classOf(unit).ranged && lineBlocked(world, { x, y }, { x: tx, y: ty })) continue;
      tiles.push({ x: tx, y: ty, dist: d });
    }
  }
  return tiles;
}

export function canHitFrom(world, attacker, ax, ay, target) {
  const { min, max } = rangeFrom(world, attacker, ax, ay);
  const d = manhattan({ x: ax, y: ay }, target);
  if (d < min || d > max) return { ok: false, reason: d < min ? 'too close' : 'out of range', dist: d };
  if (classOf(attacker).ranged && lineBlocked(world, { x: ax, y: ay }, target)) {
    return { ok: false, reason: 'blocked by wall', dist: d };
  }
  return { ok: true, dist: d };
}
