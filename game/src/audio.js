// Tiny synthesized sound effects with WebAudio — no audio files.
// Every sound is a short oscillator blip; M mutes.

let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(world, name) {
  if (world.muted) return;
  if (name === 'select') tone(520, 0.07, 'triangle', 0.05);
  else if (name === 'move') { tone(300, 0.09, 'triangle', 0.06); tone(420, 0.09, 'triangle', 0.05, 0, 0.07); }
  else if (name === 'hit') tone(180, 0.16, 'square', 0.07, -90);
  else if (name === 'miss') tone(420, 0.18, 'sine', 0.06, -220);
  else if (name === 'heal') { tone(523, 0.12, 'sine', 0.06); tone(659, 0.12, 'sine', 0.06, 0, 0.09); tone(784, 0.16, 'sine', 0.06, 0, 0.18); }
  else if (name === 'turn') tone(392, 0.14, 'triangle', 0.06);
  else if (name === 'win') { tone(523, 0.2, 'triangle', 0.08); tone(659, 0.2, 'triangle', 0.08, 0, 0.14); tone(784, 0.34, 'triangle', 0.09, 0, 0.28); }
  else if (name === 'lose') { tone(392, 0.24, 'triangle', 0.07); tone(311, 0.36, 'triangle', 0.07, 0, 0.18); }
}
