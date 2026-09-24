/*
 * Open Graph image renderer (1200×630 PNG) for Linker share previews.
 *
 *   JSX ──satori──▶ SVG ──resvg──▶ PNG
 *
 * - renderProfileOg: a premium mini version of the person's card, in their theme.
 * - renderHomeOg:    the marketing image (also written to public/og.png).
 * - renderUnclaimedOg: "/name is still free." for usernames nobody owns yet.
 *
 * satori only understands flexbox and a subset of CSS, so page backgrounds
 * (gradients, mesh, aurora blobs, patterns, photos) are drawn as a single
 * full-bleed SVG <img>; the same SVG, blurred, doubles as the "frosted glass"
 * layer behind translucent cards.
 *
 * Images: resvg 2.6 decodes PNG, JPEG and GIF but NOT WebP (which is what
 * Linker uploads). Remote images are therefore routed through Netlify Image
 * CDN (`/.netlify/images?…&fm=png`) when the caller passes the site origin;
 * anything we still can't decode falls back to an initials avatar / plain
 * background colour, so rendering never fails because of an image.
 */
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { ReactNode } from "react";
import { ogFonts } from "./og-fonts.ts";
import { getFont } from "../../app/lib/fonts";
import { initials } from "../../app/lib/profile";
import type { Block, DesignConfig, ProfileDoc } from "../../app/lib/types";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface OgRenderOptions {
  /**
   * Site origin (e.g. "https://linker.example"). When set, remote images are
   * transcoded to PNG through Netlify Image CDN so WebP avatars render.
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
  return null;
}

/** Make sure a user-supplied colour is something satori/resvg understand. */
function safe(color: string, fallback: string): string {
  return parseColor(color) ? color : fallback;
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

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function svgData(svg: string): string {
  return `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(svg))}`;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/* ------------------------------------------------------------------ */
/*  Text helpers                                                        */
/* ------------------------------------------------------------------ */

function clip(s: string, max: number): string {
  const chars = [...s.replace(/\s+/g, " ").trim()];
  return chars.length > max ? chars.slice(0, max - 1).join("").trimEnd() + "…" : chars.join("");
}

export function compactNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "0";
  if (n < 1000) return String(Math.floor(n));
  const units: [number, string][] = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [v, u] of units) {
    if (n >= v) {
      const x = n / v;
      return (x < 10 ? Math.floor(x * 10) / 10 : Math.floor(x)).toString() + u;
    }
  }
  return String(n);
}

/** Rough rendered width of a string in px (Inter ≈ 0.55em per char, mono 0.6em). */
function textWidth(s: string, size: number, mono = false, tracking = 0): number {
  return [...s].length * size * ((mono ? 0.6 : 0.56) + tracking);
}

/* ------------------------------------------------------------------ */
/*  Emoji (Twemoji via satori's loadAdditionalAsset)                   */
/* ------------------------------------------------------------------ */

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
const graphemes = (s: string): string[] => (segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : [...s]);

/** Twemoji file name for an emoji: code points joined by "-", minus FE0F unless it's a ZWJ sequence. */
function twemojiCode(emoji: string): string {
  const s = emoji.includes("‍") ? emoji : emoji.replace(/️/g, "");
  return [...s].map((ch) => ch.codePointAt(0)!.toString(16)).join("-");
}

const emojiCache = new Map<string, string | null>();

async function fetchWithTimeout(url: string, ms: number, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

async function loadEmoji(emoji: string): Promise<string | null> {
  const code = twemojiCode(emoji);
  if (emojiCache.has(code)) return emojiCache.get(code)!;
  let out: string | null = null;
  try {
    const res = await fetchWithTimeout(`https://cdn.jsdelivr.net/gh/twitter/twemoji@latest/assets/svg/${code}.svg`, 2000);
    if (res.ok) {
      const svg = await res.text();
      if (svg.includes("<svg") && svg.length < 200_000) out = svgData(svg);
    }
  } catch {
    out = null;
  }
  // Remember successes forever and failures for this warm instance too; a
  // missing emoji is simply dropped from the text rather than drawn as tofu.
  if (emojiCache.size > 500) emojiCache.clear();
  emojiCache.set(code, out);
  return out;
}

/** Pre-load every emoji used in `texts` (in parallel) so rendering is deterministic. */
async function preloadEmoji(texts: string[]): Promise<void> {
  const set = new Set<string>();
  for (const t of texts) for (const g of graphemes(t)) if (EMOJI_RE.test(g)) set.add(g);
  await Promise.all([...set].slice(0, 40).map(loadEmoji));
}

/** Drop emoji we couldn't load (and stray variation selectors) so nothing renders as a box. */
function tidy(s: string): string {
  return graphemes(s)
    .filter((g) => !EMOJI_RE.test(g) || !!emojiCache.get(twemojiCode(g)))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadAdditionalAsset(languageCode: string, segment: string): Promise<string | never[]> {
  if (languageCode === "emoji") return emojiCache.get(twemojiCode(segment)) ?? (await loadEmoji(segment)) ?? [];
  // Non-latin scripts aren't embedded; satori skips glyphs it has no font for.
  return [];
}

/* ------------------------------------------------------------------ */
/*  Remote images → data URLs resvg can decode                          */
/* ------------------------------------------------------------------ */

type ImageKind = "png" | "jpeg" | "gif" | "webp" | "svg" | "other";

function sniff(b: Uint8Array): ImageKind {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "gif";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return "webp";
  const head = new TextDecoder().decode(b.subarray(0, 256)).trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return "other";
}

const DECODABLE: Partial<Record<ImageKind, string>> = { png: "image/png", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml" };

function toDataUrl(bytes: Uint8Array): string | null {
  const mime = DECODABLE[sniff(bytes)];
  return mime ? `data:${mime};base64,${toBase64(bytes)}` : null;
}

function isPublicHttpUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".internal") ||
    h.endsWith(".local") ||
    /^(127|10|0)\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h) ||
    h === "::1" ||
    /^f[cd][0-9a-f]{2}:/.test(h) ||
    /^fe80:/.test(h)
  )
    return null;
  return u;
}

