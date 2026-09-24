/*
 * Open Graph image renderer (1200×630 PNG) for Linker Profile share previews.
 *
 *   JSX ──satori──▶ SVG ──resvg──▶ PNG
 *
 * - renderProfileOg:   a premium mini version of the person's card, in their theme.
 * - renderHomeOg:      the marketing image (also written to public/og.png).
 * - renderUnclaimedOg: "/name is still free." for usernames nobody owns yet.
 *
 * Notes
 * - satori only understands flexbox and a subset of CSS, so page backgrounds
 *   (gradients, mesh, aurora blobs, patterns, photos) are drawn as one
 *   full-bleed SVG <img>. Anything blur-heavy (aurora, frosted glass, big soft
 *   shadows) is pre-rasterised at low resolution: resvg's Gaussian blur is the
 *   slow part and soft content looks identical when upscaled.
 * - Avoid negative box-shadow spreads in satori markup: satori turns them into
 *   negative stroke widths and resvg 2.6 *panics* (aborting the process).
 * - Images: resvg 2.6 decodes PNG, JPEG and GIF but NOT WebP (which is what
 *   Linker Profile uploads). Remote images are routed through Netlify Image CDN
 *   (`/.netlify/images?…&fm=png`) when the caller passes the site origin;
 *   anything still undecodable falls back to an initials avatar / the plain
 *   background, so an image never breaks rendering.
 * - Text: Inter + Geist Mono are embedded (see og-fonts.ts). Emoji come from
 *   Twemoji and other scripts (CJK, Cyrillic, Arabic…) from Google Fonts, both
 *   fetched on demand; anything that can't be loaded is stripped from the text
 *   and the image re-laid out, so there is never tofu.
 */
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { deflateSync } from "node:zlib";
import type { ReactNode } from "react";
import { ogFonts } from "./og-fonts.ts";
import { getFont } from "../../app/lib/fonts";
import type { Block, DesignConfig, ProfileDoc } from "../../app/lib/types";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface OgRenderOptions {
  /**
   * Site origin (e.g. "https://linker-profile.example"). When set, remote images are
   * resized and transcoded to PNG/JPEG by Netlify Image CDN, which is what
   * makes WebP avatars render.
   */
  origin?: string;
}

/* ------------------------------------------------------------------ */
/*  Design tokens for the marketing images ("warm cream laboratory")   */
/* ------------------------------------------------------------------ */

const INK = "#0a0a0a";
const FOG = "#858585";
const DOVE = "#d5d9e2";
const CREAM = "#f9f8f6";
const PAPER = "#ffffff";
const CHARCOAL = "#151515";
const SPROUT = "#28c840";
const SANS = "Inter";
const MONO = "Geist Mono";

/* ------------------------------------------------------------------ */
/*  Colour helpers (satori has no color-mix)                           */
/* ------------------------------------------------------------------ */

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(input: string): Rgba | null {
  const c = input.trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(c);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) return { r: p[0], g: p[1], b: p[2], a: Number.isFinite(p[3]) ? p[3] : 1 };
  }
  if (c === "white") return { r: 255, g: 255, b: 255, a: 1 };
  if (c === "black") return { r: 0, g: 0, b: 0, a: 1 };
  if (c === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  return null;
}

/** Make sure a user-supplied colour is something satori/resvg understand. */
function safe(color: string | undefined, fallback: string): string {
  return color && parseColor(color) ? color : fallback;
}

function rgba(color: string, alpha: number): string {
  const c = parseColor(color);
  if (!c) return color;
  return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${+(alpha * c.a).toFixed(3)})`;
}

function mix(a: string, b: string, t: number): string {
  const x = parseColor(a);
  const y = parseColor(b);
  if (!x || !y) return a;
  const k = (p: number, q: number) => Math.round(p + (q - p) * t).toString(16).padStart(2, "0");
  return `#${k(x.r, y.r)}${k(x.g, y.g)}${k(x.b, y.b)}`;
}

function luminance(color: string): number {
  const c = parseColor(color);
  if (!c) return 1;
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}

const isDark = (color: string) => luminance(color) < 0.3;

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** The first colour with enough contrast on `bg`, else black/white. */
function readableOn(bg: string, ...candidates: string[]): string {
  for (const c of candidates) if (contrast(c, bg) >= 3) return c;
  return contrast("#ffffff", bg) >= contrast(INK, bg) ? "#ffffff" : INK;
}

/** `fill="…" fill-opacity="…"` for raw SVG (resvg is happiest with plain rgb). */
function svgFill(color: string): string {
  const c = parseColor(color) ?? { r: 0, g: 0, b: 0, a: 1 };
  return `fill="rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})" fill-opacity="${+c.a.toFixed(3)}"`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const svgData = (svg: string) => `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(svg))}`;

/* ------------------------------------------------------------------ */
/*  Text helpers                                                        */
/* ------------------------------------------------------------------ */

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
const graphemes = (s: string): string[] => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : [...s]);

function clip(s: string, max: number): string {
  const g = graphemes(s.replace(/\s+/g, " ").trim());
  return g.length > max ? g.slice(0, max - 1).join("").trimEnd() + "…" : g.join("");
}

export function compactNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0";
  if (n < 1000) return String(Math.floor(n));
  for (const [v, u] of [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ] as const) {
    if (n >= v) {
      const x = n / v;
      return (x < 10 ? Math.floor(x * 10) / 10 : Math.floor(x)).toString() + u;
    }
  }
  return String(n);
}

/** Rough rendered width in px (Inter ≈ 0.56em per char, Geist Mono 0.6em; CJK ≈ 1em). */
function textWidth(s: string, size: number, mono = false, tracking = 0): number {
  let w = 0;
  for (const g of graphemes(s)) w += /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(g) || EMOJI_RE.test(g) ? 1 : (mono ? 0.6 : 0.56) + tracking;
  return w * size;
}

/** Initials from the first two words that contain a letter or digit. */
function monogram(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((w) => graphemes(w).find((g) => /[\p{L}\p{N}]/u.test(g)))
    .filter((g): g is string => !!g);
  // CJK names read best with a single character.
  if (letters[0] && /[\p{scx=Han}\p{scx=Hangul}\p{scx=Hira}\p{scx=Kana}]/u.test(letters[0])) return letters[0];
  return (letters.slice(0, 2).join("") || "?").toUpperCase();
}

/* ------------------------------------------------------------------ */
/*  Network helpers                                                     */
/* ------------------------------------------------------------------ */

async function fetchWithTimeout(url: string, ms: number, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBytes(url: string, maxBytes: number, timeoutMs: number, accept = "image/png,image/jpeg,image/gif,image/*;q=0.8"): Promise<Uint8Array | null> {
  try {
    const res = await fetchWithTimeout(url, timeoutMs, { headers: { accept } });
    if (!res.ok || !res.body) return null;
    if (Number(res.headers.get("content-length") || 0) > maxBytes) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    const out = new Uint8Array(size);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.byteLength;
    }
    return out;
  } catch {
    return null;
  }
}

/** Small bounded cache for warm function instances. */
function remember<V>(map: Map<string, V>, key: string, value: V, max = 300): V {
  if (map.size >= max) map.delete(map.keys().next().value as string);
  map.set(key, value);
  return value;
}

/* ------------------------------------------------------------------ */
/*  Emoji (Twemoji) and non-latin scripts (Google Fonts)               */
/* ------------------------------------------------------------------ */

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;

/** Twemoji file name: code points joined by "-", minus FE0F unless it's a ZWJ sequence. */
function twemojiCode(emoji: string): string {
  const s = emoji.includes("\u200d") ? emoji : emoji.replace(/\ufe0f/g, "");
  return Array.from(s, (ch) => ch.codePointAt(0)!.toString(16)).join("-");
}

const emojiCache = new Map<string, Promise<string | null>>();

function loadEmoji(emoji: string): Promise<string | null> {
  const code = twemojiCode(emoji);
  const hit = emojiCache.get(code);
  if (hit) return hit;
  const job = (async () => {
    const bytes = await fetchBytes(`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${code}.svg`, 200_000, 2000, "image/svg+xml");
    if (!bytes) return null;
    const svg = new TextDecoder().decode(bytes);
    return svg.includes("<svg") ? svgData(svg) : null;
  })();
  return remember(emojiCache, code, job, 500);
}

