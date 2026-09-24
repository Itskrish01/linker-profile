/*
 * Shared by the og:* scripts: bundles netlify/lib/og-render.tsx (TSX + app
 * imports) with esbuild and imports it, so plain Node scripts can call the
 * same renderer the Netlify function uses.
 */
import { build } from "esbuild";
import { mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** @returns {Promise<Record<string, any>>} og-render exports plus `demoProfile` and `THEMES`. */
export async function loadOgRenderer() {
  // Keep the temporary bundle inside the repo so its external imports
  // (satori, resvg, react) resolve from ./node_modules.
  const dir = join(root, "node_modules/.cache/linker-profile-og");
  mkdirSync(dir, { recursive: true });
  const outfile = join(dir, `og-render-${process.pid}-${Date.now()}.mjs`);
  await build({
    stdin: {
      contents: [
        `export * from "./netlify/lib/og-render.tsx";`,
        `export { demoProfile } from "./app/lib/demo";`,
        `export { THEMES } from "./app/lib/design";`,
      ].join("\n"),
      resolveDir: root,
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    jsx: "automatic",
    external: ["@resvg/resvg-js", "satori", "react"],
    outfile,
    logLevel: "error",
  });
  try {
    return await import(pathToFileURL(outfile).href);
  } finally {
    rmSync(outfile, { force: true });
  }
}