async function fetchBytes(url: string, maxBytes: number, timeoutMs: number): Promise<Uint8Array | null> {
  try {
    const res = await fetchWithTimeout(url, timeoutMs, { headers: { accept: "image/png,image/jpeg,image/gif,image/*;q=0.8" } });
    if (!res.ok || !res.body) return null;
    const len = Number(res.headers.get("content-length") || 0);
    if (len > maxBytes) return null;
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

interface ImageRequest {
  src: string;
  width: number;
  height: number;
  /** PNG keeps transparency (avatars); JPEG is smaller for photos. */
  format: "png" | "jpg";
  maxBytes: number;
}

/**
 * Resolve an image URL (https or data:) into a data URL resvg can draw, or
 * null. Order: Netlify Image CDN (resized + transcoded, handles WebP/AVIF)
 * → direct fetch when the original is already PNG/JPEG/GIF/SVG.
 */
async function loadImage(req: ImageRequest, opts: OgRenderOptions): Promise<string | null> {
  const src = req.src.trim();
  if (!src) return null;
  try {
    if (src.startsWith("data:")) {
      const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(src);
      if (!m || !m[2]) return null;
      const bin = atob(m[3]);
      if (bin.length > req.maxBytes) return null;
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      // Inline WebP (the offline upload fallback) can't be decoded here.
      return toDataUrl(bytes);
    }
    const url = isPublicHttpUrl(src);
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
/*  Backgrounds as SVG                                                  */
/* ------------------------------------------------------------------ */

/** The colour a background "reads as" on average (for contrast decisions). */
function backgroundTone(d: DesignConfig): string {
  const b = d.background;
  if (b.type === "gradient") return mix(mix(b.from, b.to, 0.5), b.via, 0.34);
  if (b.type === "mesh") return mix(b.color, mix(b.from, b.via, 0.5), 0.35);
  if (b.type === "aurora") return mix(b.color, mix(b.from, b.to, 0.5), 0.3);
  return b.color;
}

function linearGradientSvg(id: string, angle: number, w: number, h: number, stops: string[]): string {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const [cx, cy] = [w / 2, h / 2];
  const s = stops.map((c, i) => `<stop offset="${i / Math.max(1, stops.length - 1)}" stop-color="${esc(c)}"/>`).join("");
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${cx - dx * half}" y1="${cy - dy * half}" x2="${cx + dx * half}" y2="${cy + dy * half}">${s}</linearGradient>`;
}

function patternSvg(d: DesignConfig, s: number): { defs: string; fill: string } {
  const c = esc(safe(d.background.patternColor, "#d5d9e2"));
  const tile = (w: number, h: number, body: string) =>
    `<pattern id="pt" width="${w * s}" height="${h * s}" patternUnits="userSpaceOnUse"><g transform="scale(${s})">${body}</g></pattern>`;
  switch (d.background.pattern) {
    case "dots":
      return { defs: tile(18, 18, `<circle cx="9" cy="9" r="1.5" fill="${c}"/>`), fill: "url(#pt)" };
    case "grid":
      return { defs: tile(28, 28, `<path d="M0 .5H28M.5 0V28" stroke="${c}" stroke-width="1" fill="none"/>`), fill: "url(#pt)" };
    case "diagonal":
      return {
        defs: `<pattern id="pt" width="${14 * s}" height="${14 * s}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${1 * s}" height="${14 * s}" fill="${c}"/></pattern>`,
        fill: "url(#pt)",
      };
    case "checker":
      return { defs: tile(44, 44, `<rect x="22" width="22" height="22" fill="${c}"/><rect y="22" width="22" height="22" fill="${c}"/>`), fill: "url(#pt)" };
    case "plus":
      return { defs: tile(32, 32, `<path d="M16 11v10M11 16h10" stroke="${c}" stroke-width="1.5"/>`), fill: "url(#pt)" };
    case "waves":
      return { defs: tile(80, 20, `<path d="M0 10 Q 20 0 40 10 T 80 10" fill="none" stroke="${c}" stroke-width="1.5"/>`), fill: "url(#pt)" };
    case "noise":
      return {
        defs: `<filter id="nz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/></filter>`,
        fill: "noise",
      };
  }
}

/**
 * The page background as a standalone SVG. `blur` > 0 returns a frosted
 * version used behind translucent cards.
 */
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
      const r = w * 0.3;
      const blobs: [number, number, string][] = [
        [w * 0.2, h * 0.22, from],
        [w * 0.86, h * 0.62, via],
        [w * 0.46, h * 1.02, to],
      ];
      defs += `<filter id="ab" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(w * 0.06)}"/></filter>`;
      body += `<g filter="url(#ab)" opacity=".8">${blobs
        .map(([cx, cy, c]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" style="mix-blend-mode:screen"/>`)
        .join("")}</g>`;
      break;
    }
    case "pattern": {
      const p = patternSvg(d, 1.25);
      defs += p.defs;
      body += p.fill === "noise" ? `<rect width="${w}" height="${h}" filter="url(#nz)"/>` : `<rect width="${w}" height="${h}" fill="${p.fill}"/>`;
      break;
    }
    case "image":
      if (image) {
        if (b.blur > 0) defs += `<filter id="ib"><feGaussianBlur stdDeviation="${Math.min(40, b.blur)}"/></filter>`;
        // Overscan like the page does, so blurred edges don't go transparent.
        const o = b.blur > 0 ? Math.min(80, b.blur * 2) : 0;
        body += `<image href="${image}" x="${-o}" y="${-o}" width="${w + 2 * o}" height="${h + 2 * o}" preserveAspectRatio="xMidYMid slice"${b.blur > 0 ? ' filter="url(#ib)"' : ""}/>`;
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

function iconSvg(paths: string, color: string, strokeWidth = 2, fill = "none"): string {
  return svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="${esc(fill)}" stroke="${esc(color)}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
  );
}

const ICON = {
  arrow: `<path d="M7 7h10v10"/><path d="M7 17 17 7"/>`,
  eye: `<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  pin: `<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>`,
};

function verifiedSvg(fill: string, check: string): string {
  return svgData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" fill="${esc(fill)}"/><path d="m8.5 12 2.4 2.4 4.6-4.8" fill="none" stroke="${esc(check)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
}

/* ------------------------------------------------------------------ */
/*  satori → resvg                                                     */
/* ------------------------------------------------------------------ */

async function toPng(node: ReactNode, width = OG_WIDTH, height = OG_HEIGHT): Promise<Uint8Array> {
  const svg = await satori(node, { width, height, fonts: ogFonts(), loadAdditionalAsset });
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { loadSystemFonts: false },
    imageRendering: 0,
    shapeRendering: 2,
    textRendering: 1,
  })
    .render()
    .asPng();
  return new Uint8Array(png.buffer, png.byteOffset, png.byteLength);
}