/** Google Fonts families for the scripts satori reports (same map @vercel/og uses). */
const SCRIPT_FONTS: Record<string, string> = {
  "ja-JP": "Noto Sans JP",
  "ko-KR": "Noto Sans KR",
  "zh-CN": "Noto Sans SC",
  "zh-TW": "Noto Sans TC",
  "zh-HK": "Noto Sans HK",
  "th-TH": "Noto Sans Thai",
  "bn-IN": "Noto Sans Bengali",
  "ar-AR": "Noto Sans Arabic",
  "ta-IN": "Noto Sans Tamil",
  "ml-IN": "Noto Sans Malayalam",
  "he-IL": "Noto Sans Hebrew",
  "te-IN": "Noto Sans Telugu",
  devanagari: "Noto Sans Devanagari",
  kannada: "Noto Sans Kannada",
  symbol: "Noto Sans Symbols",
  math: "Noto Sans Math",
  unknown: "Noto Sans",
};

type LoadedFont = { name: string; data: ArrayBuffer; weight: 400 | 600; style: "normal"; lang?: string };
const scriptFontCache = new Map<string, Promise<LoadedFont[]>>();

/** Fetch a subset of a Noto family containing just `text` (400 + 600) as TTF. */
function loadScriptFont(languageCodes: string, text: string): Promise<LoadedFont[]> {
  // satori may report several candidate locales, e.g. "ja-JP|zh-CN|zh-TW|zh-HK" for Han.
  const languageCode = languageCodes.split("|").find((c) => c in SCRIPT_FONTS);
  const family = languageCode && SCRIPT_FONTS[languageCode];
  if (!languageCode || !family) return Promise.resolve([]);
  const key = `${languageCode}|${text}`;
  const hit = scriptFontCache.get(key);
  if (hit) return hit;
  const job = (async () => {
    try {
      const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@400;600&text=${encodeURIComponent(text)}`;
      // No browser UA → Google serves TrueType, which satori can read.
      const res = await fetchWithTimeout(url, 2500);
      if (!res.ok) return [];
      const css = await res.text();
      const faces = [...css.matchAll(/font-weight:\s*(\d+);[^}]*?src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/g)];
      const fonts = await Promise.all(
        faces.map(async ([, weight, src]): Promise<LoadedFont | null> => {
          const bytes = await fetchBytes(src, 3_000_000, 2500, "*/*");
          if (!bytes) return null;
          const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
          return { name: `${family} ${languageCode}`, data, weight: Number(weight) >= 500 ? 600 : 400, style: "normal", ...(languageCode === "unknown" ? {} : { lang: languageCode }) };
        })
      );
      return fonts.filter((f): f is LoadedFont => !!f);
    } catch {
      return [];
    }
  })();
  return remember(scriptFontCache, key, job);
}

/**
 * Per-render text cleaner: drops emoji that failed to load and characters no
 * font could provide (collected during a first satori pass).
 */
class TextCleaner {
  readonly missing = new Set<string>();
  private emoji = new Map<string, string | null>();

  async preload(texts: string[]): Promise<void> {
    const set = new Set<string>();
    for (const t of texts) for (const g of graphemes(t || "")) if (EMOJI_RE.test(g)) set.add(g);
    await Promise.all([...set].slice(0, 40).map(async (g) => this.emoji.set(twemojiCode(g), await loadEmoji(g))));
  }

  clean = (s: string): string => {
    if (!s) return "";
    return graphemes(s)
      .filter((g) => {
        if (EMOJI_RE.test(g)) return !!this.emoji.get(twemojiCode(g));
        return ![...g].some((ch) => this.missing.has(ch));
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  };

  loadAdditionalAsset = async (languageCode: string, segment: string): Promise<string | LoadedFont[]> => {
    if (languageCode === "emoji") {
      const code = twemojiCode(segment);
      const img = this.emoji.has(code) ? this.emoji.get(code) : await loadEmoji(segment);
      if (img) return img;
    } else {
      const fonts = await loadScriptFont(languageCode, segment);
      if (fonts.length) return fonts;
    }
    for (const ch of segment) if (!/\s/.test(ch)) this.missing.add(ch);
    return [];
  };
}

/* ------------------------------------------------------------------ */
/*  Remote images → data URLs resvg can decode                          */
/* ------------------------------------------------------------------ */

type ImageKind = "png" | "jpeg" | "gif" | "webp" | "svg" | "other";

function sniff(b: Uint8Array): ImageKind {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "gif";
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP") return "webp";
  const head = new TextDecoder().decode(b.subarray(0, 256)).trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return "other";
}

const DECODABLE: Partial<Record<ImageKind, string>> = { png: "image/png", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml" };

/** Cheap truncation check: resvg silently drops broken images, leaving a hole. */
function looksComplete(b: Uint8Array, kind: ImageKind): boolean {
  let end = b.length;
  while (end > 0 && b[end - 1] === 0) end--; // tolerate zero padding
  const tail = (n: number) => b.subarray(Math.max(0, end - n), end);
  if (kind === "png") return String.fromCharCode(...tail(8).subarray(0, 4)) === "IEND";
  if (kind === "jpeg") return tail(2)[0] === 0xff && tail(2)[1] === 0xd9;
  if (kind === "gif") return tail(1)[0] === 0x3b;
  return true;
}

function toDataUrl(bytes: Uint8Array): string | null {
  const kind = sniff(bytes);
  const mime = DECODABLE[kind];
  return mime && looksComplete(bytes, kind) ? `data:${mime};base64,${toBase64(bytes)}` : null;
}

function publicHttpUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const privateHost =
    h === "localhost" ||
    /\.(localhost|local|internal)$/.test(h) ||
    /^(127|10|0)\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h) ||
    h === "::1" ||
    /^f[cd][0-9a-f]{0,2}:/.test(h) ||
    /^fe80:/.test(h);
  return privateHost ? null : u;
}

interface ImageRequest {
  src: string;
  width: number;
  height: number;
  /** PNG keeps transparency (avatars); JPEG is smaller for photos. */
  format: "png" | "jpg";
  maxBytes: number;
}

/**
 * Resolve an image (https URL or data: URL) to a data URL resvg can draw, or
 * null. Remote images go through Netlify Image CDN first (resized + converted,
 * which handles WebP/AVIF); if that isn't available we fetch the original and
 * keep it only if it is already PNG/JPEG/GIF/SVG.
 */
async function loadImage(req: ImageRequest, opts: OgRenderOptions): Promise<string | null> {
  const src = req.src.trim();
  if (!src) return null;
  try {
    if (src.startsWith("data:")) {
      const m = /^data:([^;,]*)((?:;[^;,]*)*),(.*)$/s.exec(src);
      if (!m || !m[2].includes(";base64") || m[3].length > req.maxBytes * 1.4) return null;
      // Inline WebP (the app's offline upload fallback) can't be decoded here → null.
      return toDataUrl(fromBase64(m[3]));
    }
    const url = publicHttpUrl(src);
    if (!url) return null;
    if (opts.origin) {
      const cdn = new URL("/.netlify/images", opts.origin);
      cdn.searchParams.set("url", url.href);
      cdn.searchParams.set("w", String(req.width));
      cdn.searchParams.set("h", String(req.height));
      cdn.searchParams.set("fit", "cover");
      cdn.searchParams.set("fm", req.format);
      const viaCdn = await fetchBytes(cdn.href, 4_000_000, 3500);
      const data = viaCdn && toDataUrl(viaCdn);
      if (data) return data;
    }
    const direct = await fetchBytes(url.href, req.maxBytes, 3000);
    return direct ? toDataUrl(direct) : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Rasterising helpers                                                 */
/* ------------------------------------------------------------------ */

/** Render an SVG to a PNG data URL at `width` px (used for blur-heavy layers). */
function rasterize(svg: string, width: number): string {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: Math.max(16, Math.round(width)) }, font: { loadSystemFonts: false } }).render().asPng();
  return `data:image/png;base64,${toBase64(new Uint8Array(png.buffer, png.byteOffset, png.byteLength))}`;
}

function FullBleed({ src }: { src: string }) {
  return <img src={src} width={OG_WIDTH} height={OG_HEIGHT} style={{ position: "absolute", left: 0, top: 0, width: OG_WIDTH, height: OG_HEIGHT }} />;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  rotate?: number;
}

interface SoftShadow {
  dx?: number;
  dy?: number;
  blur: number;
  spread?: number;
  color: string;
}

/**
 * CSS-like drop shadows drawn as a separate low-res raster layer. Much faster
 * than satori's blurred box-shadow filters and supports negative spread.
 */
function shadowLayer(box: Box, shadows: SoftShadow[]): string {
  const defs: string[] = [];
  const rects: string[] = [];
  shadows.forEach((sh, i) => {
    const sp = sh.spread ?? 0;
    const w = Math.max(1, box.w + 2 * sp);
    const h = Math.max(1, box.h + 2 * sp);
    const r = Math.max(0, Math.min(box.r + sp, w / 2, h / 2));
    defs.push(`<filter id="s${i}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${Math.max(0.1, sh.blur / 2)}"/></filter>`);
    rects.push(`<rect x="${box.x - sp + (sh.dx ?? 0)}" y="${box.y - sp + (sh.dy ?? 0)}" width="${w}" height="${h}" rx="${r}" ${svgFill(sh.color)} filter="url(#s${i})"/>`);
  });
  const rot = box.rotate ? ` transform="rotate(${box.rotate} ${box.x + box.w / 2} ${box.y + box.h / 2})"` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}"><defs>${defs.join("")}</defs><g${rot}>${rects.join("")}</g></svg>`;
  return rasterize(svg, OG_WIDTH / 4);
}

/* ------------------------------------------------------------------ */
/*  Page backgrounds as SVG                                             */
/* ------------------------------------------------------------------ */

/** The colour a background "reads as" on average (for contrast decisions). */
function backgroundTone(d: DesignConfig): string {
  const b = d.background;
  const base = safe(b.color, "#ffffff");
  const from = safe(b.from, base);
  const via = safe(b.via, from);
  const to = safe(b.to, via);
  if (b.type === "gradient") return mix(mix(from, to, 0.5), via, 0.34);
  if (b.type === "mesh") return mix(base, mix(from, via, 0.5), 0.35);
  if (b.type === "aurora") return mix(base, mix(from, to, 0.5), 0.3);
  if (b.type === "image" && b.dim > 40) return mix(base, "#000000", 0.6);
  return base;
}

function linearGradientSvg(id: string, angle: number, w: number, h: number, stops: string[]): string {
  const a = ((Number.isFinite(angle) ? angle : 180) * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const [cx, cy] = [w / 2, h / 2];
  const s = stops.map((c, i) => `<stop offset="${i / Math.max(1, stops.length - 1)}" stop-color="${esc(c)}"/>`).join("");
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${cx - dx * half}" y1="${cy - dy * half}" x2="${cx + dx * half}" y2="${cy + dy * half}">${s}</linearGradient>`;
}

function patternSvg(d: DesignConfig, s: number): { defs: string; body: string } {
  const c = esc(safe(d.background.patternColor, DOVE));
  const full = `width="100%" height="100%"`;
  const tile = (w: number, h: number, body: string) => ({
    defs: `<pattern id="pt" width="${w * s}" height="${h * s}" patternUnits="userSpaceOnUse"><g transform="scale(${s})">${body}</g></pattern>`,
    body: `<rect ${full} fill="url(#pt)"/>`,
  });
  switch (d.background.pattern) {
    case "grid":
      return tile(28, 28, `<path d="M0 .5H28M.5 0V28" stroke="${c}" stroke-width="1" fill="none"/>`);
    case "diagonal":
      return {
        defs: `<pattern id="pt" width="${14 * s}" height="${14 * s}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${s}" height="${14 * s}" fill="${c}"/></pattern>`,
        body: `<rect ${full} fill="url(#pt)"/>`,
      };
    case "checker":
      return tile(44, 44, `<rect x="22" width="22" height="22" fill="${c}"/><rect y="22" width="22" height="22" fill="${c}"/>`);
    case "plus":
      return tile(32, 32, `<path d="M16 11v10M11 16h10" stroke="${c}" stroke-width="1.5"/>`);
    case "waves":
      return tile(80, 20, `<path d="M0 10 Q 20 0 40 10 T 80 10" fill="none" stroke="${c}" stroke-width="1.5"/>`);
    case "noise":
      return {
        defs: `<filter id="nz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/></filter>`,
        body: `<rect ${full} filter="url(#nz)"/>`,
      };
    case "dots":
    default:
      return tile(18, 18, `<circle cx="9" cy="9" r="1.5" fill="${c}"/>`);
  }
}

/** The page background as a standalone SVG; `blur` > 0 gives the frosted version. */
function backgroundSvg(d: DesignConfig, w: number, h: number, image: string | null, blur = 0): string {
  const b = d.background;
  const base = esc(safe(b.color, "#ffffff"));
  const from = esc(safe(b.from, base));
  const via = esc(safe(b.via, from));
  const to = esc(safe(b.to, via));
  let defs = "";
  let body = `<rect width="${w}" height="${h}" fill="${base}"/>`;

  switch (b.type) {
    case "gradient":
      defs += linearGradientSvg("lg", b.angle, w, h, [from, via, to]);
      body = `<rect width="${w}" height="${h}" fill="url(#lg)"/>`;
      break;
    case "mesh": {
      // Same four spots as the page's radial-gradient mesh.
      const spots: [number, number, string, number][] = [
        [0.12, 0.18, from, 0.55],
        [0.88, 0.12, via, 0.5],
        [0.7, 0.88, to, 0.55],
        [0.2, 0.9, via, 0.45],
      ];
      spots.forEach(([px, py, color, stop], i) => {
        const [cx, cy] = [px * w, py * h];
        const rx = Math.max(cx, w - cx) * Math.SQRT2 * stop;
        const ry = Math.max(cy, h - cy) * Math.SQRT2 * stop;
        defs += `<radialGradient id="m${i}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${rx}" gradientTransform="translate(${cx} ${cy}) scale(1 ${ry / rx}) translate(${-cx} ${-cy})"><stop offset="0" stop-color="${color}"/><stop offset=".55" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
        body += `<rect width="${w}" height="${h}" fill="url(#m${i})"/>`;
      });
      break;
    }
    case "aurora": {
      // Three big blurred blobs, screen-blended (like .lp-aurora-blob).
      const r = w * 0.3;
      const blobs: [number, number, string][] = [
        [w * 0.2, h * 0.22, from],
        [w * 0.86, h * 0.62, via],
        [w * 0.46, h * 1.02, to],
      ];
      defs += `<filter id="ab" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(w * 0.06)}"/></filter>`;
      body += `<g filter="url(#ab)" opacity=".8">${blobs.map(([cx, cy, c]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" style="mix-blend-mode:screen"/>`).join("")}</g>`;
      break;
    }
    case "pattern": {
      const p = patternSvg(d, 1.25);
      defs += p.defs;
      body += p.body;
      break;
    }
    case "image":
      if (image) {
        const bl = Math.min(40, Math.max(0, b.blur));
        if (bl > 0) defs += `<filter id="ib"><feGaussianBlur stdDeviation="${bl}"/></filter>`;
        const o = bl > 0 ? Math.min(80, bl * 2) : 0; // overscan so blurred edges stay opaque
        body += `<image href="${image}" x="${-o}" y="${-o}" width="${w + 2 * o}" height="${h + 2 * o}" preserveAspectRatio="xMidYMid slice"${bl > 0 ? ' filter="url(#ib)"' : ""}/>`;
      } else {
        defs += linearGradientSvg("lg", b.angle || 160, w, h, [from, via, to]);
        body = `<rect width="${w}" height="${h}" fill="url(#lg)"/>`;
      }
      break;
  }
  if (b.dim > 0) body += `<rect width="${w}" height="${h}" fill="#000" fill-opacity="${Math.min(0.9, b.dim / 100)}"/>`;
  if (blur > 0) {
    defs += `<filter id="gl" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="${blur}" edgeMode="duplicate"/></filter>`;
    body = `<g filter="url(#gl)">${body}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
}

/* ------------------------------------------------------------------ */
/*  Icons                                                               */
/* ------------------------------------------------------------------ */

function logoSvg(disc: string, stroke: string): string {
  return svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96"><circle cx="12" cy="12" r="12" fill="${esc(disc)}"/><path d="M8.2 13.9 13.9 8.2" stroke="${esc(stroke)}" stroke-width="1.8" stroke-linecap="round"/><path d="M10.6 7.4 11.5 6.5a3 3 0 0 1 4.2 4.2l-.9.9M13.4 16.6l-.9.9a3 3 0 0 1-4.2-4.2l.9-.9" stroke="${esc(stroke)}" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
  );
}

function iconSvg(paths: string, color: string, strokeWidth = 2): string {
  return svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${esc(color)}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  );
}

const ICON = {
  arrow: `<path d="M7 7h10v10"/><path d="M7 17 17 7"/>`,
  eye: `<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  check: `<path d="M20 6 9 17l-5-5"/>`,
};

function verifiedSvg(fill: string, check: string): string {
  return svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="${esc(fill)}"/><path d="m8.5 12 2.4 2.4 4.6-4.8" fill="none" stroke="${esc(check)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
}

/* ------------------------------------------------------------------ */
/*  satori → resvg                                                     */
/* ------------------------------------------------------------------ */

/**
 * Lay out with satori, then rasterise with resvg. If the first layout found
 * characters no font could supply, lay out once more with them stripped (so
 * the text is re-measured and nothing renders as tofu).
 */
async function render(cleaner: TextCleaner, build: () => ReactNode): Promise<Uint8Array> {
  const opts = { width: OG_WIDTH, height: OG_HEIGHT, fonts: ogFonts(), loadAdditionalAsset: cleaner.loadAdditionalAsset };
  let svg = await satori(build(), opts);
  if (cleaner.missing.size) svg = await satori(build(), opts);
  const image = new Resvg(svg, {
    fitTo: { mode: "width", value: OG_WIDTH },
    font: { loadSystemFonts: false },
    imageRendering: 0,
    shapeRendering: 2,
    textRendering: 1,
  }).render();
  return encodePng(image.pixels, image.width, image.height);
}

/* ------------------------------------------------------------------ */
/*  PNG encoding                                                        */
/* ------------------------------------------------------------------ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/**
 * Opaque RGB PNG with per-row adaptive filtering. The images are fully opaque,
 * so dropping alpha plus proper filtering makes them ~35% smaller than resvg's
 * own RGBA output, keeping gradient-heavy themes under WhatsApp's ~300 KB
 * preview limit.
 */
function encodePng(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const bpp = 3;
  const stride = width * bpp;
  const raw = new Uint8Array((stride + 1) * height);
  let prev = new Uint8Array(stride);
  let cur = new Uint8Array(stride);
  const cands = [0, 1, 2, 3, 4].map(() => new Uint8Array(stride));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = rgba[i + 3];
      // Composite any stray transparency over white.
      for (let ch = 0; ch < 3; ch++) cur[x * 3 + ch] = a === 255 ? rgba[i + ch] : Math.round((rgba[i + ch] * a + 255 * (255 - a)) / 255);
    }
    let best = 0;
    let bestScore = Infinity;
    for (let f = 0; f < 5; f++) {
      const out = cands[f];
      let score = 0;
      for (let i = 0; i < stride; i++) {
        const left = i >= bpp ? cur[i - bpp] : 0;
        const up = prev[i];
        const ul = i >= bpp ? prev[i - bpp] : 0;
        let p = 0;
        if (f === 1) p = left;
        else if (f === 2) p = up;
        else if (f === 3) p = (left + up) >> 1;
        else if (f === 4) {
          const pa = Math.abs(up - ul);
          const pb = Math.abs(left - ul);
          const pc = Math.abs(left + up - 2 * ul);
          p = pa <= pb && pa <= pc ? left : pb <= pc ? up : ul;
        }
        const v = (cur[i] - p) & 0xff;
        out[i] = v;
        score += v < 128 ? v : 256 - v;
      }
      if (score < bestScore) {
        bestScore = score;
        best = f;
      }
    }
    raw[y * (stride + 1)] = best;
    raw.set(cands[best], y * (stride + 1) + 1);
    [prev, cur] = [cur, prev];
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8-bit, truecolour RGB, deflate, adaptive filter, no interlace
  const idat = deflateSync(raw, { level: 6, memLevel: 9 });
  const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", new Uint8Array())];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Profile image                                                       */
/* ------------------------------------------------------------------ */

function topLinks(blocks: Block[]): { links: Block[]; total: number } {
  const all = blocks.filter((b) => b.type === "link" && b.enabled !== false && (String(b.title ?? "").trim() || String(b.url ?? "").trim()));
  const sorted = [...all.filter((b) => b.featured), ...all.filter((b) => !b.featured)];
  return { links: sorted.slice(0, 3), total: all.length };
}

function linkLabel(b: Block): string {
  const title = String(b.title ?? "").trim();
  if (title) return title;
  return String(b.url ?? "")
    .replace(/^[a-z]+:\/\/(www\.)?/i, "")
    .replace(/\/$/, "");
}

const BTN_RADIUS = { pill: 9999, rounded: 16, square: 5 } as const;

interface Surface {
  /** Opaque colour the card reads as (card over background). */
  card: string;
  text: string;
  muted: string;
  accent: string;
  hairline: string;
}

function LinkButton({ b, d, s, clean, height }: { b: Block; d: DesignConfig; s: Surface; clean: (x: string) => string; height: number }) {
  const btn = safe(d.buttons.color, s.text);
  const btnFg = safe(d.buttons.textColor, s.card);
  const radius = BTN_RADIUS[d.buttons.shape] ?? 9999;
  const style = d.buttons.style;
  let look: Record<string, string | number> = {};
  let fg = btnFg;
  switch (style) {
    case "outline":
      fg = btn;
      look = { border: `2px solid ${btn}` };
      break;
    case "soft":
      fg = s.text;
      look = { backgroundColor: rgba(btn, 0.1) };
      break;
    case "glass":
      look = { backgroundColor: rgba(btn, 0.14), border: `1.5px solid ${rgba(btn, 0.3)}` };
      break;
    case "brutal":
      look = { backgroundColor: btn, border: `3px solid ${s.text}`, boxShadow: `5px 5px 0 0 ${s.text}` };
      break;
    case "underline":
      fg = s.text;
      look = { borderBottom: `2px solid ${rgba(s.text, 0.18)}` };
      break;
    case "fill":
    default:
      look = { backgroundColor: btn };
  }
  const underline = style === "underline";
  // Featured links get the page's accent focus ring (3px offset).
  const ring = !!b.featured && !underline && style !== "brutal";
  const label = clean(linkLabel(b)) || "Link";
  const emoji = d.buttons.showIcons ? clean(String(b.emoji ?? "")) : "";
  const R = 5;
  return (
    <div
      style={{
        display: "flex",
        margin: -R,
        padding: R - 2.5,
        borderRadius: underline ? 0 : radius === 9999 ? 9999 : radius + R,
        border: `2.5px solid ${ring ? rgba(s.accent, 0.55) : "rgba(0,0,0,0)"}`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexGrow: 1,
          alignItems: "center",
          height,
          paddingLeft: underline ? 2 : 26,
          paddingRight: underline ? 2 : 22,
          borderRadius: underline ? 0 : radius,
          color: fg,
          ...look,
        }}
      >
        {emoji ? <div style={{ display: "flex", width: 30, fontSize: 24, marginRight: 12, justifyContent: "center", flexShrink: 0 }}>{emoji}</div> : null}
        <div
          style={{
            display: "block",
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: 0,
            minWidth: 0,
            fontSize: getFont(d.text.bodyFont).kind === "mono" ? 20 : 23,
            fontWeight: 500,
            letterSpacing: getFont(d.text.bodyFont).kind === "mono" ? -0.4 : -0.2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontFamily: getFont(d.text.bodyFont).kind === "mono" ? MONO : SANS,
          }}
        >
          {label}
        </div>
        <img src={iconSvg(ICON.arrow, fg, 2)} width={22} height={22} style={{ marginLeft: 14, opacity: 0.6, flexShrink: 0 }} />
      </div>
    </div>
  );
}

function Avatar({ d, s, src, name, size }: { d: DesignConfig; s: Surface; src: string | null; name: string; size: number }) {
  const shape = d.avatar.shape;
  const radius: Record<string, number> =
    shape === "circle" || shape === "blob"
      ? { borderRadius: 9999 }
      : shape === "rounded"
        ? { borderRadius: Math.round(size * 0.28) }
        : shape === "square"
          ? { borderRadius: 10 }
          : shape === "arch"
            ? { borderTopLeftRadius: size / 2, borderTopRightRadius: size / 2, borderBottomLeftRadius: 18, borderBottomRightRadius: 18 }
            : { borderRadius: Math.round(size * 0.3) }; // hexagon → soft squircle
  const ring = d.avatar.ring ? `0 0 0 6px ${safe(d.avatar.ringColor, s.card)}` : undefined;
  // Initials sit on the theme gradient when the page shows one, else an accent tint.
  const showsGradient = ["gradient", "mesh", "aurora"].includes(d.background.type) || d.card.cover === "gradient";
  const from = showsGradient ? safe(d.background.from, s.accent) : mix(s.card, s.accent, 0.1);
  const via = showsGradient ? safe(d.background.via, from) : mix(s.card, s.accent, 0.16);
  const to = showsGradient ? safe(d.background.to, s.card) : mix(s.card, s.accent, 0.26);
  const avg = mix(mix(from, to, 0.5), via, 0.34);
  const fg = showsGradient ? readableOn(avg, s.text) : readableOn(avg, s.accent, s.text);
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        flexShrink: 0,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        ...(src ? { backgroundColor: s.card } : { backgroundImage: `linear-gradient(135deg, ${from}, ${via} 55%, ${to})` }),
        ...(ring ? { boxShadow: ring } : {}),
        ...radius,
      }}
    >
      {src ? (
        <img src={src} width={size} height={size} style={{ width: size, height: size, objectFit: "cover" }} />
      ) : (
        <div style={{ display: "flex", fontSize: size * 0.36, fontWeight: 600, letterSpacing: -size * 0.012, color: fg }}>{monogram(name)}</div>
      )}
    </div>
  );
}

export async function renderProfileOg(profile: ProfileDoc, views: number, opts: OgRenderOptions = {}): Promise<Uint8Array> {
  const d = profile.design;
  const W = OG_WIDTH;
  const H = OG_HEIGHT;
  const cleaner = new TextCleaner();
  const clean = cleaner.clean;

  const username = profile.username || "you";
  const { links, total } = topLinks(profile.blocks);
  const bgImageUrl = d.background.type === "image" ? d.background.imageUrl : "";
  const coverUrl = d.card.cover === "image" ? d.card.coverImage : "";

  const [avatarSrc, bgImage, coverImage] = await Promise.all([
    d.avatar.hidden ? null : loadImage({ src: profile.avatarUrl, width: 320, height: 320, format: "png", maxBytes: 2_500_000 }, opts),
    bgImageUrl ? loadImage({ src: bgImageUrl, width: W, height: H, format: "jpg", maxBytes: 6_000_000 }, opts) : null,
    coverUrl ? loadImage({ src: coverUrl, width: W, height: 240, format: "jpg", maxBytes: 6_000_000 }, opts) : null,
    cleaner.preload([profile.displayName, profile.bio, profile.status.emoji, profile.status.text, profile.pronouns, profile.location, ...links.flatMap((l) => [l.title, l.emoji])]),
  ]);

  /* ---- surfaces & colours ---------------------------------------- */
  const tone = backgroundTone(d);
  const cardColor = safe(d.card.color, "#ffffff");
  const opacity = Math.max(0, Math.min(100, Number(d.card.opacity) || 0)) / 100;
  const cardRead = mix(tone, cardColor, opacity);
  const dark = isDark(cardRead);
  const s: Surface = {
    card: cardRead,
    text: safe(d.text.color, dark ? "#ffffff" : INK),
    muted: safe(d.text.muted, FOG),
    accent: safe(d.text.accent, INK),
    hairline: "",
  };
  s.hairline = rgba(s.text, 0.12);

  /* ---- geometry ---------------------------------------------------- */
  const hard = d.card.shadow === "hard";
  const cardX = 60 - (hard ? 5 : 0);
  const cardY = 52 - (hard ? 5 : 0);
  const cardW = W - 120;
  const cardH = H - 104;
  const radius = Math.max(0, Math.min(48, Math.round((Number(d.card.radius) || 0) * 1.4)));
  const border = Math.max(0, Math.min(4, Number(d.card.borderWidth) || 0));
  const PAD = 48;
  const hasCover = d.card.cover !== "none" && opacity > 0.05;
  const COVER_H = 104;
  const AVATAR = 128;
  const showLinks = links.length > 0;
  const RIGHT_W = 408;
  const GAP = 48;
  const leftW = showLinks ? cardW - 2 * PAD - RIGHT_W - GAP : cardW - 2 * PAD;
  const BTN_H = 64;

  /* ---- raster layers (background, frosted glass, soft shadow) ----- */
  const bgSvg = backgroundSvg(d, W, H, bgImage);
  const noisy = d.background.type === "pattern" && d.background.pattern === "noise";
  const bg = d.background.type === "aurora" ? rasterize(bgSvg, W / 3) : noisy ? rasterize(bgSvg, W / 2) : svgData(bgSvg);
  const glassBlur = opacity < 0.98 ? Math.max(0, Number(d.card.blur) || 0) * 1.2 : 0;
  const frosted = glassBlur > 0 ? rasterize(backgroundSvg(d, W, H, bgImage, glassBlur), W / 4) : null;
  const box = { x: cardX, y: cardY, w: cardW, h: cardH, r: radius };
  const accentGlow = s.accent;
  const soft: Record<string, SoftShadow[]> = {
    soft: [
      { dy: 2, blur: 6, color: rgba("#000000", 0.05) },
      { dy: 22, blur: 56, spread: -12, color: rgba("#000000", dark ? 0.45 : 0.16) },
    ],
    float: [
      { dy: 36, blur: 64, spread: -10, color: rgba("#000000", dark ? 0.55 : 0.26) },
      { dy: 10, blur: 18, spread: -6, color: rgba("#000000", 0.1) },
    ],
    glow: [{ dy: 16, blur: 110, spread: -6, color: rgba(accentGlow, 0.5) }],
  };
  const shadowImg = soft[d.card.shadow] && opacity > 0.02 ? shadowLayer(box, soft[d.card.shadow]) : null;
  const crispShadow =
    d.card.shadow === "hard"
      ? `10px 10px 0 0 ${safe(d.card.borderColor, INK)}`
      : d.card.shadow === "glow"
        ? `0 0 0 1px ${rgba(s.accent, 0.22)}`
        : d.card.shadow === "float"
          ? "0 0 0 1px rgba(4,23,43,0.04)"
          : undefined;

  const coverFrom = safe(d.background.from, s.accent);
  const coverStyle: Record<string, string> =
    d.card.cover === "image" && coverImage
      ? {}
      : d.card.cover === "accent"
        ? { backgroundImage: `linear-gradient(120deg, ${s.accent}, ${mix(s.accent, cardRead, 0.28)})` }
        : { backgroundImage: `linear-gradient(120deg, ${coverFrom}, ${safe(d.background.via, coverFrom)}, ${safe(d.background.to, coverFrom)})` };

  const headingMono = getFont(d.text.headingFont).kind === "mono";
  const bodyMono = getFont(d.text.bodyFont).kind === "mono";
  const verified = !!d.extras.verified;
  const logoDisc = dark ? s.text : INK;
  const logoStroke = dark ? cardRead : "#ffffff";
  const topOffset = hasCover ? COVER_H - AVATAR / 2 : PAD;

  const build = () => {
    /* ---- text (re-derived per pass so stripped glyphs re-measure) ---- */
    const name = clean(clip(profile.displayName, 60)) || username;
    const nameRoom = leftW - (verified ? 56 : 0);
    const tracking = headingMono ? -0.02 : -0.035;
    let nameSize = 68;
    while (nameSize > 40 && textWidth(name, nameSize, headingMono, tracking) > nameRoom) nameSize -= 2;
    const nameLines = textWidth(name, nameSize, headingMono, tracking) > nameRoom ? 2 : 1;
    const bio = clean(clip(profile.bio, 220));
    const bioLines = nameLines === 2 ? 1 : hasCover ? 2 : 3;

    // "@handle · pronouns · location", dropping trailing parts that don't fit.
    const metaSize = 21;
    const handle = `@${username}`;
    const extra = [clean(clip(profile.pronouns, 24)), clean(clip(profile.location, 28))].filter(Boolean);
    while (extra.length && textWidth([handle, ...extra].join(" · "), metaSize, true) > leftW) extra.pop();
    const handleShown = textWidth(handle, metaSize, true) > leftW ? clip(handle, Math.floor(leftW / (metaSize * 0.6))) : handle;

    const statusText = clean(clip(profile.status.text, 40));
    const statusEmoji = statusText ? clean(profile.status.emoji) : "";
    const chipLabel = statusText || (profile.available ? "Available for work" : "");

    const stats: { icon: string; label: string }[] = [];
    if (d.extras.showViews && views > 0) stats.push({ icon: ICON.eye, label: `${compactNumber(views)} ${views === 1 ? "view" : "views"}` });
    if (total > 0) stats.push({ icon: ICON.link, label: `${total} ${total === 1 ? "link" : "links"}` });

    const layer = { display: "flex", position: "absolute", left: 0, top: 0, width: cardW, height: cardH } as const;

    return (
      <div style={{ display: "flex", position: "relative", width: W, height: H, fontFamily: SANS, color: s.text, backgroundColor: safe(d.background.color, "#ffffff") }}>
        <FullBleed src={bg} />
        {shadowImg ? <FullBleed src={shadowImg} /> : null}

        {/* Card */}
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: cardX,
            top: cardY,
            width: cardW,
            height: cardH,
            borderRadius: radius,
            overflow: "hidden",
            ...(crispShadow && opacity > 0.02 ? { boxShadow: crispShadow } : {}),
          }}
        >
          {frosted ? <img src={frosted} width={W} height={H} style={{ position: "absolute", left: -cardX, top: -cardY, width: W, height: H }} /> : null}
          <div style={{ ...layer, backgroundColor: rgba(cardColor, opacity) }} />
          {hasCover ? (
            <div style={{ ...layer, height: COVER_H, ...coverStyle }}>
              {d.card.cover === "image" && coverImage ? <img src={coverImage} width={cardW} height={COVER_H} style={{ width: cardW, height: COVER_H, objectFit: "cover" }} /> : null}
            </div>
          ) : null}
          {border > 0 && opacity > 0.02 ? (
            <div style={{ ...layer, borderRadius: radius, border: `${border * 1.25}px solid ${safe(d.card.borderColor, s.hairline)}` }} />
          ) : opacity < 0.98 && opacity > 0.02 ? (
            <div style={{ ...layer, borderRadius: radius, border: `1.5px solid ${rgba(safe(d.card.borderColor, "#ffffff"), 0.35)}` }} />
          ) : null}

          {/* Content */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              position: "relative",
              width: cardW,
              height: cardH,
              paddingLeft: PAD,
              paddingRight: PAD,
              paddingBottom: 30,
              paddingTop: topOffset,
            }}
          >
            <div style={{ display: "flex", flexGrow: 1, minHeight: 0 }}>
              {/* Identity */}
              <div style={{ display: "flex", flexDirection: "column", width: leftW, minWidth: 0 }}>
                {!d.avatar.hidden || chipLabel ? (
                  <div style={{ display: "flex", alignItems: "flex-end", height: d.avatar.hidden ? 44 : AVATAR }}>
                    {d.avatar.hidden ? null : <Avatar d={d} s={s} src={avatarSrc} name={name} size={AVATAR} />}
                    {chipLabel ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          height: 40,
                          marginLeft: d.avatar.hidden ? 0 : 22,
                          marginBottom: d.avatar.hidden ? 0 : 4,
                          paddingLeft: 16,
                          paddingRight: 18,
                          borderRadius: 9999,
                          border: `1.5px solid ${rgba(s.text, 0.14)}`,
                          backgroundColor: rgba(cardRead, 0.35),
                          color: s.text,
                          fontSize: 18,
                          fontWeight: 500,
                          maxWidth: leftW - (d.avatar.hidden ? 0 : AVATAR + 22),
                        }}
                      >
                        {profile.available ? (
                          <div style={{ display: "flex", width: 10, height: 10, borderRadius: 9999, backgroundColor: "#10b981", marginRight: 10, flexShrink: 0, boxShadow: "0 0 0 4px rgba(16,185,129,0.2)" }} />
                        ) : null}
                        {statusEmoji ? <div style={{ display: "flex", marginRight: 8, fontSize: 19, flexShrink: 0 }}>{statusEmoji}</div> : null}
                        <div style={{ display: "block", minWidth: 0, flexShrink: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chipLabel}</div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div style={{ display: "flex", alignItems: "flex-start", marginTop: 26 }}>
                  <div
                    style={{
                      display: "block",
                      fontFamily: headingMono ? MONO : SANS,
                      fontSize: nameSize,
                      fontWeight: headingMono ? 500 : 600,
                      letterSpacing: nameSize * tracking,
                      lineHeight: 1.04,
                      lineClamp: nameLines,
                      maxWidth: nameRoom,
                    }}
                  >
                    {name}
                  </div>
                  {verified ? (
                    <img
                      src={verifiedSvg(s.accent, readableOn(s.accent, "#ffffff", INK))}
                      width={Math.round(nameSize * 0.56)}
                      height={Math.round(nameSize * 0.56)}
                      style={{ marginLeft: 12, marginTop: Math.round(nameSize * 0.26), flexShrink: 0 }}
                    />
                  ) : null}
                </div>

                <div style={{ display: "flex", marginTop: 12, fontFamily: MONO, fontSize: metaSize, whiteSpace: "pre" }}>
                  <div style={{ display: "flex", color: s.text }}>{handleShown}</div>
                  {extra.length ? <div style={{ display: "flex", color: s.muted }}>{` · ${extra.join(" · ")}`}</div> : null}
                </div>

                {bio ? (
                  <div
                    style={{
                      display: "block",
                      marginTop: 16,
                      fontSize: bodyMono ? 21 : 23,
                      lineHeight: 1.42,
                      color: s.muted,
                      fontFamily: bodyMono ? MONO : SANS,
                      lineClamp: bioLines,
                      maxWidth: leftW,
                    }}
                  >
                    {bio}
                  </div>
                ) : null}
              </div>

              {/* Links */}
              {showLinks ? (
                <div style={{ display: "flex", flexDirection: "column", width: RIGHT_W, marginLeft: GAP, marginTop: hasCover ? AVATAR / 2 + 30 : 6, gap: 16 }}>
                  {links.map((b, i) => (
                    <LinkButton key={b.id || i} b={b} d={d} s={s} clean={clean} height={BTN_H} />
                  ))}
                  {total > links.length ? (
                    <div style={{ display: "flex", justifyContent: "center", marginTop: 4, fontFamily: MONO, fontSize: 18, color: s.muted }}>{`+ ${total - links.length} more`}</div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div style={{ display: "flex", alignItems: "center", paddingTop: 20, borderTop: `1.5px solid ${s.hairline}` }}>
              <img src={logoSvg(logoDisc, logoStroke)} width={30} height={30} />
              <div style={{ display: "flex", marginLeft: 12, fontSize: 21, fontWeight: 600, letterSpacing: -0.4, color: s.text }}>Linker Profile</div>
              <div style={{ display: "flex", marginLeft: 10, fontFamily: MONO, fontSize: 19, color: s.muted }}>{`/${username}`}</div>
              <div style={{ display: "flex", flexGrow: 1 }} />
              {stats.map((st, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", marginLeft: i ? 26 : 0, fontFamily: MONO, fontSize: 19, color: s.muted }}>
                  <img src={iconSvg(st.icon, s.muted, 2)} width={20} height={20} style={{ marginRight: 9 }} />
                  {st.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  try {
    return await render(cleaner, build);
  } catch (err) {
    // A remote image that sniffed fine but won't decode shouldn't cost the
    // whole preview: retry once without any fetched images.
    if (!avatarSrc && !bgImage && !coverImage) throw err;
    console.warn("og: render failed with images, retrying without", err);
    return renderProfileOg({ ...profile, avatarUrl: "", design: { ...d, background: { ...d.background, imageUrl: "" }, card: { ...d.card, coverImage: "" } } }, views, {});
  }
}

/* ------------------------------------------------------------------ */
/*  Marketing images (homepage + unclaimed username)                    */
/* ------------------------------------------------------------------ */

/** Paper backdrop: faint dotted lab grid that fades out, plus the coral orb. */
function marketingBackdrop(orb: { x: number; y: number; r: number }): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}"><defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.15" fill="${DOVE}"/></pattern><radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${OG_WIDTH * 0.3}" cy="${OG_HEIGHT * 0.5}" r="${OG_WIDTH * 0.62}"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="orb" gradientUnits="userSpaceOnUse" cx="${orb.x}" cy="${orb.y}" r="${orb.r}"><stop offset="0" stop-color="#ff8868" stop-opacity=".95"/><stop offset=".3" stop-color="#ffa888" stop-opacity=".7"/><stop offset=".62" stop-color="#ffc4aa" stop-opacity=".22"/><stop offset="1" stop-color="#ffd8c8" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="${PAPER}"/><rect width="100%" height="100%" fill="url(#d)"/><rect width="100%" height="100%" fill="url(#fade)"/><rect width="100%" height="100%" fill="url(#orb)"/></svg>`;
  return svgData(svg);
}

function Brand({ size = 34 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <img src={logoSvg(INK, "#ffffff")} width={size} height={size} />
      <div style={{ display: "flex", marginLeft: 12, fontSize: size * 0.7, fontWeight: 500, letterSpacing: -size * 0.7 * 0.02, color: INK }}>Linker Profile</div>
    </div>
  );
}

function Eyebrow({ children, dot = INK }: { children: ReactNode; dot?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontFamily: MONO, fontSize: 17, letterSpacing: 1.6, color: FOG }}>
      <div style={{ display: "flex", width: 8, height: 8, borderRadius: 9999, backgroundColor: dot, marginRight: 12 }} />
      {children}
    </div>
  );
}

function BlackPill({ children, height = 58, size = 21 }: { children: ReactNode; height?: number; size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height,
        paddingLeft: height * 0.46,
        paddingRight: height * 0.4,
        borderRadius: 9999,
        backgroundColor: INK,
        color: "#ffffff",
        fontSize: size,
        fontWeight: 500,
        letterSpacing: -0.2,
      }}
    >
      {children}
      <img src={iconSvg(ICON.arrow, "#ffffff", 2.2)} width={size - 1} height={size - 1} style={{ marginLeft: 12 }} />
    </div>
  );
}

