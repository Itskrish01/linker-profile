/* ------------------------------------------------------------------ */
/*  Shared primitives for the cursor effects engine                    */
/* ------------------------------------------------------------------ */

import type { CursorConfig } from "~/lib/types";

/** An RGB triple (0–255). */
export interface RGB {
  r: number;
  g: number;
  b: number;
}

/** Normalised, render-ready view of a {@link CursorConfig}. */
export interface EffectEnv {
  config: CursorConfig;
  /** Parsed primary colour. */
  color: RGB;
  /** Particle density multiplier, clamped to 1–3. */
  intensity: number;
  /** Graphemes from `config.emojis` (never empty). */
  emojis: string[];
  /** Font family inherited from the host, for text-based effects. */
  fontFamily: string;
  /** Upper bound for live particles per effect. */
  maxParticles: number;
  /** When true, followers snap instead of easing. */
  reducedMotion: boolean;
}

/** Current pointer state, in canvas (CSS pixel) coordinates. */
export interface PointerSample {
  x: number;
  y: number;
  /** Previous position; equals x/y after a teleport (enter, scroll). */
  prevX: number;
  prevY: number;
  /** Whether the pointer is over a link / button. */
  interactive: boolean;
  /** Mouse/pen (true) vs touch (false). */
  hover: boolean;
}

export interface FrameInfo {
  /** Seconds since the previous frame (clamped). */
  dt: number;
  /** Monotonic time in seconds. */
  time: number;
  width: number;
  height: number;
}

/**
 * Result of a frame:
 * - `true`  → needs another animation frame
 * - number  → wants to be woken after this many ms (slow idle loop)
 * - `false` → settled; the loop may stop
 */
export type FrameResult = boolean | number;

/** A single canvas-drawn effect, driven by the engine's shared loop. */
export interface Effect {
  move?(p: PointerSample): void;
  down?(p: PointerSample): void;
  up?(): void;
  leave?(): void;
  frame(ctx: CanvasRenderingContext2D, f: FrameInfo): FrameResult;
}

export type EffectFactory = (env: EffectEnv) => Effect;

/* ------------------------------ maths ------------------------------ */

export const TAU = Math.PI * 2;

export const rand = (min: number, max: number): number =>
  min + Math.random() * (max - min);

export const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(Math.random() * list.length)];

export const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

/** Frame-rate independent exponential approach towards `target`. */
export const approach = (
  current: number,
  target: number,
  rate: number,
  dt: number
): number =>
  rate === Infinity ? target : current + (target - current) * (1 - Math.exp(-rate * dt));

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/* ------------------------------ colour ----------------------------- */

const FALLBACK_COLOR: RGB = { r: 124, g: 92, b: 255 };

export function parseColor(input: string | undefined | null): RGB {
  const hex = (input ?? "").trim().replace(/^#/, "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return FALLBACK_COLOR;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export const WHITE: RGB = { r: 255, g: 255, b: 255 };

/** Linear blend of two colours; `t = 0` → a, `t = 1` → b. */
export const mix = (a: RGB, b: RGB, t: number): RGB => ({
  r: Math.round(a.r + (b.r - a.r) * t),
  g: Math.round(a.g + (b.g - a.g) * t),
  b: Math.round(a.b + (b.b - a.b) * t),
});

export const rgba = (c: RGB, a = 1): string =>
  `rgba(${c.r},${c.g},${c.b},${a})`;

/* ---------------------------- particles ---------------------------- */

/**
 * Update-and-draw a particle list in one pass, dropping dead particles in
 * place (order preserved, no allocation).
 */
export function stepParticles<T>(list: T[], step: (p: T) => boolean): void {
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (step(p)) list[w++] = p;
  }
  list.length = w;
}

/** Push a particle, evicting the oldest ones when over budget. */
export function pushCapped<T>(list: T[], item: T, cap: number): void {
  if (list.length >= cap) list.splice(0, list.length - cap + 1);
  list.push(item);
}

/**
 * Distance-based emitter: calls `spawn` every `spacing` px along the path the
 * pointer travelled, so density is independent of pointer event rate.
 */
export function createEmitter(spacing: number, maxPerMove = 12) {
  let travelled = 0;
  return (p: PointerSample, spawn: (x: number, y: number) => void): void => {
    const dx = p.x - p.prevX;
    const dy = p.y - p.prevY;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return;
    let at = spacing - travelled; // distance along this segment of the next spawn
    let count = 0;
    while (at <= dist && count < maxPerMove) {
      const t = at / dist;
      spawn(p.prevX + dx * t, p.prevY + dy * t);
      at += spacing;
      count++;
    }
    travelled = count ? Math.min(dist - (at - spacing), spacing) : travelled + dist;
  };
}

/* ----------------------------- sprites ----------------------------- */

/** Offscreen canvas helper (DOM only; call lazily). */
export function makeCanvas(
  w: number,
  h: number
): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext("2d");
  return ctx ? [c, ctx] : null;
}

/** A soft radial blob in `color`, used by fire/snow for cheap glows. */
export function makeGlowSprite(
  color: RGB,
  size = 64,
  core = 0.25
): HTMLCanvasElement | null {
  const made = makeCanvas(size, size);
  if (!made) return null;
  const [c, ctx] = made;
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, rgba(color, 1));
  g.addColorStop(core, rgba(color, 0.85));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}