/**
 * Pre-rasterise a (blur-heavy) SVG at a fraction of its size and return it as
 * a PNG data URL. Big Gaussian blurs are the slow part of resvg; drawing them
 * at 1/4 scale and letting the upscale smooth them is ~20× cheaper and
 * visually identical for soft content like aurora blobs or frosted glass.
 */
function rasterize(svg: string, width: number): string {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: Math.max(16, Math.round(width)) }, font: { loadSystemFonts: false } }).render().asPng();
  return `data:image/png;base64,${toBase64(new Uint8Array(png.buffer, png.byteOffset, png.byteLength))}`;
}

/* ------------------------------------------------------------------ */
/*  Profile image                                                       */
/* ------------------------------------------------------------------ */

function topLinks(blocks: Block[]): { links: Block[]; total: number } {
  const all = blocks.filter((b) => b.type === "link" && b.enabled && (b.title.trim() || b.url.trim()));
  const sorted = [...all.filter((b) => b.featured), ...all.filter((b) => !b.featured)];
  return { links: sorted.slice(0, 3), total: all.length };
}

function linkLabel(b: Block): string {
  if (b.title.trim()) return b.title;
  return b.url.replace(/^[a-z]+:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

const BTN_RADIUS = { pill: 9999, rounded: 16, square: 5 } as const;

interface Surface {
  card: string;
  text: string;
  muted: string;
  accent: string;
  hairline: string;
}

function ButtonPill({ b, d, s, height, featured }: { b: Block; d: DesignConfig; s: Surface; height: number; featured: boolean }) {
  const btn = safe(d.buttons.color, s.text);
  const btnFg = safe(d.buttons.textColor, s.card);
  const radius = BTN_RADIUS[d.buttons.shape] ?? 9999;
  const style = d.buttons.style;
  let look: Record<string, string | number> = {};
  let fg = btnFg;
  switch (style) {
    case "fill":
      look = { backgroundColor: btn };
      break;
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
  }
  // The page draws featured links with an accent focus ring (offset 3px); mimic it.
  const ring = featured && style !== "underline" && style !== "brutal";
  const label = tidy(linkLabel(b));
  const emoji = d.buttons.showIcons ? tidy(b.emoji) : "";
  const underline = style === "underline";
  const button = (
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
      {emoji ? <div style={{ display: "flex", width: 30, fontSize: 24, marginRight: 12, justifyContent: "center" }}>{emoji}</div> : null}
      <div
        style={{
          display: "block",
          flexGrow: 1,
          fontSize: 23,
          fontWeight: 500,
          letterSpacing: -0.2,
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
  );
  const R = 5; // ring offset + width
  return (
    <div
      style={{
        display: "flex",
        margin: -R,
        padding: R - 2.5,
        borderRadius: underline ? 0 : radius === 9999 ? 9999 : radius + R,
        border: `2.5px solid ${ring ? rgba(s.accent, 0.55) : "transparent"}`,
      }}
    >
      {button}
    </div>
  );
}

function Avatar({ d, s, src, name, size }: { d: DesignConfig; s: Surface; src: string | null; name: string; size: number }) {
  // Initials sit on the theme's gradient when the page shows it (gradient /
  // mesh / aurora background or gradient cover), else on an accent tint.
  const showsGradient = ["gradient", "mesh", "aurora"].includes(d.background.type) || d.card.cover === "gradient";
  const shape = d.avatar.shape;
  const radius: Record<string, string | number> =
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
  const from = showsGradient ? safe(d.background.from, s.accent) : mix(s.card, s.accent, 0.1);
  const via = showsGradient ? safe(d.background.via, from) : mix(s.card, s.accent, 0.16);
  const to = showsGradient ? safe(d.background.to, s.card) : mix(s.card, s.accent, 0.26);
  const grad = mix(from, to, 0.5);
  const fg = !showsGradient && contrast(s.accent, grad) >= 3 ? s.accent : contrast(s.text, grad) >= 3 ? s.text : isDark(grad) ? "#ffffff" : INK;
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
        ...(src ? {} : { backgroundImage: `linear-gradient(135deg, ${from}, ${via} 55%, ${to})` }),
        ...(ring ? { boxShadow: ring } : {}),
        ...radius,
      }}
    >
      {src ? (
        <img src={src} width={size} height={size} style={{ width: size, height: size, objectFit: "cover" }} />
      ) : (
        <div style={{ display: "flex", fontSize: size * 0.36, fontWeight: 600, letterSpacing: -size * 0.012, color: fg }}>{initials(name)}</div>
      )}
    </div>
  );
}

function Chip({ s, children, mono = false }: { s: Surface; children: ReactNode; mono?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: 40,
        paddingLeft: 16,
        paddingRight: 18,
        borderRadius: 9999,
        border: `1.5px solid ${rgba(s.text, 0.14)}`,
        color: s.text,
        fontSize: 18,
        fontWeight: 500,
        fontFamily: mono ? MONO : SANS,
        maxWidth: 350,
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  );
}

export async function renderProfileOg(profile: ProfileDoc, views: number, opts: OgRenderOptions = {}): Promise<Uint8Array> {
  const d = profile.design;
  const W = OG_WIDTH;
  const H = OG_HEIGHT;

  const username = profile.username || "you";
  const displayName = profile.displayName.trim() || username;
  const { links, total } = topLinks(profile.blocks);
  const bgImageUrl = d.background.type === "image" ? d.background.imageUrl : "";
  const coverUrl = d.card.cover === "image" ? d.card.coverImage : "";

  const [avatarSrc, bgImage, coverImage] = await Promise.all([
    d.avatar.hidden ? Promise.resolve(null) : loadImage({ src: profile.avatarUrl, width: 320, height: 320, format: "png", maxBytes: 2_500_000 }, opts),
    bgImageUrl ? loadImage({ src: bgImageUrl, width: W, height: H, format: "jpg", maxBytes: 6_000_000 }, opts) : Promise.resolve(null),
    coverUrl ? loadImage({ src: coverUrl, width: W, height: 240, format: "jpg", maxBytes: 6_000_000 }, opts) : Promise.resolve(null),
    preloadEmoji([displayName, profile.bio, profile.status.emoji, profile.status.text, ...links.flatMap((l) => [l.title, l.emoji])]),
  ]);

  /* ---- surfaces & colours -------------------------------------- */
  const tone = backgroundTone(d);
  const cardColor = safe(d.card.color, "#ffffff");
  const opacity = Math.max(0, Math.min(100, d.card.opacity)) / 100;
  const effectiveCard = mix(tone, cardColor, opacity);
  const s: Surface = {
    card: effectiveCard,
    text: safe(d.text.color, isDark(effectiveCard) ? "#ffffff" : INK),
    muted: safe(d.text.muted, FOG),
    accent: safe(d.text.accent, INK),
    hairline: "",
  };
  s.hairline = rgba(s.text, 0.12);
  const dark = isDark(effectiveCard);

  /* ---- geometry --------------------------------------------------- */
  const hardShadow = d.card.shadow === "hard";
  const MX = 60;
  const MY = 52;
  const cardX = MX - (hardShadow ? 5 : 0);
  const cardY = MY - (hardShadow ? 5 : 0);
  const cardW = W - 2 * MX;
  const cardH = H - 2 * MY;
  const radius = Math.min(48, Math.round(d.card.radius * 1.4));
  const border = Math.min(4, d.card.borderWidth);
  const PAD = 48;
  const hasCover = d.card.cover !== "none" && opacity > 0.05;
  const COVER_H = 104;
  const AVATAR = 128;
  const showLinks = links.length > 0;
  const RIGHT_W = 408;
  const GAP = 48;
  const leftW = showLinks ? cardW - 2 * PAD - RIGHT_W - GAP : cardW - 2 * PAD;

  /* ---- card chrome ----------------------------------------------- */
  const shadows: Record<string, string | undefined> = {
    none: undefined,
    soft: `0 2px 4px rgba(0,0,0,0.05), 0 22px 48px rgba(0,0,0,${dark ? 0.4 : 0.12})`,
    float: `0 0 0 1px rgba(4,23,43,0.04), 0 30px 56px rgba(0,0,0,${dark ? 0.45 : 0.18}), 0 8px 14px rgba(0,0,0,0.08)`,
    hard: `10px 10px 0 0 ${safe(d.card.borderColor, INK)}`,
    glow: `0 0 0 1px ${rgba(s.accent, 0.22)}, 0 20px 80px ${rgba(s.accent, 0.32)}`,
  };
  const glassBlur = opacity < 0.98 ? Math.max(d.card.blur * 1.2, 0) : 0;
  // Aurora blobs and frosted glass are pure blur: rasterise them small.
  const bgSvg = backgroundSvg(d, W, H, bgImage);
  const bg = d.background.type === "aurora" ? rasterize(bgSvg, W / 3) : svgData(bgSvg);
  const frosted = opacity < 0.98 && glassBlur > 0 ? rasterize(backgroundSvg(d, W, H, bgImage, glassBlur), W / 4) : null;

  const coverFrom = safe(d.background.from, s.accent);
  const coverStyle: Record<string, string> =
    d.card.cover === "image" && coverImage
      ? {}
      : d.card.cover === "accent"
        ? { backgroundColor: s.accent }
        : { backgroundImage: `linear-gradient(120deg, ${coverFrom}, ${safe(d.background.via, coverFrom)}, ${safe(d.background.to, coverFrom)})` };

  /* ---- text ------------------------------------------------------- */
  const headingMono = getFont(d.text.headingFont).kind === "mono";
  const bodyMono = getFont(d.text.bodyFont).kind === "mono";
  const name = tidy(clip(displayName, 60)) || username;
  const nameFont = headingMono ? MONO : SANS;
  const verified = d.extras.verified;
  const nameRoom = leftW - (verified ? 56 : 0);
  let nameSize = 68;
  while (nameSize > 40 && textWidth(name, nameSize, headingMono, -0.03) > nameRoom) nameSize -= 2;
  const nameLines = textWidth(name, nameSize, headingMono, -0.03) > nameRoom ? 2 : 1;
  const bio = tidy(clip(profile.bio, 200));
  const bioLines = nameLines === 2 ? 1 : hasCover ? 2 : 3;
  const meta = [`@${username}`, profile.pronouns.trim(), profile.location.trim()].filter(Boolean).map((m) => clip(m, 28));

  const statusText = tidy(clip(profile.status.text, 40));
  const statusEmoji = tidy(profile.status.emoji);
  // One chip: the status (with a green "available" dot) or "Available for work".
  const chipLabel = statusText || (profile.available ? "Available for work" : "");
  const chip = chipLabel ? (
    <Chip s={s}>
      {profile.available ? (
        <div style={{ display: "flex", width: 10, height: 10, borderRadius: 9999, backgroundColor: "#10b981", marginRight: 10, flexShrink: 0, boxShadow: "0 0 0 4px rgba(16,185,129,0.2)" }} />
      ) : null}
      {statusText && statusEmoji ? <div style={{ display: "flex", marginRight: 8, fontSize: 19, flexShrink: 0 }}>{statusEmoji}</div> : null}
      <div style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chipLabel}</div>
    </Chip>
  ) : null;

  const stats: { icon: string; label: string }[] = [];
  if (d.extras.showViews && views > 0) stats.push({ icon: ICON.eye, label: `${compactNumber(views)} ${views === 1 ? "view" : "views"}` });
  if (total > 0) stats.push({ icon: ICON.link, label: `${total} ${total === 1 ? "link" : "links"}` });

  const logoDisc = dark ? s.text : INK;
  const logoStroke = dark ? effectiveCard : "#ffffff";

  const topOffset = hasCover ? COVER_H - AVATAR / 2 : PAD;
  const BTN_H = 64;

  const node = (
    <div style={{ display: "flex", position: "relative", width: W, height: H, fontFamily: SANS, color: s.text }}>
      <img src={bg} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />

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
          ...(shadows[d.card.shadow] ? { boxShadow: shadows[d.card.shadow] } : {}),
          overflow: "hidden",
          flexDirection: "column",
        }}
      >
        {frosted ? <img src={frosted} width={W} height={H} style={{ position: "absolute", left: -cardX, top: -cardY }} /> : null}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: cardW, height: cardH, backgroundColor: rgba(cardColor, opacity) }} />
        {hasCover ? (
          <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: cardW, height: COVER_H, ...coverStyle }}>
            {d.card.cover === "image" && coverImage ? <img src={coverImage} width={cardW} height={COVER_H} style={{ objectFit: "cover" }} /> : null}
          </div>
        ) : null}
        {border > 0 ? (
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 0,
              top: 0,
              width: cardW,
              height: cardH,
              borderRadius: radius,
              border: `${border * 1.25}px solid ${safe(d.card.borderColor, s.hairline)}`,
            }}
          />
        ) : opacity < 0.98 && opacity > 0.02 ? (
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 0,
              top: 0,
              width: cardW,
              height: cardH,
              borderRadius: radius,
              border: `1.5px solid ${rgba(safe(d.card.borderColor, "#ffffff"), 0.35)}`,
            }}
          />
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
            {/* Identity column */}
            <div style={{ display: "flex", flexDirection: "column", width: leftW, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "flex-end", height: d.avatar.hidden ? "auto" : AVATAR }}>
                {d.avatar.hidden ? null : <Avatar d={d} s={s} src={avatarSrc} name={name} size={AVATAR} />}
                {chip ? <div style={{ display: "flex", marginLeft: d.avatar.hidden ? 0 : 22, marginBottom: 4, minWidth: 0 }}>{chip}</div> : null}
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", marginTop: d.avatar.hidden && !chip ? 8 : 26 }}>
                <div
                  style={{
                    display: "block",
                    fontFamily: nameFont,
                    fontSize: nameSize,
                    fontWeight: headingMono ? 500 : 600,
                    letterSpacing: -nameSize * (headingMono ? 0.02 : 0.035),
                    lineHeight: 1.04,
                    lineClamp: nameLines,
                    maxWidth: nameRoom,
                  }}
                >
                  {name}
                </div>
                {verified ? (
                  <img
                    src={verifiedSvg(s.accent, contrast(s.accent, "#ffffff") > 2.2 ? "#ffffff" : INK)}
                    width={Math.round(nameSize * 0.56)}
                    height={Math.round(nameSize * 0.56)}
                    style={{ marginLeft: 12, marginTop: Math.round(nameSize * 0.26), flexShrink: 0 }}
                  />
                ) : null}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginTop: 12,
                  fontFamily: MONO,
                  fontSize: 21,
                  color: s.muted,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                {meta.map((m, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", color: i === 0 ? s.text : s.muted, flexShrink: i === 0 ? 0 : 1 }}>
                    {i > 0 ? <div style={{ display: "flex", width: 4, height: 4, borderRadius: 9999, backgroundColor: s.muted, marginLeft: 14, marginRight: 14 }} /> : null}
                    {m}
                  </div>
                ))}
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

            {/* Links column */}
            {showLinks ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: RIGHT_W,
                  marginLeft: GAP,
                  marginTop: hasCover ? AVATAR / 2 + 30 : 6,
                  gap: 16,
                }}
              >
                {links.map((b, i) => (
                  <ButtonPill key={b.id || i} b={b} d={d} s={s} height={BTN_H} featured={b.featured} />
                ))}
                {total > links.length ? (
                  <div style={{ display: "flex", justifyContent: "center", marginTop: 4, fontFamily: MONO, fontSize: 18, color: s.muted }}>
                    {`+ ${total - links.length} more`}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div style={{ display: "flex", alignItems: "center", paddingTop: 20, borderTop: `1.5px solid ${s.hairline}` }}>
            <img src={logoSvg(logoDisc, logoStroke)} width={30} height={30} />
            <div style={{ display: "flex", marginLeft: 12, fontSize: 21, fontWeight: 600, letterSpacing: -0.4, color: s.text }}>linker</div>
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

  return toPng(node);
}

/* ------------------------------------------------------------------ */
/*  Marketing images (homepage + unclaimed username)                    */
/* ------------------------------------------------------------------ */

function Orb({ x, y, size }: { x: number; y: number; size: number }) {
  // A soft coral glow: a radial gradient that fades out well before its edge.
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        backgroundImage: "radial-gradient(circle at center, rgba(255,136,104,0.95) 0%, rgba(255,168,136,0.62) 26%, rgba(255,190,165,0.26) 46%, rgba(255,214,196,0) 68%)",
      }}
    />
  );
}

