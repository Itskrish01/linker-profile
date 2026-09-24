import { providers } from "./constants";
import type { BentoConfig, BentoSize, BentoTile, BentoTileStyle, Block, ProfileDoc, SocialLink } from "./types";

/* ================================================================== */
/*  Bento — a bento.me-style page: a profile column + a grid of tiles. */
/* ================================================================== */

export const BENTO_VERSION = 2;

export const DEFAULT_BENTO: BentoConfig = {
  v: BENTO_VERSION,
  columns: 4,
  gap: 40,
  radius: 26,
  tileStyle: "clean",
  brandColors: true,
  showViews: false,
  tiles: [],
};

/**
 * Tile footprints. `rows` is measured in half-cells: a square is 2 rows and
 * a bar is 1, so two bars stack to exactly the height of one square.
 */
export const BENTO_SIZES: { id: BentoSize; label: string; cols: number; rows: number }[] = [
  { id: "1x1", label: "Small", cols: 1, rows: 2 },
  { id: "2x1", label: "Wide", cols: 2, rows: 2 },
  { id: "1x2", label: "Tall", cols: 1, rows: 4 },
  { id: "2x2", label: "Large", cols: 2, rows: 4 },
  { id: "bar", label: "Bar", cols: 2, rows: 1 },
];

export const TILE_STYLES: { id: BentoTileStyle; label: string }[] = [
  { id: "clean", label: "Clean" },
  { id: "glass", label: "Glass" },
  { id: "outline", label: "Outline" },
  { id: "theme", label: "Theme" },
];

export type BentoDevice = "desktop" | "mobile";

export type BentoContent =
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
  return { id, size, mobileSize: "", image: "", color: "", caption: "", hidden: false, ...patch };
}

export const blockTileId = (blockId: string) => `b:${blockId}`;
export const socialTileId = (socialId: string) => `s:${socialId}`;

/** Sensible default footprint for a piece of content. */
export function defaultSize(content: BentoContent): BentoSize {
  switch (content.kind) {
    case "status":
      return "2x1";
    case "location":
      return "2x1";
    case "work":
    case "views":
      return "1x1";
    case "social": {
      const p = content.social.provider;
      return p === "github" || p === "youtube" ? "2x1" : "1x1";
    }
    case "block": {
      const b = content.block;
      switch (b.type) {
        case "image":
          return "2x2";
        case "youtube":
        case "spotify":
        case "map":
          return "2x1";
        case "text":
          return "1x1";
        case "link":
          return b.featured ? (b.image ? "2x2" : "2x1") : "1x1";
        default:
          return "2x1";
      }
    }
  }
}

function blockHasContent(b: Block): boolean {
  switch (b.type) {
    case "header":
      return !!b.title.trim();
    case "map":
      return !!b.title.trim() || typeof b.lat === "number";
    default:
      return !!(b.title.trim() || b.url.trim());
  }
}

/** Every piece of content that can appear as a tile, keyed by tile id. */
function contentMap(profile: ProfileDoc, editing: boolean): Map<string, BentoContent> {
  const map = new Map<string, BentoContent>();
  if (profile.status.text || profile.available) map.set("status", { kind: "status" });
  for (const b of profile.blocks) {
    if (!b.enabled || b.type === "divider") continue;
    if (!editing && !blockHasContent(b)) continue;
    map.set(blockTileId(b.id), { kind: "block", block: b });
  }
  for (const s of profile.socials) if (s.value.trim()) map.set(socialTileId(s.id), { kind: "social", social: s });
  if (profile.location) map.set("location", { kind: "location" });
  if (profile.work) map.set("work", { kind: "work" });
  if (profile.bento.showViews) map.set("views", { kind: "views" });
  return map;
}

/**
 * Merge the saved tile order/sizes with the profile's current content:
 * tiles whose content was removed are dropped; new content is appended.
 * `editing` keeps empty blocks (a fresh note) so they can be filled in.
 */