type TermSeg = { t: string; c: string } | { check: true };
const T = { dim: "#858585", fg: "#e6e6e6", key: "#79b8ff", str: "#91c17a", punct: "#6b6b6b" };
const TERM_LINE = 30;

function terminalHeight(lines: number) {
  return 50 + lines * TERM_LINE + 22;
}

function Terminal({ x, y, w, title, lines }: { x: number; y: number; w: number; title: string; lines: TermSeg[][] }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: terminalHeight(lines.length),
        borderRadius: 18,
        backgroundColor: CHARCOAL,
        border: "1px solid #242424",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", height: 50, paddingLeft: 20 }}>
        {["#ff5f57", "#ffbd2e", "#28c840"].map((c) => (
          <div key={c} style={{ display: "flex", width: 12, height: 12, borderRadius: 9999, backgroundColor: c, marginRight: 8 }} />
        ))}
        <div style={{ display: "flex", marginLeft: 12, fontFamily: MONO, fontSize: 15, color: "#6b6b6b" }}>{title}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", paddingLeft: 22, paddingRight: 22, fontFamily: MONO, fontSize: 17 }}>
        {lines.map((line, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", height: TERM_LINE, whiteSpace: "pre" }}>
            {line.map((seg, j) =>
              "check" in seg ? (
                <img key={j} src={iconSvg(ICON.check, SPROUT, 3)} width={15} height={15} style={{ marginRight: 10 }} />
              ) : (
                <div key={j} style={{ display: "flex", color: seg.c, whiteSpace: "pre" }}>
                  {seg.t}
                </div>
              )
            )}
            {i === lines.length - 1 ? <div style={{ display: "flex", width: 9, height: 19, marginLeft: 3, backgroundColor: "#e6e6e6" }} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Stylised mini profile card; `ghost` renders the unclaimed skeleton version. */
function MiniCard({ x, y, w, rotate, handle, ghost = false }: { x: number; y: number; w: number; rotate: number; handle: string; ghost?: boolean }) {
  const links = ["Moreau Serif — out now", "Studio journal", "Book a portfolio review"];
  const bar = (width: number, h = 14, color = "#e7e4df") => <div style={{ display: "flex", width, height: h, borderRadius: 9999, backgroundColor: color }} />;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "absolute",
        left: x,
        top: y,
        width: w,
        padding: 22,
        borderRadius: 22,
        backgroundColor: CREAM,
        border: `1px solid ${DOVE}`,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: "flex", height: 58, borderRadius: 12, backgroundImage: ghost ? "linear-gradient(120deg, #f4f2ee, #efebe6)" : "linear-gradient(120deg, #f2ede5, #fbe3d6, #ffc9b5)" }} />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: -30, paddingLeft: 4 }}>
        <div
          style={{
            display: "flex",
            width: 64,
            height: 64,
            borderRadius: 9999,
            alignItems: "center",
            justifyContent: "center",
            ...(ghost ? { backgroundColor: PAPER } : { backgroundImage: "linear-gradient(135deg, #151515, #3a2a24)" }),
            border: ghost ? `2px dashed #c9ced8` : `4px solid ${CREAM}`,
            color: ghost ? "#b3b3b3" : "#fbe1d1",
            fontSize: ghost ? 30 : 23,
            fontWeight: ghost ? 400 : 600,
            letterSpacing: -0.5,
          }}
        >
          {ghost ? "+" : "AM"}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginLeft: 12,
            marginBottom: 4,
            height: 26,
            paddingLeft: 10,
            paddingRight: 11,
            borderRadius: 9999,
            border: `1px solid ${DOVE}`,
            fontSize: 12.5,
            color: INK,
            backgroundColor: PAPER,
          }}
        >
          <div style={{ display: "flex", width: 7, height: 7, borderRadius: 9999, backgroundColor: "#10b981", marginRight: 7 }} />
          Available
        </div>
      </div>
      {ghost ? (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 16, gap: 9 }}>
          {bar(170, 20, "#e4e0da")}
          <div style={{ display: "flex", fontFamily: MONO, fontSize: 14, color: INK }}>{handle}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", marginTop: 14, fontSize: 26, fontWeight: 600, letterSpacing: -0.9, color: INK }}>Ada Moreau</div>
          <div style={{ display: "flex", marginTop: 3, fontFamily: MONO, fontSize: 14, color: FOG }}>{handle} · Lisbon</div>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", marginTop: 16, gap: 8 }}>
        {links.map((l, i) => (
          <div
            key={l}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              height: 38,
              paddingLeft: 16,
              paddingRight: 14,
              borderRadius: 9999,
              backgroundColor: i === 0 && !ghost ? INK : ghost ? "#f1eee9" : "rgba(0,0,0,0)",
              border: i === 0 && !ghost ? `1px solid ${INK}` : `1px solid ${ghost ? "#ebe7e1" : DOVE}`,
              color: i === 0 ? "#ffffff" : INK,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            {ghost ? bar([150, 110, 170][i], 10, "#e2ded8") : l}
            {ghost ? null : <img src={iconSvg(ICON.arrow, i === 0 ? "#ffffff" : FOG, 2)} width={14} height={14} />}
          </div>
        ))}
      </div>
    </div>
  );
}

