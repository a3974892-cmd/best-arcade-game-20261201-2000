// EMBER DASH — entry point: boot, game loop, screenshot staging.
// The loop runs on requestAnimationFrame with a clamped delta so a slow
// frame never teleports the player. The URL can stage a fixed scene for
// screenshots: ?shot=start|play|end&seed=N (seeded, so the same URL always
// renders the same arrangement).

import { ARENA } from './config.js';
import { mulberry32 } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');
const rng = mulberry32(seed);

const input = createInput(canvas);
const audio = createAudio();
const { world, update, stageShot } = createWorld(rng);

if (shot === 'start' || shot === 'play' || shot === 'end') {
  stageShot(shot);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt, input, audio);
  render(ctx, world, world.time);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', () => audio.unlock(), { once: true });
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

requestAnimationFrame(frame);
