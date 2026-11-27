// Gobble Dash — everything the eye sees: the autumn farm and kitchen, the
// turkey and the farmer chasing it, the obstacles, and the HUD and menus.
// The renderer only paints the world's state; it never changes a rule.
import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0 };

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view = { scale, ox: (canvas.width - FIELD.width * scale) / 2, oy: (canvas.height - FIELD.height * scale) / 2 };
  }

  function text(str, x, y, size, color, align, weight, shadow) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillText(str, x + 3, y + 3);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawSky(stage, time) {
    const s = STAGES[stage];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, s.skyTop);
    grad.addColorStop(1, s.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 120, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 120, 78, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 248, 235, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * 12) % 1500) - 120;
      const cy = 70 + i * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 50, cy + 6, 52, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills, two parallax layers.
    ctx.fillStyle = stage === 2 ? '#3a2438' : '#5d7a3a';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, FIELD.groundY - 90 - Math.sin(x * 0.008 + time * 0.05) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Kitchen stage: the farmhouse wall and a window instead of open hills.
    if (stage === 2) {
      ctx.fillStyle = '#241726';
      ctx.fillRect(0, 300, FIELD.width, 300);
      ctx.fillStyle = '#ffd94d';
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(90 + i * 240, 360, 90, 110);
        ctx.fillStyle = '#241726';
        ctx.fillRect(130 + i * 240, 360, 8, 110);
        ctx.fillRect(90 + i * 240, 408, 90, 8);
        ctx.fillStyle = '#ffd94d';
      }
    }
  }

  function drawGround(stage, distance) {
    const s = STAGES[stage];
    ctx.fillStyle = s.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = s.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Scrub and pebbles scrolling past, for the sense of speed.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 173 - distance * 2.2) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.groundY + 34 + (i % 3) * 22, 12 + (i % 4) * 3, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fence posts marching past in the farmyard and barn stages.
    if (stage < 2) {
      ctx.fillStyle = PALETTE.fence;
      for (let x = -((distance * 2.2) % 140); x < FIELD.width; x += 140) {
        ctx.fillRect(x, FIELD.groundY - 64, 10, 64);
      }
      ctx.fillRect(0, FIELD.groundY - 58, FIELD.width, 8);
      ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 8);
    }
  }

  /** The turkey, drawn big and readable: fanned tail, wattle, running legs. */
  function drawTurkey(t, state, time) {
    const x = TURKEY.x + TURKEY.width / 2;
    const ground = FIELD.groundY;
    const y = t.y + TURKEY.height;
    const sliding = t.sliding;
    const hidden = t.hidden > 0;
    const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(x, y);
    if (sliding) ctx.scale(1.25, 0.62);
    // Shield glow.
    if (t.shield > 0) {
      ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -38, 62, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(0, -58, 15, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -34, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping with the run.
    const flap = Math.sin(state.legKick * 2) * 6;
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-8, -32 + flap * 0.4, 22, 14, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head and neck.
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.ellipse(24, -72, 14, 17, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(36, -76);
    ctx.lineTo(52, -70);
    ctx.lineTo(36, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(30, -58, 6, 10, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(28, -76, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Legs, scissoring with the run; tucked when sliding or airborne.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (t.onGround && !sliding) {
      const a = Math.sin(state.legKick) * 14;
      const b = Math.sin(state.legKick + Math.PI) * 14;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-6 + a, 0);
      ctx.moveTo(8, -8);
      ctx.lineTo(8 + b, 0);
      ctx.stroke();
    }
    ctx.restore();
    if (hidden) {
      // The haystack the turkey dove into, drawn over it.
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(x, ground - 40, 58, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b98f2e';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 18, ground - 78);
        ctx.lineTo(x + i * 24, ground - 8);
        ctx.stroke();
      }
      text('SHH…', x, ground - 96, 20, '#fff6e8', 'center', 800, '#2b1a12');
    }
    ctx.globalAlpha = 1;
  }

  /** Farmer Barnaby, closing in from the left; his x follows the lead. */
  function drawFarmer(state, time) {
    const gap = state.farmerGap;
    // 0m lead puts him on the turkey; 45m parks him off the left edge.
    const x = TURKEY.x - 150 - gap * 6.5;
    if (x < -160) return;
    const y = FIELD.groundY;
    const bob = Math.abs(Math.sin(time * 11)) * 6;
    ctx.save();
    ctx.translate(x, y - bob);
    // Legs.
    ctx.strokeStyle = '#2e2a26';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const a = Math.sin(time * 11) * 16;
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + a, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - a, 0);
    ctx.stroke();
    // Body and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -26, -108, 52, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#2e4a6b';
    ctx.fillRect(-22, -78, 44, 30);
    // Arm raised with a pitchfork.
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(20, -96);
    ctx.lineTo(52, -150);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(52 + i * 8, -150);
      ctx.lineTo(58 + i * 8, -172);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -92);
    ctx.lineTo(44, -138);
    ctx.stroke();
    // Head, moustache, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -128, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-14, -122, 28, 7);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -146, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -152, 22, 12, 0, Math.PI, 0);
    ctx.fill();
    // Angry eyes.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(-8, -132, 3, 0, Math.PI * 2);
    ctx.arc(8, -132, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (gap < 12 && !state.over) {
      text('HE IS RIGHT BEHIND YOU!', 640, 200, 30, PALETTE.danger, 'center', 900, '#2b1a12');
    }
  }

  function drawObstacles(state, time) {
    for (const o of state.obstacles) {
      if (o.kind === 'fence') {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(o.x, o.y, 8, o.h);
        ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
        ctx.fillRect(o.x, o.y + 12, o.w, 9);
        ctx.fillRect(o.x, o.y + 40, o.w, 9);
      } else if (o.kind === 'bale') {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b98f2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 10, 0, Math.PI * 2);
        ctx.stroke();
      } else if (o.kind === 'oven') {
        ctx.fillStyle = PALETTE.oven;
        roundRect(ctx, o.x, o.y, o.w, o.h, 8);
        ctx.fill();
        const flicker = 0.6 + Math.sin(time * 9 + o.x) * 0.25;
        ctx.fillStyle = `rgba(255, 122, 26, ${flicker})`;
        roundRect(ctx, o.x + 14, o.y + 34, o.w - 28, 52, 6);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.fillRect(o.x + 22, o.y + 46, o.w - 44, 8);
        ctx.fillStyle = '#e8e8e8';
        ctx.beginPath();
        ctx.arc(o.x + o.w - 16, o.y + 14, 5, 0, Math.PI * 2);
        ctx.fill();
        text('HOT!', o.x + o.w / 2, o.y - 16, 18, '#ffb37a', 'center', 800, '#2b1a12');
      } else if (o.kind === 'beam') {
        ctx.fillStyle = '#6e4520';
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(o.x, o.y, o.w, 6);
        text('DUCK!', o.x + o.w / 2, o.y - 16, 18, '#fff6e8', 'center', 800, '#2b1a12');
      } else if (o.kind === 'puddle') {
        ctx.fillStyle = 'rgba(90, 140, 200, 0.75)';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + 7, o.w / 2, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'knife') {
        // Shadow telegraphs where it will land.
        if (!o.landed) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.beginPath();
          ctx.ellipse(o.x + o.w / 2, FIELD.groundY + 4, 26, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          text('!', o.x + o.w / 2, FIELD.groundY - 60, 30, PALETTE.danger, 'center', 900, '#2b1a12');
        }
        ctx.save();
        ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(-6, -o.h / 2);
        ctx.lineTo(6, -o.h / 2);
        ctx.lineTo(0, o.h / 2 - 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(-8, o.h / 2 - 18, 16, 18);
        ctx.restore();
      } else if (o.kind === 'haystack') {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2 + 8, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b98f2e';
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(o.x + o.w / 2 + i * 20, o.y + 4);
          ctx.lineTo(o.x + o.w / 2 + i * 26, o.y + o.h);
          ctx.stroke();
        }
        text('SLIDE TO HIDE!', o.x + o.w / 2, o.y - 16, 17, '#fff6e8', 'center', 800, '#2b1a12');
      }
    }
  }

  function drawPickups(state, time) {
    for (const c of state.coins) {
      const bobY = Math.sin(c.bob) * 4;
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + bobY, 13, 9, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9932e';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(c.x + i * 5, c.y + bobY, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.moveTo(c.x - 12, c.y + bobY - 4);
      ctx.lineTo(c.x - 20, c.y + bobY - 12);
      ctx.lineTo(c.x - 8, c.y + bobY - 10);
      ctx.closePath();
      ctx.fill();
    }
    for (const f of state.feathers) {
      const bobY = Math.sin(f.bob) * 6;
      ctx.fillStyle = PALETTE.feather;
      ctx.save();
      ctx.translate(f.x, f.y + bobY);
      ctx.rotate(Math.sin(f.bob * 0.7) * 0.3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9932e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 18);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 14, 1248, 64, 12);
    ctx.fill();
    text(`SCORE  ${Math.floor(state.score)}`, 36, 46, 28, PALETTE.text, 'left', 800);
    text(`DISTANCE  ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 330, 46, 24, PALETTE.text, 'left', 700);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 760 + i * 40;
      const hy = 46;
      ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 14, hy - 6, hx - 6, hy - 16, hx, hy - 6);
      ctx.bezierCurveTo(hx + 6, hy - 16, hx + 14, hy - 6, hx, hy + 8);
      ctx.fill();
    }
    text(STAGES[state.stage].name, 920, 46, 24, PALETTE.muted, 'left', 800);
    // Farmer gap bar: how far behind Barnaby is.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    roundRect(ctx, 1040, 30, 200, 14, 7);
    ctx.fill();
    const gapFrac = Math.max(0, state.farmerGap / FARMER.maxGap);
    ctx.fillStyle = gapFrac > 0.5 ? '#7fae4c' : gapFrac > 0.25 ? '#f2a541' : PALETTE.danger;
    roundRect(ctx, 1040, 30, 200 * gapFrac, 14, 7);
    ctx.fill();
    text('FARMER', 1040, 62, 14, PALETTE.muted, 'left', 700);
    // Progress to the forest gate.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(16, 86, 1248, 6);
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(16, 86, 1248 * Math.min(1, state.distance / ESCAPE_DISTANCE), 6);
    if (state.messageTimer > 0) {
      text(state.message, 640, 140, 30, '#fff6e8', 'center', 900, '#2b1a12');
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('GOBBLE DASH', 640, 150, 92, '#ffd94d', 'center', 900, '#7a3b00');
    text('— THE GREAT TURKEY RUN —', 640, 216, 30, '#fff6e8', 'center', 700, '#2b1a12');
    text('Thanksgiving is coming. Farmer Barnaby has the oven on and the', 640, 300, 24, '#fff6e8', 'center', 600, '#2b1a12');
    text('carving knife out. Run 1,500 metres to the forest — or be dinner.', 640, 334, 24, '#fff6e8', 'center', 600, '#2b1a12');
    text('SPACE / ↑ / CLICK — jump (twice in the air)      ↓ — slide & hide in hay', 640, 420, 22, '#ffe9b0', 'center', 700, '#2b1a12');
    text('← → — pace      P — pause      M — sound', 640, 452, 22, '#ffe9b0', 'center', 700, '#2b1a12');
    text('Corn feeds your lead. Golden feathers shield you. Mind the oven and the knives!', 640, 500, 22, '#ffe9b0', 'center', 700, '#2b1a12');
    if (best > 0) text(`BEST SCORE  ${best}`, 640, 552, 24, '#ffd94d', 'center', 800, '#2b1a12');
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN', 640, 620, 30, '#ffffff', 'center', 900, '#2b1a12');
    ctx.globalAlpha = 1;
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (state.over === 'escaped') {
      text('ESCAPED!', 640, 180, 96, '#7fae4c', 'center', 900, '#1d3312');
      text('Gus bursts through the forest gate — free, feathered, and', 640, 268, 26, '#fff6e8', 'center', 700, '#2b1a12');
      text('very much NOT Thanksgiving dinner.', 640, 302, 26, '#fff6e8', 'center', 700, '#2b1a12');
    } else {
      text('CAUGHT!', 640, 180, 96, PALETTE.danger, 'center', 900, '#3d0d0d');
      text('Farmer Barnaby grabs Gus by the legs. The oven is already warm…', 640, 268, 26, '#fff6e8', 'center', 700, '#2b1a12');
      text('Thanksgiving dinner is served. Better luck next run!', 640, 302, 26, '#fff6e8', 'center', 700, '#2b1a12');
    }
    text(`SCORE  ${Math.floor(state.score)}      DISTANCE  ${Math.floor(state.distance)} m      BEST  ${Math.max(best, Math.floor(state.score))}`, 640, 380, 28, '#ffd94d', 'center', 800, '#2b1a12');
    const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 470, 28, '#ffffff', 'center', 900, '#2b1a12');
    ctx.globalAlpha = 1;
  }

  function draw(screen, state, best) {
    fit();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    ctx.fillStyle = '#2b1a12';
    ctx.fillRect(-view.ox / view.scale, -view.oy / view.scale, FIELD.width + (view.ox * 2) / view.scale, FIELD.height + (view.oy * 2) / view.scale);
    drawSky(state.stage, state.time);
    drawGround(state.stage, state.distance);
    drawObstacles(state, state.time);
    drawPickups(state, state.time);
    drawTurkey(state.turkey, state, state.time);
    drawFarmer(state, state.time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 40, ${state.flash * 0.25})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(43, 26, 18, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('PAUSED', 640, 320, 72, '#fff6e8', 'center', 900, '#2b1a12');
      text('P or SPACE to keep running', 640, 400, 26, '#ffe9b0', 'center', 700, '#2b1a12');
    }
  }

  return { draw };
}
