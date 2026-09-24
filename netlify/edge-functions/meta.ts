import { fetchPublicProfile } from "../lib/firestore-rest.ts";

/*
 * Linker Profile is a static single-page app, so link-preview crawlers (X, WhatsApp,
 * LinkedIn, Discord, iMessage…) would only ever see the generic index.html.
 * This edge function rewrites the <head> of every HTML response with the
 * right title/description/og:image — per profile for /:username.
 */

interface Context {
  next(): Promise<Response>;
}

interface PageMeta {
  title: string;
  description: string;
  image: string;
  url: string;
  type: "website" | "profile";
  themeColor?: string;
}

const SITE_NAME = "Linker Profile";
const DEFAULT_DESCRIPTION =
  "A link-in-bio you can actually design — 8 layouts, 17 themes, custom cursors and live click analytics. One link for everything you make.";

const STATIC_PAGES: Record<string, { title: string; description?: string }> = {
  "/": { title: "Linker Profile — One link for everything you make." },
  "/themes": { title: "Themes · Linker Profile", description: "Seventeen hand-tuned themes and eight layouts for your Linker Profile card." },
  "/login": { title: "Log in · Linker Profile" },
  "/signup": { title: "Claim your link · Linker Profile", description: "Create a Linker Profile profile card in under a minute." },
};

const APP_PREFIXES = ["/dashboard", "/logout", "/api", "/og", "/assets"];

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const str = (v: unknown) => (typeof v === "string" ? v : "");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const cleanPath = (url: URL) => url.pathname.replace(/\/+$/, "") || "/";

/** Site-wide tags for any page (used directly, or when a profile lookup fails). */
function genericMeta(url: URL): PageMeta {
  const path = cleanPath(url);
  return {
    title: STATIC_PAGES[path]?.title ?? SITE_NAME,
    description: STATIC_PAGES[path]?.description ?? DEFAULT_DESCRIPTION,
    image: `${url.origin}/og.png`,
    url: `${url.origin}${path === "/" ? "" : path}`,
    type: "website",
  };
}

async function metaFor(url: URL): Promise<PageMeta> {
  const origin = url.origin;
  const path = cleanPath(url);
  const fallback = genericMeta(url);
  if (STATIC_PAGES[path] || APP_PREFIXES.some((p) => path.startsWith(p))) return fallback;

  const segments = path.split("/").filter(Boolean);
  if (segments.length !== 1) return fallback;
  const username = decodeURIComponent(segments[0]).toLowerCase();
  if (!/^[a-z0-9._-]{1,30}$/.test(username)) return fallback;

  const data = await fetchPublicProfile(username);
  if (!data) {
    return {
      ...fallback,
      title: `/${username} is still free · Linker Profile`,
      description: `Nobody has claimed /${username} yet. Make it yours on Linker Profile.`,
      image: `${origin}/og/${username}.png`,
    };
  }

  const p = data.profile;
  const seo = (p.seo ?? {}) as Record<string, unknown>;
  const design = (p.design ?? {}) as Record<string, Record<string, unknown>>;
  const name = str(p.displayName) || username;
  const version = typeof p.updatedAt === "number" ? p.updatedAt : Date.now();
  return {
    title: clip(str(seo.title) || `${name} (@${username}) · Linker Profile`, 90),
    description: clip(str(seo.description) || str(p.bio) || `All of ${name}'s links, in one place.`, 200),
    image: `${origin}/og/${username}.png?v=${version}`,
    url: `${origin}/${username}`,
    type: "profile",
    themeColor: str(design.background?.color) || undefined,
  };
}

function renderTags(m: PageMeta): string {
  const tags = [
    `<title>${escapeHtml(m.title)}</title>`,
    `<meta name="description" content="${escapeHtml(m.description)}">`,
    `<link rel="canonical" href="${escapeHtml(m.url)}">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:title" content="${escapeHtml(m.title)}">`,
    `<meta property="og:description" content="${escapeHtml(m.description)}">`,
    `<meta property="og:url" content="${escapeHtml(m.url)}">`,
    `<meta property="og:image" content="${escapeHtml(m.image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escapeHtml(m.title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(m.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(m.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(m.image)}">`,
  ];
  if (m.themeColor && /^#[0-9a-f]{3,8}$/i.test(m.themeColor)) {
    tags.push(`<meta name="theme-color" content="${m.themeColor}">`);
  }
  return tags.join("\n");
}

/** Replace any existing title/description/OG/Twitter tags with ours. */
export function injectMeta(html: string, m: PageMeta): string {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\s+(?:name|property)="(?:description|theme-color|og:[^"]*|twitter:[^"]*)"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "");
  return cleaned.replace(/<\/head>/i, `${renderTags(m)}\n</head>`);
}

export default async (req: Request, context: Context) => {
  const res = await context.next();
  const type = res.headers.get("content-type") ?? "";
  if (req.method !== "GET" || !type.includes("text/html")) return res;

  const url = new URL(req.url);
  let meta: PageMeta;
  try {
    // Never hold a page hostage to Firestore: fall back to generic tags after 2.5s.
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
    meta = (await Promise.race([metaFor(url), timeout])) ?? genericMeta(url);
  } catch {
    // Firestore unreachable — never claim a real profile is "still free".
    meta = genericMeta(url);
  }

  const headers = new Headers(res.headers);
  headers.delete("content-length");
  // Let Netlify's CDN cache the rewritten page briefly; browsers always revalidate.
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  headers.set("netlify-cdn-cache-control", "public, s-maxage=60, stale-while-revalidate=600");
  return new Response(injectMeta(await res.text(), meta), { status: res.status, headers });
};

export const config = {
  path: "/*",
  excludedPath: ["/assets/*", "/api/*", "/og/*", "/.netlify/*", "/*.png", "/*.ico", "/*.svg", "/*.jpg", "/*.webmanifest", "/*.txt", "/*.xml"],
  cache: "manual",
};
