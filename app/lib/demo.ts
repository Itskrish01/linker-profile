import { DEFAULT_BENTO } from "./bento";
import { applyTheme, DEFAULT_DESIGN } from "./design";
import { newBlock, newSocial } from "./profile";
import type { ProfileDoc } from "./types";

/* ------------------------------------------------------------------ */
/*  Inline preview images                                              */
/*  Tasteful generated posters so demo links always have an og:image   */
/*  without depending on an external image host.                       */
/* ------------------------------------------------------------------ */

export type PosterVariant = "type" | "journal" | "calendar" | "orbit";

export interface PosterColors {
  /** Background. */
  bg: string;
  /** Main ink / foreground. */
  ink: string;
  /** Accent shape colour. */
  accent: string;
  /** Optional secondary shape colour (defaults to the accent). */
  soft?: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'SFMono-Regular', Menlo, Consolas, monospace";

/**
 * A 1200×630 (1.91:1, the og:image ratio) abstract / typographic poster as an
 * SVG data URI. `title` is set in the poster; `colors` drive every shape.
 */
export function svgPoster(title: string, colors: PosterColors, variant: PosterVariant = "type"): string {
  const { bg, ink, accent } = colors;
  const soft = colors.soft ?? accent;
  const t = esc(title);
  const grain =
    "<filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .07 0'/></filter><rect width='1200' height='630' filter='url(#g)'/>";
  let body = "";
  switch (variant) {
    case "type":
      // Motif centred so a square thumbnail crop still reads.
      body = `
        <circle cx='640' cy='318' r='214' fill='${accent}'/>
        <circle cx='640' cy='318' r='214' fill='none' stroke='${ink}' stroke-width='2' stroke-dasharray='2 10' transform='translate(-40 18)'/>
        <text x='600' y='470' text-anchor='middle' font-family="${SERIF}" font-size='430' font-style='italic' fill='${ink}' letter-spacing='-18'>Aa</text>
        <line x1='64' y1='84' x2='1136' y2='84' stroke='${ink}' stroke-width='2'/>
        <text x='64' y='64' font-family="${SANS}" font-size='24' font-weight='700' letter-spacing='6' fill='${ink}'>${t.toUpperCase()}</text>
        <text x='1136' y='64' text-anchor='end' font-family="${MONO}" font-size='22' fill='${ink}' opacity='.7'>6 weights · Regular — Black</text>
        <line x1='64' y1='546' x2='1136' y2='546' stroke='${ink}' stroke-width='2'/>
        <text x='64' y='590' font-family="${MONO}" font-size='22' fill='${ink}' opacity='.75'>ABCDEFGHIJKLM 0123456789 &amp;?!</text>
        <text x='1136' y='590' text-anchor='end' font-family="${SERIF}" font-size='30' font-style='italic' fill='${ink}'>Hand-set &amp; honest.</text>`;
      break;
    case "journal":
      body = `
        <g stroke='${ink}' stroke-opacity='.14' stroke-width='2'>${Array.from({ length: 12 }, (_, i) => `<line x1='0' y1='${58 + i * 48}' x2='1200' y2='${58 + i * 48}'/>`).join("")}</g>
        <circle cx='600' cy='300' r='168' fill='${accent}'/>
        <rect x='380' y='300' width='440' height='200' fill='${bg}'/>
        <path d='M392 300 H808' stroke='${ink}' stroke-width='3' stroke-linecap='round'/>
        <path d='M446 356 q38 -24 77 0 t77 0 t77 0 t77 0' fill='none' stroke='${soft}' stroke-width='6' stroke-linecap='round'/>
        <path d='M486 412 q38 -24 77 0 t77 0 t77 0' fill='none' stroke='${soft}' stroke-width='6' stroke-linecap='round' opacity='.55'/>
        <text x='64' y='92' font-family="${MONO}" font-size='22' letter-spacing='4' fill='${ink}' opacity='.7'>ENTRY 014</text>
        <text x='1136' y='92' text-anchor='end' font-family="${MONO}" font-size='22' letter-spacing='4' fill='${ink}' opacity='.7'>NOTES FROM THE BENCH</text>
        <text x='600' y='580' text-anchor='middle' font-family="${SERIF}" font-size='64' font-style='italic' fill='${ink}' letter-spacing='-1'>${t}</text>`;
      break;
    case "calendar": {
      const dots: string[] = [];
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 7; c++) {
          const x = 414 + c * 62;
          const y = 190 + r * 62;
          const hot = r === 2 && c === 4;
          dots.push(
            hot
              ? `<circle cx='${x}' cy='${y}' r='27' fill='${ink}'/><text x='${x}' y='${y + 8}' text-anchor='middle' font-family="${SANS}" font-size='22' font-weight='700' fill='${bg}'>${r * 7 + c + 1}</text>`
              : `<circle cx='${x}' cy='${y}' r='${(r + c) % 3 === 0 ? 6 : 4}' fill='${ink}' opacity='${(r * 7 + c) % 5 === 0 ? 0.55 : 0.22}'/>`
          );
        }
      body = `
        <circle cx='120' cy='600' r='260' fill='${accent}'/>
        <circle cx='1110' cy='40' r='200' fill='${soft}' opacity='.9'/>
        <rect x='366' y='128' width='468' height='372' rx='40' fill='${bg}' stroke='${ink}' stroke-opacity='.16' stroke-width='2'/>
        ${dots.join("")}
        <text x='64' y='92' font-family="${SANS}" font-size='36' font-weight='700' fill='${ink}' letter-spacing='-1'>${t}</text>
        <text x='1136' y='590' text-anchor='end' font-family="${MONO}" font-size='22' letter-spacing='4' fill='${ink}' opacity='.75'>30 MIN · VIDEO CALL</text>`;
      break;
    }
    case "orbit":
      body = `
        <g fill='none' stroke='${ink}' stroke-opacity='.22' stroke-width='2'>
          <ellipse cx='600' cy='315' rx='520' ry='180'/><ellipse cx='600' cy='315' rx='380' ry='260' transform='rotate(-18 600 315)'/>
        </g>
        <circle cx='600' cy='315' r='130' fill='${accent}'/>
        <circle cx='1030' cy='220' r='26' fill='${soft}'/>
        <circle cx='250' cy='455' r='16' fill='${ink}'/>
        <text x='600' y='338' text-anchor='middle' font-family="${SERIF}" font-size='64' font-style='italic' fill='${ink}'>${t}</text>`;
      break;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630' viewBox='0 0 1200 630'><rect width='1200' height='630' fill='${bg}'/>${body}${grain}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, " "))}`;
}

/** Preview images for the demo profile's links. */
export const DEMO_IMAGES = {
  serif: svgPoster("Moreau Serif", { bg: "#f3ece2", ink: "#1b1612", accent: "#ff8a65" }, "type"),
  journal: svgPoster("Journal", { bg: "#1f2a24", ink: "#f3ece2", accent: "#e9b872", soft: "#9cc5a1" }, "journal"),
  review: svgPoster("Portfolio review call", { bg: "#efe9ff", ink: "#221a44", accent: "#ffb4a2", soft: "#c9b8ff" }, "calendar"),
};

/** A fully populated sample profile used for previews and empty states. */
export function demoProfile(themeId = "studio", patch: Partial<ProfileDoc> = {}): ProfileDoc {
  return {
    uid: "demo",
    username: "ada",
    displayName: "Ada Moreau",
    avatarUrl: "",
    bio: "Type designer & tinkerer. Making the internet a little more hand-set.",
    pronouns: "she/her",
    location: "Lisbon",
    work: "Studio Moreau",
    education: "",
    website: "https://example.com",
    email: "",
    status: { emoji: "☕", text: "Drawing a new serif" },
    tags: ["type", "design"],
    available: true,
    socials: [newSocial("instagram", "ada"), newSocial("github", "ada"), newSocial("x", "ada"), newSocial("dribbble", "ada")],
    blocks: [
      newBlock("link", {
        title: "Moreau Serif — out now",
        subtitle: "A display serif in six weights",
        url: "https://example.com/serif",
        emoji: "🅰️",
        image: DEMO_IMAGES.serif,
        featured: true,
      }),
      newBlock("link", {
        title: "Studio journal",
        subtitle: "Notes on type, tools & process",
        url: "https://example.com/journal",
        emoji: "📓",
        image: DEMO_IMAGES.journal,
      }),
      newBlock("link", {
        title: "Book a portfolio review",
        subtitle: "30 min · free for students",
        url: "https://calendly.com",
        emoji: "🗓️",
        image: DEMO_IMAGES.review,
      }),
      newBlock("link", { title: "Letterforms newsletter", url: "https://example.com/newsletter", emoji: "✉️" }),
    ],
    design: applyTheme(DEFAULT_DESIGN, themeId),
    bento: DEFAULT_BENTO,
    seo: { title: "", description: "" },
    createdAt: Date.UTC(2024, 0, 1),
    updatedAt: Date.UTC(2024, 0, 1),
    ...patch,
  };
}
