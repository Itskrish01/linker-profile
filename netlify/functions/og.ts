import { fetchPublicProfile } from "../lib/firestore-rest.ts";
import { renderHomeOg, renderProfileOg, renderUnclaimedOg } from "../lib/og-render.tsx";
import { normalizeProfile } from "../../app/lib/profile";

/*
 * Open Graph share images, served at /og/:username.png (see netlify.toml).
 *
 *   /og/ada.png?v=<updatedAt>  → 1200×630 card in ada's theme
 *   /og/home.png               → the homepage image (same as public/og.png)
 *   /og/nobody.png             → "/nobody is still free." (200, so previews work)
 *
 * The `v` query param is a cache-buster; `Netlify-Vary: query=v` makes it part
 * of the CDN cache key so a profile edit produces a fresh image immediately.
 */

const USERNAME_RE = /^[a-z0-9._-]{1,30}$/;

function png(body: Uint8Array | null, cdnCache: string, browserMaxAge = 300): Response {
  return new Response(body as BodyInit | null, {
    status: 200,
    headers: {
      "content-type": "image/png",
      "cache-control": `public, max-age=${browserMaxAge}`,
      "netlify-cdn-cache-control": cdnCache,
      "netlify-vary": "query=v",
      "x-content-type-options": "nosniff",
    },
  });
}

const PROFILE_CACHE = "public, s-maxage=3600, stale-while-revalidate=604800";
// "Still free" can stop being true any minute (and a Firestore hiccup looks the
// same as a missing user), so keep those short.
const UNCLAIMED_CACHE = "public, s-maxage=300, stale-while-revalidate=600";

function slugFrom(url: URL): string {
  const last = url.pathname.split("/").filter(Boolean).pop() ?? "";
  let slug = last;
  try {
    slug = decodeURIComponent(last);
  } catch {
    /* keep raw */
  }
  return slug
    .replace(/\.png$/i, "")
    .replace(/^@/, "")
    .trim()
    .toLowerCase();
}

export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const head = req.method === "HEAD";
  try {
    const slug = slugFrom(url);

    // "/og", "/og/" and "/og/home.png" → the homepage image.
    if (!slug || slug === "og" || slug === "home") {
      const img = await renderHomeOg();
      return png(head ? null : img, PROFILE_CACHE);
    }
    if (!USERNAME_RE.test(slug)) return Response.redirect(new URL("/og.png", url.origin).href, 302);

    const found = await fetchPublicProfile(slug);
    if (!found) {
      const img = await renderUnclaimedOg(slug);
      return png(head ? null : img, UNCLAIMED_CACHE, 60);
    }

    const profile = normalizeProfile(found.profile);
    if (!profile.username) profile.username = slug;
    // The site origin lets the renderer transcode WebP avatars via Netlify Image CDN.
    const img = await renderProfileOg(profile, found.views, { origin: url.origin });
    return png(head ? null : img, PROFILE_CACHE);
  } catch (err) {
    console.error("og render failed", err);
    return new Response(null, {
      status: 302,
      headers: { location: new URL("/og.png", url.origin).href, "cache-control": "public, max-age=60" },
    });
  }
};
