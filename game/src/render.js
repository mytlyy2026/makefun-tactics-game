// All drawing: the readable grid, translucent range overlays that never
// hide the board, class silhouettes, the turn-order bar and the side panel
// with the attack preview. Pure canvas, no images.
import { BOARD, CLASSES, COLS, PANEL, TEAM, TERRAIN, VIEW } from './config.js';
import { terrainAt, tileLabel } from './map.js';
import { attackTilesFrom } from './path.js';
import { classOf, living, turnOrder, unitAt } from './units.js';
import { selected, target } from './world.js';

export const END_TURN_RECT = { x: PANEL.x + 16, y: 636, w: 196, h: 42 };
export const WAIT_RECT = { x: PANEL.x + 224, y: 636, w: 196, h: 42 };

function px(x) { return BOARD.x + x * BOARD.tile; }
function py(y) { return BOARD.y + y * BOARD.tile; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawGame(ctx, world) {
  ctx.fillStyle = '#131a12';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawTopBar(ctx, world);
  drawBoard(ctx, world);
  drawOverlays(ctx, world);
  drawUnits(ctx, world);
  drawFloats(ctx, world);
  drawPanel(ctx, world);
  drawBanner(ctx, world);
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#1d2819';
  ctx.fillRect(0, 0, VIEW.w, 96);
  ctx.fillStyle = '#f3e9c8';
  ctx.font = '800 27px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERGRID TACTICS', 24, 24);
  text(ctx, `${world.mapName} — defeat the Crimson Host`, 24, 52, 14, '#c9d6b8');
  const phaseText = world.phase === 'player' ? 'YOUR PHASE' : world.phase === 'enemy' ? 'ENEMY PHASE' : world.phase === 'won' ? 'VICTORY' : 'DEFEAT';
  const phaseColor = world.phase === 'player' ? '#8fc3f2' : world.phase === 'enemy' ? '#f2a19c' : '#ffd968';
  rr(ctx, 1050, 10, 206, 34, 8);
  ctx.fillStyle = '#0f150d';
  ctx.fill();
  text(ctx, `TURN ${world.turn} · ${phaseText}`, 1153, 28, 16, phaseColor, '800', 'center');

  // Turn order: every unit by speed, fastest first; acted units dim.
  text(ctx, 'TURN ORDER', 24, 80, 12, '#9fb38c', '800');
  const order = [...world.units].sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id.localeCompare(b.id));
  order.forEach((u, i) => {
    const x = 118 + i * 114;
    const team = TEAM[u.team];
    const activeSide = (world.phase === 'player' && u.team === 'player') || (world.phase === 'enemy' && u.team === 'enemy');
    rr(ctx, x, 66, 106, 26, 7);
    ctx.fillStyle = !u.alive ? '#3a3f38' : u.acted ? '#26301f' : activeSide ? team.chip : '#2c3a26';
    ctx.fill();
    ctx.strokeStyle = u.id === world.selectedId ? '#ffd968' : team.main;
    ctx.lineWidth = u.id === world.selectedId ? 3 : 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 14, 79, 9, 0, Math.PI * 2);
    ctx.fillStyle = u.alive ? team.main : '#666';
    ctx.fill();
    text(ctx, CLASSES[u.cls].letter, x + 14, 80, 11, '#fff', '800', 'center');
    text(ctx, u.alive ? `${u.name} ${u.hp}♥` : `${u.name} ✕`, x + 27, 80, 11.5, !u.alive ? '#999' : u.acted ? '#9fb38c' : activeSide ? '#16210f' : '#e8f0d8', '700');
  });
}

