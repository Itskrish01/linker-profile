#!/usr/bin/env node
/*
 * Renders the homepage Open Graph image to public/og.png (1200×630).
 *
 *   npm run og:home
 *
 * The same image is also served dynamically at /og/home.png by
 * netlify/functions/og.ts; this static copy is the default og:image and the
 * fallback the function redirects to if rendering ever fails.
 */
import { writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { loadOgRenderer, root } from "./og-bundle.mjs";

const og = await loadOgRenderer();
const png = await og.renderHomeOg();
const out = join(root, "public/og.png");
writeFileSync(out, png);
console.log(`wrote ${relative(root, out)} (${(png.length / 1024).toFixed(0)} KB)`);
