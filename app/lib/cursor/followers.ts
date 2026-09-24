/* ------------------------------------------------------------------ */
/*  Follower effects: things that chase the pointer with easing         */
/*  (ghost chain, lagging ring, spotlight, text chain, pet)             */
/* ------------------------------------------------------------------ */

import { drawEmoji, getEmojiSprite, splitGraphemes } from "~/lib/emojiCursor";
import {
  TAU,
  WHITE,
  approach,
  clamp,
  mix,
  rgba,
  type Effect,
  type EffectEnv,
} from "./shared";

/** Settling threshold (px) under which a follower counts as at rest. */
const EPS = 0.08;

/**
 * Fades a follower in while the pointer is present and out after it leaves.
 * Returns whether the fade is still animating.
 */
function createPresence(rate = 10) {
  let alpha = 0;
  let present = false;
  return {
    get alpha() {
      return alpha;
    },
    get present() {
      return present;
    },
    set present(v: boolean) {
      present = v;
    },
    step(dt: number): boolean {
      const target = present ? 1 : 0;
      alpha = approach(alpha, target, rate, dt);
      if (Math.abs(alpha - target) < 0.01) alpha = target;
      return alpha !== target;
    },
  };
}

/* ------------------------------- ghost ----------------------------- */

const GHOST_LINKS = 12;