function drawBoard(ctx, world) {
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const t = TERRAIN[terrainAt(world, x, y)];
      ctx.fillStyle = (x + y) % 2 === 0 ? t.fill : shade(t.fill, -8);
      ctx.fillRect(px(x), py(y), BOARD.tile, BOARD.tile);
      drawTerrainMark(ctx, terrainAt(world, x, y), px(x), py(y));
    }
  }
  ctx.strokeStyle = 'rgba(20,26,16,0.55)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= world.cols; x += 1) {
    ctx.beginPath(); ctx.moveTo(px(x), BOARD.y); ctx.lineTo(px(x), BOARD.y + world.rows * BOARD.tile); ctx.stroke();
  }
  for (let y = 0; y <= world.rows; y += 1) {
    ctx.beginPath(); ctx.moveTo(BOARD.x, py(y)); ctx.lineTo(BOARD.x + world.cols * BOARD.tile, py(y)); ctx.stroke();
  }
  ctx.strokeStyle = '#0c110a';
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD.x, BOARD.y, world.cols * BOARD.tile, world.rows * BOARD.tile);
  for (let x = 0; x < world.cols; x += 1) text(ctx, COLS[x], px(x) + 32, BOARD.y + world.rows * BOARD.tile + 14, 12, '#9fb38c', '700', 'center');
  for (let y = 0; y < world.rows; y += 1) text(ctx, String(y + 1), BOARD.x - 10, py(y) + 32, 12, '#9fb38c', '700', 'center');
  // Cursor: white corner brackets so it never hides the tile.
  const cx = px(world.cursor.x), cy = py(world.cursor.y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  const L = 14;
  for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [64, 0, -1, 1], [0, 64, 1, -1], [64, 64, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + ox + dx * L, cy + oy);
    ctx.lineTo(cx + ox, cy + oy);
    ctx.lineTo(cx + ox, cy + oy + dy * L);
    ctx.stroke();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function drawTerrainMark(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'F') {
    ctx.fillStyle = '#22401c';
    for (const [tx, ty, s] of [[18, 40, 15], [34, 30, 19], [48, 42, 14]]) {
      ctx.beginPath();
      ctx.moveTo(tx, ty - s); ctx.lineTo(tx - s * 0.55, ty); ctx.lineTo(tx + s * 0.55, ty);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(tx - 2, ty, 4, 6);
    }
  } else if (kind === 'H') {
    ctx.strokeStyle = '#7a6435';
    ctx.lineWidth = 3;
    for (const yy of [26, 38, 50]) {
      ctx.beginPath(); ctx.moveTo(16, yy); ctx.lineTo(32, yy - 9); ctx.lineTo(48, yy); ctx.stroke();
    }
  } else if (kind === '~') {
    ctx.strokeStyle = 'rgba(220,240,255,0.75)';
    ctx.lineWidth = 2.5;
    for (const yy of [22, 36, 50]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i += 1) ctx.lineTo(10 + i * 11, yy + (i % 2 ? -3 : 3));
      ctx.stroke();
    }
  } else if (kind === '=') {
    ctx.fillStyle = '#3d7ea6';
    ctx.fillRect(0, 0, 64, 9); ctx.fillRect(0, 55, 64, 9);
    ctx.fillStyle = '#8a613c';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(6, 12 + i * 12, 52, 7);
    ctx.fillStyle = '#6e4c2c';
    ctx.fillRect(10, 8, 5, 48); ctx.fillRect(49, 8, 5, 48);
  } else if (kind === 'R') {
    ctx.fillStyle = '#6f6450';
    ctx.fillRect(14, 26, 8, 26); ctx.fillRect(42, 20, 8, 32); ctx.fillRect(12, 20, 40, 7);
    ctx.fillRect(28, 38, 12, 6);
  } else if (kind === '#') {
    ctx.fillStyle = '#45454d';
    ctx.fillRect(6, 14, 52, 38);
    ctx.strokeStyle = '#2e2e35';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 14, 52, 38);
    ctx.beginPath(); ctx.moveTo(6, 33); ctx.lineTo(58, 33); ctx.moveTo(24, 14); ctx.lineTo(24, 33); ctx.moveTo(42, 33); ctx.lineTo(42, 52); ctx.stroke();
  }
  ctx.restore();
}

