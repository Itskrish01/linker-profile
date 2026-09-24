/* ------------------------------------------------------------------ */
/*  Bubbles: tinted soap bubbles that wobble upwards and pop            */
/* ------------------------------------------------------------------ */

import {
  TAU,
  WHITE,
  createEmitter,
  mix,
  pushCapped,
  rand,
  rgba,
  stepParticles,
  type Effect,
  type EffectEnv,
} from "./cursor/shared";

const POP_TIME = 0.16;

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  phase: number;
  freq: number;
}

export function createBubbleTrail(env: EffectEnv): Effect {
  const bubbles: Bubble[] = [];
  const emit = createEmitter(24 / env.intensity);
  const edge = rgba(env.color, 0.75);
  const fill = rgba(mix(env.color, WHITE, 0.35), 0.14);

  return {
    move(p) {
      emit(p, (x, y) => {
        pushCapped(
          bubbles,
          {
            x,
            y,
            vx: (p.x - p.prevX) * 0.8 + rand(-12, 12),
            vy: rand(-45, -20),
            r: rand(4, 11),
            age: 0,
            life: rand(1.3, 2.3),
            phase: rand(0, TAU),
            freq: rand(3, 5.5),
          },
          env.maxParticles
        );
      });
    },

    frame(ctx, { dt }) {
      ctx.lineWidth = 1.25;
      stepParticles(bubbles, (b) => {
        b.age += dt;
        if (b.age >= b.life) return false;
        b.vy -= 18 * dt; // gentle upward acceleration
        b.vx *= Math.exp(-2.5 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        const x = b.x + Math.sin(b.age * b.freq + b.phase) * 4;
        const popAt = b.life - POP_TIME;
        const grow = Math.min(1, b.age / 0.18);

        if (b.age < popAt) {
          // Subtle breathing makes the membrane feel elastic.
          const r = b.r * grow * (1 + 0.05 * Math.sin(b.age * 7 + b.phase));
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(x, b.y, r, 0, TAU);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = edge;
          ctx.stroke();
          // Specular highlight.
          ctx.beginPath();
          ctx.arc(x, b.y, r * 0.62, Math.PI * 1.1, Math.PI * 1.45);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.stroke();
        } else {
          // Pop: a quick ring of droplets flying outwards.
          const t = (b.age - popAt) / POP_TIME;
          const r = b.r * (1 + t * 0.8);
          ctx.globalAlpha = 1 - t;
          ctx.strokeStyle = edge;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + b.phase;
            const cx = Math.cos(a);
            const cy = Math.sin(a);
            ctx.moveTo(x + cx * r, b.y + cy * r);
            ctx.lineTo(x + cx * (r + 3), b.y + cy * (r + 3));
          }
          ctx.stroke();
        }
        return true;
      });
      ctx.globalAlpha = 1;
      return bubbles.length > 0;
    },
  };
}
