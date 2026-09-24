/* ------------------------------------------------------------------ */
/*  Particle trails: sparkle (fairy dust), snow and glyph rain          */
/* ------------------------------------------------------------------ */

import {
  TAU,
  WHITE,
  createEmitter,
  makeGlowSprite,
  mix,
  pick,
  pushCapped,
  rand,
  rgba,
  stepParticles,
  type Effect,
  type EffectEnv,
} from "./shared";

/* ----------------------------- sparkle ----------------------------- */

interface Sparkle {
  star: boolean;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  spin: number;
  age: number;
  life: number;
  phase: number;
  rate: number;
}

/** A four-point "✦" with softly pinched sides. */
function traceSparkle(ctx: CanvasRenderingContext2D, r: number): void {
  const q = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(q, -q, r, 0);
  ctx.quadraticCurveTo(q, q, 0, r);
  ctx.quadraticCurveTo(-q, q, -r, 0);
  ctx.quadraticCurveTo(-q, -q, 0, -r);
  ctx.closePath();
}

export function createSparkleTrail(env: EffectEnv): Effect {
  const particles: Sparkle[] = [];
  const emit = createEmitter(11 / env.intensity);
  const palette = [
    rgba(env.color),
    rgba(env.color),
    rgba(mix(env.color, WHITE, 0.45)),
    rgba(mix(env.color, WHITE, 0.75)),
  ];

  const spawn = (x: number, y: number, star: boolean) =>
    pushCapped(
      particles,
      {
        star,
        color: pick(palette),
        x: x + rand(-6, 6),
        y: y + rand(-6, 6),
        vx: rand(-18, 18),
        vy: rand(8, 34),
        r: star ? rand(3.5, 7.5) : rand(0.9, 1.8),
        rot: rand(-0.4, 0.4),
        spin: rand(-1.2, 1.2),
        age: 0,
        life: star ? rand(0.8, 1.4) : rand(0.6, 1.1),
        phase: rand(0, TAU),
        rate: rand(10, 18),
      },
      env.maxParticles
    );

  return {
    move(p) {
      emit(p, (x, y) => {
        spawn(x, y, true);
        if (Math.random() < 0.7) spawn(x, y, false);
      });
    },

    frame(ctx, { dt }) {
      stepParticles(particles, (s) => {
        s.age += dt;
        if (s.age >= s.life) return false;
        s.vy += 14 * dt;
        s.vx *= Math.exp(-1.5 * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.spin * dt;

        const t = s.age / s.life;
        const envelope = Math.min(1, s.age / 0.1) * (1 - t * t);
        const twinkle = 0.6 + 0.4 * Math.sin(s.age * s.rate + s.phase);
        ctx.globalAlpha = Math.max(0, envelope * (0.55 + 0.45 * twinkle));
        ctx.fillStyle = s.color;
        if (s.star) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          traceSparkle(ctx, s.r * (0.7 + 0.3 * twinkle) * Math.min(1, envelope * 1.5));
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, TAU);
          ctx.fill();
        }
        return true;
      });
      ctx.globalAlpha = 1;
      return particles.length > 0;
    },
  };
}

/* ------------------------------- snow ------------------------------ */

interface Flake {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vy: number;
  r: number;
  sway: number;
  freq: number;
  phase: number;
  age: number;
  life: number;
}

export function createSnowTrail(env: EffectEnv): Effect {
  const sprites = [
    makeGlowSprite(WHITE, 32, 0.45),
    makeGlowSprite(mix(env.color, WHITE, 0.82), 32, 0.45),
    makeGlowSprite(mix(env.color, WHITE, 0.5), 32, 0.45),
  ].filter((s): s is HTMLCanvasElement => s !== null);
  const flakes: Flake[] = [];
  const emit = createEmitter(15 / env.intensity);

  return {
    move(p) {
      if (!sprites.length) return;
      emit(p, (x, y) => {
        pushCapped(
          flakes,
          {
            sprite: pick(sprites),
            x: x + rand(-8, 8),
            y: y + rand(-4, 4),
            vy: rand(22, 55),
            r: rand(1.8, 4.2),
            sway: rand(5, 14),
            freq: rand(1.2, 2.6),
            phase: rand(0, TAU),
            age: 0,
            life: rand(2, 3.4),
          },
          env.maxParticles
        );
      });
    },

    frame(ctx, { dt }) {
      stepParticles(flakes, (f) => {
        f.age += dt;
        if (f.age >= f.life) return false;
        f.y += f.vy * dt;
        const x = f.x + Math.sin(f.age * f.freq + f.phase) * f.sway;
        const t = f.age / f.life;
        ctx.globalAlpha = Math.min(1, f.age / 0.25) * (t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35);
        const d = f.r * 2.6; // sprite has a soft falloff; oversize it
        ctx.drawImage(f.sprite, x - d / 2, f.y - d / 2, d, d);
        return true;
      });
      ctx.globalAlpha = 1;
      return flakes.length > 0;
    },
  };
}

/* ------------------------------ glyphs ----------------------------- */

const GLYPHS = Array.from("ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:+<>");
const CELL = 15;

interface Drop {
  x: number;
  y: number;
  vy: number;
  char: string;
  nextSwap: number;
  lastShed: number;
  age: number;
  life: number;
}

interface Ghost {
  x: number;
  y: number;
  char: string;
  age: number;
  life: number;
}

/** "Digital rain": glyph heads fall in columns, shedding fading glyphs. */
export function createGlyphTrail(env: EffectEnv): Effect {
  const drops: Drop[] = [];
  const tail: Ghost[] = [];
  const emit = createEmitter(18 / env.intensity);
  const head = rgba(mix(env.color, WHITE, 0.7));
  const body = rgba(env.color);
  const font = "600 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  return {
    move(p) {
      emit(p, (x, y) => {
        const snapped = Math.round(x / CELL) * CELL;
        pushCapped(
          drops,
          {
            x: snapped,
            y,
            vy: rand(80, 150),
            char: pick(GLYPHS),
            nextSwap: 0.07,
            lastShed: y,
            age: 0,
            life: rand(0.6, 1.1),
          },
          Math.floor(env.maxParticles / 4)
        );
      });
    },

    frame(ctx, { dt }) {
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillStyle = body;
      stepParticles(tail, (g) => {
        g.age += dt;
        if (g.age >= g.life) return false;
        ctx.globalAlpha = 0.85 * (1 - g.age / g.life);
        ctx.fillText(g.char, g.x, g.y);
        return true;
      });

      ctx.fillStyle = head;
      stepParticles(drops, (d) => {
        d.age += dt;
        if (d.age >= d.life) return false;
        d.y += d.vy * dt;
        if (d.age >= d.nextSwap) {
          d.char = pick(GLYPHS);
          d.nextSwap += 0.07;
        }
        // Leave a glyph behind every cell of travel.
        if (d.y - d.lastShed >= CELL) {
          d.lastShed += CELL;
          pushCapped(tail, { x: d.x, y: d.lastShed, char: pick(GLYPHS), age: 0, life: rand(0.35, 0.6) }, env.maxParticles);
        }
        const t = d.age / d.life;
        ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
        ctx.fillText(d.char, d.x, d.y);
        return true;
      });

      ctx.globalAlpha = 1;
      return drops.length > 0 || tail.length > 0;
    },
  };
}
