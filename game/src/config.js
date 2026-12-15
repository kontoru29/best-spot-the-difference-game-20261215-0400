// Shared layout, timing and scoring constants for The Lantern Keeper's Twins.
// One logical canvas of 1280x720; each twin picture is painted in a 600x580
// scene space and scaled into its panel, so difference coordinates never
// depend on the window size.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCENE_W = 600;
export const SCENE_H = 580;

export const HUD_H = 100;
export const PANEL_Y = 112;
export const PANEL_W = 608;
export const PANEL_H = 588;
export const PANEL_LEFT_X = 16;
export const PANEL_RIGHT_X = 656;

export const SCORE_FIND = 100;
export const SCORE_COMBO_STEP = 15;
export const SCORE_MISTAKE = -50;
export const SCORE_HINT = -30;
export const MISTAKE_TIME_PENALTY = 5; // seconds shaved off the lantern clock
export const HINTS_PER_LEVEL = 3;
export const HINT_PULSE_SECONDS = 2.6;
export const LOW_TIME_SECONDS = 30;

export const LEVELS = [
  { name: 'Lantern Row', tag: 'the harbour at dusk', seconds: 150 },
  { name: "The Keeper's Cottage", tag: 'inside, by the fire', seconds: 180 },
  { name: 'Night Market', tag: 'stalls under paper moons', seconds: 210 },
  { name: 'The Twin Lighthouse', tag: 'the last watch', seconds: 240 },
];

export const INK = '#1d1430';
export const PAPER = '#fff6e3';
export const GOLD = '#ffc94d';
export const CORAL = '#ff6b5e';
export const MINT = '#5ee0b8';
export const SKY_DEEP = '#241a45';

export function panelX(side) {
  return side === 0 ? PANEL_LEFT_X : PANEL_RIGHT_X;
}

// Scene point -> canvas point inside the given panel (0 = left twin, 1 = right).
export function sceneToCanvas(side, sx, sy) {
  return {
    x: panelX(side) + (sx / SCENE_W) * PANEL_W,
    y: PANEL_Y + (sy / SCENE_H) * PANEL_H,
  };
}

// Canvas point -> scene point, or null when the point is outside both panels.
export function canvasToScene(cx, cy) {
  for (const side of [0, 1]) {
    const px = panelX(side);
    if (cx >= px && cx <= px + PANEL_W && cy >= PANEL_Y && cy <= PANEL_Y + PANEL_H) {
      return {
        side,
        x: ((cx - px) / PANEL_W) * SCENE_W,
        y: ((cy - PANEL_Y) / PANEL_H) * SCENE_H,
      };
    }
  }
  return null;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
