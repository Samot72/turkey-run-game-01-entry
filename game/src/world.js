// Gobble Dash — the run itself: the turkey's physics, the farmer closing in,
// the obstacles and treats the farm throws at it, and the three stages from
// the farmyard to the kitchen. No drawing here; render.js paints this state.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, POOL_SIZE, RUN, SCORE, SPAWN,
  STAGES, TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_COIN = 8;
export const EVENT_POWER = 16;
export const EVENT_HIDE = 32;
export const EVENT_KNIFE = 64;

/** An obstacle's box, by kind: what it is, how big, and how it hurts. */
const OBSTACLE_KINDS = {
  fence: { w: 46, h: 78, cost: FARMER.hitCost },
  bale: { w: 78, h: 64, cost: FARMER.hitCost },
  oven: { w: 96, h: 118, cost: FARMER.hitCost },
  beam: { w: 110, h: 26, cost: FARMER.hitCost, hang: 96 },
  puddle: { w: 130, h: 14, cost: 0, slow: true },
  knife: { w: 26, h: 92, cost: FARMER.knifeCost, falls: true },
  haystack: { w: 104, h: 92, cost: FARMER.hitCost, hideable: true },
};

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

/** Which obstacles a stage may throw, weighted toward its own flavour. */
function stageKinds(stage) {
  if (stage === 0) return ['fence', 'fence', 'bale', 'puddle', 'fence', 'bale'];
  if (stage === 1) return ['fence', 'bale', 'beam', 'beam', 'bale', 'puddle'];
  return ['oven', 'oven', 'knife', 'beam', 'bale', 'knife'];
}

