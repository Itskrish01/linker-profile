/* ------------------------------------------------------------------ */
/*  Cursor option metadata for the dashboard UI                        */
/* ------------------------------------------------------------------ */

import type { ClickEffectId, CursorEffectId, CursorPointerId } from "./types";

export interface CursorEffectOption {
  id: CursorEffectId;
  name: string;
  /** One emoji / glyph shown on the option tile. */
  preview: string;
  description: string;
  /** Which config fields this effect reads (to show the relevant controls). */
  uses: ("color" | "emojis" | "text")[];
}

export interface CursorPointerOption {
  id: CursorPointerId;
  name: string;
  preview: string;
  description: string;
  uses: ("color" | "emoji")[];
}

export interface ClickEffectOption {
  id: ClickEffectId;
  name: string;
  preview: string;
  description: string;
  uses: ("color" | "emojis")[];
}

export const CURSOR_EFFECTS: CursorEffectOption[] = [
  { id: "none", name: "None", preview: "∅", description: "No trail — just your card.", uses: [] },
  { id: "sparkle", name: "Fairy dust", preview: "✨", description: "Twinkling stars drift down behind the pointer.", uses: ["color"] },
  { id: "emoji", name: "Emoji rain", preview: "🌸", description: "Your emojis tumble from the pointer and fall away.", uses: ["emojis"] },
  { id: "rainbow", name: "Rainbow", preview: "🌈", description: "A smooth rainbow ribbon follows every move.", uses: [] },
  { id: "fire", name: "Fire", preview: "🔥", description: "Glowing embers rise and flicker out.", uses: [] },
  { id: "bubbles", name: "Bubbles", preview: "🫧", description: "Soap bubbles wobble upwards and pop.", uses: ["color"] },
  { id: "snow", name: "Snowfall", preview: "❄️", description: "Soft flakes sway gently to the ground.", uses: ["color"] },
  { id: "ghost", name: "Ghost trail", preview: "👻", description: "A silky chain of dots that snakes after the pointer.", uses: ["color"] },
  { id: "ring", name: "Follow ring", preview: "◯", description: "A lazy ring that catches up with the pointer.", uses: ["color"] },
  { id: "spotlight", name: "Spotlight", preview: "🔦", description: "Dims the page except for a pool of light.", uses: [] },
  { id: "text", name: "Text trail", preview: "Aa", description: "Your words ripple along behind the pointer.", uses: ["color", "text"] },
  { id: "glyphs", name: "Digital rain", preview: "ｱ", description: "Matrix-style glyphs fall from the pointer.", uses: ["color"] },
  { id: "pet", name: "Pet", preview: "🐈", description: "A tiny companion that follows you around.", uses: ["emojis"] },
];

export const CURSOR_POINTERS: CursorPointerOption[] = [
  { id: "default", name: "System", preview: "↖", description: "The visitor's normal cursor.", uses: [] },
  { id: "dot", name: "Dot", preview: "●", description: "A crisp dot with a soft, trailing halo.", uses: ["color"] },
  { id: "ring", name: "Ring", preview: "◎", description: "A ring that eases after a centre dot and grows over links.", uses: ["color"] },
  { id: "crosshair", name: "Crosshair", preview: "✛", description: "Precise, technical crosshair.", uses: [] },
  { id: "emoji", name: "Emoji", preview: "🦄", description: "Swap the pointer for any emoji.", uses: ["emoji"] },
  { id: "ink", name: "Ink", preview: "➤", description: "A sleek design-tool arrow.", uses: [] },
  { id: "hidden", name: "Hidden", preview: "◌", description: "Hide the pointer — pair it with a trail.", uses: [] },
];

export const CLICK_EFFECTS: ClickEffectOption[] = [
  { id: "none", name: "None", preview: "∅", description: "Clicks do nothing extra.", uses: [] },
  { id: "ripple", name: "Ripple", preview: "◉", description: "Rings spread out from each click.", uses: ["color"] },
  { id: "confetti", name: "Confetti", preview: "🎉", description: "A celebratory burst of confetti.", uses: ["color"] },
  { id: "burst", name: "Pop", preview: "💥", description: "Comic-book lines burst from the click.", uses: ["color"] },
  { id: "emoji", name: "Emoji pop", preview: "💖", description: "Your emojis fly out in every direction.", uses: ["emojis"] },
];

export const EMOJI_PRESETS: { name: string; value: string }[] = [
  { name: "Sparkles", value: "✨💫⭐" },
  { name: "Hearts", value: "💖💗💕" },
  { name: "Blossom", value: "🌸🌷🌼" },
  { name: "Laughs", value: "😂🤣😆" },
  { name: "Snacks", value: "🍕🍩🍟" },
  { name: "Arcade", value: "👾🎮🕹️" },
  { name: "Leaves", value: "🍃🌿🍂" },
  { name: "Party", value: "🎉🎊🥳" },
  { name: "Cats", value: "🐱😺🐈" },
];
