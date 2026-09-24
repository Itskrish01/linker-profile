/* ------------------------------------------------------------------ */
/*  Fire trail: additive embers that rise, cool and shrink              */
/* ------------------------------------------------------------------ */

import {
  clamp,
  createEmitter,
  makeGlowSprite,
  parseColor,
  pushCapped,
  rand,
  stepParticles,
  type Effect,
  type EffectEnv,
} from "./cursor/shared";

/** Hot → cool colour ramp (white-hot core to smouldering red). */
const RAMP = ["#ffe9a8", "#ffd56b", "#ffc043", "#ff9a26", "#ff6a1c", "#ea3f18", "#b8240f", "#6e1509"];

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  seed: number;
}

export function createFireTrail(env: EffectEnv): Effect {
  const sprites = RAMP.map((hex) => makeGlowSprite(parseColor(hex), 64, 0.2));
  const embers: Ember[] = [];
  const emit = createEmitter(8 / env.intensity, 16);

  return {
    move(p) {
      const push = clamp((p.x - p.prevX) * 3, -80, 80);
      emit(p, (x, y) => {
        for (let i = 0; i < 2; i++) {
          pushCapped(
            embers,
            {
              x: x + rand(-4, 4),
              y: y + rand(-3, 3),
              vx: rand(-22, 22) - push * 0.4,
              vy: rand(-110, -45),
              size: rand(6, 11),
              age: 0,
              life: rand(0.45, 0.85),
              seed: rand(0, 100),
            },
            env.maxParticles
          );
        }
      });
    },

    frame(ctx, { dt }) {
      ctx.globalCompositeOperation = "lighter";
      const last = RAMP.length - 1;
      stepParticles(embers, (e) => {
        e.age += dt;
        if (e.age >= e.life) return false;
        const t = e.age / e.life;
        // Buoyancy + a little turbulence so flames lick sideways.
        e.vy -= 90 * dt;
        e.vx += Math.sin(e.age * 11 + e.seed) * 120 * dt;
        e.vx *= Math.exp(-2 * dt);
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        const sprite = sprites[Math.min(last, Math.floor(t * (last + 0.999)))];
        if (!sprite) return true;
        const flicker = 0.85 + 0.15 * Math.sin(e.age * 38 + e.seed);
        const r = e.size * Math.pow(1 - t, 0.7) * flicker;
        ctx.globalAlpha = Math.min(1, e.age / 0.04) * 0.8 * (1 - t * 0.65);
        ctx.drawImage(sprite, e.x - r, e.y - r, r * 2, r * 2);
        return true;
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      return embers.length > 0;
    },
  };
}