function drawOverlays(ctx, world) {
  const unit = selected(world);
  if (!unit || world.phase !== 'player') return;
  // Attack range ring (red border, faint fill) from the current tile, so
  // moves AND ranges read together before anything is committed. While a
  // move path is plotted, the ring previews the range from the destination
  // tile instead — where the unit will actually shoot from.
  const dest = world.mode === 'move' && world.path && world.path.length > 1
    ? world.path[world.path.length - 1]
    : unit;
  const range = attackTilesFrom(world, unit, dest.x, dest.y);
  for (const t of range) {
    ctx.fillStyle = 'rgba(255,64,48,0.16)';
    ctx.fillRect(px(t.x) + 2, py(t.y) + 2, 60, 60);
    ctx.strokeStyle = 'rgba(255,90,70,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(px(t.x) + 3, py(t.y) + 3, 58, 58);
    ctx.setLineDash([]);
  }
  // Move range: translucent blue, board stays readable underneath.
  if (world.mode === 'move' && world.moveSet) {
    for (const node of world.moveSet.values()) {
      if (node.cost === 0) continue;
      ctx.fillStyle = 'rgba(64,140,255,0.30)';
      ctx.fillRect(px(node.x) + 2, py(node.y) + 2, 60, 60);
      ctx.strokeStyle = 'rgba(140,190,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px(node.x) + 3, py(node.y) + 3, 58, 58);
    }
  }
  // Planned path with its movement cost.
  if (world.path && world.path.length > 1) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    world.path.forEach((p, i) => {
      const cx = px(p.x) + 32, cy = py(p.y) + 32;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const last = world.path[world.path.length - 1];
    rr(ctx, px(last.x) + 8, py(last.y) + 2, 48, 20, 6);
    ctx.fillStyle = '#16210f';
    ctx.fill();
    text(ctx, `cost ${last.cost}`, px(last.x) + 32, py(last.y) + 13, 12, '#ffe9a8', '800', 'center');
  }
  // Target marker.
  const t = target(world);
  if (t) {
    ctx.strokeStyle = '#ffd968';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(px(t.x) + 32, py(t.y) + 32, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px(unit.x) + 32, py(unit.y) + 32);
    ctx.lineTo(px(t.x) + 32, py(t.y) + 32);
    ctx.strokeStyle = 'rgba(255,217,104,0.75)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawUnits(ctx, world) {
  const sorted = [...world.units].sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, world, u);
}

function drawUnit(ctx, world, u) {
  const cx = px(u.x) + 32, cy = py(u.y) + 34;
  const team = TEAM[u.team];
  ctx.save();
  if (!u.alive) ctx.globalAlpha = 0.5;
  if (u.alive && u.acted && u.team === 'player' && world.phase === 'player') ctx.globalAlpha = 0.72;
  // Shadow + team base ring.
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + 19, 17, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = u.alive ? team.dark : '#555'; ctx.fill();
  if (u.id === world.selectedId && u.alive) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 19, 23, 7, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 3.5; ctx.stroke();
  }
  drawSilhouette(ctx, u, cx, cy, team);
  ctx.restore();
  if (!u.alive) {
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 14); ctx.lineTo(cx + 12, cy + 10);
    ctx.moveTo(cx + 12, cy - 14); ctx.lineTo(cx - 12, cy + 10);
    ctx.stroke();
    text(ctx, u.name, cx, py(u.y) + 58, 11, '#cfcfcf', '700', 'center');
    return;
  }
  // HP bar + name + class badge.
  const w = 46;
  ctx.fillStyle = 'rgba(10,14,8,0.8)';
  ctx.fillRect(cx - w / 2 - 1, py(u.y) + 2, w + 2, 9);
  ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#7ed957' : u.hp / u.maxHp > 0.22 ? '#ffb84d' : '#ff5a4e';
  ctx.fillRect(cx - w / 2, py(u.y) + 3, (w * u.hp) / u.maxHp, 7);
  text(ctx, `${u.name} ${u.hp}`, cx, py(u.y) + 58, 11, '#ffffff', '800', 'center');
  ctx.beginPath(); ctx.arc(cx + 21, cy + 12, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#16210f'; ctx.fill();
  ctx.strokeStyle = team.light; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, CLASSES[u.cls].letter, cx + 21, cy + 13, 11, '#fff', '800', 'center');
  if (u.marked) {
    ctx.save();
    ctx.translate(cx - 20, cy - 18);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#c77dff';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
    text(ctx, 'MARK', cx - 20, cy - 30, 8.5, '#e3b3ff', '800', 'center');
  }
}

