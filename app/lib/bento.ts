import type { BentoConfig, BentoSize, BentoTile, Block, ProfileDoc, SocialLink } from "./types";

export const DEFAULT_BENTO: BentoConfig = {
  columns: 4,
  gap: 12,
  radius: 24,
  tileStyle: "solid",
  brandColors: true,
  tiles: [],
};

export const BENTO_SIZES: { id: BentoSize; label: string; cols: number; rows: number }[] = [
  { id: "1x1", label: "Small", cols: 1, rows: 1 },
  { id: "2x1", label: "Wide", cols: 2, rows: 1 },
  { id: "1x2", label: "Tall", cols: 1, rows: 2 },
  { id: "2x2", label: "Large", cols: 2, rows: 2 },
  { id: "4x1", label: "Banner", cols: 4, rows: 1 },
  { id: "4x2", label: "Hero", cols: 4, rows: 2 },
];

export type BentoContent =
  | { kind: "profile" }
  | { kind: "status" }
  | { kind: "location" }
  | { kind: "work" }
  | { kind: "views" }
  | { kind: "block"; block: Block }
  | { kind: "social"; social: SocialLink };

export interface ResolvedTile {
  tile: BentoTile;
  content: BentoContent;
}

export function newTile(id: string, size: BentoSize, patch: Partial<BentoTile> = {}): BentoTile {
  return { id, size, image: "", color: "", caption: "", hidden: false, ...patch };
}

/** Sensible default footprint for a piece of content. */
export function defaultSize(content: BentoContent): BentoSize {
  switch (content.kind) {
    case "profile":
      return "2x2";
    case "status":
      return "2x1";
    case "location":
    case "work":
    case "views":
    case "social":
      return "1x1";
    case "block": {
      const b = content.block;
      if (b.type === "header" || b.type === "divider") return "4x1";
      if (b.type === "image" || b.type === "youtube") return "2x2";
      if (b.type === "link") return b.featured ? "2x2" : b.image ? "2x1" : "1x1";
      return "2x1";
    }
  }
}

/** Every piece of content that can appear as a tile, keyed by tile id. */
function contentMap(profile: ProfileDoc): Map<string, BentoContent> {
  const map = new Map<string, BentoContent>();
  map.set("profile", { kind: "profile" });
  if (profile.status.text || profile.available) map.set("status", { kind: "status" });
  if (profile.location) map.set("location", { kind: "location" });
  if (profile.work) map.set("work", { kind: "work" });
  if (profile.design.extras.showViews) map.set("views", { kind: "views" });
  for (const b of profile.blocks) {
    if (!b.enabled || b.type === "divider") continue;
    if (b.type !== "header" && !b.title.trim() && !b.url.trim()) continue;
    map.set(`b:${b.id}`, { kind: "block", block: b });
  }
  if (profile.design.socials.position !== "hidden") {
    for (const s of profile.socials) if (s.value.trim()) map.set(`s:${s.id}`, { kind: "social", social: s });
  }
  return map;
}

/**
 * Merge the saved tile order/sizes with the profile's current content:
 * tiles whose content was removed are dropped; new content is appended in
 * a natural order (profile, status, facts, links, socials).
 */
export function resolveBentoTiles(profile: ProfileDoc, includeHidden = false): ResolvedTile[] {
  const content = contentMap(profile);
  const seen = new Set<string>();
  const out: ResolvedTile[] = [];
  for (const tile of profile.bento.tiles) {
    const c = content.get(tile.id);
    if (!c || seen.has(tile.id)) continue;
    seen.add(tile.id);
    if (tile.hidden && !includeHidden) continue;
    out.push({ tile, content: c });
  }
  for (const [id, c] of content) {
    if (seen.has(id)) continue;
    out.push({ tile: newTile(id, defaultSize(c)), content: c });
  }
  return out;
}

export function normalizeBento(raw: unknown): BentoConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<BentoConfig>;
  const sizes = new Set(BENTO_SIZES.map((s) => s.id));
  return {
    columns: r.columns === 3 ? 3 : 4,
    gap: typeof r.gap === "number" ? Math.min(32, Math.max(0, r.gap)) : DEFAULT_BENTO.gap,
    radius: typeof r.radius === "number" ? Math.min(48, Math.max(0, r.radius)) : DEFAULT_BENTO.radius,
    tileStyle: r.tileStyle === "glass" || r.tileStyle === "outline" ? r.tileStyle : "solid",
    brandColors: r.brandColors !== false,
    tiles: Array.isArray(r.tiles)
      ? r.tiles
          .filter((t): t is BentoTile => !!t && typeof t.id === "string")
          .map((t) => newTile(t.id, sizes.has(t.size) ? t.size : "1x1", {
            image: typeof t.image === "string" ? t.image : "",
            color: typeof t.color === "string" ? t.color : "",
            caption: typeof t.caption === "string" ? t.caption : "",
            hidden: Boolean(t.hidden),
          }))
      : [],
  };
}

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

export function sizeInfo(size: BentoSize) {
  return BENTO_SIZES.find((s) => s.id === size) ?? BENTO_SIZES[0];
}