function PaperBackdrop() {
  // Faint dotted "lab paper" grid.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}"><defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.1" fill="#d5d9e2"/></pattern><radialGradient id="f" cx="0.72" cy="0.5" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></radialGradient></defs><rect width="100%" height="100%" fill="#fff"/><rect width="100%" height="100%" fill="url(#d)" opacity=".7"/><rect width="100%" height="100%" fill="url(#f)"/></svg>`;
  return <img src={svgData(svg)} width={OG_WIDTH} height={OG_HEIGHT} style={{ position: "absolute", left: 0, top: 0 }} />;
}

function Brand({ size = 34 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <img src={logoSvg(INK, "#ffffff")} width={size} height={size} />
      <div style={{ display: "flex", marginLeft: 12, fontSize: size * 0.68, fontWeight: 500, letterSpacing: -size * 0.68 * 0.02, color: INK }}>Linker</div>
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

function BlackPill({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        height: 58,
        paddingLeft: 28,
        paddingRight: 24,
        borderRadius: 9999,
        backgroundColor: INK,
        color: "#ffffff",
        fontSize: 21,
        fontWeight: 500,
        letterSpacing: -0.2,
      }}
    >
      {children}
      <img src={iconSvg(ICON.arrow, "#ffffff", 2.2)} width={20} height={20} style={{ marginLeft: 12 }} />
    </div>
  );
}

