// Generates the favicon set in public/ from the Linker Profile logo mark.
// Usage: node scripts/gen-icons.mjs
import { writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const mark = (bg = "#0a0a0a", fg = "#ffffff", pad = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${24 + pad * 2} ${24 + pad * 2}">
  <circle cx="12" cy="12" r="12" fill="${bg}"/>
  <path d="M8.2 13.9 13.9 8.2" stroke="${fg}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M10.6 7.4 11.5 6.5a3 3 0 0 1 4.2 4.2l-.9.9M13.4 16.6l-.9.9a3 3 0 0 1-4.2-4.2l.9-.9" stroke="${fg}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
</svg>`;

// Square, full-bleed variant for home-screen icons (iOS/Android mask them).
const tile = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <rect width="24" height="24" fill="#0a0a0a"/>
  <g transform="translate(12 12) scale(0.95) translate(-11.5 -12)">
    <path d="M8.2 13.9 13.9 8.2" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M10.6 7.4 11.5 6.5a3 3 0 0 1 4.2 4.2l-.9.9M13.4 16.6l-.9.9a3 3 0 0 1-4.2-4.2l.9-.9" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  </g>
</svg>`;

const png = (svg, size) => new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();

// Browsers: scalable SVG, with a light ring in dark mode so the disc stays visible.
writeFileSync(
  "public/favicon.svg",
  mark().replace(
    "<circle",
    `<style>@media (prefers-color-scheme: dark){circle{fill:#fff}path{stroke:#0a0a0a}}</style><circle`
  )
);

// Legacy .ico with 16/32/48 PNG entries.
const sizes = [16, 32, 48];
const images = sizes.map((s) => png(mark(), s));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = 6 + 16 * images.length;
const entries = images.map((img, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(sizes[i], 0);
  e.writeUInt8(sizes[i], 1);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(img.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += img.length;
  return e;
});
writeFileSync("public/favicon.ico", Buffer.concat([header, ...entries, ...images]));

writeFileSync("public/apple-touch-icon.png", png(tile(), 180));
writeFileSync("public/icon-192.png", png(tile(), 192));
writeFileSync("public/icon-512.png", png(tile(), 512));

writeFileSync(
  "public/site.webmanifest",
  JSON.stringify(
    {
      name: "Linker Profile",
      short_name: "Linker Profile",
      description: "One link for everything you make.",
      start_url: "/dashboard",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    null,
    2
  ) + "\n"
);
console.log("icons written to public/");