function drawSilhouette(ctx, u, cx, cy, team) {
  const main = u.alive ? team.main : '#777';
  const dark = u.alive ? team.dark : '#555';
  const light = u.alive ? team.light : '#999';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#10160d';
  if (u.cls === 'knight') {
    // Bulky armoured torso, dome helm with plume, big shield, sword.
    ctx.fillStyle = main;
    rr(ctx, cx - 13, cy - 8, 26, 26, 6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - 13, 9, Math.PI, 0); ctx.fillStyle = light; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 2, cy - 22); ctx.lineTo(cx + 9, cy - 27); ctx.lineTo(cx + 3, cy - 18); ctx.closePath();
    ctx.fillStyle = '#ffd968'; ctx.fill();
    ctx.fillStyle = dark; rr(ctx, cx - 24, cy - 6, 13, 22, 3); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 17.5, cy - 2); ctx.lineTo(cx - 17.5, cy + 12); ctx.moveTo(cx - 22, cy + 5); ctx.lineTo(cx - 13, cy + 5); ctx.stroke();
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 12, cy + 4); ctx.lineTo(cx + 23, cy - 12); ctx.stroke();
  } else if (u.cls === 'spear') {
    // Tall figure, pointed helm, one very long spear.
    ctx.fillStyle = main;
    rr(ctx, cx - 9, cy - 6, 18, 24, 5); ctx.fill(); ctx.strokeStyle = '#10160d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx, cy - 22); ctx.lineTo(cx + 8, cy - 8); ctx.closePath();
    ctx.fillStyle = light; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 16); ctx.lineTo(cx + 20, cy - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 20, cy - 24); ctx.lineTo(cx + 25, cy - 17); ctx.lineTo(cx + 16, cy - 18); ctx.closePath();
    ctx.fillStyle = '#e8eef2'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 13, cy + 4, 7, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = '#10160d'; ctx.stroke();
  } else if (u.cls === 'archer') {
    // Slim hooded figure drawing a tall bow.
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 18); ctx.lineTo(cx - 5, cy - 6); ctx.lineTo(cx + 5, cy - 6); ctx.lineTo(cx + 8, cy + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 8, cy - 8); ctx.closePath();
    ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx + 13, cy - 2, 15, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + 20, cy - 15); ctx.lineTo(cx + 20, cy + 11); ctx.stroke();
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx + 2, cy - 2); ctx.lineTo(cx + 24, cy - 2); ctx.stroke();
  } else if (u.cls === 'mage') {
    // Robed triangle, tall pointed hat, staff with a glowing orb.
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 14, cy + 18); ctx.lineTo(cx - 14, cy + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 10); ctx.lineTo(cx + 2, cy - 30); ctx.lineTo(cx + 10, cy - 10); ctx.closePath();
    ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
    ctx.fillStyle = light; ctx.fillRect(cx - 12, cy - 11, 24, 4);
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 19, cy - 14); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 19.5, cy - 18, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#c77dff'; ctx.fill(); ctx.strokeStyle = '#10160d'; ctx.lineWidth = 1.5; ctx.stroke();
  } else {
    // Cleric: white-trimmed robe, hood, cross staff.
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy - 6); ctx.lineTo(cx + 12, cy + 18); ctx.lineTo(cx - 12, cy + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - 12, 8, 0, Math.PI * 2); ctx.fillStyle = '#f4ead2'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 6); ctx.lineTo(cx + 10, cy + 6); ctx.stroke();
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 17, cy - 12); ctx.stroke();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 17, cy - 20); ctx.lineTo(cx + 17, cy - 8); ctx.moveTo(cx + 11, cy - 15); ctx.lineTo(cx + 23, cy - 15); ctx.stroke();
  }
}

function drawFloats(ctx, world) {
  for (const f of world.floats) {
    const x = px(f.x) + 32, y = py(f.y) + 18 - f.age * 16;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.6);
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,14,8,0.85)';
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
    if (f.sub) text(ctx, f.sub, x, y + 17, 12, '#ffffff', '700', 'center');
    ctx.restore();
  }
}

