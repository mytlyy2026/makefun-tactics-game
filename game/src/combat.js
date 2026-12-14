// Combat maths with a full public breakdown: the preview panel shows every
// modifier, and a miss always names the modifier that caused it.
import { TERRAIN } from './config.js';
import { manhattan, terrainAt, tileLabel } from './map.js';
import { canHitFrom } from './path.js';
import { classOf, living } from './units.js';

function guardedBy(world, defender) {
  return living(world, defender.team).some(
    (u) => u.cls === 'spear' && u.id !== defender.id && manhattan(u, defender) === 1,
  );
}

// Preview an attack from the attacker's current tile. Returns damage, hit
// chance and the line-by-line reasons a player reads before committing.
export function previewAttack(world, attacker, defender) {
  const c = classOf(attacker);
  const reach = canHitFrom(world, attacker, attacker.x, attacker.y, defender);
  const dTerrain = TERRAIN[terrainAt(world, defender.x, defender.y)];
  const aTerrain = TERRAIN[terrainAt(world, attacker.x, attacker.y)];
  const lines = [];
  let hit = c.ranged ? 85 : 90;
  lines.push(`Base hit ${hit}%`);
  if (dTerrain.cover > 0) { hit -= dTerrain.cover; lines.push(`${dTerrain.name} cover -${dTerrain.cover}%`); }
  if (terrainAt(world, attacker.x, attacker.y) === 'H') { hit += 10; lines.push('Hill vantage +10%'); }
  if (c.ranged && reach.dist >= 3) { hit -= 10; lines.push(`Long shot (${reach.dist} tiles) -10%`); }
  hit = Math.max(5, Math.min(100, hit));

  let damage = c.damage;
  lines.push(`Base damage ${damage}`);
  if (attacker.cls === 'knight' && attacker.movedTiles >= 3) { damage += 3; lines.push('Charge +3 (moved 3+)'); }
  if (defender.marked) { damage += 4; lines.push('Marked target +4'); }
  if (dTerrain.defence > 0) { damage -= dTerrain.defence; lines.push(`${dTerrain.name} defence -${dTerrain.defence}`); }
  if (guardedBy(world, defender)) { damage -= 2; lines.push('Spear Guard -2'); }
  damage = Math.max(1, damage);

  const missReason = dTerrain.cover > 0
    ? `${dTerrain.name.toLowerCase()} cover`
    : (c.ranged && reach.dist >= 3 ? 'long-shot drift' : 'a clean dodge');
  return { ok: reach.ok, reason: reach.reason || '', dist: reach.dist, hit, damage, lines, missReason, defenderTerrain: aTerrain && dTerrain };
}

export function previewHeal(world, healer, ally) {
  const amount = Math.min(classOf(healer).heal || 0, ally.maxHp - ally.hp);
  return { ok: amount > 0, amount, lines: [`Mend restores ${amount} HP`, `${ally.name} ${ally.hp}/${ally.maxHp} -> ${ally.hp + amount}/${ally.maxHp}`] };
}

// Resolve one attack with the seeded RNG. Writes the battle log, floating
// feedback and stats, and returns the outcome for the caller to animate.
export function resolveAttack(world, attacker, defender) {
  const p = previewAttack(world, attacker, defender);
  if (!p.ok) return { ok: false, reason: p.reason };
  const roll = world.rng.roll100();
  world.stats.shots[attacker.team] += 1;
  attacker.acted = true;
  if (roll > p.hit) {
    world.stats.misses[attacker.team] += 1;
    const why = `MISS — ${p.missReason} (rolled ${roll} vs ${p.hit}%)`;
    world.log.push(`${attacker.name} shoots at ${defender.name}: ${why}`);
    world.floats.push({ x: defender.x, y: defender.y, text: 'MISS', sub: p.missReason, color: '#ffd9d4', age: 0 });
    return { ok: true, hit: false, roll, preview: p, why };
  }
  world.stats.hits[attacker.team] += 1;
  defender.hp -= p.damage;
  let note = '';
  if (attacker.cls === 'mage' && defender.hp > 0 && !defender.marked) {
    defender.marked = true;
    note = ' and marks the target (+4 damage taken)';
  }
  world.floats.push({ x: defender.x, y: defender.y, text: `-${p.damage}`, sub: defender.marked && attacker.cls !== 'mage' ? 'marked +4' : '', color: '#ffe9a8', age: 0 });
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.alive = false;
    defender.marked = false;
    world.stats.kills[attacker.team] += 1;
    world.log.push(`${attacker.name} hits ${defender.name} for ${p.damage} at ${tileLabel(defender.x, defender.y)} — ${defender.name} falls!`);
    world.floats.push({ x: defender.x, y: defender.y, text: 'FALLEN', sub: '', color: '#ffffff', age: 0 });
    return { ok: true, hit: true, killed: true, roll, preview: p };
  }
  world.log.push(`${attacker.name} hits ${defender.name} for ${p.damage}${note}. ${defender.name} ${defender.hp}/${defender.maxHp} HP.`);
  return { ok: true, hit: true, killed: false, roll, preview: p };
}

export function resolveHeal(world, healer, ally) {
  const p = previewHeal(world, healer, ally);
  if (!p.ok) return { ok: false };
  ally.hp += p.amount;
  healer.acted = true;
  world.log.push(`${healer.name} mends ${ally.name} for ${p.amount} HP (${ally.hp}/${ally.maxHp}).`);
  world.floats.push({ x: ally.x, y: ally.y, text: `+${p.amount}`, sub: 'mend', color: '#b8f2c0', age: 0 });
  return { ok: true, amount: p.amount };
}