type TermLine = { t: string; c: string }[];

function Terminal({ x, y, w, title, lines, caret = true }: { x: number; y: number; w: number; title: string; lines: TermLine[]; caret?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "absolute",
        left: x,
        top: y,
        width: w,
        borderRadius: 18,
        backgroundColor: CHARCOAL,
        boxShadow: "0 36px 70px rgba(90,30,10,0.28), 0 10px 20px rgba(0,0,0,0.18)",
        paddingBottom: 22,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", height: 50, paddingLeft: 20 }}>
        {["#ff5f57", "#ffbd2e", "#28c840"].map((c) => (
          <div key={c} style={{ display: "flex", width: 12, height: 12, borderRadius: 9999, backgroundColor: c, marginRight: 8 }} />
        ))}
        <div style={{ display: "flex", marginLeft: 12, fontFamily: MONO, fontSize: 15, color: "#6b6b6b" }}>{title}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", paddingLeft: 22, paddingRight: 22, fontFamily: MONO, fontSize: 17, lineHeight: 1.75 }}>
        {lines.map((line, i) => (
          <div key={i} style={{ display: "flex", height: 30, whiteSpace: "pre" }}>
            {line.map((seg, j) => (
              <div key={j} style={{ display: "flex", color: seg.c, whiteSpace: "pre" }}>
                {seg.t}
              </div>
            ))}
            {caret && i === lines.length - 1 ? <div style={{ display: "flex", width: 9, height: 19, marginTop: 6, marginLeft: 4, backgroundColor: "#e6e6e6" }} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

const T = { dim: "#858585", fg: "#e6e6e6", key: "#79b8ff", str: "#91c17a", punct: "#6b6b6b", ok: SPROUT };

function MiniCard({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  const w = 330;
  const links = ["Moreau Serif — out now", "Studio journal", "Book a portfolio review"];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "absolute",
        left: x,
        top: y,
        width: w,
        padding: 24,
        borderRadius: 22,
        backgroundColor: CREAM,
        border: `1px solid ${DOVE}`,
        boxShadow: "0 2px 4px rgba(0,0,0,0.04), 0 26px 50px rgba(40,20,10,0.16)",
        ...(rotate ? { transform: `rotate(${rotate}deg)` } : {}),
      }}
    >
      <div style={{ display: "flex", height: 58, borderRadius: 12, backgroundImage: "linear-gradient(120deg, #f2ede5, #fbe3d6, #ffc9b5)" }} />
      <div style={{ display: "flex", alignItems: "flex-end", marginTop: -30, paddingLeft: 4 }}>
        <div
          style={{
            display: "flex",
            width: 64,
            height: 64,
            borderRadius: 9999,
            alignItems: "center",
            justifyContent: "center",
            backgroundImage: "linear-gradient(135deg, #151515, #3a2a24)",
            boxShadow: `0 0 0 4px ${CREAM}`,
            color: "#fbe1d1",
            fontSize: 23,
            fontWeight: 600,
            letterSpacing: -0.5,
          }}
        >
          AM
        </div>
        <div style={{ display: "flex", alignItems: "center", marginLeft: 12, marginBottom: 4, height: 26, paddingLeft: 10, paddingRight: 11, borderRadius: 9999, border: `1px solid ${DOVE}`, fontSize: 12.5, color: INK, backgroundColor: PAPER }}>
          <div style={{ display: "flex", width: 7, height: 7, borderRadius: 9999, backgroundColor: "#10b981", marginRight: 7 }} />
          Available
        </div>
      </div>
      <div style={{ display: "flex", marginTop: 14, fontSize: 26, fontWeight: 600, letterSpacing: -0.9, color: INK }}>Ada Moreau</div>
      <div style={{ display: "flex", marginTop: 3, fontFamily: MONO, fontSize: 14, color: FOG }}>@ada · Lisbon</div>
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
              backgroundColor: i === 0 ? INK : "transparent",
              border: i === 0 ? "none" : `1px solid ${DOVE}`,
              color: i === 0 ? "#ffffff" : INK,
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            {l}
            <img src={iconSvg(ICON.arrow, i === 0 ? "#ffffff" : FOG, 2)} width={14} height={14} />
          </div>
        ))}
      </div>
    </div>
  );
}

export async function renderHomeOg(): Promise<Uint8Array> {
  const node = (
    <div style={{ display: "flex", position: "relative", width: OG_WIDTH, height: OG_HEIGHT, backgroundColor: PAPER, fontFamily: SANS, color: INK }}>
      <PaperBackdrop />
      <Orb x={905} y={300} size={760} />

      <Terminal
        x={700}
        y={78}
        w={440}
        title="~/linker — design.json"
        lines={[
          [
            { t: "$ ", c: T.dim },
            { t: "linker theme apply ", c: T.fg },
            { t: "midnight", c: T.str },
          ],
          [
            { t: "✓ ", c: T.ok },
            { t: "layout: bento", c: T.fg },
          ],
          [
            { t: "✓ ", c: T.ok },
            { t: "cursor: sparkle · click: ripple", c: T.fg },
          ],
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
        ]}
      />
      <MiniCard x={612} y={262} rotate={-3} />

      {/* Copy */}
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, top: 64, width: 600, height: OG_HEIGHT - 128 }}>
        <Brand />
        <div style={{ display: "flex", marginTop: 62 }}>
          <Eyebrow>LINK-IN-BIO · PROFILE CARDS</Eyebrow>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 22, fontSize: 76, fontWeight: 400, letterSpacing: -76 * 0.035, lineHeight: 1.02, color: INK }}>
          <div style={{ display: "flex" }}>One link for</div>
          <div style={{ display: "flex" }}>everything</div>
          <div style={{ display: "flex" }}>you make.</div>
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", alignItems: "center" }}>
          <BlackPill>Claim your link</BlackPill>
          <div style={{ display: "flex", marginLeft: 22, fontFamily: MONO, fontSize: 16, color: FOG, letterSpacing: 0.2 }}>
            8 layouts · 17 themes · 12 cursor trails
          </div>
        </div>
      </div>
    </div>
  );
  return toPng(node);
}

