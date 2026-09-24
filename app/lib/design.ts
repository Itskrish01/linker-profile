import type { CSSProperties } from "react";
import type { DesignConfig, LayoutId, PatternId, ShadowId } from "./types";
import { getFont } from "./fonts";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

export const DEFAULT_DESIGN: DesignConfig = {
  themeId: "studio",
  layout: "classic",
  background: {
    type: "solid",
    color: "#ffffff",
    from: "#f2ede5",
    via: "#fbe3d6",
    to: "#ffc9b5",
    angle: 160,
    pattern: "dots",
    patternColor: "#d5d9e2",
    imageUrl: "",
    blur: 0,
    dim: 0,
  },
  card: {
    color: "#f9f8f6",
    opacity: 100,
    blur: 0,
    radius: 16,
    borderWidth: 0,
    borderColor: "#d5d9e2",
    shadow: "none",
    width: "normal",
    padding: "comfortable",
    tilt: false,
    cover: "gradient",
    coverImage: "",
  },
  text: {
    color: "#0a0a0a",
    muted: "#858585",
    accent: "#0a0a0a",
    headingFont: "inter",
    bodyFont: "inter",
    headingItalic: false,
    align: "left",
    nameSize: "lg",
  },
  buttons: {
    style: "fill",
    shape: "pill",
    color: "#0a0a0a",
    textColor: "#ffffff",
    hover: "lift",
    showIcons: true,
    align: "center",
    preview: "thumbnail",
  },
  avatar: {
    shape: "circle",
    size: "md",
    ring: true,
    ringColor: "#ffffff",
    hidden: false,
  },
  socials: { position: "top", style: "icons" },
  cursor: {
    effect: "none",
    emojis: "✨🌸💫",
    color: "#0a0a0a",
    pointer: "default",
    pointerEmoji: "👆",
    click: "none",
    scope: "page",
    text: "hello there",
    intensity: 2,
  },
  motion: { entrance: "stagger", float: false },
  extras: { showViews: true, showBadge: true, showShare: true, verified: false },
};

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function deepMerge<T>(base: T, patch: unknown): T {
  if (!isObj(patch) || !isObj(base)) return (patch === undefined ? base : (patch as T));
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    const b = (base as Record<string, unknown>)[k];
    out[k] = isObj(b) && isObj(v) ? deepMerge(b, v) : v;
  }
  return out as T;
}

/** Fill any fields missing from a stored design (forward compatible). */
export function normalizeDesign(stored: unknown): DesignConfig {
  return deepMerge(DEFAULT_DESIGN, stored);
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  swatch: [string, string, string];
  patch: DeepPartial<DesignConfig>;
}

