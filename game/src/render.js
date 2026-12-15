// Everything the player sees: the HUD (title, the big remain counter, found
// pips, lantern clock, score, scene tabs, buttons), the two twin panels with
// their found markers, hint pulses, sparks, crosshair, toast line and the
// win / time-up cards. Pure drawing from state; input hit regions are
// computed here too so what is drawn is exactly what is clickable.

import {
  CORAL, GOLD, HUD_H, INK, LEVELS, LOW_TIME_SECONDS, MINT, PANEL_H, PANEL_W,
  PANEL_Y, PAPER, SCENE_H, SCENE_W, VIEW_H, VIEW_W, formatClock, panelX,
  sceneToCanvas,
} from './config.js';
import { SCENES } from './scenes.js';
import { diffs, game, remainCount } from './state.js';
import { isMuted } from './audio.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", Verdana, sans-serif';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function circ(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

export function hudButtons() {
  const buttons = [];
  for (let i = 0; i < LEVELS.length; i++) {
    buttons.push({ id: `level${i}`, x: 16 + i * 86, y: 66, w: 78, h: 27 });
  }
  buttons.push({ id: 'hint', x: 1016, y: 66, w: 112, h: 27 });
  buttons.push({ id: 'restart', x: 1136, y: 66, w: 64, h: 27 });
  buttons.push({ id: 'mute', x: 1208, y: 66, w: 56, h: 27 });
  if (game.status === 'won' || game.status === 'lost') {
    buttons.push({ id: 'next', x: VIEW_W / 2 - 158, y: 444, w: 148, h: 46 });
    buttons.push({ id: 'replay', x: VIEW_W / 2 + 10, y: 444, w: 148, h: 46 });
  }
  return buttons;
}

function drawPillButton(g, b, label, active, dim, inkLabel = false) {
  rr(g, b.x, b.y, b.w, b.h, 13);
  g.fillStyle = active ? GOLD : 'rgba(255,246,227,0.12)';
  g.fill();
  g.strokeStyle = active ? '#a86f14' : 'rgba(255,201,77,0.55)';
  g.lineWidth = 1.6;
  g.stroke();
  g.fillStyle = dim ? 'rgba(255,246,227,0.4)' : active || inkLabel ? INK : PAPER;
  g.font = `700 14px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  g.textBaseline = 'alphabetic';
}

function drawHud(g) {
  const grad = g.createLinearGradient(0, 0, 0, HUD_H);
  grad.addColorStop(0, '#2c1c50');
  grad.addColorStop(1, '#1d1430');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, HUD_H);
  g.fillStyle = GOLD;
  g.fillRect(0, HUD_H - 3, VIEW_W, 3);

  // Title block, top-left.
  g.textAlign = 'left';
  g.fillStyle = PAPER;
  g.font = `700 21px ${SERIF}`;
  g.fillText("The Lantern Keeper's Twins", 16, 30);
  g.fillStyle = '#cbb8ea';
  g.font = `italic 15px ${SERIF}`;
  g.fillText(
    `Scene ${game.level + 1} · ${LEVELS[game.level].name} — ${LEVELS[game.level].tag}`,
    16, 54);

  // The counter the whole game hangs on: huge, centred, impossible to miss.
  const remain = remainCount();
  g.textAlign = 'center';
  g.font = `900 56px ${SANS}`;
  g.fillStyle = 'rgba(0,0,0,0.45)';
  g.fillText(`${remain} REMAIN`, VIEW_W / 2 + 3, 55);
  g.fillStyle = remain === 0 ? MINT : GOLD;
  g.fillText(`${remain} REMAIN`, VIEW_W / 2, 52);
  // Found pips under the counter.
  const total = diffs().length;
  const pipGap = 26;
  const pipStart = VIEW_W / 2 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i++) {
    const found = i < game.found.size;
    circ(g, pipStart + i * pipGap, 76, 8);
    g.fillStyle = found ? MINT : 'rgba(255,246,227,0.16)';
    g.fill();
    g.strokeStyle = found ? '#1d7a5c' : 'rgba(255,246,227,0.45)';
    g.lineWidth = 1.8;
    g.stroke();
    if (found) {
      g.strokeStyle = INK;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(pipStart + i * pipGap - 4, 76);
      g.lineTo(pipStart + i * pipGap - 1, 79.5);
      g.lineTo(pipStart + i * pipGap + 4.5, 72.5);
      g.stroke();
    }
  }
  if (game.combo >= 2 && game.status === 'playing') {
    g.fillStyle = CORAL;
    g.font = `900 18px ${SANS}`;
    g.textAlign = 'left';
    g.fillText(`COMBO x${game.combo}`, pipStart + total * pipGap + 6, 82);
    g.textAlign = 'center';
  }

  // Lantern clock and score, top-right. The bar drains and reddens so the
  // time pressure is visible in every frame.
  const low = game.timeLeft <= LOW_TIME_SECONDS && game.status === 'playing';
  const pulse = low ? 0.72 + 0.28 * Math.sin(game.elapsed * 7) : 1;
  g.textAlign = 'right';
  g.fillStyle = '#cbb8ea';
  g.font = `700 12px ${SANS}`;
  g.fillText('LANTERN CLOCK', 1264, 20);
  g.font = `900 38px ${SANS}`;
  g.globalAlpha = pulse;
  g.fillStyle = low ? CORAL : PAPER;
  g.fillText(formatClock(game.timeLeft), 1264, 52);
  g.globalAlpha = 1;
  g.textAlign = 'left';
  g.fillStyle = '#cbb8ea';
  g.font = `700 12px ${SANS}`;
  g.fillText('SCORE', 1032, 20);
  g.fillStyle = PAPER;
  g.font = `900 27px ${SANS}`;
  g.fillText(`${game.score}`, 1032, 52);
  const frac = Math.max(0, game.timeLeft / game.timeTotal);
  g.fillStyle = 'rgba(255,246,227,0.15)';
  rr(g, 1132, 57, 132, 6, 3);
  g.fill();
  g.fillStyle = low ? CORAL : frac < 0.45 ? '#ffb35c' : MINT;
  rr(g, 1132, 57, Math.max(6, 132 * frac), 6, 3);
  g.fill();

  // Scene tabs and action buttons.
  for (const b of hudButtons()) {
    if (b.id.startsWith('level')) {
      const i = Number(b.id.slice(5));
      const star = game.cleared.has(i) ? ' ★' : '';
      drawPillButton(g, b, `${i + 1} · ${SCENES[i].diffs.length}${star}`, i === game.level, false);
    } else if (b.id === 'hint') {
      drawPillButton(g, b, `HINT (H) ${'●'.repeat(game.hintsLeft)}${'○'.repeat(3 - game.hintsLeft)}`,
        false, game.hintsLeft === 0);
    } else if (b.id === 'restart') {
      drawPillButton(g, b, 'RETRY', false, false);
    } else if (b.id === 'mute') {
      drawPillButton(g, b, isMuted() ? 'MUTE' : 'SOUND', false, false);
    }
  }
}

function drawFoundMarker(g, side, diff) {
  const c = sceneToCanvas(side, diff.x, diff.y);
  const r = Math.min(40, Math.max(30, diff.r * 0.8)) * (PANEL_W / SCENE_W);
  g.save();
  g.shadowColor = 'rgba(94,224,184,0.9)';
  g.shadowBlur = 14;
  circ(g, c.x, c.y, r);
  g.strokeStyle = MINT;
  g.lineWidth = 7;
  g.stroke();
  g.restore();
  circ(g, c.x, c.y, r);
  g.strokeStyle = 'rgba(20,40,34,0.85)';
  g.lineWidth = 2;
  g.stroke();
  circ(g, c.x, c.y, r - 6);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 2.4;
  g.stroke();
  // Check badge riding the ring's shoulder.
  const bx = c.x + r * 0.72;
  const by = c.y - r * 0.72;
  circ(g, bx, by, 13);
  g.fillStyle = MINT;
  g.fill();
  g.strokeStyle = '#14532d';
  g.lineWidth = 2.4;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 3.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(bx - 5.5, by + 0.5);
  g.lineTo(bx - 1.5, by + 5);
  g.lineTo(bx + 6, by - 4.5);
  g.stroke();
}

function drawPanel(g, side, t) {
  const px = panelX(side);
  const shaking = game.elapsed < game.shakeUntil;
  const shakeX = shaking ? Math.sin(game.elapsed * 90) * 4 : 0;
  g.save();
  g.translate(shakeX, 0);
  rr(g, px - 4, PANEL_Y - 4, PANEL_W + 8, PANEL_H + 8, 16);
  g.fillStyle = '#120b26';
  g.fill();
  rr(g, px, PANEL_Y, PANEL_W, PANEL_H, 12);
  g.save();
  g.clip();
  g.translate(px, PANEL_Y);
  g.scale(PANEL_W / SCENE_W, PANEL_H / SCENE_H);
  SCENES[game.level].paint(g, (id) => side === 1, t);
  g.restore();

  // Hint pulse: broad gold rings breathing around a region on both twins.
  if (game.hintPulse) {
    const age = game.elapsed - game.hintPulse.born;
    const c = sceneToCanvas(side, game.hintPulse.x, game.hintPulse.y);
    const breathe = 0.5 + 0.5 * Math.sin(age * 5.2);
    circ(g, c.x, c.y, 104);
    g.fillStyle = `rgba(255,201,77,${0.07 + 0.05 * breathe})`;
    g.fill();
    for (let i = 0; i < 3; i++) {
      const phase = (age * 0.9 + i / 3) % 1;
      circ(g, c.x, c.y, 30 + phase * 84);
      g.strokeStyle = `rgba(255,201,77,${0.9 * (1 - phase)})`;
      g.lineWidth = 5;
      g.setLineDash([14, 10]);
      g.stroke();
      g.setLineDash([]);
    }
  }

  for (const diff of diffs()) {
    if (game.found.has(diff.id)) drawFoundMarker(g, side, diff);
    else if (game.status === 'lost' || game.debug) {
      const c = sceneToCanvas(side, diff.x, diff.y);
      circ(g, c.x, c.y, diff.r * (PANEL_W / SCENE_W));
      g.strokeStyle = CORAL;
      g.lineWidth = 4.5;
      g.setLineDash([12, 9]);
      g.stroke();
      g.setLineDash([]);
    }
  }

  // Expanding rings and sparks from the latest finds, mirrored on both twins.
  for (const ring of game.rings) {
    const age = game.elapsed - ring.born;
    const c = sceneToCanvas(side, ring.x, ring.y);
    circ(g, c.x, c.y, 18 + age * 130);
    g.strokeStyle = `rgba(255,201,77,${Math.max(0, 0.9 - age)})`;
    g.lineWidth = 5;
    g.stroke();
  }
  for (const s of game.sparks) {
    const age = game.elapsed - s.born;
    const c = sceneToCanvas(side, s.x + s.vx * age, s.y + s.vy * age + 130 * age * age);
    g.globalAlpha = Math.max(0, 1 - age / 0.85);
    circ(g, c.x, c.y, 4.2 - age * 2.4);
    g.fillStyle = s.tone;
    g.fill();
    g.globalAlpha = 1;
  }
  for (const f of game.floaters) {
    if ((f.side || 0) !== side) continue;
    const age = game.elapsed - f.born;
    const c = sceneToCanvas(side, f.x, f.y - age * 42);
    g.globalAlpha = Math.max(0, 1 - age / 1.15);
    g.font = `900 27px ${SANS}`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(20,10,36,0.75)';
    g.fillText(f.text, c.x + 2, c.y + 2);
    g.fillStyle = f.tone;
    g.fillText(f.text, c.x, c.y);
    g.globalAlpha = 1;
  }

  if (game.wrongFlash && game.wrongFlash.side === side) {
    const c = sceneToCanvas(side, game.wrongFlash.x, game.wrongFlash.y);
    g.strokeStyle = CORAL;
    g.lineWidth = 8;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(c.x - 17, c.y - 17); g.lineTo(c.x + 17, c.y + 17);
    g.moveTo(c.x + 17, c.y - 17); g.lineTo(c.x - 17, c.y + 17);
    g.stroke();
    circ(g, c.x, c.y, 27);
    g.lineWidth = 4;
    g.stroke();
  }

  if (game.crosshair.visible && game.status === 'playing') {
    const active = game.crosshair.side === side;
    const c = sceneToCanvas(side, game.crosshair.x, game.crosshair.y);
    g.globalAlpha = active ? 1 : 0.45;
    circ(g, c.x, c.y, 21);
    g.strokeStyle = GOLD;
    g.lineWidth = 3.4;
    g.stroke();
    g.beginPath();
    g.moveTo(c.x - 30, c.y); g.lineTo(c.x - 12, c.y);
    g.moveTo(c.x + 12, c.y); g.lineTo(c.x + 30, c.y);
    g.moveTo(c.x, c.y - 30); g.lineTo(c.x, c.y - 12);
    g.moveTo(c.x, c.y + 12); g.lineTo(c.x, c.y + 30);
    g.stroke();
    circ(g, c.x, c.y, 3);
    g.fillStyle = GOLD;
    g.fill();
    g.globalAlpha = 1;
  }

  rr(g, px, PANEL_Y, PANEL_W, PANEL_H, 12);
  g.strokeStyle = 'rgba(255,201,77,0.75)';
  g.lineWidth = 3;
  g.stroke();
  // Twin label chip.
  const label = side === 0 ? 'TWIN ONE' : 'TWIN TWO';
  rr(g, px + 12, PANEL_Y + 12, 104, 27, 13);
  g.fillStyle = 'rgba(18,11,38,0.78)';
  g.fill();
  g.strokeStyle = 'rgba(255,201,77,0.8)';
  g.lineWidth = 1.6;
  g.stroke();
  g.fillStyle = GOLD;
  g.font = `800 14px ${SANS}`;
  g.textAlign = 'center';
  g.fillText(label, px + 64, PANEL_Y + 30);
  g.restore();
}

function drawToast(g) {
  const showing = game.elapsed < game.messageUntil && game.message;
  const text = showing ? game.message
    : 'Click a difference on either twin · H hint · R retry · arrows + Enter mark · Tab switch twin · M sound';
  g.font = `700 ${showing ? 19 : 15.5}px ${SANS}`;
  const w = g.measureText(text).width + 44;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 44;
  rr(g, x, y, w, 34, 17);
  g.fillStyle = 'rgba(18,11,38,0.88)';
  g.fill();
  g.strokeStyle = showing ? GOLD : 'rgba(255,201,77,0.4)';
  g.lineWidth = 1.8;
  g.stroke();
  g.fillStyle = showing ? PAPER : '#cbb8ea';
  g.textAlign = 'center';
  g.fillText(text, VIEW_W / 2, y + 23);
}

function drawEndCard(g) {
  if (game.status === 'playing') return;
  const won = game.status === 'won';
  g.fillStyle = 'rgba(12,7,28,0.55)';
  g.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  const cardX = VIEW_W / 2 - 270;
  const cardY = 204;
  rr(g, cardX, cardY, 540, 312, 24);
  g.fillStyle = '#fff6e3';
  g.fill();
  g.strokeStyle = GOLD;
  g.lineWidth = 5;
  g.stroke();
  g.textAlign = 'center';
  g.fillStyle = INK;
  g.font = `700 42px ${SERIF}`;
  g.fillText(won ? 'Both twins agree!' : 'The lantern went out', VIEW_W / 2, cardY + 60);
  g.font = `italic 19px ${SERIF}`;
  g.fillStyle = '#5d4a7a';
  g.fillText(won
    ? `${LEVELS[game.level].name} is whole again — every difference marked.`
    : `${remainCount()} difference${remainCount() === 1 ? '' : 's'} still hide in ${LEVELS[game.level].name} (dashed rings).`,
  VIEW_W / 2, cardY + 92);
  if (won) {
    const stars = game.stars[game.level] || 1;
    g.font = `64px ${SANS}`;
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i < stars ? '#f2a81d' : '#d8cbb2';
      g.fillText('★', VIEW_W / 2 + (i - 1) * 76, cardY + 162);
    }
  }
  g.fillStyle = INK;
  g.font = `800 23px ${SANS}`;
  const mins = formatClock(game.timeLeft);
  g.fillText(
    `Score ${game.score}   ·   Time left ${mins}   ·   Mistakes ${game.mistakes}`,
    VIEW_W / 2, cardY + (won ? 212 : 176));
  g.font = `700 16px ${SANS}`;
  g.fillStyle = '#5d4a7a';
  g.fillText(won && game.level < LEVELS.length - 1
    ? 'The next scene is denser, and its differences hide deeper.'
    : won ? 'You kept every lantern in the row. Replay for a cleaner score.'
      : 'Study the dashed rings, then try the scene again.',
  VIEW_W / 2, cardY + (won ? 240 : 208));
  for (const b of hudButtons()) {
    if (b.id === 'next') {
      drawPillButton(g, b, won
        ? (game.level < LEVELS.length - 1 ? 'NEXT SCENE →' : 'PLAY AGAIN')
        : 'TRY AGAIN', true, false);
    } else if (b.id === 'replay') {
      drawPillButton(g, b, 'REPLAY SCENE', false, false, true);
    }
  }
}

export function drawGame(g, t) {
  g.fillStyle = '#160f2e';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanel(g, 0, t);
  drawPanel(g, 1, t);
  drawHud(g);
  // Low-time vignette breathing at the frame edges.
  if (game.status === 'playing' && game.timeLeft <= LOW_TIME_SECONDS) {
    const a = 0.16 + 0.13 * Math.sin(game.elapsed * 7);
    const grad = g.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    grad.addColorStop(0, 'rgba(255,80,60,0)');
    grad.addColorStop(1, `rgba(255,80,60,${a})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.status === 'playing') drawToast(g);
  drawEndCard(g);
}