function drawPanel(ctx, world) {
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fillStyle = '#1d2819';
  ctx.fill();
  ctx.strokeStyle = '#3d5231';
  ctx.lineWidth = 2;
  ctx.stroke();
  const x = PANEL.x + 16;
  let y = PANEL.y + 24;

  // Objective.
  const defeated = 5 - living(world, 'enemy').length;
  text(ctx, 'OBJECTIVE', x, y, 13, '#9fb38c', '800');
  text(ctx, `Defeat the Crimson Host  ${defeated}/5`, x + 104, y, 15.5, '#f3e9c8', '800');
  y += 20;
  for (let i = 0; i < 5; i += 1) {
    rr(ctx, x + i * 26, y - 6, 20, 12, 4);
    ctx.fillStyle = i < defeated ? '#c73e3a' : '#3d5231';
    ctx.fill();
  }
  text(ctx, `Azure standing ${living(world, 'player').length}/5 · Turn ${world.turn}`, x + 150, y, 13.5, '#c9d6b8', '700');
  y += 30;

  y = drawUnitCard(ctx, world, x, y);
  y = drawActionBox(ctx, world, x, y);
  y = drawTerrainCard(ctx, world, x, y);

  // Battle log.
  text(ctx, 'BATTLE LOG', x, y, 13, '#9fb38c', '800');
  y += 17;
  const lines = world.log.slice(-6);
  for (const line of lines) {
    text(ctx, truncate(line, 60), x, y, 12.5, '#dce8cc', '600');
    y += 16;
  }

  // Buttons.
  const canEnd = world.phase === 'player';
  rr(ctx, END_TURN_RECT.x, END_TURN_RECT.y, END_TURN_RECT.w, END_TURN_RECT.h, 9);
  ctx.fillStyle = canEnd ? '#2f7fd0' : '#33402c';
  ctx.fill();
  text(ctx, 'END TURN  (Space)', END_TURN_RECT.x + END_TURN_RECT.w / 2, END_TURN_RECT.y + 22, 15, '#ffffff', '800', 'center');
  rr(ctx, WAIT_RECT.x, WAIT_RECT.y, WAIT_RECT.w, WAIT_RECT.h, 9);
  ctx.fillStyle = '#3d5231';
  ctx.fill();
  text(ctx, 'WAIT  (W)', WAIT_RECT.x + WAIT_RECT.w / 2, WAIT_RECT.y + 22, 15, '#e8f0d8', '800', 'center');
  text(ctx, 'Click unit → blue tile moves → click foe previews → Enter strikes · Tab next · 1-3 map · R restart', x, 700, 11.5, '#9fb38c', '600');
}

function truncate(s, n) { return s.length > n ? `${s.slice(0, n - 1)}…` : s; }

function drawUnitCard(ctx, world, x, y) {
  const unit = selected(world) || unitAt(world, world.cursor.x, world.cursor.y);
  if (!unit) {
    text(ctx, 'Select an Azure unit to move and strike.', x, y + 8, 15, '#f3e9c8', '700');
    text(ctx, 'Blue = move range · Red dashes = attack range.', x, y + 30, 13, '#c9d6b8');
    return y + 52;
  }
  const c = classOf(unit);
  const team = TEAM[unit.team];
  rr(ctx, x, y - 4, 412, 92, 9);
  ctx.fillStyle = '#141c11';
  ctx.fill();
  ctx.strokeStyle = team.main;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Mini silhouette portrait.
  ctx.save();
  ctx.translate(x + 32, y + 44);
  drawSilhouette(ctx, unit, 0, 0, team);
  ctx.restore();
  text(ctx, `${unit.name} — ${c.label}`, x + 74, y + 12, 18, '#ffffff', '800');
  text(ctx, unit.team === 'player' ? 'Azure Company' : 'Crimson Host', x + 74, y + 32, 12.5, team.light, '700');
  const bw = 170;
  ctx.fillStyle = '#0c110a';
  ctx.fillRect(x + 74, y + 42, bw, 11);
  ctx.fillStyle = unit.hp / unit.maxHp > 0.45 ? '#7ed957' : '#ffb84d';
  ctx.fillRect(x + 74, y + 43, (bw * unit.hp) / unit.maxHp, 9);
  text(ctx, `${unit.hp}/${unit.maxHp} HP`, x + 252, y + 48, 13, '#fff', '800');
  text(ctx, `MOVE ${c.move}   RANGE ${c.rangeMin}–${c.rangeMax}${c.ranged ? ' (+1 on hill)' : ''}   DMG ${c.damage}   SPD ${c.speed}`, x + 74, y + 66, 13.5, '#f3e9c8', '800');
  text(ctx, c.abilityText, x + 74, y + 83, 12, '#c9d6b8', '600');
  if (unit.marked) text(ctx, 'MARKED +4 dmg taken', x + 404, y + 12, 12.5, '#e3b3ff', '800', 'right');
  if (unit.team === 'player') {
    const state = world.phase === 'won' ? 'Victorious' : world.phase === 'lost' ? 'Fallen' : unit.acted ? 'Done' : unit.moved ? 'Moved — strike!' : 'Ready';
    text(ctx, state, x + 404, y + 32, 12.5, '#ffd968', '800', 'right');
  }
  return y + 102;
}