export const THEMES: ThemePreset[] = [
  {
    id: "studio",
    name: "Studio",
    description: "White page, cream card, black pills.",
    swatch: ["#ffffff", "#f9f8f6", "#0a0a0a"],
    patch: {},
  },
  {
    id: "lab",
    name: "Lab",
    description: "Warm sand, mono details, hairline card.",
    swatch: ["#f2ede5", "#ffffff", "#0a0a0a"],
    patch: {
      layout: "stack",
      background: { type: "solid", color: "#f2ede5" },
      card: { color: "#ffffff", borderWidth: 1, borderColor: "#d5d9e2", cover: "none" },
      text: { bodyFont: "geist-mono", align: "center" },
      buttons: { style: "outline", hover: "slide" },
      cursor: { effect: "ghost", color: "#0a0a0a" },
    },
  },
  {
    id: "peach",
    name: "Blush",
    description: "Kraft-paper peach with sienna ink.",
    swatch: ["#fbe1d1", "#fffaf6", "#5d2a1a"],
    patch: {
      layout: "stack",
      background: { type: "gradient", from: "#fbe1d1", via: "#fdeee4", to: "#f6d2bd", angle: 180 },
      card: { color: "#fffaf6", borderColor: "#f0cdb8", shadow: "soft", cover: "none" },
      text: { color: "#5d2a1a", muted: "#8a5a48", accent: "#5d2a1a", headingFont: "instrument-serif", headingItalic: true, align: "center" },
      buttons: { color: "#5d2a1a", textColor: "#fbe1d1" },
      avatar: { ringColor: "#fbe1d1" },
    },
  },
  {
    id: "broadsheet",
    name: "Broadsheet",
    description: "Magazine spread with numbered links.",
    swatch: ["#f7f5f0", "#f7f5f0", "#17191c"],
    patch: {
      layout: "editorial",
      background: { type: "solid", color: "#f7f5f0" },
      card: { color: "#f7f5f0", opacity: 0, borderWidth: 0, shadow: "none", cover: "none" },
      text: { headingFont: "newsreader", headingItalic: true, nameSize: "xl" },
      buttons: { style: "underline", hover: "slide" },
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Deep ink with frosted glass.",
    swatch: ["#0b0d12", "#1b1f2a", "#fbe1d1"],
    patch: {
      background: { type: "mesh", color: "#0b0d12", from: "#1f2433", via: "#3a2a24", to: "#0b0d12" },
      card: { color: "#151821", opacity: 78, blur: 16, borderColor: "#2a2f3b", shadow: "glow", cover: "accent" },
      text: { color: "#f4f4f5", muted: "#9ca3af", accent: "#fbe1d1" },
      buttons: { style: "soft", color: "#ffffff", textColor: "#0b0d12", hover: "glow" },
      avatar: { ringColor: "#151821" },
      cursor: { effect: "sparkle", color: "#fbe1d1" },
    },
  },
  {
    id: "aurora",
    name: "Aurora",
    description: "Animated northern lights, glass card.",
    swatch: ["#7c3aed", "#06b6d4", "#f472b6"],
    patch: {
      layout: "stack",
      background: { type: "aurora", color: "#0e0a24", from: "#7c3aed", via: "#06b6d4", to: "#f472b6" },
      card: { color: "#ffffff", opacity: 12, blur: 24, borderColor: "#ffffff", shadow: "soft", cover: "none", radius: 32 },
      text: { color: "#ffffff", muted: "#d4d4f5", accent: "#a5f3fc", headingFont: "fraunces", align: "center" },
      buttons: { style: "glass", color: "#ffffff", textColor: "#ffffff", hover: "shine" },
      avatar: { ringColor: "#ffffff" },
      cursor: { effect: "sparkle", color: "#a5f3fc", click: "burst" },
    },
  },
  {
    id: "brutal",
    name: "Brutal",
    description: "Hard shadows, loud yellow, no apologies.",
    swatch: ["#ffe14d", "#ffffff", "#000000"],
    patch: {
      background: { type: "pattern", color: "#ffe14d", pattern: "grid", patternColor: "#f2cf2a" },
      card: { color: "#ffffff", radius: 6, borderWidth: 3, borderColor: "#000000", shadow: "hard", cover: "accent" },
      text: { color: "#000000", muted: "#3f3f46", accent: "#ff6b6b", headingFont: "archivo-black", bodyFont: "space-grotesk" },
      buttons: { style: "brutal", shape: "square", color: "#ff6b6b", textColor: "#000000", hover: "wobble" },
      avatar: { shape: "square", ringColor: "#000000" },
      cursor: { click: "confetti" },
    },
  },
  {
    id: "terminal",
    name: "Terminal",
    description: "Phosphor green, blinking caret.",
    swatch: ["#0a0f0a", "#0d140d", "#39ff14"],
    patch: {
      layout: "terminal",
      background: { type: "pattern", color: "#050805", pattern: "grid", patternColor: "#0f1d0f" },
      card: { color: "#0b120b", borderColor: "#1f3d1f", radius: 14, shadow: "glow", cover: "none" },
      text: { color: "#b6ffb6", muted: "#5f9f5f", accent: "#39ff14", headingFont: "jetbrains", bodyFont: "jetbrains" },
      buttons: { style: "outline", shape: "square", color: "#39ff14", textColor: "#050805", hover: "glow" },
      cursor: { effect: "glyphs", color: "#39ff14", pointer: "crosshair" },
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    description: "Golden-hour gradient, soft card.",
    swatch: ["#ff7e5f", "#feb47b", "#2b1a12"],
    patch: {
      background: { type: "gradient", from: "#ff7e5f", via: "#fd9f6e", to: "#feb47b", angle: 135 },
      card: { color: "#fffaf5", opacity: 88, blur: 10, borderColor: "#ffd9c2", shadow: "float", cover: "none" },
      text: { color: "#2b1a12", muted: "#7a5040", accent: "#e8553a", headingFont: "fraunces", align: "center" },
      buttons: { color: "#2b1a12", textColor: "#fffaf5", hover: "shine" },
      cursor: { effect: "fire" },
    },
  },
  {
    id: "forest",
    name: "Forest",
    description: "Moss greens and linen.",
    swatch: ["#1f4d3a", "#f4f1ea", "#2f6f4f"],
    patch: {
      layout: "split",
      background: { type: "mesh", color: "#0f2e24", from: "#1f4d3a", via: "#6c9a72", to: "#0f2e24" },
      card: { color: "#f4f1ea", borderColor: "#dcd6c8", cover: "gradient" },
      text: { color: "#1f3a2d", muted: "#5b6f63", accent: "#2f6f4f", headingFont: "dm-serif" },
      buttons: { style: "outline", color: "#1f3a2d", textColor: "#f4f1ea", shape: "rounded" },
      avatar: { shape: "arch", ringColor: "#f4f1ea" },
      cursor: { effect: "emoji", emojis: "🍃🌿🍂" },
    },
  },
  {
    id: "candy",
    name: "Candy",
    description: "Y2K pink checkerboard, bubbly.",
    swatch: ["#ffd6ec", "#ffffff", "#ff5fb8"],
    patch: {
      layout: "stack",
      background: { type: "pattern", color: "#ffe3f2", pattern: "checker", patternColor: "#ffd0e8" },
      card: { color: "#ffffff", opacity: 92, radius: 36, borderWidth: 2, borderColor: "#ff5fb8", shadow: "glow", cover: "none" },
      text: { color: "#6b0f45", muted: "#b04e86", accent: "#ff5fb8", headingFont: "bricolage", bodyFont: "outfit", align: "center" },
      buttons: { color: "#ff5fb8", textColor: "#ffffff", hover: "grow" },
      avatar: { shape: "blob", ringColor: "#ff5fb8" },
      cursor: { effect: "emoji", emojis: "💖🎀🍬✨", click: "emoji" },
    },
  },
  {
    id: "noir",
    name: "Noir",
    description: "Black-tie monochrome, italic serif.",
    swatch: ["#0a0a0a", "#111111", "#fafafa"],
    patch: {
      layout: "split",
      background: { type: "pattern", color: "#0a0a0a", pattern: "noise", patternColor: "#1a1a1a" },
      card: { color: "#111111", borderColor: "#262626", radius: 20, shadow: "none", cover: "none" },
      text: { color: "#fafafa", muted: "#a1a1aa", accent: "#fafafa", headingFont: "playfair", headingItalic: true },
      buttons: { color: "#fafafa", textColor: "#0a0a0a", shape: "rounded", hover: "slide" },
      avatar: { shape: "rounded", ringColor: "#262626" },
      cursor: { pointer: "ring", effect: "ring", color: "#fafafa" },
    },
  },
  {
    id: "ocean",
    name: "Tide",
    description: "Deep-sea blues with bubbles.",
    swatch: ["#0ea5e9", "#1e3a8a", "#e0f2fe"],
    patch: {
      background: { type: "aurora", color: "#0b1f4a", from: "#0ea5e9", via: "#1e3a8a", to: "#22d3ee" },
      card: { color: "#0b1f4a", opacity: 55, blur: 20, borderColor: "#3b82f6", shadow: "soft", cover: "none" },
      text: { color: "#e0f2fe", muted: "#93c5fd", accent: "#67e8f9", headingFont: "outfit", bodyFont: "outfit" },
      buttons: { style: "glass", color: "#e0f2fe", textColor: "#e0f2fe" },
      cursor: { effect: "bubbles", color: "#bae6fd" },
    },
  },
  {
    id: "lavender",
    name: "Lavender",
    description: "Soft violet dots, rounded everything.",
    swatch: ["#efe9ff", "#ffffff", "#7c5cff"],
    patch: {
      background: { type: "pattern", color: "#f3efff", pattern: "dots", patternColor: "#d6ccff" },
      card: { borderColor: "#e4dcff", cover: "gradient" },
      text: { color: "#2e1f5e", muted: "#6b5ca5", accent: "#7c5cff", headingFont: "outfit", bodyFont: "outfit" },
      buttons: { style: "soft", color: "#7c5cff", textColor: "#ffffff", shape: "rounded" },
      avatar: { shape: "hexagon" },
    },
  },
  {
    id: "bento",
    name: "Bento",
    description: "Tiles for everything, Apple-keynote clean.",
    swatch: ["#f2f2f3", "#ffffff", "#17191c"],
    patch: {
      layout: "bento",
      background: { type: "solid", color: "#ececee" },
      card: { color: "#ffffff", borderWidth: 0, shadow: "soft", width: "wide", radius: 28 },
      text: { headingFont: "inter", bodyFont: "inter" },
      buttons: { style: "soft" },
    },
  },
  {
    id: "badge",
    name: "Lanyard",
    description: "Conference ID badge on a grid.",
    swatch: ["#e9eef5", "#ffffff", "#2563eb"],
    patch: {
      layout: "badge",
      background: { type: "pattern", color: "#e9eef5", pattern: "grid", patternColor: "#d7dfea" },
      card: { color: "#ffffff", borderColor: "#d7dfea", width: "narrow", tilt: true },
      text: { accent: "#2563eb", headingFont: "space-grotesk", bodyFont: "space-grotesk" },
      buttons: { style: "outline", shape: "rounded" },
      avatar: { shape: "rounded" },
    },
  },
  {
    id: "arcade",
    name: "Arcade",
    description: "8-bit neon with a pixel pet.",
    swatch: ["#140c2e", "#1e1446", "#3ef5ff"],
    patch: {
      background: { type: "pattern", color: "#140c2e", pattern: "grid", patternColor: "#2a1d5e" },
      card: { color: "#1e1446", radius: 0, borderWidth: 3, borderColor: "#ff3ea5", shadow: "hard", cover: "accent" },
      text: { color: "#ffffff", muted: "#b9a8ff", accent: "#ff3ea5", headingFont: "press-start", bodyFont: "space-mono", nameSize: "sm" },
      buttons: { style: "brutal", shape: "square", color: "#3ef5ff", textColor: "#140c2e", hover: "wobble" },
      avatar: { shape: "square", ringColor: "#ff3ea5" },
      cursor: { effect: "pet", emojis: "👾", click: "burst", color: "#3ef5ff" },
    },
  },
];

export function applyTheme(current: DesignConfig, themeId: string): DesignConfig {
  const preset = THEMES.find((t) => t.id === themeId);
  if (!preset) return current;
  // Themes restyle everything except the visitor-facing extras & cursor choices
  // the user explicitly made, unless the preset overrides the cursor itself.
  const base: DesignConfig = {
    ...DEFAULT_DESIGN,
    extras: current.extras,
    cursor: preset.patch.cursor ? DEFAULT_DESIGN.cursor : current.cursor,
  };
  return { ...deepMerge(base, preset.patch), themeId };
}

export const LAYOUTS: { id: LayoutId; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Cover banner, overlapping avatar." },
  { id: "stack", name: "Stack", description: "Centered link-in-bio column." },
  { id: "split", name: "Split", description: "Identity left, links right." },
  { id: "bento", name: "Bento", description: "A grid of tiles." },
  { id: "editorial", name: "Editorial", description: "Big serif, numbered index." },
  { id: "minimal", name: "Minimal", description: "Just words and arrows." },
  { id: "terminal", name: "Terminal", description: "A shell session." },
  { id: "badge", name: "Badge", description: "Lanyard ID card." },
];

export const GRADIENT_PRESETS: { name: string; from: string; via: string; to: string }[] = [
  { name: "Studio", from: "#f2ede5", via: "#fbe3d6", to: "#ffc9b5" },
  { name: "Blush", from: "#fbe1d1", via: "#fdf3ec", to: "#efeae4" },
  { name: "Sunset", from: "#ff7e5f", via: "#fd9f6e", to: "#feb47b" },
  { name: "Ocean", from: "#0ea5e9", via: "#3b82f6", to: "#1e3a8a" },
  { name: "Forest", from: "#1f4d3a", via: "#6c9a72", to: "#d9e4c8" },
  { name: "Lavender", from: "#c4b5fd", via: "#e9d5ff", to: "#fbcfe8" },
  { name: "Citrus", from: "#fde047", via: "#facc15", to: "#fb923c" },
  { name: "Mint", from: "#a7f3d0", via: "#bae6fd", to: "#e0e7ff" },
  { name: "Ember", from: "#7f1d1d", via: "#dc2626", to: "#f59e0b" },
  { name: "Night", from: "#0f172a", via: "#312e81", to: "#581c87" },
  { name: "Sand", from: "#f5efe6", via: "#e8dcc8", to: "#d6c3a5" },
  { name: "Candy", from: "#ffd6ec", via: "#fbcfe8", to: "#c7d2fe" },
  { name: "Mono", from: "#fafafa", via: "#e5e5e5", to: "#a3a3a3" },
];

export const COLOR_SWATCHES = [
  "#0a0a0a", "#ffffff", "#f9f8f6", "#f2ede5", "#858585", "#d5d9e2",
  "#ff6b6b", "#ff5fb8", "#7c5cff", "#2563eb", "#0ea5e9", "#10b981",
  "#39ff14", "#ffe14d", "#f59e0b", "#3b3b3b",
];

/* ------------------------------------------------------------------ */
/*  Style helpers used by the renderer                                 */
/* ------------------------------------------------------------------ */

export function withAlpha(hex: string, alpha: number): string {
  const a = Math.max(0, Math.min(100, alpha));
  return `color-mix(in srgb, ${hex} ${a}%, transparent)`;
}

function svgUrl(svg: string) {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function patternImage(pattern: PatternId, c: string): { image: string; size: string } {
  switch (pattern) {
    case "dots":
      return { image: `radial-gradient(${c} 1.2px, transparent 1.6px)`, size: "18px 18px" };
    case "grid":
      return {
        image: `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`,
        size: "28px 28px",
      };
    case "diagonal":
      return { image: `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px 14px)`, size: "auto" };
    case "checker":
      return {
        image: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`,
        size: "44px 44px",
      };
    case "plus":
      return {
        image: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><path d='M16 11v10M11 16h10' stroke='${c}' stroke-width='1.5'/></svg>`
        ),
        size: "32px 32px",
      };
    case "waves":
      return {
        image: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='20'><path d='M0 10 Q 20 0 40 10 T 80 10' fill='none' stroke='${c}' stroke-width='1.5'/></svg>`
        ),
        size: "80px 20px",
      };
    case "noise":
      return {
        image: svgUrl(
          `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.55'/></svg>`
        ).replace("%2523n", "%23n"),
        size: "160px 160px",
      };
  }
}

export function backgroundStyle(d: DesignConfig): CSSProperties {
  const b = d.background;
  switch (b.type) {
    case "solid":
      return { backgroundColor: b.color };
    case "gradient":
      return {
        backgroundColor: b.from,
        backgroundImage: `linear-gradient(${b.angle}deg, ${b.from}, ${b.via}, ${b.to})`,
      };
    case "mesh":
      return {
        backgroundColor: b.color,
        backgroundImage: [
          `radial-gradient(at 12% 18%, ${b.from} 0px, transparent 55%)`,
          `radial-gradient(at 88% 12%, ${b.via} 0px, transparent 50%)`,
          `radial-gradient(at 70% 88%, ${b.to} 0px, transparent 55%)`,
          `radial-gradient(at 20% 90%, ${b.via} 0px, transparent 45%)`,
        ].join(","),
      };
    case "aurora":
      return { backgroundColor: b.color };
    case "pattern": {
      const p = patternImage(b.pattern, b.patternColor);
      return { backgroundColor: b.color, backgroundImage: p.image, backgroundSize: p.size };
    }
    case "image":
      return { backgroundColor: b.color };
  }
}

const SHADOWS: Record<ShadowId, (d: DesignConfig) => string> = {
  none: () => "none",
  soft: () => "0 1px 2px rgba(0,0,0,0.04), 0 8px 24px -6px rgba(0,0,0,0.10)",
  float: () =>
    "0 0 0 1px rgba(4,23,43,0.03), 0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.08)",
  hard: (d) => `6px 6px 0 0 ${d.card.borderColor}`,
  glow: (d) => `0 0 0 1px ${withAlpha(d.text.accent, 20)}, 0 12px 60px -12px ${withAlpha(d.text.accent, 45)}`,
};

export const NAME_SIZES: Record<string, string> = {
  sm: "clamp(1.4rem, 5cqi, 1.75rem)",
  md: "clamp(1.75rem, 6.5cqi, 2.4rem)",
  lg: "clamp(2.1rem, 8cqi, 3.2rem)",
  xl: "clamp(2.6rem, 11cqi, 4.6rem)",
};

export const AVATAR_SIZES: Record<string, number> = { sm: 72, md: 104, lg: 132, xl: 168 };

const PADDING = { compact: "18px", comfortable: "28px", spacious: "40px" };
const WIDTHS = { narrow: "420px", normal: "560px", wide: "880px" };

/** CSS custom properties consumed by the `.lp-*` classes in tailwind.css. */
export function designVars(d: DesignConfig): CSSProperties {
  const radius = d.buttons.shape === "pill" ? "9999px" : d.buttons.shape === "rounded" ? "14px" : "4px";
  const layoutWidth =
    d.layout === "split" || d.layout === "bento" ? (d.card.width === "narrow" ? WIDTHS.normal : WIDTHS.wide) : WIDTHS[d.card.width];
  return {
    "--lp-text": d.text.color,
    "--lp-muted": d.text.muted,
    "--lp-accent": d.text.accent,
    "--lp-heading": getFont(d.text.headingFont).stack,
    "--lp-body": getFont(d.text.bodyFont).stack,
    "--lp-name-size": NAME_SIZES[d.text.nameSize],
    "--lp-card": withAlpha(d.card.color, d.card.opacity),
    "--lp-card-solid": d.card.color,
    "--lp-card-blur": `${d.card.blur}px`,
    "--lp-radius": `${d.card.radius}px`,
    "--lp-tile-radius": `${Math.max(8, Math.round(d.card.radius * 0.75))}px`,
    "--lp-border": d.card.borderWidth ? `${d.card.borderWidth}px solid ${d.card.borderColor}` : "0 solid transparent",
    "--lp-border-color": d.card.borderColor,
    "--lp-shadow": SHADOWS[d.card.shadow](d),
    "--lp-pad": PADDING[d.card.padding],
    "--lp-width": layoutWidth,
    "--lp-btn": d.buttons.color,
    "--lp-btn-fg": d.buttons.textColor,
    "--lp-btn-radius": radius,
    "--lp-avatar": `${AVATAR_SIZES[d.avatar.size]}px`,
    "--lp-ring": d.avatar.ring ? d.avatar.ringColor : "transparent",
    "--lp-cover-from": d.background.from,
    "--lp-cover-via": d.background.via,
    "--lp-cover-to": d.background.to,
    color: d.text.color,
    fontFamily: getFont(d.text.bodyFont).stack,
    textAlign: d.text.align,
  } as CSSProperties;
}
