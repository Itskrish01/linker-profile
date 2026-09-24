/*
 * GET /api/social-widget — data for the rich Bento widgets on public pages.
 *
 *   ?kind=github&user=<login>
 *       → { user, total, weeks: number[][], counts: number[][] }
 *         ~52 Sunday-start weeks of contribution levels 0–4 (oldest first).
 *   ?kind=youtube&handle=<@handle | channel URL | channel id>
 *       → { channelId, title, url, videos: { id, title, published, thumbnail }[] }
 *
 * Public (profile pages are public) and heavily CDN-cached. It only ever talks
 * to github.com and www.youtube.com on paths it builds itself, so user input
 * can't point it anywhere else (no SSRF).
 */

const TIMEOUT_MS = 5000;
const MAX_BYTES = 4_000_000;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";

const OK_CACHE = {
  "cache-control": "public, max-age=600",
  "netlify-cdn-cache-control": "public, s-maxage=21600, stale-while-revalidate=86400",
};
const ERROR_CACHE = {
  "cache-control": "public, max-age=60",
  "netlify-cdn-cache-control": "public, s-maxage=120",
};

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      ...headers,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Shared parsing helpers                                             */
/* ------------------------------------------------------------------ */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => safeCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => safeCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, e: string) => ENTITIES[e.toLowerCase()] ?? m);
}

function safeCodePoint(n: number): string {
  try {
    return String.fromCodePoint(n);
  } catch {
    return "";
  }
}

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodeEntities(m[2] ?? m[3] ?? m[4] ?? "") : undefined;
}

/* ------------------------------------------------------------------ */
/*  GitHub contributions                                               */
/* ------------------------------------------------------------------ */

export interface GitHubContributions {
  user: string;
  total: number;
  /** Sunday-start weeks, oldest first. The last week may be shorter (it ends today). */
  weeks: number[][];
  /** Same shape as `weeks`, with contribution counts (0 when unknown). */
  counts: number[][];
}

export const GITHUB_LOGIN = /^[a-zA-Z0-9-]{1,39}$/;

/** Parse the HTML of https://github.com/users/<login>/contributions. */
export function parseGitHubContributions(html: string, user: string): GitHubContributions {
  // Tooltip text carries the count: "12 contributions on May 3rd." / "No contributions on …"
  const tipCounts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const target = attr(m[1], "for");
    if (!target) continue;
    const text = decodeEntities(m[2]).trim();
    const n = text.match(/^([\d,]+)\s+contributions?\b/i);
    tipCounts.set(target, n ? Number(n[1].replace(/,/g, "")) : /^no\s+contributions?/i.test(text) ? 0 : NaN);
  }

  const days = new Map<string, { level: number; count: number }>();
  for (const m of html.matchAll(/<td\b[^>]*>/gi)) {
    const tag = m[0];
    const date = attr(tag, "data-date");
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const rawLevel = Number(attr(tag, "data-level"));
    const level = Number.isFinite(rawLevel) ? Math.max(0, Math.min(4, Math.round(rawLevel))) : 0;
    const id = attr(tag, "id");
    let count = Number(attr(tag, "data-count"));
    if (!Number.isFinite(count) && id && tipCounts.has(id)) count = tipCounts.get(id)!;
    days.set(date, { level, count: Number.isFinite(count) ? count : 0 });
  }

  const dates = [...days.keys()].sort();
  const weeks: number[][] = [];
  const counts: number[][] = [];
  let week: number[] | null = null;
  let weekCounts: number[] = [];
  for (const date of dates) {
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (dow === 0 || !week) {
      // A new Sunday-start column. The very first column is kept only when it
      // starts on a Sunday, so every week's index 0 is always a Sunday.
      if (week && week.length) {
        weeks.push(week);
        counts.push(weekCounts);
      }
      week = dow === 0 ? [] : null;
      weekCounts = [];
      if (!week) continue;
    }
    // Fill any gap (missing cells) with empty days so indices stay = weekday.
    while (week.length < dow) {
      week.push(0);
      weekCounts.push(0);
    }
    const d = days.get(date)!;
    week.push(d.level);
    weekCounts.push(d.count);
  }
  if (week && week.length) {
    weeks.push(week);
    counts.push(weekCounts);
  }

  const heading = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const total = heading
    ? Number(heading[1].replace(/,/g, ""))
    : counts.reduce((sum, w) => sum + w.reduce((a, b) => a + b, 0), 0);

  return { user, total, weeks: weeks.slice(-53), counts: counts.slice(-53) };
}

