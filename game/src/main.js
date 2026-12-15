// Boot and frame loop: size the canvas to the window at device pixel ratio,
// run the clock, paint both twins, and expose a small handle for automated
// play tests. Scene one is playable the moment the page opens.

import { VIEW_H, VIEW_W } from './config.js';
import { game, startLevel, updateGame } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { SHOT_TIME, stageFromQuery } from './shots.js';

const canvas = document.getElementById('stage');
const g = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.width = Math.round(VIEW_W * scale * dpr);
  canvas.height = Math.round(VIEW_H * scale * dpr);
  g.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}

function toCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

const staged = stageFromQuery();
if (!staged) startLevel(0);
fitCanvas();
window.addEventListener('resize', fitCanvas);
attachInput(canvas, toCanvasPoint);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) updateGame(dt);
  drawGame(g, game.frozen ? SHOT_TIME : game.elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handle for headless play tests: read state, jump scenes, mark by scene
// coordinates through the real rules.
window.__twins = { game, startLevel };
