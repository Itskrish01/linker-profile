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
      if (b.type === "link" && (b.featured || b.image)) return "2x2";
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