async function fetchText(url: string, headers: Record<string, string> = {}, hops = 2): Promise<{ status: number; text: string }> {
  const res = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9", ...headers },
  });
  if (res.status >= 300 && res.status < 400) {
    // Follow a couple of redirects, and only within the same fixed host.
    const location = res.headers.get("location");
    const next = location ? new URL(location, url) : null;
    if (!next || hops <= 0 || next.protocol !== "https:" || next.hostname !== new URL(url).hostname) {
      throw new HttpError(502, "Upstream redirected somewhere unexpected.");
    }
    return fetchText(next.href, headers, hops - 1);
  }
  const buf = await res.arrayBuffer();
  return { status: res.status, text: new TextDecoder().decode(buf.slice(0, MAX_BYTES)) };
}

async function github(user: string): Promise<GitHubContributions> {
  if (!GITHUB_LOGIN.test(user)) throw new HttpError(400, "That isn't a valid GitHub username.");
  const { status, text } = await fetchText(`https://github.com/users/${user}/contributions`, {
    accept: "text/html",
  });
  if (status === 404) throw new HttpError(404, "GitHub user not found.");
  if (status !== 200) throw new HttpError(502, `GitHub answered ${status}.`);
  const data = parseGitHubContributions(text, user);
  if (!data.weeks.length) throw new HttpError(502, "Couldn't read the contribution graph.");
  return data;
}

/* ------------------------------------------------------------------ */
/*  YouTube latest videos                                              */
/* ------------------------------------------------------------------ */

export interface YouTubeVideo {
  id: string;
  title: string;
  published: string;
  thumbnail: string;
}

export interface YouTubeFeed {
  channelId: string;
  title: string;
  url: string;
  videos: YouTubeVideo[];
}

const CHANNEL_ID = /^UC[\w-]{22}$/;
const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);
const SEGMENT = /^[\p{L}\p{N}._-]{1,100}$/u;

/**
 * Normalise the user's input into either a channel id, or a youtube.com path
 * we'll fetch to find it (always rebuilt from validated pieces).
 */
export function parseYouTubeInput(raw: string): { channelId: string } | { path: string } | null {
  let input = raw.trim();
  if (!input || input.length > 300) return null;
  if (CHANNEL_ID.test(input)) return { channelId: input };

  if (/^(https?:)?\/\//i.test(input) || /^([a-z0-9-]+\.)*youtube\.com\//i.test(input)) {
    let url: URL;
    try {
      url = new URL(/^https?:/i.test(input) ? input : `https://${input.replace(/^\/\//, "")}`);
    } catch {
      return null;
    }
    if (!YT_HOSTS.has(url.hostname.toLowerCase())) return null;
    const segs = url.pathname.split("/").filter(Boolean).map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return "";
      }
    });
    if (!segs.length) return null;
    if (segs[0] === "channel") return segs[1] && CHANNEL_ID.test(segs[1]) ? { channelId: segs[1] } : null;
    if (segs[0].startsWith("@")) input = segs[0];
    else if ((segs[0] === "c" || segs[0] === "user") && segs[1] && SEGMENT.test(segs[1])) {
      return { path: `/${segs[0]}/${encodeURIComponent(segs[1])}` };
    } else if (SEGMENT.test(segs[0])) return { path: `/${encodeURIComponent(segs[0])}` }; // legacy /name
    else return null;
  }

  const handle = input.replace(/^@/, "");
  if (!SEGMENT.test(handle)) return null;
  return { path: `/@${encodeURIComponent(handle)}` };
}

