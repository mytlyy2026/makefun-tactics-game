// Embergrid Tactics — wiring: canvas, the game loop, restart and the
// deterministic ?shot= scenes. All rules live in the modules imported here.
import { stepEnemyPhase } from './ai.js';
import { playSound } from './audio.js';
import { bindInput } from './input.js';
import { seedFromQuery } from './random.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { checkEnd, createWorld, stepFloats } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = seedFromQuery();
const shotName = params.get('shot');

const game = {
  world: shotName ? stageShot(shotName, seed) : createWorld(seed, 0),
  sound(name) { playSound(this.world, name); },
  restart(mapIndex) {
    const muted = this.world.muted;
    this.world = createWorld(seed, mapIndex);
    this.world.muted = muted;
    this.sound('turn');
  },
  afterAction() {
    const before = this.world.phase;
    checkEnd(this.world);
    if (this.world.phase === 'won' && before !== 'won') this.sound('win');
    if (this.world.phase === 'lost' && before !== 'lost') this.sound('lose');
    const last = this.world.log[this.world.log.length - 1];
    if (last) status.textContent = last;
  },
};

bindInput(canvas, game);
window.__tactics = game;

if (shotName) {
  // Screenshot mode: one frozen, deterministic frame.
  drawGame(ctx, game.world);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepEnemyPhase(game.world, dt);
    stepFloats(game.world, dt);
    drawGame(ctx, game.world);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
