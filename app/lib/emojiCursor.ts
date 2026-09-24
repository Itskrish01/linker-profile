/* ------------------------------------------------------------------ */
/*  Emoji trail + shared emoji helpers (graphemes, pre-rendered sprites) */
/* ------------------------------------------------------------------ */

import {
  createEmitter,
  makeCanvas,
  pushCapped,
  rand,
  stepParticles,
  type Effect,
  type EffectEnv,
} from "./cursor/shared";

const EMOJI_FONT =
  '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

/** Split a string into user-perceived characters, keeping ZWJ emoji intact. */
export function splitGraphemes(input: string, keepSpaces = false): string[] {
  const text = (input ?? "").normalize("NFC");
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  const parts = Segmenter
    ? Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment)
    : Array.from(text);
  return keepSpaces ? parts : parts.filter((p) => p.trim().length > 0);
}

/* Sprites are rendered once at a generous resolution and scaled on draw. */
const SPRITE_PX = 72;
const spriteCache = new Map<string, HTMLCanvasElement | null>();

/**
 * Pre-render an emoji (or any glyph) to an offscreen canvas. Drawing an image
 * is far cheaper than `fillText` with colour-font glyphs every frame.
 */
export function getEmojiSprite(char: string): HTMLCanvasElement | null {
  const cached = spriteCache.get(char);
  if (cached !== undefined) return cached;
  // Padding avoids clipping glyphs whose ink exceeds the em box.
  const made = makeCanvas(SPRITE_PX * 1.25, SPRITE_PX * 1.25);
  let sprite: HTMLCanvasElement | null = null;
  if (made) {
    const [c, ctx] = made;
    ctx.font = `${SPRITE_PX}px ${EMOJI_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Nudge down slightly: emoji glyphs sit high on the "middle" baseline.
    ctx.fillText(char, c.width / 2, c.height / 2 + SPRITE_PX * 0.06);
    sprite = c;
  }
  if (spriteCache.size > 64) spriteCache.clear();
  spriteCache.set(char, sprite);
  return sprite;
}

/** Draw an emoji sprite centred at (x, y) with a visual size of `size` px. */
export function drawEmoji(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  rotation = 0,
  flipX = false
): void {
  const s = size / SPRITE_PX;
  const w = sprite.width * s;
  const h = sprite.height * s;
  if (!rotation && !flipX) {
    ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/* ------------------------------ trail ------------------------------ */

interface EmojiParticle {
  sprite: HTMLCanvasElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  size: number;
  age: number;
  life: number;
}

const GRAVITY = 520;

/** Emojis drop from the pointer, drifting and shrinking as they fall. */
export function createEmojiTrail(env: EffectEnv): Effect {
  const particles: EmojiParticle[] = [];
  const emit = createEmitter(34 / env.intensity);
  let index = 0;

  return {
    move(p) {
      const vx = (p.x - p.prevX) * 2.5;
      emit(p, (x, y) => {
        const sprite = getEmojiSprite(env.emojis[index++ % env.emojis.length]);
        if (!sprite) return;
        pushCapped(
          particles,
          {
            sprite,
            x,
            y,
            vx: rand(-45, 45) + Math.max(-60, Math.min(60, vx)),
            vy: rand(-140, -50),
            rot: rand(-0.35, 0.35),
            spin: rand(-2.4, 2.4),
            size: rand(18, 26),
            age: 0,
            life: rand(1.0, 1.5),
          },
          env.maxParticles
        );
      });
    },

    frame(ctx, { dt }) {
      stepParticles(particles, (p) => {
        p.age += dt;
        if (p.age >= p.life) return false;
        p.vy += GRAVITY * dt;
        p.vx *= Math.exp(-1.6 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        const t = p.age / p.life;
        // Pop in quickly, then shrink and fade over the back half of life.
        const grow = Math.min(1, p.age / 0.08);
        const fade = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5;
        ctx.globalAlpha = fade;
        drawEmoji(ctx, p.sprite, p.x, p.y, p.size * grow * (0.55 + 0.45 * fade), p.rot);
        return true;
      });
      ctx.globalAlpha = 1;
      return particles.length > 0;
    },
  };
}