/** A chain of dots, each easing towards the one ahead of it. */
export function createGhostTrail(env: EffectEnv): Effect {
  const xs = new Float64Array(GHOST_LINKS);
  const ys = new Float64Array(GHOST_LINKS);
  const presence = createPresence(8);
  const fill = rgba(env.color);
  let tx = 0;
  let ty = 0;

  return {
    move(p) {
      if (!presence.present && presence.alpha === 0) {
        xs.fill(p.x);
        ys.fill(p.y);
      }
      presence.present = true;
      tx = p.x;
      ty = p.y;
    },
    leave() {
      presence.present = false;
    },
    frame(ctx, { dt }) {
      let moving = false;
      for (let i = 0; i < GHOST_LINKS; i++) {
        const gx = i === 0 ? tx : xs[i - 1];
        const gy = i === 0 ? ty : ys[i - 1];
        const rate = i === 0 ? 34 : 24;
        const nx = approach(xs[i], gx, rate, dt);
        const ny = approach(ys[i], gy, rate, dt);
        if (Math.abs(nx - gx) > EPS || Math.abs(ny - gy) > EPS) moving = true;
        xs[i] = nx;
        ys[i] = ny;
      }
      const fading = presence.step(dt);
      if (presence.alpha > 0) {
        ctx.fillStyle = fill;
        // Tail first so the head sits on top.
        for (let i = GHOST_LINKS - 1; i >= 0; i--) {
          const k = i / (GHOST_LINKS - 1);
          ctx.globalAlpha = presence.alpha * (0.85 - 0.72 * k);
          ctx.beginPath();
          ctx.arc(xs[i], ys[i], 7 - 5 * k, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      return (moving && presence.alpha > 0) || fading;
    },
  };
}

/* ------------------------------- ring ------------------------------ */

export interface RingOptions {
  radius: number;
  hoverRadius: number;
  pressRadius: number;
  /** Position easing rate (1/s); higher = snappier. */
  rate: number;
  lineWidth: number;
  opacity: number;
  /** Draw a small dot exactly at the pointer. */
  centerDot: boolean;
}

/** A ring that lags behind the pointer, growing over links and shrinking on press. */
export function createRingFollower(env: EffectEnv, o: RingOptions): Effect {
  const presence = createPresence(12);
  const snap = env.reducedMotion;
  let x = 0;
  let y = 0;
  let px = 0;
  let py = 0;
  let r = o.radius;
  let interactive = false;
  let pressed = false;

  return {
    move(p) {
      if (!p.hover) return;
      if (!presence.present && presence.alpha === 0) {
        x = p.x;
        y = p.y;
      }
      presence.present = true;
      px = p.x;
      py = p.y;
      interactive = p.interactive;
    },
    down(p) {
      if (p.hover) pressed = true;
    },
    up() {
      pressed = false;
    },
    leave() {
      presence.present = false;
      pressed = false;
    },
    frame(ctx, { dt }) {
      const rate = snap ? Infinity : o.rate;
      const targetR = pressed ? o.pressRadius : interactive ? o.hoverRadius : o.radius;
      x = approach(x, px, rate, dt);
      y = approach(y, py, rate, dt);
      r = approach(r, targetR, snap ? Infinity : 16, dt);
      const moving =
        Math.abs(x - px) > EPS || Math.abs(y - py) > EPS || Math.abs(r - targetR) > 0.02;
      const fading = presence.step(dt);
      const a = presence.alpha;
      if (a > 0) {
        // Faint fill fades in as the ring grows over interactive elements.
        const hover = clamp((r - o.radius) / (o.hoverRadius - o.radius || 1), 0, 1);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0, r), 0, TAU);
        if (hover > 0) {
          ctx.fillStyle = rgba(env.color, 0.12 * hover * a);
          ctx.fill();
        }
        ctx.lineWidth = o.lineWidth;
        ctx.strokeStyle = rgba(env.color, o.opacity * a);
        ctx.stroke();
        if (o.centerDot) drawDot(ctx, px, py, 2.5, env, a);
      }
      return (moving && a > 0) || fading;
    },
  };
}

/** Solid dot with a hairline white edge so it reads on any background. */
export function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  env: EffectEnv,
  alpha: number
): void {
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = rgba(env.color);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export const createRingTrail = (env: EffectEnv): Effect =>
  createRingFollower(env, {
    radius: 18,
    hoverRadius: 26,
    pressRadius: 12,
    rate: 9,
    lineWidth: 1.5,
    opacity: 0.8,
    centerDot: false,
  });

/* ----------------------------- spotlight --------------------------- */

/** Dims everything except a soft pool of light around the pointer. */
export function createSpotlight(): Effect {
  const presence = createPresence(7);
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;

  return {
    move(p) {
      if (!presence.present && presence.alpha === 0) {
        x = p.x;
        y = p.y;
      }
      presence.present = true;
      tx = p.x;
      ty = p.y;
    },
    leave() {
      presence.present = false;
    },
    frame(ctx, { dt, width, height }) {
      x = approach(x, tx, 22, dt);
      y = approach(y, ty, 22, dt);
      const moving = Math.abs(x - tx) > EPS || Math.abs(y - ty) > EPS;
      const fading = presence.step(dt);
      const a = presence.alpha;
      if (a <= 0) return fading;

      ctx.fillStyle = `rgba(0,0,0,${0.55 * a})`;
      ctx.fillRect(0, 0, width, height);
      // Punch a feathered hole; scales down in small preview tiles.
      const radius = clamp(Math.min(width, height) * 0.38, 64, 150);
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.5, "rgba(0,0,0,0.92)");
      g.addColorStop(0.8, "rgba(0,0,0,0.4)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      return moving || fading;
    },
  };
}

/* ------------------------------- text ------------------------------ */

const TEXT_GAP = 14;
const TEXT_OFFSET_Y = 22;

/**
 * The configured text trails behind the pointer: each character eases towards
 * its neighbour nearer the pointer, so the word ripples in motion and settles
 * into a readable line. The anchor end flips with the direction of travel so
 * the text always hangs *behind* the pointer and still reads left-to-right.
 */
export function createTextTrail(env: EffectEnv): Effect {
  const chars = splitGraphemes(env.config.text?.trim() || "hello ✦", true).slice(0, 40);
  const n = chars.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const advances = new Float64Array(n);
  const presence = createPresence(9);
  const font = `600 15px ${env.fontFamily}`;
  const fill = rgba(env.color);
  const halo = rgba(mix(env.color, WHITE, 0.85), 0.9);
  const snap = env.reducedMotion;
  let measured = false;
  let needsLayout = true;
  let side = -1; // -1: text sits right of the pointer; 1: left of it
  let px = 0;
  let py = 0;

  /** Where character `i` wants to be, given its neighbour towards the anchor. */
  const targetX = (i: number): number => {
    if (side < 0) {
      return i === 0 ? px + TEXT_GAP + advances[0] / 2 : xs[i - 1] + (advances[i - 1] + advances[i]) / 2;
    }
    return i === n - 1
      ? px - TEXT_GAP - advances[n - 1] / 2
      : xs[i + 1] - (advances[i + 1] + advances[i]) / 2;
  };
  const targetY = (i: number): number => {
    const anchor = side < 0 ? i === 0 : i === n - 1;
    return anchor ? py + TEXT_OFFSET_Y : ys[side < 0 ? i - 1 : i + 1];
  };

  return {
    move(p) {
      const dx = p.x - p.prevX;
      if (Math.abs(dx) > 2) side = dx > 0 ? 1 : -1;
      if (!presence.present && presence.alpha === 0) needsLayout = true;
      presence.present = true;
      px = p.x;
      py = p.y;
    },
    leave() {
      presence.present = false;
    },
    frame(ctx, { dt }) {
      if (!n) return false;
      ctx.font = font;
      if (!measured) {
        for (let i = 0; i < n; i++) advances[i] = ctx.measureText(chars[i]).width;
        measured = true;
      }

      let moving = false;
      for (let k = 0; k < n; k++) {
        const i = side < 0 ? k : n - 1 - k; // walk outwards from the anchor
        const gx = targetX(i);
        const gy = targetY(i);
        const rate = needsLayout || snap ? Infinity : k === 0 ? 24 : 19;
        xs[i] = approach(xs[i], gx, rate, dt);
        ys[i] = approach(ys[i], gy, rate, dt);
        if (Math.abs(xs[i] - gx) > EPS || Math.abs(ys[i] - gy) > EPS) moving = true;
      }
      needsLayout = false;

      const fading = presence.step(dt);
      const a = presence.alpha;
      if (a > 0) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.globalAlpha = a;
        // A pale same-hue halo keeps the text legible on busy backgrounds.
        ctx.lineJoin = "round";
        ctx.lineWidth = 3;
        ctx.strokeStyle = halo;
        for (let i = 0; i < n; i++) ctx.strokeText(chars[i], xs[i], ys[i]);
        ctx.fillStyle = fill;
        for (let i = 0; i < n; i++) ctx.fillText(chars[i], xs[i], ys[i]);
        ctx.globalAlpha = 1;
      }
      return (moving && a > 0) || fading;
    },
  };
}