export function createWorld(random, seed) {
  const state = {
    turkey: { y: 0, vy: 0, onGround: true, sliding: false, jumps: 0, invuln: 0, shield: 0, hidden: 0 },
    farmerGap: FARMER.startGap,
    distance: 0,
    score: 0,
    lives: LIVES,
    speed: RUN.baseSpeed,
    time: 0,
    stage: 0,
    obstacles: [],
    coins: [],
    feathers: [],
    particles: [],
    over: null,
    message: '',
    messageTimer: 0,
    flash: 0,
    spawnTimer: 0.8,
    coinTimer: 0.5,
    nextFeatherAt: SPAWN.featherEveryMetres,
    nextHayAt: SPAWN.haystackEveryMetres,
    legKick: 0,
  };

  function reset() {
    state.turkey.y = FIELD.groundY - TURKEY.height;
    state.turkey.vy = 0;
    state.turkey.onGround = true;
    state.turkey.sliding = false;
    state.turkey.jumps = 0;
    state.turkey.invuln = 0;
    state.turkey.shield = 0;
    state.turkey.hidden = 0;
    state.farmerGap = FARMER.startGap;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.speed = RUN.baseSpeed;
    state.time = 0;
    state.stage = 0;
    state.obstacles.length = 0;
    state.coins.length = 0;
    state.feathers.length = 0;
    state.particles.length = 0;
    state.over = null;
    state.message = '';
    state.messageTimer = 0;
    state.flash = 0;
    state.spawnTimer = 0.8;
    state.coinTimer = 0.5;
    state.nextFeatherAt = SPAWN.featherEveryMetres;
    state.nextHayAt = SPAWN.haystackEveryMetres;
    state.legKick = 0;
  }

  function burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL_SIZE) return;
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(power * 0.4, power);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        color,
        size: random.range(3, 8),
      });
    }
  }

  function say(text, seconds) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function spawnObstacle() {
    const kind = random.pick(stageKinds(state.stage));
    const spec = OBSTACLE_KINDS[kind];
    const obstacle = {
      kind,
      x: FIELD.width + 60,
      w: spec.w,
      h: spec.h,
      y: FIELD.groundY - spec.h,
      vy: 0,
      passed: false,
      landed: false,
    };
    if (spec.hang) obstacle.y = FIELD.groundY - spec.hang;
    if (spec.falls) {
      // A knife drops from the sky just ahead of the turkey, telegraphed by
      // its shadow on the ground: dodge by keeping moving, not by stopping.
      obstacle.x = TURKEY.x + random.range(260, 480);
      obstacle.y = -spec.h;
      obstacle.vy = 0;
    }
    state.obstacles.push(obstacle);
  }

  function spawnCoinArc() {
    const baseX = FIELD.width + 80;
    const low = random.next() < 0.5;
    for (let i = 0; i < 5; i += 1) {
      const arc = Math.sin((i / 4) * Math.PI) * 90;
      state.coins.push({
        x: baseX + i * 44,
        y: low ? FIELD.groundY - 60 - arc : FIELD.groundY - 190 - arc,
        taken: false,
        bob: random.range(0, Math.PI * 2),
      });
    }
  }

  function spawnFeather() {
    state.feathers.push({ x: FIELD.width + 60, y: FIELD.groundY - 220, taken: false, bob: 0 });
  }

  function spawnHaystack() {
    state.obstacles.push({
      kind: 'haystack', x: FIELD.width + 60, w: 104, h: 92,
      y: FIELD.groundY - 92, vy: 0, passed: false, landed: false,
    });
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY.x, y: FIELD.groundY - height, w: TURKEY.width, h: height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /** The title screen's ghost turkey: it plays itself, jumping what it can. */
  function autopilot() {
    const input = { jump: false, slide: false, faster: false, slower: false };
    for (const o of state.obstacles) {
      const near = o.x - (TURKEY.x + TURKEY.width);
      if (o.kind === 'knife' && !o.landed && near > 0 && near < 420) {
        // A knife is falling ahead: ease off so it lands in front of the
        // turkey instead of on it, then jump it once it has landed.
        input.slower = true;
      }
      if (near > 0 && near < 300 && (o.kind === 'fence' || o.kind === 'bale' || o.kind === 'oven' || o.kind === 'haystack' || (o.kind === 'knife' && o.landed))) {
        input.jump = true;
      }
      if (o.kind === 'beam' && near > 0 && near < 260) input.slide = true;
    }
    return input;
  }

  function step(dt, input, attract) {
    if (state.over) return EVENT_NONE;
    if (attract) input = autopilot();
    const t = state.turkey;
    state.time += dt;

    // Speed grows with distance; the player can lean on the keys a little.
    let speed = Math.min(RUN.baseSpeed + state.distance * RUN.speedPerMetre, RUN.maxSpeed);
    if (input.faster) speed += 50;
    if (input.slower) speed = Math.max(240, speed - 80);
    state.speed = speed;

    // Jump, with one double jump in the air; sliding only on the ground.
    if (input.jump && t.jumps < 2) {
      t.vy = -TURKEY.jumpVelocity;
      t.jumps += 1;
      t.onGround = false;
      t.sliding = false;
    }
    if (input.slide && t.onGround) t.sliding = true;
    else if (!input.slide) t.sliding = false;

    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY - TURKEY.height) {
      t.y = FIELD.groundY - TURKEY.height;
      t.vy = 0;
      t.onGround = true;
      t.jumps = 0;
    }
    t.invuln = Math.max(0, t.invuln - dt);
    t.shield = Math.max(0, t.shield - dt);
    t.hidden = Math.max(0, t.hidden - dt);
    state.flash = Math.max(0, state.flash - dt * 2);
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    state.legKick += dt * speed * 0.045;

    // The run advances; the farmer never stops closing in.
    const metres = (speed * dt) / RUN.pxPerMetre;
    state.distance += metres;
    state.score += metres * SCORE.perMetre;
    state.farmerGap -= FARMER.creepPerSecond * dt;
    state.stage = stageIndexFor(state.distance);

    if (state.distance >= state.nextFeatherAt) {
      spawnFeather();
      state.nextFeatherAt += SPAWN.featherEveryMetres;
    }
    if (state.distance >= state.nextHayAt) {
      spawnHaystack();
      state.nextHayAt += SPAWN.haystackEveryMetres;
    }

    // Spawns: obstacles, then corn arcs between them.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const scale = Math.pow(SPAWN.intervalScale, state.distance / 200);
      state.spawnTimer = Math.max(SPAWN.minInterval, SPAWN.interval * scale) * random.range(0.85, 1.2);
    }
    state.coinTimer -= dt;
    if (state.coinTimer <= 0) {
      spawnCoinArc();
      state.coinTimer = SPAWN.cornInterval * random.range(0.9, 1.6);
    }

    const box = turkeyBox();
    let events = EVENT_NONE;
    let inPuddle = false;

    // Obstacles scroll left; knives fall; a passed obstacle is done.
    for (const o of state.obstacles) {
      if (o.kind === 'knife' && !o.landed) {
        o.vy += 2600 * dt;
        o.y += o.vy * dt;
        if (o.y >= FIELD.groundY - o.h) {
          o.y = FIELD.groundY - o.h;
          o.landed = true;
          burst(o.x + o.w / 2, FIELD.groundY, '#d7dce3', 8, 160);
        }
      } else {
        o.x -= speed * dt;
      }
      if (o.x + o.w < -80) o.passed = true;
      if (o.kind === 'puddle' && overlaps(box, o)) inPuddle = true;
      if (t.hidden > 0 || t.invuln > 0 || t.shield > 0) continue;
      if (o.kind === 'puddle' || o.passed) continue;
      if (!overlaps(box, { x: o.x, y: o.y, w: o.w, h: o.h })) continue;
      if (o.kind === 'haystack' && t.sliding) {
        // Diving into the haystack hides the turkey: the farmer loses it.
        t.hidden = 2.5;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.hideGain);
        state.score += SCORE.hide;
        say('HIDDEN IN THE HAY!', 1.6);
        burst(TURKEY.x + 30, FIELD.groundY - 40, '#e0b64f', 16, 220);
        o.passed = true;
        events |= EVENT_HIDE;
        continue;
      }
      // A real hit: a life, a chunk of the lead, and a red flash.
      state.lives -= 1;
      t.invuln = TURKEY.invulnerable;
      state.farmerGap -= OBSTACLE_KINDS[o.kind].cost;
      state.flash = 1;
      burst(TURKEY.x + 30, box.y + 20, '#ff5a4e', 18, 260);
      say(o.kind === 'knife' ? 'KNIFE! OUCH!' : 'OUCH! THE FARMER GAINS!', 1.4);
      events |= o.kind === 'knife' ? EVENT_KNIFE : EVENT_HIT;
      o.passed = true;
      if (state.lives <= 0) {
        state.over = 'caught';
        return events | EVENT_CAUGHT;
      }
    }
    if (inPuddle) state.speed *= 0.55;

    // Corn: score and a little more lead, every cob.
    for (const c of state.coins) {
      c.x -= speed * dt;
      c.bob += dt * 5;
      if (c.taken || c.x < -40) continue;
      if (overlaps(box, { x: c.x - 14, y: c.y - 14, w: 28, h: 28 })) {
        c.taken = true;
        state.score += SCORE.corn;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornGain);
        burst(c.x, c.y, '#f2c94c', 6, 140);
        events |= EVENT_COIN;
      }
    }

    // Golden feathers: a shield and a burst of speed and lead.
    for (const f of state.feathers) {
      f.x -= speed * dt;
      f.bob += dt * 4;
      if (f.taken || f.x < -40) continue;
      if (overlaps(box, { x: f.x - 18, y: f.y - 18, w: 36, h: 36 })) {
        f.taken = true;
        t.shield = 5;
        state.score += SCORE.feather;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.featherGain);
        say('GOLDEN FEATHER! SHIELD UP!', 1.8);
        burst(f.x, f.y, '#ffd94d', 18, 240);
        events |= EVENT_POWER;
      }
    }

    // The farmer catches the turkey the moment the lead is gone.
    if (state.farmerGap <= 0) {
      state.farmerGap = 0;
      state.over = 'caught';
      return events | EVENT_CAUGHT;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      state.score += SCORE.escapeBonus;
      say('ESCAPED!', 3);
      return events | EVENT_ESCAPED;
    }

    // Sweep the spent things out of the pools.
    state.obstacles = state.obstacles.filter((o) => !o.passed);
    state.coins = state.coins.filter((c) => !c.taken && c.x > -40);
    state.feathers = state.feathers.filter((f) => !f.taken && f.x > -40);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    return events;
  }

  reset();
  return { state, reset, step };
}