const MINI_H = (ghost: boolean) => 22 * 2 + 58 + 34 + (ghost ? 16 + 20 + 9 + 17 : 14 + 31 + 3 + 17) + 16 + 3 * 38 + 2 * 8 + 2;

function marketingShadows(boxes: Box[]): string {
  // One raster for every floating panel on the page.
  const defs: string[] = [];
  const shapes: string[] = [];
  boxes.forEach((b, i) => {
    const layers: SoftShadow[] = [
      { dy: 34, blur: 70, spread: -12, color: "rgba(120,40,10,0.30)" },
      { dy: 10, blur: 20, spread: -6, color: "rgba(0,0,0,0.14)" },
    ];
    layers.forEach((sh, j) => {
      const sp = sh.spread ?? 0;
      const id = `s${i}_${j}`;
      defs.push(`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${sh.blur / 2}"/></filter>`);
      const rot = b.rotate ? ` transform="rotate(${b.rotate} ${b.x + b.w / 2} ${b.y + b.h / 2})"` : "";
      shapes.push(
        `<rect x="${b.x - sp + (sh.dx ?? 0)}" y="${b.y - sp + (sh.dy ?? 0)}" width="${b.w + 2 * sp}" height="${b.h + 2 * sp}" rx="${Math.max(0, b.r + sp)}" ${svgFill(sh.color)} filter="url(#${id})"${rot}/>`
      );
    });
  });
  return rasterize(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}"><defs>${defs.join("")}</defs>${shapes.join("")}</svg>`,
    OG_WIDTH / 4
  );
}

