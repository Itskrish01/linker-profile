/* ------------------------------------------------------------------ */
/*  Cursor effects engine                                              */
/*                                                                     */
/*  One canvas + one requestAnimationFrame loop per mount. Effects are  */
/*  small objects fed pointer events and asked to draw each frame; the  */
/*  loop stops as soon as every effect reports it has settled and is    */
/*  restarted by the next pointer event.                                */
/* ------------------------------------------------------------------ */

import type { ClickEffectId, CursorConfig, CursorEffectId } from "./types";
import { createBubbleTrail } from "./bubbleCursor";
import { createEmojiTrail, splitGraphemes } from "./emojiCursor";
import { createFireTrail } from "./fireCursor";
import { createRainbowTrail } from "./rainbowCursor";
import {
  createBurstClick,
  createConfettiClick,
  createEmojiClick,
  createRippleClick,
} from "./cursor/clicks";
import {
  createGhostTrail,
  createPet,
  createRingTrail,
  createSpotlight,
  createTextTrail,
} from "./cursor/followers";
import { createPointerOverlay, cssCursorFor } from "./cursor/pointers";
import {
  clamp,
  parseColor,
  type Effect,
  type EffectEnv,
  type EffectFactory,
  type FrameInfo,
  type PointerSample,
} from "./cursor/shared";
import { createGlyphTrail, createSnowTrail, createSparkleTrail } from "./cursor/trails";

export type { Effect, EffectEnv, FrameInfo, FrameResult, PointerSample } from "./cursor/shared";

const TRAILS: Record<Exclude<CursorEffectId, "none">, EffectFactory> = {
  emoji: createEmojiTrail,
  rainbow: createRainbowTrail,
  fire: createFireTrail,
  bubbles: createBubbleTrail,
  sparkle: createSparkleTrail,
  snow: createSnowTrail,
  ghost: createGhostTrail,
  ring: createRingTrail,
  spotlight: createSpotlight,
  text: createTextTrail,
  glyphs: createGlyphTrail,
  pet: createPet,
};

const CLICKS: Record<Exclude<ClickEffectId, "none">, EffectFactory> = {
  ripple: createRippleClick,
  confetti: createConfettiClick,
  burst: createBurstClick,
  emoji: createEmojiClick,
};

const MAX_PARTICLES = 400;
/** Largest contained canvas, in CSS px, for very tall hosts. */
const MAX_CANVAS_HEIGHT = 4000;
/** Backing-store pixel budget; DPR is lowered for very large canvases. */
const MAX_BACKING_PIXELS = 8_000_000;
const INTERACTIVE = "a, button, [role=button], label, summary, input, select, textarea";

let mountId = 0;

/** Whether a config does anything at all (used to skip mounting). */
export function isCursorActive(config: CursorConfig | null | undefined): config is CursorConfig {
  return !!config && (config.effect !== "none" || config.pointer !== "default" || config.click !== "none");
}

/**
 * Mount cursor effects on `host`.
 *
 * - `contained: true`  → canvas inside `host`, pointer events on `host`
 *   (dashboard previews and scope "card").
 * - `contained: false` → fixed full-viewport canvas, pointer events on window.
 *
 * Returns an idempotent cleanup that removes everything it added.
 * Must only be called in the browser (e.g. inside `useEffect`).
 */
export function mountCursor(
  host: HTMLElement,
  config: CursorConfig,
  opts: { contained: boolean }
): () => void {
  if (typeof window === "undefined") return () => {};

  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
  let dispose = mountOnce(host, config, opts.contained, motion?.matches ?? false);

  // Rebuild if the OS-level motion preference flips while mounted.
  const onMotionChange = () => {
    dispose();
    dispose = mountOnce(host, config, opts.contained, motion?.matches ?? false);
  };
  motion?.addEventListener?.("change", onMotionChange);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    motion?.removeEventListener?.("change", onMotionChange);
    dispose();
  };
}

/* ------------------------------------------------------------------ */

