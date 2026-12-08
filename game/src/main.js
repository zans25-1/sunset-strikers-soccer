// Boot and fixed-step loop for Sunset Strikers.
// The simulation steps at a fixed 1/60 s so the match plays the same on
// every machine; rendering draws the latest state each animation frame.
import { PITCH } from './config.js';
import { Match } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = PITCH.width;
canvas.height = PITCH.height;
const ctx = canvas.getContext('2d');

const match = new Match(canvas);
window.__match = match; // the screenshot helper drives the match through this

// A staged scene (?shot=cover|action|goal|end) sets the match up for a
// screenshot; with no query the game starts on its title screen.
const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  stageShot(match, params.get('shot'));
}
// &frozen=1 holds a staged scene still for a screenshot.
if (params.has('frozen')) match.frozen = true;

const STEP = 1 / 60;
let accumulator = 0;
let last = performance.now();
let time = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += elapsed;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    match.update(STEP);
    accumulator -= STEP;
  }
  render(ctx, match, time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