export async function renderHomeOg(): Promise<Uint8Array> {
  const cleaner = new TextCleaner();
  const term = { x: 706, y: 64, w: 432 };
  const termLines: TermSeg[][] = [
    [
      { t: "$ ", c: T.dim },
      { t: "linker-profile theme apply ", c: T.fg },
      { t: "midnight", c: T.str },
    ],
    [{ check: true }, { t: "layout: bento", c: T.fg }],
    [{ check: true }, { t: "cursor: sparkle · click: ripple", c: T.fg }],
    [{ t: " ", c: T.fg }],
    [{ t: "{", c: T.punct }],
    [
      { t: '  "layout"', c: T.key },
      { t: ": ", c: T.punct },
      { t: '"bento"', c: T.str },
      { t: ",", c: T.punct },
    ],
    [
      { t: '  "background"', c: T.key },
      { t: ": ", c: T.punct },
      { t: '"aurora"', c: T.str },
      { t: ",", c: T.punct },
    ],
    [
      { t: '  "cursor"', c: T.key },
      { t: ": ", c: T.punct },
      { t: '"sparkle"', c: T.str },
    ],
    [{ t: "}", c: T.punct }],
  ];
  const card = { x: 640, y: 236, w: 316, rotate: -4 };
  const cardH = MINI_H(false);
  const shadows = marketingShadows([
    { x: term.x, y: term.y, w: term.w, h: terminalHeight(termLines.length), r: 18 },
    { x: card.x, y: card.y, w: card.w, h: cardH, r: 22, rotate: card.rotate },
  ]);
  const bg = marketingBackdrop({ x: 930, y: 300, r: 470 });

  return render(cleaner, () => (
    <div style={{ display: "flex", position: "relative", width: OG_WIDTH, height: OG_HEIGHT, backgroundColor: PAPER, fontFamily: SANS, color: INK }}>
      <FullBleed src={bg} />
      <FullBleed src={shadows} />
      <Terminal x={term.x} y={term.y} w={term.w} title="~/linker-profile — design.json" lines={termLines} />
      <MiniCard x={card.x} y={card.y} w={card.w} rotate={card.rotate} handle="@ada" />

      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, top: 62, width: 590, height: OG_HEIGHT - 124 }}>
        <Brand />
        <div style={{ display: "flex", marginTop: 58 }}>
          <Eyebrow>LINK-IN-BIO · PROFILE CARDS</Eyebrow>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 20, fontSize: 78, fontWeight: 400, letterSpacing: -78 * 0.025, lineHeight: 1.02, color: INK }}>
          <div style={{ display: "flex" }}>One link for</div>
          <div style={{ display: "flex" }}>everything</div>
          <div style={{ display: "flex" }}>you make.</div>
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        {/* Claim form */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            width: 470,
            height: 66,
            paddingLeft: 26,
            paddingRight: 5,
            borderRadius: 9999,
            backgroundColor: CREAM,
            border: `1px solid ${DOVE}`,
          }}
        >
          <div style={{ display: "flex", flexShrink: 0, whiteSpace: "nowrap", fontFamily: MONO, fontSize: 17, color: FOG }}>linker-profile/</div>
          <div style={{ display: "flex", flexShrink: 0, whiteSpace: "nowrap", fontFamily: MONO, fontSize: 17, color: INK }}>yourname</div>
          <div style={{ display: "flex", width: 2, height: 22, marginLeft: 2, backgroundColor: INK }} />
          <div style={{ display: "flex", flexGrow: 1 }} />
          <BlackPill height={56} size={19}>
            Claim yours
          </BlackPill>
        </div>
        <div style={{ display: "flex", marginTop: 18, marginLeft: 26, fontFamily: MONO, fontSize: 16, color: FOG, letterSpacing: 0.2 }}>
          8 layouts · 17 themes · 12 cursor trails
        </div>
      </div>
    </div>
  ));
}

