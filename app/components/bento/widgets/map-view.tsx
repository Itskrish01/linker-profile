import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAP_ATTRIBUTION, lngLatToTile, tileUrl } from "~/lib/map";

/*
 * A static, bento.me-style map: CARTO raster tiles laid out by hand to fill
 * the parent (which must be positioned), centred on a point with a soft
 * pulsing pin. No map library and no interaction; the tile is a picture.
 */

const MAP_ATTRIBUTION_SHORT = "© OpenStreetMap © CARTO";
const TILE = 256; // CSS px per tile (the images are @2x, so crisp on retina)
const BG = { light: "#eceeea", dark: "#1d1f21" } as const;

const CSS = `
@keyframes lpw-map-pulse{0%{transform:scale(1);opacity:.45}70%,100%{transform:scale(3.2);opacity:0}}
.lpw-map-pulse{animation:lpw-map-pulse 2.4s cubic-bezier(.2,.6,.3,1) infinite}
.lpw-map-tile{opacity:0;transition:opacity .35s ease}
.lpw-map-tile[data-loaded]{opacity:1}
@media (prefers-reduced-motion: reduce){.lpw-map-pulse{animation:none;opacity:.18;transform:scale(2)}.lpw-map-tile{transition:none}}
`;

interface Tile {
  key: string;
  src: string;
  left: number;
  top: number;
}

function layoutTiles(lat: number, lng: number, zoom: number, w: number, h: number, dark: boolean): Tile[] {
  if (w <= 0 || h <= 0) return [];
  const z = Math.max(0, Math.min(19, Math.round(zoom)));
  const n = 2 ** z;
  const c = lngLatToTile(lng, lat, z);
  // World-pixel position of the container's top-left corner (rounded so tile
  // edges land on whole pixels and never show hairline seams).
  const originX = Math.round(c.x * TILE - w / 2);
  const originY = Math.round(c.y * TILE - h / 2);
  const x0 = Math.floor(originX / TILE);
  const x1 = Math.floor((originX + w - 1) / TILE);
  const y0 = Math.max(0, Math.floor(originY / TILE));
  const y1 = Math.min(n - 1, Math.floor((originY + h - 1) / TILE));
  const tiles: Tile[] = [];
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const wx = ((tx % n) + n) % n; // wrap around the antimeridian
      tiles.push({
        key: `${z}/${tx}/${ty}`,
        src: tileUrl(dark ? "dark" : "light", z, wx, ty),
        left: tx * TILE - originX,
        top: ty * TILE - originY,
      });
    }
  }
  return tiles;
}

export function MapView({
  lat,
  lng,
  zoom = 11,
  dark = false,
  className,
  children,
}: {
  lat: number;
  lng: number;
  zoom?: number;
  dark?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const valid = Number.isFinite(lat) && Number.isFinite(lng);
  const tiles = valid ? layoutTiles(lat, lng, zoom, size.w, size.h, dark) : [];

  return (
    <div
      ref={ref}
      className={["absolute inset-0 overflow-hidden", className].filter(Boolean).join(" ")}
      style={{ background: dark ? BG.dark : BG.light, isolation: "isolate" }}
    >
      <style>{CSS}</style>
      <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="lpw-map-tile absolute max-w-none"
            style={{ left: t.left, top: t.top, width: TILE, height: TILE, pointerEvents: "none" }}
            onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "")}
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        ))}
      </div>

      {/* Pin */}
      {valid && (
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2" style={{ width: 0, height: 0 }}>
          <span
            className="lpw-map-pulse absolute rounded-full"
            style={{ left: -9, top: -9, width: 18, height: 18, background: "currentColor" }}
          />
          <span
            className="absolute rounded-full"
            style={{
              left: -11,
              top: -11,
              width: 22,
              height: 22,
              background: "#fff",
              boxShadow: "0 1px 2px rgba(0,0,0,.18), 0 4px 12px -2px rgba(0,0,0,.22)",
            }}
          />
          <span className="absolute rounded-full" style={{ left: -7, top: -7, width: 14, height: 14, background: "currentColor" }} />
        </div>
      )}

      {children}

      <span
        className="pointer-events-none absolute bottom-1 right-2 select-none whitespace-nowrap"
        style={{
          fontSize: 9,
          lineHeight: "12px",
          letterSpacing: 0,
          color: dark ? "rgba(255,255,255,.45)" : "rgba(0,0,0,.4)",
        }}
      >
        {/* Narrow tiles get OSM's short form so the credit never clips. */}
        {size.w > 0 && size.w < 260 ? MAP_ATTRIBUTION_SHORT : MAP_ATTRIBUTION}
      </span>
    </div>
  );
}
