import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AuthError, requireFirebaseUser } from "../lib/firebase-auth.ts";

/*
 * GET /api/link-preview?url=https://…
 * Reads a page's Open Graph metadata (image, title, description, icon) so the
 * editor can show a preview image for each link. Signed-in users only, and it
 * refuses to fetch private/internal addresses (SSRF protection).
 */

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 4;

export interface LinkPreview {
  url: string;
  title: string;
  description: string;
  image: string;
  icon: string;
  siteName: string;
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra },
  });
}

/* ------------------------------------------------------------------ */
/*  SSRF guard                                                         */
/* ------------------------------------------------------------------ */

function isPrivateIPv4(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local incl. cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224 // multicast & reserved
  );
}

function isPrivateIPv6(ip: string): boolean {
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("::ffff:")) return isPrivateIPv4(v.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http(s) links are supported.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("Unsupported port.");
  if (url.username || url.password) throw new Error("URLs with credentials aren't supported.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) {
    throw new Error("That address isn't public.");
  }
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true, verbatim: true });
  if (!addresses.length) throw new Error("Couldn't resolve that host.");
  for (const { address, family } of addresses) {
    if (family === 4 ? isPrivateIPv4(address) : isPrivateIPv6(address)) throw new Error("That address isn't public.");
  }
  return url;
}

/** Fetch HTML, following redirects manually so every hop is re-validated. */
async function fetchHtml(start: URL): Promise<{ html: string; finalUrl: URL }> {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        // Many sites only serve OG tags to recognisable link-preview bots.
        "user-agent": "Mozilla/5.0 (compatible; LinkerProfilePreviewBot/1.0; +https://linker-profile.netlify.app) facebookexternalhit/1.1",
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "accept-language": "en",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new Error("Redirect without a location.");
      url = await assertPublicUrl(new URL(location, url).toString());
      continue;
    }
    if (!res.ok) throw new Error(`The page answered ${res.status}.`);
    const type = res.headers.get("content-type") ?? "";
    if (type.startsWith("image/")) return { html: `<meta property="og:image" content="${url.href}">`, finalUrl: url };
    if (!type.includes("html")) throw new Error("That link isn't a web page.");
    return { html: await readCapped(res), finalUrl: url };
  }
  throw new Error("Too many redirects.");
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    // Metadata lives in <head>; stop early once it's over.
    if (new TextDecoder().decode(value).includes("</head>")) break;
  }
  reader.cancel().catch(() => {});
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/* ------------------------------------------------------------------ */
/*  Metadata parsing                                                   */
/* ------------------------------------------------------------------ */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

function decodeEntities(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e: string) => ENTITIES[e])
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .trim();
}

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? "") : undefined;
}

export function parseMetadata(html: string, base: URL): LinkPreview {
  const head = html.slice(0, MAX_BYTES);
  const metas = new Map<string, string>();
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = (attr(tag, "property") ?? attr(tag, "name") ?? attr(tag, "itemprop"))?.toLowerCase();
    const content = attr(tag, "content");
    if (key && content && !metas.has(key)) metas.set(key, content);
  }
  const abs = (u?: string) => {
    if (!u) return "";
    try {
      const resolved = new URL(u, base);
      return resolved.protocol === "https:" || resolved.protocol === "http:" ? resolved.href : "";
    } catch {
      return "";
    }
  };

  let icon = "";
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = attr(tag, "rel")?.toLowerCase() ?? "";
    if (/(^|\s)(apple-touch-icon|icon)(\s|$)/.test(rel)) {
      icon = abs(attr(tag, "href"));
      if (rel.includes("apple-touch-icon")) break;
    }
  }

  const titleTag = head.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  const pick = (...keys: string[]) => keys.map((k) => metas.get(k)).find(Boolean);

  return {
    url: base.href,
    title: (pick("og:title", "twitter:title") ?? (titleTag ? decodeEntities(titleTag) : "")).slice(0, 140),
    description: (pick("og:description", "twitter:description", "description") ?? "").slice(0, 280),
    image: abs(pick("og:image:secure_url", "og:image:url", "og:image", "twitter:image", "twitter:image:src", "image")),
    icon: icon || abs("/favicon.ico"),
    siteName: (pick("og:site_name", "application-name") ?? base.hostname.replace(/^www\./, "")).slice(0, 80),
  };
}

/* ------------------------------------------------------------------ */

export default async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
  try {
    await requireFirebaseUser(req);
  } catch (e) {
    return json({ error: e instanceof AuthError ? e.message : "Unauthorized" }, 401);
  }

  const target = new URL(req.url).searchParams.get("url") ?? "";
  try {
    const url = await assertPublicUrl(/^https?:\/\//i.test(target) ? target : `https://${target}`);
    const { html, finalUrl } = await fetchHtml(url);
    return json(parseMetadata(html, finalUrl), 200, { "cache-control": "private, max-age=3600" });
  } catch (e) {
    const message = e instanceof Error && e.name !== "TimeoutError" ? e.message : "The page took too long to respond.";
    return json({ error: message }, 422);
  }
};
