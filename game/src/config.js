// Gobble Dash — every tuning number and colour in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window, so
// no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to reach the forest gate and escape. */
export const ESCAPE_DISTANCE = 1500;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';

export const TURKEY = {
  x: 260,
  width: 66,
  height: 74,
  slideHeight: 38,
  jumpVelocity: 880,
  gravity: 2500,
  /** Seconds of mercy after a hit, during which the turkey flashes. */
  invulnerable: 1.6,
};

export const RUN = {
  baseSpeed: 380,
  maxSpeed: 640,
  /** px/s gained per metre of distance. */
  speedPerMetre: 0.16,
  /** px per metre, for the distance counter. */
  pxPerMetre: 2.2,
};

export const FARMER = {
  /** Metres of lead the turkey starts with. Zero means caught. */
  startGap: 30,
  maxGap: 45,
  /** Metres the farmer claws back every second, relentless. */
  creepPerSecond: 0.35,
  /** Metres lost when the turkey hits an obstacle. */
  hitCost: 12,
  /** Metres lost when a knife nicks the turkey. */
  knifeCost: 8,
  /** Metres gained per corn cob eaten. */
  cornGain: 1.5,
  /** Metres gained by hiding in a haystack. */
  hideGain: 15,
  /** Metres gained by a golden feather. */
  featherGain: 10,
};

export const LIVES = 3;

export const SPAWN = {
  /** Seconds between obstacle spawns at the start; shrinks with distance. */
  interval: 1.15,
  intervalScale: 0.9,
  minInterval: 0.5,
  cornInterval: 0.9,
  featherEveryMetres: 320,
  haystackEveryMetres: 260,
};

/** How many obstacles, coins and particles can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 96;

export const SCORE = {
  corn: 10,
  feather: 50,
  hide: 25,
  perMetre: 1,
  escapeBonus: 500,
};

/** The three legs of the run: farmyard, barn, kitchen. Each tints the world. */
export const STAGES = [
  { name: 'FARMYARD', from: 0, skyTop: '#f7b267', skyBottom: '#f4845f', ground: '#8a5a2b', grass: '#7fae4c' },
  { name: 'BARN', from: 500, skyTop: '#e07856', skyBottom: '#b8452f', ground: '#6e4520', grass: '#a8763e' },
  { name: 'KITCHEN', from: 1000, skyTop: '#5b3a54', skyBottom: '#2e1f38', ground: '#4a2c22', grass: '#8a6d4b' },
];

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f3d'],
  head: '#e8dcc8',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#3b6ea5',
  farmerHat: '#d9b36c',
  farmerSkin: '#e8b48a',
  oven: '#3d3d46',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#d7dce3',
  knifeHandle: '#5a3a22',
  fence: '#7a5230',
  hay: '#e0b64f',
  corn: '#f2c94c',
  feather: '#ffd94d',
  panel: 'rgba(43, 26, 18, 0.82)',
  text: '#fff6e8',
  muted: '#e8c9a0',
  danger: '#ff5a4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
