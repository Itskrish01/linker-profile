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
      body = `
        <circle cx='905' cy='300' r='250' fill='${accent}'/>
        <circle cx='905' cy='300' r='250' fill='none' stroke='${ink}' stroke-width='2' stroke-dasharray='2 10' transform='translate(-34 22)'/>
        <text x='600' y='505' font-family="${SERIF}" font-size='560' font-style='italic' fill='${ink}' letter-spacing='-24'>Aa</text>
        <line x1='72' y1='92' x2='1128' y2='92' stroke='${ink}' stroke-width='2'/>
        <text x='72' y='72' font-family="${SANS}" font-size='26' font-weight='600' letter-spacing='6' fill='${ink}'>${t.toUpperCase()}</text>
        <text x='1128' y='72' text-anchor='end' font-family="${MONO}" font-size='24' fill='${ink}' opacity='.7'>Regular — Black</text>
        <text x='72' y='258' font-family="${SERIF}" font-size='132' fill='${ink}' letter-spacing='-4'>Hand-set</text>
        <text x='72' y='388' font-family="${SERIF}" font-size='132' font-style='italic' fill='${ink}' letter-spacing='-4'>&amp; honest.</text>
        <text x='72' y='566' font-family="${MONO}" font-size='24' fill='${ink}' opacity='.75'>ABCDEFGHIJKLM 0123456789 &amp;?!</text>`;
      break;
    case "journal":
      body = `
        <g stroke='${ink}' stroke-opacity='.16' stroke-width='2'>${Array.from({ length: 12 }, (_, i) => `<line x1='0' y1='${70 + i * 48}' x2='1200' y2='${70 + i * 48}'/>`).join("")}</g>
        <circle cx='930' cy='250' r='150' fill='${accent}'/>
        <rect x='780' y='250' width='300' height='300' fill='${bg}'/>
        <path d='M780 250 H1080' stroke='${ink}' stroke-width='3'/>
        <path d='M820 330 q40 -26 80 0 t80 0 t80 0' fill='none' stroke='${soft}' stroke-width='5' stroke-linecap='round'/>
        <path d='M820 394 q40 -26 80 0 t80 0 t80 0' fill='none' stroke='${soft}' stroke-width='5' stroke-linecap='round' opacity='.6'/>
        <text x='80' y='130' font-family="${MONO}" font-size='24' letter-spacing='4' fill='${ink}' opacity='.7'>ENTRY 014 · NOTES FROM THE BENCH</text>
        <text x='76' y='330' font-family="${SERIF}" font-size='150' font-style='italic' fill='${ink}' letter-spacing='-5'>${t}</text>
        <text x='80' y='420' font-family="${SANS}" font-size='34' fill='${ink}' opacity='.75'>Process, tools &amp; the odd failed glyph.</text>`;
      break;
    case "calendar": {
      const dots: string[] = [];
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 7; c++) {
          const x = 700 + c * 62;
          const y = 190 + r * 62;
          const hot = r === 2 && c === 4;
          dots.push(
            hot
              ? `<circle cx='${x}' cy='${y}' r='27' fill='${ink}'/><text x='${x}' y='${y + 9}' text-anchor='middle' font-family="${SANS}" font-size='24' font-weight='700' fill='${bg}'>${r * 7 + c + 1}</text>`
              : `<circle cx='${x}' cy='${y}' r='${(r + c) % 3 === 0 ? 6 : 4}' fill='${ink}' opacity='${(r * 7 + c) % 5 === 0 ? 0.55 : 0.22}'/>`
          );
        }
      body = `
        <circle cx='180' cy='560' r='300' fill='${accent}'/>
        <circle cx='330' cy='520' r='190' fill='${soft}' opacity='.85'/>
        <rect x='652' y='132' width='468' height='360' rx='36' fill='none' stroke='${ink}' stroke-opacity='.18' stroke-width='2'/>
        ${dots.join("")}
        <text x='80' y='130' font-family="${MONO}" font-size='24' letter-spacing='4' fill='${ink}' opacity='.7'>30 MIN · VIDEO CALL</text>
        <text x='76' y='250' font-family="${SANS}" font-size='84' font-weight='700' fill='${ink}' letter-spacing='-3'>${t.split(" ").slice(0, 2).join(" ")}</text>
        <text x='76' y='340' font-family="${SANS}" font-size='84' font-weight='700' fill='${ink}' letter-spacing='-3'>${t.split(" ").slice(2).join(" ")}</text>`;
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
