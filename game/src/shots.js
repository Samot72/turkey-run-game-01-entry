// The screenshot scenes behind ?shot=title|run|danger|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by the world's own autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 1.2;
const RUN_SECONDS = 4;
const DANGER_SECONDS = 12;

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'run' || name === 'danger' || name === 'end') {
    const seconds = name === 'run' ? RUN_SECONDS : DANGER_SECONDS;
    let events = 0;
    for (let i = 0; i < seconds / STEP; i += 1) {
      events = world.step(STEP, { jump: false, slide: false, faster: false, slower: false }, true);
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    }
    if (name === 'run') return { screen: SCREEN_PLAY, best: 0 };
    if (name === 'danger') {
      // The near-miss frame: one heart left, the farmer breathing down the
      // turkey's neck, deep in the kitchen stage.
      world.state.lives = 1;
      world.state.farmerGap = 6;
      world.state.over = null;
      world.state.flash = 0;
      if (world.state.distance < 1000) world.state.distance = 1050;
      world.state.stage = 2;
      return { screen: SCREEN_PLAY, best: 0 };
    }
    // End: keep playing until the farmer catches the turkey; if the ghost
    // run survives too long, stage the catch directly.
    for (let i = 0; i < 40 / STEP; i += 1) {
      events = world.step(STEP, { jump: false, slide: false, faster: false, slower: false }, true);
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    }
    if (!world.state.over) {
      world.state.lives = 0;
      world.state.farmerGap = 0;
      world.state.over = 'caught';
    }
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  // Title: a short ghost run in the bright farmyard, before anything spawns,
  // so the menu sits over a clean scene and the farmer stays off-screen.
  world.state.spawnTimer = 3;
  world.state.coinTimer = 3;
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    world.step(STEP, { jump: false, slide: false, faster: false, slower: false }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
