/*
 * Tiny, dependency-free map helpers for the Bento map tile:
 *  - geocode() searches places with Photon (OpenStreetMap data, CORS, no key)
 *  - lngLatToTile() / tileUrl() let <MapView> draw CARTO raster tiles itself
 */

export interface Place {
  label: string;
  lat: number;
  lng: number;
}

export const MAP_ATTRIBUTION = "© OpenStreetMap contributors © CARTO";

interface PhotonFeature {
  geometry?: { type?: string; coordinates?: unknown };
  properties?: Record<string, unknown>;
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** "Shibuya, Tokyo, Japan" — name/city/state/country with repeats removed. */
function placeLabel(p: Record<string, unknown>): string {
  const parts: string[] = [];
  for (const part of [str(p.name), str(p.city) || str(p.county), str(p.state), str(p.country)]) {
    if (!part) continue;
    if (parts.some((seen) => seen.toLowerCase() === part.toLowerCase())) continue;
    parts.push(part);
  }
  return parts.join(", ");
}

/** Search places by name. Resolves to [] on any failure (network, abort, bad data). */
export async function geocode(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (!q) return [];
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=en`;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const out: Place[] = [];
    const seen = new Set<string>();
    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const [lng, lat] = coords.map(Number);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const label = placeLabel(f.properties ?? {});
      if (!label || seen.has(label)) continue;
      seen.add(label);
      out.push({ label, lat, lng });
    }
    return out;
  } catch {
    return [];
  }
}

/** Fractional Web-Mercator tile coordinates for a point at a zoom level. */
export function lngLatToTile(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const n = 2 ** zoom;
  // Clamp to the Mercator limit so poles don't produce Infinity.
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const rad = (clampedLat * Math.PI) / 180;
  const x = ((lng + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return { x, y };
}

const SUBDOMAINS = ["a", "b", "c", "d"] as const;

/** CARTO basemap raster tile (retina). */
export function tileUrl(style: "light" | "dark", z: number, x: number, y: number): string {
  const sub = SUBDOMAINS[(((x + y) % 4) + 4) % 4];
  const layer = style === "dark" ? "dark_all" : "light_all";
  return `https://${sub}.basemaps.cartocdn.com/${layer}/${z}/${x}/${y}@2x.png`;
}
