#!/usr/bin/env node
/*
 * Renders every Open Graph image variant to PNGs for eyeballing:
 * all theme presets (via the demo profile), edge cases (long name, no bio,
 * emoji, many links…), the homepage and the unclaimed-username image.
 *
 *   node scripts/og-preview.mjs [outDir]      (default: $TMPDIR/linker-profile-og-preview)
 *
 * Env:
 *   OG_AVATAR=/path/to/image      use a local avatar (png/jpg/webp) for the demo profiles
 *   OG_TWEMOJI_DIR=/path/to/svgs  serve Twemoji from disk (e.g. an unpacked @twemoji/svg)
 *                                 instead of the CDN, for offline emoji checks
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { loadOgRenderer } from "./og-bundle.mjs";

const outDir = resolve(process.argv[2] ?? join(tmpdir(), "linker-profile-og-preview"));
mkdirSync(outDir, { recursive: true });
const og = await loadOgRenderer();

if (process.env.OG_TWEMOJI_DIR) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const m = /twemoji@[^/]+\/assets\/svg\/([0-9a-f-]+)\.svg$/.exec(String(url));
    if (!m) return real(url, init);
    try {
      return new Response(readFileSync(join(process.env.OG_TWEMOJI_DIR, `${m[1]}.svg`)), { headers: { "content-type": "image/svg+xml" } });
    } catch {
      return new Response("not found", { status: 404 });
    }
  };
}

const mime = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
const avatarUrl = process.env.OG_AVATAR
  ? `data:${mime[extname(process.env.OG_AVATAR).toLowerCase()] ?? "image/png"};base64,${readFileSync(process.env.OG_AVATAR).toString("base64")}`
  : "";

async function save(name, promise) {
  const t = performance.now();
  const png = await promise;
  writeFileSync(join(outDir, `${name}.png`), png);
  console.log(`${name.padEnd(28)} ${(png.length / 1024).toFixed(0).padStart(4)} KB  ${Math.round(performance.now() - t)} ms`);
}

for (const t of og.THEMES) {
  await save(`theme-${t.id}`, og.renderProfileOg(og.demoProfile(t.id, { avatarUrl }), 2431));
}

const base = og.demoProfile("studio");
const edge = {
  "edge-long-name": og.demoProfile("midnight", { displayName: "Maximilian Alexander Featherstonehaugh", username: "maximilian.featherstonehaugh" }),
  "edge-no-bio-no-avatar": og.demoProfile("sunset", { bio: "", status: { emoji: "", text: "" }, available: false }),
  "edge-emoji-name": og.demoProfile("candy", { displayName: "Zoë 🌸 Łukasz Dvořák", status: { emoji: "🎧", text: "On tour — Berlin 🇩🇪" } }),
  "edge-no-links": og.demoProfile("forest", { blocks: [] }),
  "edge-many-links-verified": og.demoProfile("lavender", {
    design: { ...og.demoProfile("lavender").design, extras: { ...base.design.extras, verified: true } },
    blocks: [...base.blocks, ...base.blocks.map((b) => ({ ...b, id: b.id + "x", featured: false }))],
  }),
  "edge-long-bio": og.demoProfile("brutal", {
    bio: "I write about typography, the web, and the quiet craft of making things that last. Previously at a type foundry for nine years; now independent, teaching workshops and publishing a monthly letter about letters. This sentence is here just to overflow.",
    blocks: [{ ...base.blocks[0], title: "An extraordinarily long link title that absolutely will not fit on one line" }, ...base.blocks.slice(1)],
  }),
  "edge-minimal": og.demoProfile("studio", { displayName: "", username: "q", bio: "", pronouns: "", location: "", status: { emoji: "", text: "" }, available: false, blocks: [] }),
  "edge-cjk": og.demoProfile("noir", { displayName: "山田 太郎 Taro", bio: "Привет! こんにちは — mixed scripts shouldn't crash." }),
};
for (const [name, p] of Object.entries(edge)) await save(name, og.renderProfileOg(p, name === "edge-long-name" ? 1_250_000 : 0));

await save("home", og.renderHomeOg());
await save("unclaimed", og.renderUnclaimedOg("ada"));
await save("unclaimed-long", og.renderUnclaimedOg("maximilian.featherstonehaug"));
console.log(`\n→ ${outDir}`);