/** Pull the channel id out of a channel page's HTML. */
export function extractChannelId(html: string): string | null {
  const patterns = [
    /<meta[^>]+itemprop=["']identifier["'][^>]+content=["'](UC[\w-]{22})["']/i,
    /<meta[^>]+content=["'](UC[\w-]{22})["'][^>]+itemprop=["']identifier["']/i,
    /"externalId"\s*:\s*"(UC[\w-]{22})"/,
    /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})["']/i,
    /"browseId"\s*:\s*"(UC[\w-]{22})"/,
    /"channelId"\s*:\s*"(UC[\w-]{22})"/,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return m[1];
  }
  return null;
}

function tagText(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  if (!m) return "";
  return decodeEntities(m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1")).trim();
}

/** Parse https://www.youtube.com/feeds/videos.xml?channel_id=… */
export function parseYouTubeFeed(xml: string, channelId: string, limit = 6): YouTubeFeed {
  const firstEntry = xml.search(/<entry\b/i);
  const head = firstEntry === -1 ? xml : xml.slice(0, firstEntry);
  const feedId = tagText(head, "yt:channelId");
  const id = CHANNEL_ID.test(feedId) ? feedId : channelId;
  const title = tagText(head, "title") || tagText(head, "name");

  let url = `https://www.youtube.com/channel/${id}`;
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    if (attr(m[0], "rel") === "alternate") {
      const href = attr(m[0], "href") ?? "";
      try {
        if (YT_HOSTS.has(new URL(href).hostname)) url = href;
      } catch {
        /* keep default */
      }
      break;
    }
  }

  const videos: YouTubeVideo[] = [];
  for (const m of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)) {
    const entry = m[1];
    const vid = tagText(entry, "yt:videoId");
    if (!/^[\w-]{11}$/.test(vid)) continue;
    videos.push({
      id: vid,
      title: tagText(entry, "title") || tagText(entry, "media:title"),
      published: tagText(entry, "published"),
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
    });
    if (videos.length >= limit) break;
  }
  return { channelId: id, title, url, videos };
}

async function youtube(raw: string): Promise<YouTubeFeed> {
  const input = parseYouTubeInput(raw);
  if (!input) throw new HttpError(400, "That isn't a YouTube channel handle, link or id.");

  let channelId: string;
  if ("channelId" in input) channelId = input.channelId;
  else {
    const { status, text } = await fetchText(`https://www.youtube.com${input.path}`, {
      accept: "text/html",
      // Skip the EU cookie-consent interstitial.
      cookie: "SOCS=CAI; CONSENT=YES+cb",
    });
    if (status === 404) throw new HttpError(404, "YouTube channel not found.");
    if (status !== 200) throw new HttpError(502, `YouTube answered ${status}.`);
    const found = extractChannelId(text);
    if (!found) throw new HttpError(404, "Couldn't find that YouTube channel.");
    channelId = found;
  }

  const { status, text } = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    accept: "application/atom+xml, application/xml;q=0.9, */*;q=0.5",
  });
  if (status === 404) throw new HttpError(404, "YouTube channel not found.");
  if (status !== 200) throw new HttpError(502, `YouTube answered ${status}.`);
  return parseYouTubeFeed(text, channelId);
}

/* ------------------------------------------------------------------ */

// Warm instances keep recent answers so bursts don't re-hit upstream.
const memo = new Map<string, { at: number; data: unknown }>();
const MEMO_MS = 10 * 60 * 1000;

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.data as T;
  const data = await load();
  if (memo.size > 500) memo.clear();
  memo.set(key, { at: Date.now(), data });
  return data;
}

export default async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET", allow: "GET" },
    });
  }
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405, { allow: "GET", ...ERROR_CACHE });

  const params = new URL(req.url).searchParams;
  const kind = params.get("kind");
  try {
    if (kind === "github") {
      const user = (params.get("user") ?? "").trim().replace(/^@/, "");
      if (!GITHUB_LOGIN.test(user)) throw new HttpError(400, "That isn't a valid GitHub username.");
      return json(await cached(`gh:${user.toLowerCase()}`, () => github(user)), 200, OK_CACHE);
    }
    if (kind === "youtube") {
      const handle = params.get("handle") ?? "";
      if (!parseYouTubeInput(handle)) throw new HttpError(400, "That isn't a YouTube channel handle, link or id.");
      return json(await cached(`yt:${handle.trim().toLowerCase()}`, () => youtube(handle)), 200, OK_CACHE);
    }
    throw new HttpError(400, "Unknown widget kind.");
  } catch (e) {
    if (e instanceof HttpError) {
      const headers = e.status < 500 ? { ...ERROR_CACHE, "netlify-cdn-cache-control": "public, s-maxage=600" } : ERROR_CACHE;
      return json({ error: e.message }, e.status, headers);
    }
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return json({ error: timeout ? "The upstream service took too long." : "Couldn't load that right now." }, timeout ? 504 : 502, ERROR_CACHE);
  }
};
