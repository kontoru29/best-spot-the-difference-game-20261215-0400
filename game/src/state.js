// Game state and rules: levels, the lantern clock, finding, mistakes, hints,
// combo scoring and the win / time-up transitions. Rendering reads this
// object; input calls these functions; nothing here touches the canvas.

import {
  LEVELS, HINTS_PER_LEVEL, HINT_PULSE_SECONDS, MISTAKE_TIME_PENALTY,
  SCORE_COMBO_STEP, SCORE_FIND, SCORE_HINT, SCORE_MISTAKE,
} from './config.js';
import { SCENES } from './scenes.js';
import {
  playFindChime, playHintShimmer, playMistakeThud, playTick,
  playTimeUp, playWinFanfare,
} from './audio.js';

export const game = {
  level: 0,
  status: 'playing', // 'playing' | 'won' | 'lost'
  found: new Set(),
  score: 0,
  combo: 0,
  mistakes: 0,
  hintsLeft: HINTS_PER_LEVEL,
  timeLeft: LEVELS[0].seconds,
  timeTotal: LEVELS[0].seconds,
  elapsed: 0,
  cleared: new Set(),
  stars: {},
  rings: [], // expanding find rings {x, y, born} in scene space
  sparks: [], // particles {x, y, vx, vy, born, tone} in scene space
  floaters: [], // rising score labels {x, y, text, born, tone}
  wrongFlash: null, // {x, y, side, born}
  hintPulse: null, // {x, y, born} scene space, deliberately off-centre
  shakeUntil: 0,
  message: '',
  messageUntil: 0,
  crosshair: { x: 300, y: 290, side: 0, visible: false },
  frozen: false, // screenshot staging stops the clock
  debug: false,
};

export function diffs() {
  return SCENES[game.level].diffs;
}
export function remainCount() {
  return diffs().length - game.found.size;
}

let lastWholeSecond = -1;

export function startLevel(index, keepScore = false) {
  lastWholeSecond = -1;
  game.level = Math.max(0, Math.min(LEVELS.length - 1, index));
  game.status = 'playing';
  game.found = new Set();
  game.combo = 0;
  game.mistakes = 0;
  game.hintsLeft = HINTS_PER_LEVEL;
  game.timeTotal = LEVELS[game.level].seconds;
  game.timeLeft = game.timeTotal;
  game.rings = [];
  game.sparks = [];
  game.floaters = [];
  game.wrongFlash = null;
  game.hintPulse = null;
  if (!keepScore) game.score = 0;
  say(`${LEVELS[game.level].name} — find ${diffs().length} differences`, 3.2);
}

export function say(text, seconds = 2.4) {
  game.message = text;
  game.messageUntil = game.elapsed + seconds;
}

function burstSparks(x, y) {
  const tones = ['#ffc94d', '#5ee0b8', '#ff8fa3', '#fff6e3'];
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
    const speed = 55 + (i % 5) * 22;
    game.sparks.push({
      x, y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 34,
      born: game.elapsed,
      tone: tones[i % tones.length],
    });
  }
}

// Mark one difference found: ring, sparks, floater, chime, maybe the win.
// Used by real clicks and by screenshot staging alike, so staged markers are
// the genuine article.
export function markFound(diff, side = 0) {
  if (game.found.has(diff.id)) return false;
  game.found.add(diff.id);
  game.combo += 1;
  const gained = SCORE_FIND + (game.combo - 1) * SCORE_COMBO_STEP;
  game.score += gained;
  game.rings.push({ x: diff.x, y: diff.y, born: game.elapsed });
  burstSparks(diff.x, diff.y);
  game.floaters.push({
    x: diff.x, y: diff.y - diff.r - 6, side,
    text: `+${gained}`, born: game.elapsed, tone: '#ffc94d',
  });
  playFindChime(game.combo);
  if (remainCount() === 0) {
    game.status = 'won';
    game.cleared.add(game.level);
    const timeBonus = Math.round(game.timeLeft) * 2;
    game.score += timeBonus;
    const stars = game.mistakes === 0 && game.timeLeft > game.timeTotal * 0.35 ? 3
      : game.mistakes <= 3 ? 2 : 1;
    game.stars[game.level] = Math.max(game.stars[game.level] || 0, stars);
    say('every difference found', 3);
    playWinFanfare();
  } else {
    say(`${diff.label} — ${remainCount()} remain`, 2.2);
  }
  return true;
}

// A click (or crosshair Enter) at scene point x,y on either twin.
export function attemptMark(x, y, side) {
  if (game.status !== 'playing') return 'over';
  let hit = null;
  let hitDist = Infinity;
  for (const d of diffs()) {
    if (game.found.has(d.id)) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < hitDist) { hit = d; hitDist = dist; }
  }
  if (hit) {
    markFound(hit, side);
    return 'found';
  }
  const already = diffs().some((d) => game.found.has(d.id)
    && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (already) {
    say('already marked', 1.2);
    return 'already';
  }
  game.mistakes += 1;
  game.combo = 0;
  game.score = Math.max(0, game.score + SCORE_MISTAKE);
  game.timeLeft = Math.max(0, game.timeLeft - MISTAKE_TIME_PENALTY);
  game.wrongFlash = { x, y, side, born: game.elapsed };
  game.shakeUntil = game.elapsed + 0.32;
  game.floaters.push({
    x, y: y - 18, side, text: `-${MISTAKE_TIME_PENALTY}s`, born: game.elapsed, tone: '#ff6b5e',
  });
  playMistakeThud();
  say(`not a difference — the lantern dims ${MISTAKE_TIME_PENALTY} seconds`, 1.8);
  if (game.timeLeft <= 0) loseLevel();
  return 'wrong';
}

// A hint pulses a broad region around one unfound difference on both twins.
// The pulse centre is offset from the true spot so it guides, not pinpoints.
export function useHint() {
  if (game.status !== 'playing') return false;
  if (game.hintsLeft <= 0) {
    say('no hints left — trust your eyes', 1.8);
    return false;
  }
  const unfound = diffs().filter((d) => !game.found.has(d.id));
  if (!unfound.length) return false;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  const ang = Math.random() * Math.PI * 2;
  const off = 34 + Math.random() * 24;
  game.hintPulse = {
    x: Math.max(56, Math.min(544, pick.x + Math.cos(ang) * off)),
    y: Math.max(56, Math.min(524, pick.y + Math.sin(ang) * off)),
    born: game.elapsed,
  };
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score + SCORE_HINT);
  playHintShimmer();
  say('the keeper hums toward one difference…', 2);
  return true;
}

function loseLevel() {
  game.status = 'lost';
  playTimeUp();
}

// Advance clocks and short-lived effects by dt seconds.
export function updateGame(dt) {
  game.elapsed += dt;
  if (game.status === 'playing' && !game.frozen) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      if (whole <= 10 && whole > 0) playTick();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      loseLevel();
    }
  }
  game.rings = game.rings.filter((r) => game.elapsed - r.born < 0.9);
  game.sparks = game.sparks.filter((s) => game.elapsed - s.born < 0.85);
  game.floaters = game.floaters.filter((f) => game.elapsed - f.born < 1.15);
  if (game.wrongFlash && game.elapsed - game.wrongFlash.born > 0.55) game.wrongFlash = null;
  if (game.hintPulse && game.elapsed - game.hintPulse.born > HINT_PULSE_SECONDS) {
    game.hintPulse = null;
  }
}
