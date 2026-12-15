// Mouse and keyboard: clicking either twin marks a difference, the HUD
// buttons and scene tabs are clickable, and the keyboard drives a crosshair
// (arrows move, Tab switches twin, Enter marks) plus H hint, R retry,
// 1-4 scene select and M sound.

import { LEVELS, SCENE_H, SCENE_W, canvasToScene } from './config.js';
import { attemptMark, game, startLevel, useHint } from './state.js';
import { hudButtons } from './render.js';
import { playUiClick, toggleMute, unlockAudio } from './audio.js';

function activateButton(id) {
  playUiClick();
  if (id.startsWith('level')) {
    startLevel(Number(id.slice(5)));
  } else if (id === 'hint') {
    useHint();
  } else if (id === 'restart') {
    startLevel(game.level);
  } else if (id === 'mute') {
    toggleMute();
  } else if (id === 'next') {
    if (game.status === 'won' && game.level < LEVELS.length - 1) {
      startLevel(game.level + 1, true);
    } else {
      startLevel(game.status === 'won' ? 0 : game.level);
    }
  } else if (id === 'replay') {
    startLevel(game.level);
  }
}

export function attachInput(canvas, toCanvasPoint) {
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const p = toCanvasPoint(event);
    for (const b of hudButtons()) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        activateButton(b.id);
        return;
      }
    }
    const spot = canvasToScene(p.x, p.y);
    if (spot) {
      game.crosshair.visible = false;
      attemptMark(spot.x, spot.y, spot.side);
    }
  });

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    const key = event.key;
    const step = event.shiftKey ? 6 : 18;
    const ch = game.crosshair;
    if (key.startsWith('Arrow')) {
      event.preventDefault();
      ch.visible = true;
      if (key === 'ArrowLeft') ch.x -= step;
      if (key === 'ArrowRight') ch.x += step;
      if (key === 'ArrowUp') ch.y -= step;
      if (key === 'ArrowDown') ch.y += step;
      ch.x = Math.max(8, Math.min(SCENE_W - 8, ch.x));
      ch.y = Math.max(8, Math.min(SCENE_H - 8, ch.y));
    } else if (key === 'Tab') {
      event.preventDefault();
      ch.visible = true;
      ch.side = 1 - ch.side;
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (game.status !== 'playing') activateButton('next');
      else if (ch.visible) attemptMark(ch.x, ch.y, ch.side);
    } else if (key === 'h' || key === 'H') {
      useHint();
    } else if (key === 'r' || key === 'R') {
      startLevel(game.level);
    } else if (key === 'm' || key === 'M') {
      toggleMute();
    } else if (key >= '1' && key <= String(LEVELS.length)) {
      startLevel(Number(key) - 1);
    } else if (key === 'n' || key === 'N') {
      if (game.status !== 'playing') activateButton('next');
    }
  });
}