function mountOnce(
  host: HTMLElement,
  config: CursorConfig,
  contained: boolean,
  reducedMotion: boolean
): () => void {
  const cleanups: (() => void)[] = [];
  const runCleanups = () => {
    for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]();
    cleanups.length = 0;
  };

  // 1. CSS pointer replacement (applies even with reduced motion).
  const cursorValue = cssCursorFor(config.pointer, config.pointerEmoji);
  if (cursorValue) {
    cleanups.push(applyCssCursor(contained ? host : document.documentElement, cursorValue));
  }

  // 2. Canvas effects.
  const env = createEnv(host, config, contained, reducedMotion);
  const effects: Effect[] = [];
  // Order matters: trail first (spotlight erases beneath it), pointer last.
  if (!reducedMotion && config.effect !== "none" && TRAILS[config.effect]) {
    effects.push(TRAILS[config.effect](env));
  }
  if (!reducedMotion && config.click !== "none" && CLICKS[config.click]) {
    effects.push(CLICKS[config.click](env));
  }
  const overlay = createPointerOverlay(env);
  if (overlay) effects.push(overlay);

  if (!effects.length) return runCleanups;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return runCleanups;
  const ctx = context;

  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.lpCursorCanvas = "";
  Object.assign(canvas.style, {
    position: contained ? "absolute" : "fixed",
    left: "0px",
    top: "0px",
    pointerEvents: "none",
    zIndex: contained ? "999" : "9999",
    display: "block",
    borderRadius: contained ? "inherit" : "",
  } satisfies Partial<CSSStyleDeclaration>);

  if (contained) {
    if (getComputedStyle(host).position === "static") {
      const previous = host.style.position;
      host.style.position = "relative";
      cleanups.push(() => {
        host.style.position = previous;
      });
    }
    host.appendChild(canvas);
  } else {
    document.body.appendChild(canvas);
  }
  cleanups.push(() => canvas.remove());

  /* ---------------------------- sizing ---------------------------- */

  const info: FrameInfo = { dt: 0, time: 0, width: 0, height: 0 };

  const resize = () => {
    let w: number;
    let h: number;
    if (contained) {
      // Layout size (unaffected by ancestor transforms). The canvas covers
      // the host's border box, so offset it past the border.
      w = host.offsetWidth;
      h = Math.min(host.offsetHeight, MAX_CANVAS_HEIGHT);
      canvas.style.left = `${-host.clientLeft}px`;
      canvas.style.top = `${-host.clientTop}px`;
    } else {
      w = document.documentElement.clientWidth || window.innerWidth;
      h = document.documentElement.clientHeight || window.innerHeight;
    }
    w = Math.max(1, w);
    h = Math.max(1, h);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w * h * dpr * dpr > MAX_BACKING_PIXELS) {
      dpr = Math.max(0.75, Math.sqrt(MAX_BACKING_PIXELS / (w * h)));
    }
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    info.width = w;
    info.height = h;
    request(); // resizing clears the bitmap; repaint once
  };

  /* ----------------------------- loop ----------------------------- */

  let raf = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastTs = 0;
  let destroyed = false;

  function request(): void {
    if (raf || destroyed || document.hidden) return;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    raf = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (raf) cancelAnimationFrame(raf);
    if (timer !== undefined) clearTimeout(timer);
    raf = 0;
    timer = undefined;
    lastTs = 0;
  }

  function tick(ts: number): void {
    raf = 0;
    info.dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 1 / 60;
    info.time = ts / 1000;
    lastTs = ts;

    ctx.clearRect(0, 0, info.width, info.height);
    let again = false;
    let wake = Infinity;
    for (const fx of effects) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      const result = fx.frame(ctx, info);
      if (result === true) again = true;
      else if (typeof result === "number") wake = Math.min(wake, result);
    }

    if (again) {
      raf = requestAnimationFrame(tick);
    } else if (wake !== Infinity) {
      // Slow loop (e.g. an idle pet bobbing) instead of 60fps.
      timer = setTimeout(() => {
        timer = undefined;
        request();
      }, wake);
    } else {
      lastTs = 0; // fully idle: the next frame starts fresh
    }
  }

  cleanups.push(() => {
    destroyed = true;
    stop();
  });

  /* ---------------------------- pointer --------------------------- */

  const sample: PointerSample = { x: 0, y: 0, prevX: 0, prevY: 0, interactive: false, hover: true };
  let inside = false;
  let lastClientX = 0;
  let lastClientY = 0;

  const toLocal = (clientX: number, clientY: number): [number, number] => {
    if (!contained) return [clientX, clientY];
    // Map into the host's unscaled space (ancestors may be CSS-transformed).
    const rect = host.getBoundingClientRect();
    const sx = host.offsetWidth ? rect.width / host.offsetWidth || 1 : 1;
    const sy = host.offsetHeight ? rect.height / host.offsetHeight || 1 : 1;
    return [(clientX - rect.left) / sx, (clientY - rect.top) / sy];
  };

  const updateSample = (clientX: number, clientY: number, teleport: boolean) => {
    const [x, y] = toLocal(clientX, clientY);
    sample.prevX = teleport ? x : sample.x;
    sample.prevY = teleport ? y : sample.y;
    sample.x = x;
    sample.y = y;
    lastClientX = clientX;
    lastClientY = clientY;
  };

  const track = (e: PointerEvent) => {
    updateSample(e.clientX, e.clientY, !inside);
    sample.interactive = e.target instanceof Element && e.target.closest(INTERACTIVE) !== null;
    sample.hover = e.pointerType !== "touch";
    inside = true;
    for (const fx of effects) fx.move?.(sample);
  };

  const onMove = (e: PointerEvent) => {
    track(e);
    request();
  };

  const onDown = (e: PointerEvent) => {
    track(e);
    for (const fx of effects) fx.down?.(sample);
    request();
  };

  const onUp = () => {
    for (const fx of effects) fx.up?.();
    request();
  };

  const onLeave = () => {
    inside = false;
    for (const fx of effects) fx.leave?.();
    request();
  };

  const onCancel = () => {
    onUp();
    onLeave();
  };

  // Page scope: leaving the window shows up as a pointerout with no target.
  const onWindowOut = (e: PointerEvent) => {
    if (!e.relatedTarget) onLeave();
  };

  // Contained: content can scroll under a still pointer; re-sync followers
  // without spawning particles along the jump.
  const onScroll = () => {
    if (!inside) return;
    updateSample(lastClientX, lastClientY, true);
    for (const fx of effects) fx.move?.(sample);
    request();
  };

  const onVisibility = () => {
    if (document.hidden) stop();
    else request();
  };

  const listen = <K extends keyof WindowEventMap>(
    target: Window | HTMLElement,
    type: K,
    handler: (e: WindowEventMap[K]) => void,
    options: AddEventListenerOptions = { passive: true }
  ) => {
    target.addEventListener(type, handler as EventListener, options);
    cleanups.push(() => target.removeEventListener(type, handler as EventListener, options));
  };

  const pointerTarget: Window | HTMLElement = contained ? host : window;
  listen(pointerTarget, "pointermove", onMove);
  listen(pointerTarget, "pointerdown", onDown);
  listen(window, "pointerup", onUp);
  listen(window, "pointercancel", onCancel);
  if (contained) {
    listen(host, "pointerleave", onLeave);
    listen(window, "scroll", onScroll, { passive: true, capture: true });
  } else {
    listen(window, "pointerout", onWindowOut);
  }
  listen(window, "resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

  if (contained && typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => resize());
    observer.observe(host);
    cleanups.push(() => observer.disconnect());
  }

  resize();
  return runCleanups;
}