function drawActionBox(ctx, world, x, y) {
  const unit = selected(world);
  const t = target(world);
  if (world.phase === 'won' || world.phase === 'lost') {
    rr(ctx, x, y - 4, 412, 108, 9);
    ctx.fillStyle = world.phase === 'won' ? '#274d1f' : '#4d1f1f';
    ctx.fill();
    ctx.strokeStyle = '#ffd968';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, world.phase === 'won' ? 'VICTORY — map cleared!' : 'DEFEAT — the company falls', x + 14, y + 16, 18, '#ffd968', '800');
    const s = world.stats;
    text(ctx, `Turns ${world.turn} · Azure standing ${living(world, 'player').length}/5 · Crimson defeated ${5 - living(world, 'enemy').length}/5`, x + 14, y + 40, 13.5, '#ffffff', '700');
    text(ctx, `Shots ${s.shots.player} · Hits ${s.hits.player} · Misses ${s.misses.player} · Kills ${s.kills.player}`, x + 14, y + 60, 13.5, '#dce8cc', '700');
    text(ctx, 'Press R to play again, or 1-3 for another map.', x + 14, y + 82, 13, '#c9d6b8', '600');
    return y + 118;
  }
  if (world.preview && unit && t) {
    const p = world.preview;
    rr(ctx, x, y - 4, 412, 150, 9);
    ctx.fillStyle = '#2a2113';
    ctx.fill();
    ctx.strokeStyle = '#ffd968';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (p.kind === 'heal') {
      text(ctx, `MEND PREVIEW — ${unit.name} → ${t.name}`, x + 14, y + 15, 15, '#ffd968', '800');
      text(ctx, `HEAL +${p.amount}`, x + 14, y + 44, 26, '#b8f2c0', '800');
      p.lines.forEach((line, i) => text(ctx, `• ${line}`, x + 14, y + 72 + i * 17, 13, '#f3e9c8', '600'));
      text(ctx, 'Click the ally again or press Enter to mend.', x + 14, y + 128, 12.5, '#c9d6b8', '700');
    } else if (!p.ok) {
      text(ctx, `CANNOT STRIKE — ${p.reason.toUpperCase()}`, x + 14, y + 15, 15, '#ff9d94', '800');
      text(ctx, `${unit.name} → ${t.name}: distance ${p.dist}. Move into range first.`, x + 14, y + 42, 13.5, '#f3e9c8', '600');
      text(ctx, 'Walls block bows; archers need 2+ tiles of space.', x + 14, y + 64, 13, '#c9d6b8', '600');
    } else {
      text(ctx, `ATTACK PREVIEW — ${unit.name} → ${t.name} (${tileLabel(t.x, t.y)})`, x + 14, y + 15, 15, '#ffd968', '800');
      text(ctx, `DMG ${p.damage}`, x + 14, y + 46, 28, '#ffffff', '800');
      text(ctx, `HIT ${p.hit}%`, x + 150, y + 46, 28, p.hit >= 70 ? '#7ed957' : '#ffb84d', '800');
      text(ctx, p.damage >= t.hp ? 'LETHAL' : `${t.name} ${t.hp}→${t.hp - p.damage} HP`, x + 290, y + 46, 15, '#ff9d94', '800');
      p.lines.slice(0, 4).forEach((line, i) => text(ctx, `• ${line}`, x + 14, y + 74 + i * 16, 12.5, '#f3e9c8', '600'));
      text(ctx, `Miss = ${p.missReason} (roll over ${p.hit}) · Enter strikes`, x + 14, y + 138, 12.5, '#ffd9d4', '700');
    }
    return y + 160;
  }
  if (unit && world.mode === 'move') {
    const c = classOf(unit);
    rr(ctx, x, y - 4, 412, 84, 9);
    ctx.fillStyle = '#13202e';
    ctx.fill();
    ctx.strokeStyle = '#64a8ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${unit.name} to move — MOVE ${c.move}`, x + 14, y + 14, 15.5, '#8fc3f2', '800');
    const path = world.path;
    const cost = path ? path[path.length - 1].cost : 0;
    text(ctx, path && path.length > 1 ? `Path cost ${cost}/${c.move} to ${tileLabel(path[path.length - 1].x, path[path.length - 1].y)}${unit.cls === 'knight' && path.length - 1 >= 3 ? ' — Charge +3 ready!' : ''}` : 'Blue tiles are reachable. Hover to trace a path.', x + 14, y + 38, 13, '#dceeff', '600');
    text(ctx, 'Red dashes preview the attack range from the destination tile.', x + 14, y + 58, 12.5, '#c9d6b8', '600');
    return y + 94;
  }
  if (unit && world.mode === 'attack') {
    rr(ctx, x, y - 4, 412, 84, 9);
    ctx.fillStyle = '#2e1613';
    ctx.fill();
    ctx.strokeStyle = '#ff8a7a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, `${unit.name} — choose a target`, x + 14, y + 14, 15.5, '#f2a19c', '800');
    text(ctx, 'Click a foe inside the red dashes to preview damage.', x + 14, y + 38, 13, '#ffe0dd', '600');
    text(ctx, unit.cls === 'cleric' ? 'Or click a wounded ally to mend them.' : 'Or press W to wait in place.', x + 14, y + 58, 12.5, '#c9d6b8', '600');
    return y + 94;
  }
  rr(ctx, x, y - 4, 412, 84, 9);
  ctx.fillStyle = '#141c11';
  ctx.fill();
  ctx.strokeStyle = '#3d5231';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, world.phase === 'enemy' ? 'Enemy phase — watch the Crimson Host move.' : 'Your move, commander.', x + 14, y + 14, 15.5, '#f3e9c8', '800');
  text(ctx, 'Positioning wins: hills extend bows, forests hide,', x + 14, y + 38, 13, '#c9d6b8', '600');
  text(ctx, 'Marks feed Charges, Spears guard their neighbours.', x + 14, y + 57, 13, '#c9d6b8', '600');
  return y + 94;
}

