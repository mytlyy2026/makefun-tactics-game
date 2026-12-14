// Keyboard and mouse: both drive the same world actions, so the game is
// fully playable either way. Arrows move the cursor, Enter confirms.
import { BOARD } from './config.js';
import { END_TURN_RECT, WAIT_RECT } from './render.js';
import { cancelMode, clickTile, confirmAction, cycleUnit, endPlayerTurn, hoverTile, waitSelected } from './world.js';

export function tileFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const x = ((ev.clientX - rect.left) / rect.width) * 1280;
  const y = ((ev.clientY - rect.top) / rect.height) * 720;
  const tx = Math.floor((x - BOARD.x) / BOARD.tile);
  const ty = Math.floor((y - BOARD.y) / BOARD.tile);
  return { x, y, tx, ty, onBoard: tx >= 0 && ty >= 0 && tx < BOARD.cols && ty < BOARD.rows };
}

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function bindInput(canvas, game) {
  canvas.addEventListener('mousemove', (ev) => {
    const p = tileFromEvent(canvas, ev);
    if (p.onBoard) hoverTile(game.world, p.tx, p.ty);
  });
  canvas.addEventListener('click', (ev) => {
    const p = tileFromEvent(canvas, ev);
    const world = game.world;
    if (inRect(p.x, p.y, END_TURN_RECT)) { if (endPlayerTurn(world)) game.sound('turn'); return; }
    if (inRect(p.x, p.y, WAIT_RECT)) { if (waitSelected(world)) game.sound('select'); return; }
    if (!p.onBoard) return;
    const before = world.stats.hits.player + world.stats.misses.player;
    clickTile(world, p.tx, p.ty);
    const after = world.stats.hits.player + world.stats.misses.player;
    if (after > before) game.sound(world.stats.misses.player > 0 && world.log[world.log.length - 1].includes('MISS') ? 'miss' : 'hit');
    else game.sound('select');
    game.afterAction();
  });
  window.addEventListener('keydown', (ev) => {
    const world = game.world;
    const k = ev.key;
    if (k === ' ' || k === 'Tab') ev.preventDefault();
    if (k === 'ArrowLeft') hoverTile(world, Math.max(0, world.cursor.x - 1), world.cursor.y);
    else if (k === 'ArrowRight') hoverTile(world, Math.min(BOARD.cols - 1, world.cursor.x + 1), world.cursor.y);
    else if (k === 'ArrowUp') hoverTile(world, world.cursor.x, Math.max(0, world.cursor.y - 1));
    else if (k === 'ArrowDown') hoverTile(world, world.cursor.x, Math.min(BOARD.rows - 1, world.cursor.y + 1));
    else if (k === 'Enter') {
      if (world.mode === 'preview') { if (confirmAction(world)) game.sound('hit'); }
      else clickTile(world, world.cursor.x, world.cursor.y);
      game.afterAction();
    } else if (k === ' ') { if (endPlayerTurn(world)) game.sound('turn'); }
    else if (k === 'Tab') { cycleUnit(world); game.sound('select'); }
    else if (k === 'w' || k === 'W') waitSelected(world);
    else if (k === 'Escape') cancelMode(world);
    else if (k === 'm' || k === 'M') world.muted = !world.muted;
    else if (k === 'r' || k === 'R') game.restart(world.mapIndex);
    else if (k === '1' || k === '2' || k === '3') game.restart(Number(k) - 1);
  });
}
