/* ------------------------------------------------------------------ */
/*  Click effects: ripple, confetti, comic burst, emoji burst           */
/* ------------------------------------------------------------------ */

import { drawEmoji, getEmojiSprite } from "~/lib/emojiCursor";
import {
  TAU,
  easeOutCubic,
  pick,
  pushCapped,
  rand,
  rgba,
  stepParticles,
  type Effect,
  type EffectEnv,
} from "./shared";

/* ------------------------------ ripple ----------------------------- */

interface Ripple {
  x: number;
  y: number;
  age: number;
  delay: number;
  life: number;
  maxR: number;
  disc: boolean;
}

export function createRippleClick(env: EffectEnv): Effect {
  const ripples: Ripple[] = [];
  return {
    down({ x, y }) {
      ripples.push(
        { x, y, age: 0, delay: 0, life: 0.6, maxR: 46, disc: true },
        { x, y, age: 0, delay: 0.1, life: 0.55, maxR: 30, disc: false }
      );
      if (ripples.length > 40) ripples.splice(0, ripples.length - 40);
    },
    frame(ctx, { dt }) {
      stepParticles(ripples, (r) => {
        r.age += dt;
        const t = (r.age - r.delay) / r.life;
        if (t >= 1) return false;
        if (t < 0) return true;
        const radius = 4 + (r.maxR - 4) * easeOutCubic(t);
        const fade = Math.pow(1 - t, 1.4);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, TAU);
        if (r.disc) {
          ctx.fillStyle = rgba(env.color, 0.16 * fade);
          ctx.fill();
        }
        ctx.lineWidth = 0.75 + 2 * (1 - t);
        ctx.strokeStyle = rgba(env.color, 0.9 * fade);
        ctx.stroke();
        return true;
      });
      return ripples.length > 0;
    },
  };
}

/* ----------------------------- confetti ---------------------------- */

const CONFETTI_COLORS = ["#ff5e7e", "#ffb800", "#3ddc97", "#4d9dff", "#b16cff", "#ff8a3d"];

interface Confetto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  spin: number;
  flip: number;
  flipRate: number;
  color: string;
  age: number;
  life: number;
}

export function createConfettiClick(env: EffectEnv): Effect {
  const pieces: Confetto[] = [];
  const palette = [...CONFETTI_COLORS, rgba(env.color)];
  const count = Math.round(28 + 12 * env.intensity);

  return {
    down({ x, y }) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + rand(-1.3, 1.3);
        const speed = rand(220, 580);
        pushCapped(
          pieces,
          {
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            w: rand(5, 9),
            h: rand(3, 4.5),
            rot: rand(0, TAU),
            spin: rand(-11, 11),
            flip: rand(0, TAU),
            flipRate: rand(6, 14),
            color: pick(palette),
            age: 0,
            life: rand(1.1, 1.8),
          },
          env.maxParticles
        );
      }
    },
    frame(ctx, { dt }) {
      stepParticles(pieces, (c) => {
        c.age += dt;
        if (c.age >= c.life) return false;
        // Air drag gives confetti its floaty terminal velocity.
        const drag = Math.exp(-2.4 * dt);
        c.vx *= drag;
        c.vy = c.vy * drag + 760 * dt;
        c.x += c.vx * dt + Math.sin(c.flip) * 12 * dt;
        c.y += c.vy * dt;
        c.rot += c.spin * dt;
        c.flip += c.flipRate * dt;
        const t = c.age / c.life;
        ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
        ctx.fillStyle = c.color;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.cos(c.flip)); // tumbling in 3D
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
        return true;
      });
      ctx.globalAlpha = 1;
      return pieces.length > 0;
    },
  };
}

/* ------------------------------- burst ----------------------------- */

interface Burst {
  x: number;
  y: number;
  age: number;
  rays: { angle: number; len: number }[];
}

const BURST_LIFE = 0.4;

/** Comic-book "pop": short strokes radiating from the click. */
export function createBurstClick(env: EffectEnv): Effect {
  const bursts: Burst[] = [];
  const stroke = rgba(env.color);
  return {
    down({ x, y }) {
      const n = Math.round(rand(9, 12));
      const offset = rand(0, TAU);
      bursts.push({
        x,
        y,
        age: 0,
        rays: Array.from({ length: n }, (_, i) => ({
          angle: offset + (i / n) * TAU + rand(-0.12, 0.12),
          len: i % 2 ? rand(14, 18) : rand(22, 28),
        })),
      });
      if (bursts.length > 20) bursts.shift();
    },
    frame(ctx, { dt }) {
      ctx.lineCap = "round";
      ctx.strokeStyle = stroke;
      stepParticles(bursts, (b) => {
        b.age += dt;
        const t = b.age / BURST_LIFE;
        if (t >= 1) return false;
        // Head shoots out; tail chases it so strokes shrink to nothing.
        const head = easeOutCubic(Math.min(1, t * 1.4));
        const tail = easeOutCubic(Math.max(0, (t - 0.2) / 0.8));
        ctx.lineWidth = 2.6 * (1 - t * 0.5);
        ctx.beginPath();
        for (const r of b.rays) {
          const inner = 9 + r.len * tail;
          const outer = 9 + r.len * head;
          if (outer - inner < 0.2) continue;
          const cx = Math.cos(r.angle);
          const cy = Math.sin(r.angle);
          ctx.moveTo(b.x + cx * inner, b.y + cy * inner);
          ctx.lineTo(b.x + cx * outer, b.y + cy * outer);
        }
        ctx.stroke();
        return true;
      });
      return bursts.length > 0;
    },
  };
}

/* ---------------------------- emoji burst -------------------------- */

interface EmojiBit {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  spin: number;
  age: number;
  life: number;
}

export function createEmojiClick(env: EffectEnv): Effect {
  const bits: EmojiBit[] = [];
  const count = 6 + 2 * Math.round(env.intensity);
  return {
    down({ x, y }) {
      for (let i = 0; i < count; i++) {
        const sprite = getEmojiSprite(pick(env.emojis));
        if (!sprite) continue;
        const angle = (i / count) * TAU + rand(-0.3, 0.3);
        const speed = rand(140, 300);
        pushCapped(
          bits,
          {
            sprite,
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 140,
            size: rand(16, 26),
            rot: rand(-0.4, 0.4),
            spin: rand(-5, 5),
            age: 0,
            life: rand(0.9, 1.3),
          },
          env.maxParticles
        );
      }
    },
    frame(ctx, { dt }) {
      stepParticles(bits, (b) => {
        b.age += dt;
        if (b.age >= b.life) return false;
        b.vx *= Math.exp(-1.8 * dt);
        b.vy += 720 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.spin * dt;
        const t = b.age / b.life;
        const pop = Math.min(1, b.age / 0.1);
        ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
        drawEmoji(ctx, b.sprite, b.x, b.y, b.size * pop, b.rot);
        return true;
      });
      ctx.globalAlpha = 1;
      return bits.length > 0;
    },
  };
}
