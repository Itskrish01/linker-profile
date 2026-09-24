/* ------------------------------------------------------------------ */
/*  Pointer replacement: CSS cursors + canvas-drawn dot / ring          */
/* ------------------------------------------------------------------ */

import type { CursorPointerId } from "~/lib/types";
import { splitGraphemes } from "~/lib/emojiCursor";
import { createRingFollower, drawDot } from "./followers";
import {
  TAU,
  approach,
  rgba,
  type Effect,
  type EffectEnv,
} from "./shared";

const escapeXml = (s: string): string =>
  s.replace(/[&<>'"]/g, (c) => `&#${c.charCodeAt(0)};`);

const svgCursor = (svg: string, hotX: number, hotY: number, fallback = "auto"): string =>
  `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}") ${hotX} ${hotY}, ${fallback}`;

/** A tail-less arrowhead, like multiplayer cursors in design tools. */
const INK_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>" +
  "<defs><filter id='s' x='-40%' y='-40%' width='180%' height='180%'>" +
  "<feDropShadow dx='0' dy='1' stdDeviation='1' flood-color='#000' flood-opacity='.3'/></filter></defs>" +
  "<path d='M4.5 4.5 L21.5 11 L13.4 13.4 L11 21.5 Z' fill='#17191c' stroke='#fff' " +
  "stroke-width='1.6' stroke-linejoin='round' filter='url(#s)'/></svg>";

function emojiCursor(emoji: string): string | null {
  const glyph = splitGraphemes(emoji)[0];
  if (!glyph) return null;
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>" +
    `<text x='16' y='17' font-size='24' text-anchor='middle' dominant-baseline='central'>${escapeXml(glyph)}</text></svg>`;
  return svgCursor(svg, 4, 4);
}

/** CSS `cursor` value for a pointer style, or null to leave the system cursor. */
export function cssCursorFor(pointer: CursorPointerId, pointerEmoji: string): string | null {
  switch (pointer) {
    case "crosshair":
      return "crosshair";
    case "emoji":
      return emojiCursor(pointerEmoji);
    case "ink":
      return svgCursor(INK_SVG, 4, 4, "default");
    case "dot":
    case "ring":
    case "hidden":
      return "none";
    default:
      return null;
  }
}

/** Solid dot glued to the pointer with a softly lagging halo. */
function createDotPointer(env: EffectEnv): Effect {
  const snap = env.reducedMotion;
  let alpha = 0;
  let present = false;
  let x = 0;
  let y = 0;
  let hx = 0;
  let hy = 0;
  let hr = 15;
  let interactive = false;
  let pressed = false;

  return {
    move(p) {
      if (!p.hover) return;
      if (!present && alpha === 0) {
        hx = p.x;
        hy = p.y;
      }
      present = true;
      x = p.x;
      y = p.y;
      interactive = p.interactive;
    },
    down(p) {
      if (p.hover) pressed = true;
    },
    up() {
      pressed = false;
    },
    leave() {
      present = false;
      pressed = false;
    },
    frame(ctx, { dt }) {
      const targetR = pressed ? 10 : interactive ? 22 : 15;
      const target = present ? 1 : 0;
      hx = approach(hx, x, snap ? Infinity : 11, dt);
      hy = approach(hy, y, snap ? Infinity : 11, dt);
      hr = approach(hr, targetR, snap ? Infinity : 14, dt);
      alpha = approach(alpha, target, 12, dt);
      if (Math.abs(alpha - target) < 0.01) alpha = target;
      if (alpha > 0) {
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, TAU);
        ctx.fillStyle = rgba(env.color, (interactive ? 0.24 : 0.16) * alpha);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(env.color, 0.28 * alpha);
        ctx.stroke();
        drawDot(ctx, x, y, 4.5, env, alpha);
      }
      const moving =
        Math.abs(hx - x) > 0.08 || Math.abs(hy - y) > 0.08 || Math.abs(hr - targetR) > 0.02;
      return (moving && alpha > 0) || alpha !== target;
    },
  };
}

/** Canvas-drawn pointer overlay, if the pointer style needs one. */
export function createPointerOverlay(env: EffectEnv): Effect | null {
  switch (env.config.pointer) {
    case "dot":
      return createDotPointer(env);
    case "ring":
      return createRingFollower(env, {
        radius: 17,
        hoverRadius: 25,
        pressRadius: 12,
        rate: 17,
        lineWidth: 1.75,
        opacity: 0.9,
        centerDot: true,
      });
    default:
      return null;
  }
}