/* -------------------------------- pet ------------------------------ */

const PET_SIZE = 30;
const PET_STIFFNESS = 36;
const PET_DAMPING = 2 * Math.sqrt(PET_STIFFNESS) * 0.72; // slightly bouncy
/** Seconds of idle bobbing before the pet "naps" and the loop fully stops. */
const PET_NAP_AFTER = 12;
/** Idle bob frame interval (ms): a slow loop instead of 60fps. */
const PET_IDLE_MS = 45;

/** A little companion that lazily follows the pointer on a spring. */
export function createPet(env: EffectEnv): Effect {
  const sprite = getEmojiSprite(env.emojis[0]);
  let alive = false;
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let tx = 0;
  let ty = 0;
  let side = 1; // which way the pointer last travelled
  let facing = -1; // most animal emoji face left
  let walk = 0;
  let idleFor = 0;

  return {
    move(p) {
      const dx = p.x - p.prevX;
      if (Math.abs(dx) > 1.5) side = Math.sign(dx);
      // Trail ~26px behind the pointer and slightly below it.
      tx = p.x - side * 26;
      ty = p.y + 16;
      if (!alive) {
        x = tx;
        y = ty;
        alive = true;
      }
      idleFor = 0;
    },
    frame(ctx, { dt, time }) {
      if (!alive || !sprite) return false;
      vx += (PET_STIFFNESS * (tx - x) - PET_DAMPING * vx) * dt;
      vy += (PET_STIFFNESS * (ty - y) - PET_DAMPING * vy) * dt;
      const speed = Math.hypot(vx, vy);
      if (speed > 1600) {
        vx *= 1600 / speed;
        vy *= 1600 / speed;
      }
      x += vx * dt;
      y += vy * dt;
      if (Math.abs(vx) > 30) facing = vx > 0 ? 1 : -1;

      const settled = speed < 4 && Math.hypot(tx - x, ty - y) < 0.8;
      idleFor = settled ? idleFor + dt : 0;

      // Hop while walking, gentle breathing bob at rest.
      walk += Math.min(speed, 900) * dt * 0.045;
      const hop = settled ? 0 : -Math.abs(Math.sin(walk)) * Math.min(1, speed / 200) * 5;
      const bob = settled ? Math.sin(time * 2.4) * 1.8 : 0;
      const tilt = clamp(vx / 1100, -0.28, 0.28);

      drawEmoji(ctx, sprite, x, y + hop + bob, PET_SIZE, tilt, facing > 0);

      if (!settled) return true;
      return idleFor < PET_NAP_AFTER ? PET_IDLE_MS : false;
    },
  };
}