function drawTerrainCard(ctx, world, x, y) {
  const kind = terrainAt(world, world.cursor.x, world.cursor.y);
  const t = TERRAIN[kind];
  const occ = unitAt(world, world.cursor.x, world.cursor.y);
  text(ctx, `TERRAIN ${tileLabel(world.cursor.x, world.cursor.y)} — ${t.name.toUpperCase()}`, x, y, 13, '#9fb38c', '800');
  y += 17;
  text(ctx, truncate(t.note, 58), x, y, 12.5, '#dce8cc', '600');
  y += 16;
  if (occ) {
    text(ctx, `${occ.name} (${classOf(occ).label}) stands here — ${occ.hp}/${occ.maxHp} HP${occ.marked ? ' · MARKED' : ''}`, x, y, 12.5, '#f3e9c8', '700');
    y += 16;
  }
  return y + 8;
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const won = world.phase === 'won';
  const lost = world.phase === 'lost';
  ctx.fillStyle = won ? 'rgba(24,48,18,0.82)' : lost ? 'rgba(48,18,18,0.82)' : 'rgba(12,16,10,0.72)';
  ctx.fillRect(BOARD.x, BOARD.y, BOARD.cols * BOARD.tile, 74);
  text(ctx, world.banner.text, BOARD.x + (BOARD.cols * BOARD.tile) / 2, BOARD.y + 28, 32, '#ffd968', '800', 'center');
  text(ctx, world.banner.sub, BOARD.x + (BOARD.cols * BOARD.tile) / 2, BOARD.y + 56, 15, '#ffffff', '700', 'center');
}