export async function renderUnclaimedOg(username: string): Promise<Uint8Array> {
  const cleaner = new TextCleaner();
  const handle =
    clip(
      username
        .toLowerCase()
        .replace(/^@/, "")
        .replace(/[^a-z0-9._-]/g, ""),
      30
    ) || "yourname";
  const slug = `/${handle}`;
  let size = 84;
  while (size > 40 && textWidth(slug, size, false, -0.03) > 600) size -= 2;

  const term = { x: 736, y: 84, w: 400 };
  const short = clip(handle, 16);
  const termLines: TermSeg[][] = [
    [
      { t: "$ ", c: T.dim },
      { t: "linker-profile claim ", c: T.fg },
      { t: short, c: T.str },
    ],
    [{ check: true }, { t: "checking availability", c: T.fg }],
    [{ check: true }, { t: `/${short}`, c: T.str }, { t: " is free", c: T.fg }],
    [{ t: " ", c: T.fg }],
    [{ t: "// sign in to make it yours", c: T.dim }],
    [{ t: "$ ", c: T.dim }],
  ];
  const card = { x: 660, y: 268, w: 300, rotate: -4 };
  const shadows = marketingShadows([
    { x: term.x, y: term.y, w: term.w, h: terminalHeight(termLines.length), r: 18 },
    { x: card.x, y: card.y, w: card.w, h: MINI_H(true), r: 22, rotate: card.rotate },
  ]);
  const bg = marketingBackdrop({ x: 940, y: 330, r: 460 });

  return render(cleaner, () => (
    <div style={{ display: "flex", position: "relative", width: OG_WIDTH, height: OG_HEIGHT, backgroundColor: PAPER, fontFamily: SANS, color: INK }}>
      <FullBleed src={bg} />
      <FullBleed src={shadows} />
      <Terminal x={term.x} y={term.y} w={term.w} title="~/linker-profile — claim" lines={termLines} />
      <MiniCard x={card.x} y={card.y} w={card.w} rotate={card.rotate} handle={clip(slug, 22)} ghost />

      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, top: 62, width: 610, height: OG_HEIGHT - 124 }}>
        <Brand />
        <div style={{ display: "flex", marginTop: 58 }}>
          <Eyebrow dot={SPROUT}>USERNAME AVAILABLE</Eyebrow>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 20, lineHeight: 1.04, fontWeight: 400 }}>
          <div style={{ display: "flex", fontSize: size, letterSpacing: -size * 0.03, color: INK }}>{slug}</div>
          <div style={{ display: "flex", fontSize: 78, letterSpacing: -78 * 0.025, color: FOG }}>is still free.</div>
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", alignItems: "center" }}>
          <BlackPill>Claim it on Linker Profile</BlackPill>
          <div style={{ display: "flex", marginLeft: 22, fontFamily: MONO, fontSize: 16, color: FOG }}>free · takes 30 seconds</div>
        </div>
      </div>
    </div>
  ));
}
