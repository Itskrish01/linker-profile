/* ------------------------------------------------------------------ */
/*  Rainbow ribbon: six parallel bands following the pointer's path     */
/* ------------------------------------------------------------------ */

import { type Effect, type EffectEnv } from "./cursor/shared";

const BANDS = ["255,59,48", "255,149,0", "255,204,0", "52,199,89", "10,132,255", "175,82,222"];
/** Seconds a history point survives; defines the tail length. */
const TAIL_LIFE = 0.42;
const MAX_POINTS = 48;
const MIN_STEP = 3;

interface TrailPoint {
  x: number;
  y: number;
  t: number;
  nx: number;
  ny: number;
}

export function createRainbowTrail(env: EffectEnv): Effect {
  const points: TrailPoint[] = [];
  // Slightly wider ribbon at higher intensity.
  const band = 2.6 + env.intensity * 0.4;
  let last: TrailPoint | null = null;

  return {
    move(p) {
      const now = performance.now() / 1000;
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < MIN_STEP) {
        // Keep the head glued to the pointer without adding a point.
        last.x = p.x;
        last.y = p.y;
        last.t = now;
        return;
      }
      last = { x: p.x, y: p.y, t: now, nx: 0, ny: 1 };
      points.push(last);
      if (points.length > MAX_POINTS) points.shift();
    },

    leave() {
      last = null;
    },

    frame(ctx, { time }) {
      while (points.length && time - points[0].t > TAIL_LIFE) points.shift();
      if (!points.length) last = null;
      const n = points.length;
      if (n < 2) return n > 0;

      // Normals from a wide tangent window keep the ribbon from twisting.
      for (let i = 0; i < n; i++) {
        const a = points[Math.max(0, i - 2)];
        const b = points[Math.min(n - 1, i + 2)];
        const tx = b.x - a.x;
        const ty = b.y - a.y;
        const len = Math.hypot(tx, ty);
        if (len > 0.001) {
          points[i].nx = -ty / len;
          points[i].ny = tx / len;
        } else if (i > 0) {
          points[i].nx = points[i - 1].nx;
          points[i].ny = points[i - 1].ny;
        }
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = band + 0.5;
      const xs = new Float32Array(n);
      const ys = new Float32Array(n);

      for (let b = 0; b < BANDS.length; b++) {
        const offset = (b - (BANDS.length - 1) / 2) * band;
        for (let i = 0; i < n; i++) {
          const pt = points[i];
          // Taper the ribbon towards the tail.
          const w = Math.max(0, 1 - (time - pt.t) / TAIL_LIFE);
          const k = offset * Math.sqrt(w);
          xs[i] = pt.x + pt.nx * k;
          ys[i] = pt.y + pt.ny * k;
        }

        const grad = ctx.createLinearGradient(xs[0], ys[0], xs[n - 1], ys[n - 1]);
        grad.addColorStop(0, `rgba(${BANDS[b]},0)`);
        grad.addColorStop(0.55, `rgba(${BANDS[b]},0.75)`);
        grad.addColorStop(1, `rgba(${BANDS[b]},1)`);
        ctx.strokeStyle = grad;

        // Quadratic smoothing through midpoints.
        ctx.beginPath();
        ctx.moveTo(xs[0], ys[0]);
        for (let i = 1; i < n - 1; i++) {
          ctx.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2);
        }
        ctx.lineTo(xs[n - 1], ys[n - 1]);
        ctx.stroke();
      }
      return true;
    },
  };
}