export function resolveBentoTiles(profile: ProfileDoc, includeHidden = false, editing = false): ResolvedTile[] {
  const content = contentMap(profile, editing);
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

const LEGACY_SIZES: Record<string, BentoSize> = { "4x1": "2x1", "4x2": "2x2" };
const SIZE_IDS = new Set<string>(BENTO_SIZES.map((s) => s.id));

function toSize(v: unknown, fallback: BentoSize): BentoSize {
  if (typeof v !== "string") return fallback;
  if (SIZE_IDS.has(v)) return v as BentoSize;
  return LEGACY_SIZES[v] ?? fallback;
}

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/**
 * Coerce a stored config. Version-1 configs (the old tile grid) keep their
 * order, sizes, images and hidden flags; their spacing/style reset to the
 * bento.me defaults and the old profile tile is dropped (the profile now
 * lives in its own column).
 */
export function normalizeBento(raw: unknown): BentoConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Omit<BentoConfig, "tileStyle">> & { tileStyle?: string };
  const current = r.v === BENTO_VERSION;
  const styles = new Set<string>(TILE_STYLES.map((s) => s.id));
  const tileStyle: BentoTileStyle = current && styles.has(r.tileStyle ?? "")
    ? (r.tileStyle as BentoTileStyle)
    : r.tileStyle === "glass" || r.tileStyle === "outline"
      ? r.tileStyle
      : "clean";
  const tiles: BentoTile[] = [];
  if (Array.isArray(r.tiles)) {
    for (const t of r.tiles as Partial<BentoTile>[]) {
      if (!t || typeof t.id !== "string" || t.id === "profile") continue;
      const size = toSize(t.size, "1x1");
      const mobile = t.mobileSize ? toSize(t.mobileSize, size) : "";
      const lat = num(t.lat);
      const lng = num(t.lng);
      tiles.push(
        newTile(t.id, size, {
          mobileSize: mobile === size ? "" : mobile,
          image: typeof t.image === "string" ? t.image : "",
          color: typeof t.color === "string" ? t.color : "",
          caption: typeof t.caption === "string" ? t.caption : "",
          hidden: Boolean(t.hidden),
          ...(lat !== undefined && lng !== undefined ? { lat, lng, zoom: num(t.zoom) ?? 11 } : {}),
        })
      );
    }
  }
  return {
    v: BENTO_VERSION,
    columns: r.columns === 3 ? 3 : 4,
    gap: current && typeof r.gap === "number" ? Math.min(56, Math.max(8, r.gap)) : DEFAULT_BENTO.gap,
    radius: current && typeof r.radius === "number" ? Math.min(40, Math.max(0, r.radius)) : DEFAULT_BENTO.radius,
    tileStyle,
    brandColors: r.brandColors !== false,
    showViews: current ? Boolean(r.showViews) : false,
    tiles,
  };
}

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

export function sizeInfo(size: BentoSize) {
  return BENTO_SIZES.find((s) => s.id === size) ?? BENTO_SIZES[0];
}

/** The size a tile uses on a device (phones fall back to the desktop size). */
export function tileSize(tile: BentoTile, device: BentoDevice): BentoSize {
  return device === "mobile" && tile.mobileSize ? tile.mobileSize : tile.size;
}

/** Section titles always span the full row and have no tile surface. */
export function isHeaderContent(c: BentoContent): boolean {
  return c.kind === "block" && c.block.type === "header";
}

/** Whether the tile can carry its own cover/background image. */
export function supportsImage(c: BentoContent): boolean {
  if (c.kind === "block") return c.block.type === "link" || c.block.type === "image" || c.block.type === "text";
  return c.kind === "social" || c.kind === "status" || c.kind === "work";
}

/** Whether the size of the tile can be changed. */
export function supportsResize(c: BentoContent): boolean {
  return !isHeaderContent(c);
}

/** Grid spans (columns × half-cell rows) for a tile on a device. */
export function tileSpans(tile: BentoTile, content: BentoContent, device: BentoDevice, columns: 3 | 4) {
  if (isHeaderContent(content)) return { cols: device === "desktop" ? columns : 2, rows: 1 };
  const s = sizeInfo(tileSize(tile, device));
  return { cols: Math.min(2, s.cols), rows: s.rows };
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
  const vsWhite = 1.05 / (L + 0.05);
  const vsDark = (L + 0.05) / 0.053;
  return vsWhite >= vsDark * 0.7 ? light : dark;
}

/** Pastel note colours, bento.me style ("" = the tile colour). */
export const NOTE_COLORS: { value: string; label: string }[] = [
  { value: "", label: "Tile" },
  { value: "#fff4c2", label: "Lemon" },
  { value: "#ffe1d6", label: "Peach" },
  { value: "#ffdce8", label: "Pink" },
  { value: "#e9e1ff", label: "Lilac" },
  { value: "#dcecff", label: "Sky" },
  { value: "#d9f5e4", label: "Mint" },
  { value: "#f1efe9", label: "Stone" },
  { value: "#17181a", label: "Ink" },
];

/* ------------------------------------------------------------------ */
/*  Editing helpers                                                    */
/* ------------------------------------------------------------------ */

