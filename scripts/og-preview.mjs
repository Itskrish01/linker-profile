#!/usr/bin/env node
/*
 * Renders every Open Graph image variant to PNGs for eyeballing:
 * all theme presets (via the demo profile), edge cases (long name, no bio,
 * emoji, many links…), the homepage and the unclaimed-username image.
 *
 *   node scripts/og-preview.mjs [outDir]      (default: ./.og-preview)
 *
 * Set OG_AVATAR=/path/to/image to use a local avatar file for the demo profiles.
 */
import { build } from "esbuild";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(process.argv[2] ?? join(root, ".og-preview"));
mkdirSync(outDir, { recursive: true });

const bundle = join(outDir, `.og-render-${process.pid}.mjs`);
await build({
  stdin: {
    contents: `export * from "./netlify/lib/og-render.tsx"; export { demoProfile } from "./app/lib/demo"; export { THEMES } from "./app/lib/design";`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  jsx: "automatic",
  external: ["@resvg/resvg-js", "satori", "react"],
  outfile: bundle,
  logLevel: "error",
});
const og = await import(pathToFileURL(bundle).href);
rmSync(bundle, { force: true });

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
