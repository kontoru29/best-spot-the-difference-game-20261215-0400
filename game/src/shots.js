// Screenshot staging: ?shot=cover|market|hint|win (and ?debug=1) puts the
// real game into a representative mid-play state — differences are marked
// through the same markFound the clicks use, the clock is frozen at a tense
// value, and animation time is pinned so renders are reproducible. Without
// the parameter the game simply starts on scene one.

import { LEVELS } from './config.js';
import { diffs, game, markFound, say, startLevel } from './state.js';

export const SHOT_TIME = 6.4; // pinned animation clock for staged renders

function findFirst(count) {
  for (const diff of diffs().slice(0, count)) markFound(diff);
}

function findIds(ids) {
  for (const id of ids) markFound(diffs().find((d) => d.id === id));
}

export function stageFromQuery() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('debug') === '1') game.debug = true;
  const shot = params.get('shot');
  if (!shot) return false;
  game.frozen = true;
  game.elapsed = SHOT_TIME;

  if (shot === 'cover') {
    // Scene one mid-hunt: three marked, two still hiding, clock comfortable.
    startLevel(0);
    game.elapsed = SHOT_TIME;
    findIds(['moon', 'lantern', 'sail']);
    game.timeLeft = 96;
    game.score = 345;
    say('the sail stripe changed colour — 2 remain', 60);
  } else if (shot === 'market') {
    // The denser third scene, four of nine found, clock starting to press.
    startLevel(2);
    game.elapsed = SHOT_TIME;
    findIds(['starlamp', 'banner', 'kite', 'sign']);
    game.timeLeft = 74;
    game.score = 1180;
    say('the stall sign flipped — 5 remain', 60);
  } else if (shot === 'hint') {
    // Final scene, hint pulse breathing around one of the last differences.
    startLevel(3);
    game.elapsed = SHOT_TIME;
    findFirst(8);
    game.timeLeft = 41;
    game.score = 2460;
    game.hintsLeft = 2;
    const target = diffs()[8];
    game.hintPulse = { x: target.x + 30, y: target.y - 28, born: SHOT_TIME - 0.7 };
    say('the keeper hums toward one difference…', 60);
  } else if (shot === 'win') {
    // Scene two completed: every marker on, stars and the next-scene card.
    startLevel(1);
    game.elapsed = SHOT_TIME;
    game.timeLeft = 74;
    findFirst(diffs().length);
    game.mistakes = 0;
    game.score = 1890;
    game.cleared.add(0);
    game.cleared.add(1);
  } else if (shot === 'lost') {
    startLevel(0);
    game.elapsed = SHOT_TIME;
    findFirst(2);
    game.timeLeft = 0;
    game.status = 'lost';
    game.score = 215;
  } else {
    game.frozen = false;
    return false;
  }
  // Keep staged floaters/sparks from the last staged find out of the frame:
  // backdate them so the markers themselves carry the picture.
  for (const ring of game.rings) ring.born = SHOT_TIME - 2;
  game.sparks = [];
  game.floaters = [];
  game.messageUntil = SHOT_TIME + 60;
  void LEVELS;
  return true;
}
