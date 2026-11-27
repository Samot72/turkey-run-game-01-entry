// Gobble Dash — keyboard and mouse, read once a frame: held keys for
// sliding and pacing, edge-triggered actions for starting, pausing and jumping.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const PACE_UP_KEYS = new Set(['ArrowRight', 'KeyD']);
const PACE_DOWN_KEYS = new Set(['ArrowLeft', 'KeyA']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let jumpQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) {
      jumpQueued = true;
      actions |= ACTION_JUMP;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
    if (event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointer(event) {
    // A click anywhere jumps; on a menu screen it starts the run instead.
    jumpQueued = true;
    actions |= ACTION_JUMP;
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function direction() {
    const slide = [...SLIDE_KEYS].some((k) => held.has(k));
    const faster = [...PACE_UP_KEYS].some((k) => held.has(k));
    const slower = [...PACE_DOWN_KEYS].some((k) => held.has(k));
    return { jump: jumpQueued, slide, faster, slower };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    jumpQueued = false;
    return taken;
  }

  return { direction, takeActions };
}