/* ------------------------------------------------------------------ */

function createEnv(
  host: HTMLElement,
  config: CursorConfig,
  contained: boolean,
  reducedMotion: boolean
): EffectEnv {
  const emojis = splitGraphemes(config.emojis ?? "").slice(0, 24);
  const fontSource = contained ? host : document.body;
  return {
    config,
    color: parseColor(config.color),
    intensity: clamp(Number(config.intensity) || 1, 1, 3),
    emojis: emojis.length ? emojis : ["✨"],
    fontFamily: getComputedStyle(fontSource).fontFamily || "system-ui, sans-serif",
    maxParticles: MAX_PARTICLES,
    reducedMotion,
  };
}

/**
 * Apply a CSS cursor to `target` and everything inside it via a unique
 * attribute + injected stylesheet (so links inherit it too).
 */
function applyCssCursor(target: HTMLElement, value: string): () => void {
  const id = `lp${++mountId}`;
  const previous = target.getAttribute("data-lp-cursor");
  const style = document.createElement("style");
  style.dataset.lpCursor = id;
  style.textContent = `[data-lp-cursor="${id}"],[data-lp-cursor="${id}"] *{cursor:${value} !important;}`;
  document.head.appendChild(style);
  target.setAttribute("data-lp-cursor", id);

  return () => {
    style.remove();
    if (target.getAttribute("data-lp-cursor") !== id) return;
    if (previous !== null) target.setAttribute("data-lp-cursor", previous);
    else target.removeAttribute("data-lp-cursor");
  };
}