/** Section headers always span the full row at a short height. */
export function isHeaderContent(c: BentoContent): boolean {
  return c.kind === "block" && c.block.type === "header";
}

/** Whether the tile can carry its own background image. */
export function supportsImage(c: BentoContent): boolean {
  return !(c.kind === "block" && (c.block.type === "header" || c.block.type === "spotify"));
}

/** Whether the size of the tile can be changed. */
export function supportsResize(c: BentoContent): boolean {
  return !isHeaderContent(c);
}

/**
 * Grid-cell spans for a tile. Rows are measured in quarter-cells so that
 * headers can be short while regular tiles stay square: a 1-row tile spans
 * 4 row units, a 2-row tile spans 8, a header spans 1.
 */
export function tileSpans(tile: BentoTile, content: BentoContent, columns: 3 | 4) {
  if (isHeaderContent(content)) return { narrow: 2, wide: columns, rows: 1 };
  const s = sizeInfo(tile.size);
  return { narrow: Math.min(2, s.cols), wide: Math.min(columns, s.cols), rows: s.rows * 4 };
}

/* ------------------------------------------------------------------ */
/*  Colour                                                             */
/* ------------------------------------------------------------------ */

const HEX6 = /^#?([0-9a-f]{6})$/i;
const HEX3 = /^#?([0-9a-f]{3})$/i;

export function parseHex(hex: string): [number, number, number] | null {
  const h = hex.trim();
  const m6 = h.match(HEX6);
  const m3 = m6 ? null : h.match(HEX3);
  const v = m6 ? m6[1] : m3 ? m3[1].split("").map((c) => c + c).join("") : null;
  if (!v) return null;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

/** WCAG relative luminance (0–1) of a hex colour; null if unparseable. */
export function luminance(hex: string): number | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Near-black or white, whichever reads better on `bg`. */
export function readableOn(bg: string, dark = "#0a0a0a", light = "#ffffff"): string {
  const L = luminance(bg);
  if (L === null) return dark;
  // Contrast against white vs. against near-black (L≈0.003).
  const vsWhite = 1.05 / (L + 0.05);
  const vsDark = (L + 0.05) / 0.053;
  return vsWhite >= vsDark * 0.7 ? light : dark;
}

/* ------------------------------------------------------------------ */
/*  Editing helpers                                                    */
/* ------------------------------------------------------------------ */

/** The complete ordered tile list (hidden included) — what gets persisted. */
export function fullTileList(profile: ProfileDoc): BentoTile[] {
  return resolveBentoTiles(profile, true).map((r) => r.tile);
}

/** A new BentoConfig with one tile patched (unsaved tiles are materialised). */
export function patchBentoTile(profile: ProfileDoc, id: string, patch: Partial<BentoTile>): BentoConfig {
  return { ...profile.bento, tiles: fullTileList(profile).map((t) => (t.id === id ? { ...t, ...patch, id: t.id } : t)) };
}

/** Move `activeId` to the position of `overId` within the full list. */
export function moveBentoTile(profile: ProfileDoc, activeId: string, overId: string): BentoConfig {
  const tiles = fullTileList(profile);
  const from = tiles.findIndex((t) => t.id === activeId);
  const to = tiles.findIndex((t) => t.id === overId);
  if (from < 0 || to < 0 || from === to) return profile.bento;
  const next = tiles.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return { ...profile.bento, tiles: next };
}

/** Human label for a tile, used by the editor. */
export function tileLabel(content: BentoContent, profile: ProfileDoc): { kind: string; title: string } {
  switch (content.kind) {
    case "profile":
      return { kind: "Profile", title: profile.displayName || `@${profile.username}` };
    case "status":
      return { kind: "Status", title: profile.status.text || "Available for work" };
    case "location":
      return { kind: "Location", title: profile.location };
    case "work":
      return { kind: "Work", title: profile.work };
    case "views":
      return { kind: "Views", title: "Profile views" };
    case "social":
      return { kind: "Social", title: content.social.provider };
    case "block": {
      const b = content.block;
      const kinds: Record<string, string> = {
        link: "Link", header: "Header", text: "Note", youtube: "YouTube", spotify: "Spotify", image: "Image", divider: "Divider",
      };
      return { kind: kinds[b.type] ?? "Block", title: b.title || b.url || kinds[b.type] || "Block" };
    }
  }
}

/**
 * Apply a new order for the *visible* tiles, keeping hidden tiles in their
 * slots of the full list (so restoring one puts it back where it was).
 */
export function reorderVisible(profile: ProfileDoc, visibleOrder: string[]): BentoConfig {
  const tiles = fullTileList(profile);
  const byId = new Map(tiles.map((t) => [t.id, t]));
  const queue = visibleOrder.filter((id) => byId.has(id) && !byId.get(id)!.hidden);
  const queued = new Set(queue);
  let i = 0;
  const next = tiles.map((t) => (!t.hidden && queued.has(t.id) ? byId.get(queue[i++])! : t));
  return { ...profile.bento, tiles: next };
}