/** The complete ordered tile list (hidden and empty included) — what gets persisted. */
export function fullTileList(profile: ProfileDoc): BentoTile[] {
  return resolveBentoTiles(profile, true, true).map((r) => r.tile);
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

const BLOCK_KINDS: Record<Block["type"], string> = {
  link: "Link",
  header: "Section title",
  text: "Note",
  youtube: "Video",
  spotify: "Spotify",
  image: "Image",
  divider: "Divider",
  map: "Map",
};

/** Human label for a tile, used by the editor. */
export function tileLabel(content: BentoContent, profile: ProfileDoc): { kind: string; title: string } {
  switch (content.kind) {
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
      const kind = BLOCK_KINDS[b.type] ?? "Block";
      return { kind, title: b.title || b.url || kind };
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Pasted URLs → tiles                                                */
/* ------------------------------------------------------------------ */

/** Turn user input into an absolute http(s) URL, or null if it isn't one. */
export function normalizeUrl(raw: string): string | null {
  let s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  if (!/^https?:\/\//i.test(s)) {
    if (!/^[\w-]+(\.[\w-]+)+([/?#:]|$)/.test(s)) return null;
    s = `https://${s}`;
  }
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    return u.href;
  } catch {
    return null;
  }
}

const bareHost = (h: string) => h.toLowerCase().replace(/^(www\.|m\.|mobile\.)/, "");

/** Paths on social sites that aren't profiles. */
const RESERVED = new Set(
  [
    "about", "account", "accounts", "explore", "features", "home", "i", "intent", "login", "logout", "marketplace", "messages",
    "notifications", "p", "pricing", "reel", "reels", "search", "settings", "share", "sharer", "signup", "stories", "topics",
    "trending", "tv", "watch", "hashtag", "direct", "orgs", "sponsors", "collections", "new", "directory", "videos", "events",
    "groups", "pages", "help", "privacy", "terms", "shorts", "playlist", "channel", "c", "results", "feed", "jobs", "company", "school",
  ].map((s) => s.toLowerCase())
);

interface SocialRule {
  provider: string;
  host: string;
  path: string;
}

let rules: SocialRule[] | null = null;
function socialRules(): SocialRule[] {
  if (rules) return rules;
  rules = [];
  for (const p of providers) {
    if (!/^https:\/\//.test(p.url) || p.url.includes("?")) continue;
    try {
      const u = new URL(p.url);
      // twitter.com links become X tiles.
      if (p.value === "twitter") continue;
      rules.push({ provider: p.value, host: bareHost(u.hostname), path: u.pathname.toLowerCase() });
    } catch {
      /* ignore */
    }
  }
  rules.push({ provider: "x", host: "twitter.com", path: "/" });
  // Longest path prefixes first so "/user/" wins over "/".
  rules.sort((a, b) => b.path.length - a.path.length);
  return rules;
}

/** Profile sites that live on a subdomain: you.substack.com etc. */
const SUBDOMAIN_PROVIDERS: [string, string][] = [
  ["substack.com", "substack"],
  ["hashnode.dev", "hashnode"],
  ["itch.io", "itchio"],
  ["bandcamp.com", "bandcamp"],
  ["gumroad.com", "gumroad"],
  ["notion.site", "notion"],
];

/** If `url` is a profile on a known platform, the provider + handle/value. */
export function detectSocial(url: string): { provider: string; value: string } | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = bareHost(u.hostname);
  for (const [base, provider] of SUBDOMAIN_PROVIDERS) {
    if (host.endsWith(`.${base}`) && host.split(".").length === base.split(".").length + 1 && (u.pathname === "/" || u.pathname === "")) {
      return { provider, value: `https://${host}` };
    }
  }
  const path = decodeURIComponent(u.pathname);
  for (const r of socialRules()) {
    if (host !== r.host || !path.toLowerCase().startsWith(r.path)) continue;
    const rest = path.slice(r.path.length).replace(/\/+$/, "");
    if (!rest) continue;
    const segs = rest.split("/").filter(Boolean);
    const handle = segs[0]?.replace(/^@/, "") ?? "";
    // "@handle" style sites allow a trailing tab (youtube.com/@x/videos).
    const allowTail = r.path.endsWith("@");
    if (!handle || (segs.length > 1 && !allowTail)) continue;
    if (RESERVED.has(handle.toLowerCase()) && !r.path.endsWith("@")) continue;
    if (!/^[\w.\-~$%+]+$/.test(handle)) continue;
    return { provider: r.provider, value: handle };
  }
  return null;
}

function youtubeVideoId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = bareHost(u.hostname);
    if (host === "youtu.be") return u.pathname.slice(1) || null;
    if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
    if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) return u.pathname.split("/")[2] || null;
    if (u.pathname === "/watch") return u.searchParams.get("v");
    return null;
  } catch {
    return null;
  }
}

function isSpotifyEmbeddable(url: string): boolean {
  try {
    const u = new URL(url);
    if (bareHost(u.hostname) !== "open.spotify.com") return false;
    const parts = u.pathname.split("/").filter(Boolean).filter((p) => !p.startsWith("intl-"));
    return parts.length >= 2 && ["track", "album", "playlist", "episode", "show", "artist"].includes(parts[0]);
  } catch {
    return false;
  }
}

export type UrlKind =
  | { kind: "social"; provider: string; value: string }
  | { kind: "youtube" }
  | { kind: "spotify" }
  | { kind: "image" }
  | { kind: "link" };

/** What kind of tile a pasted URL should become. */
export function classifyUrl(url: string): UrlKind {
  if (youtubeVideoId(url)) return { kind: "youtube" };
  const social = detectSocial(url);
  if (social) return { kind: "social", ...social };
  if (isSpotifyEmbeddable(url)) return { kind: "spotify" };
  if (/\.(png|jpe?g|webp|gif|avif)(\?\S*)?$/i.test(url)) return { kind: "image" };
  return { kind: "link" };
}