export async function renderUnclaimedOg(username: string): Promise<Uint8Array> {
  const handle = clip(username.toLowerCase().replace(/^@/, "").replace(/[^a-z0-9._-]/g, ""), 30) || "yourname";
  const slug = `/${handle}`;
  // Fit the slug on one line within the copy column.
  let size = 84;
  while (size > 40 && textWidth(slug, size, false, -0.03) > 600) size -= 2;
  const node = (
    <div style={{ display: "flex", position: "relative", width: OG_WIDTH, height: OG_HEIGHT, backgroundColor: PAPER, fontFamily: SANS, color: INK }}>
      <PaperBackdrop />
      <Orb x={930} y={330} size={720} />

      <Terminal
        x={712}
        y={150}
        w={420}
        title="~/linker — claim"
        lines={[
          [
            { t: "$ ", c: T.dim },
            { t: "linker claim ", c: T.fg },
            { t: clip(handle, 18), c: T.str },
          ],
          [
            { t: "✓ ", c: T.ok },
            { t: "checking availability…", c: T.fg },
          ],
          [
            { t: "✓ ", c: T.ok },
            { t: clip(slug, 18), c: T.str },
            { t: " is free", c: T.fg },
          ],
          [{ t: " ", c: T.fg }],
          [{ t: "// sign in to make it yours", c: T.dim }],
          [
            { t: "$ ", c: T.dim },
            { t: "_", c: CHARCOAL },
          ],
        ]}
      />

      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 72, top: 64, width: 610, height: OG_HEIGHT - 128 }}>
        <Brand />
        <div style={{ display: "flex", marginTop: 62 }}>
          <Eyebrow dot={SPROUT}>USERNAME AVAILABLE</Eyebrow>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 22, lineHeight: 1.04, fontWeight: 400 }}>
          <div style={{ display: "flex", fontSize: size, letterSpacing: -size * 0.035, color: INK }}>{slug}</div>
          <div style={{ display: "flex", fontSize: 76, letterSpacing: -76 * 0.035, color: FOG }}>is still free.</div>
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", alignItems: "center" }}>
          <BlackPill>Claim it on Linker</BlackPill>
          <div style={{ display: "flex", marginLeft: 22, fontFamily: MONO, fontSize: 16, color: FOG }}>free · takes 30 seconds</div>
        </div>
      </div>
    </div>
  );
  return toPng(node);
}
