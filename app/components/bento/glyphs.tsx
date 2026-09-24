import {
  AtSign,
  Briefcase,
  Eye,
  Heading,
  Image as ImageIcon,
  Link2,
  MapPin,
  Music2,
  Smile,
  StickyNote,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import type { BentoContent } from "~/lib/bento";
import type { BentoSize } from "~/lib/types";
import { cn } from "~/lib/utils";

const SHAPES: Record<BentoSize, { x: number; y: number; w: number; h: number; r: number }> = {
  "1x1": { x: 4, y: 4, w: 8, h: 8, r: 2 },
  "2x1": { x: 1, y: 4.5, w: 14, h: 7, r: 2 },
  "1x2": { x: 4.5, y: 1, w: 7, h: 14, r: 2 },
  "2x2": { x: 1.5, y: 1.5, w: 13, h: 13, r: 3 },
  bar: { x: 1, y: 6, w: 14, h: 4, r: 2 },
};

/** A mini drawing of a tile footprint — used on the size buttons. */
export function SizeGlyph({ size, className }: { size: BentoSize; className?: string }) {
  const s = SHAPES[size];
  return (
    <svg viewBox="0 0 16 16" className={cn("h-4 w-4", className)} aria-hidden>
      <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill="currentColor" />
    </svg>
  );
}

export function contentIcon(c: BentoContent): LucideIcon {
  switch (c.kind) {
    case "status":
      return Smile;
    case "location":
      return MapPin;
    case "work":
      return Briefcase;
    case "views":
      return Eye;
    case "social":
      return AtSign;
    case "block":
      switch (c.block.type) {
        case "header":
          return Heading;
        case "text":
          return StickyNote;
        case "image":
          return ImageIcon;
        case "youtube":
          return Youtube;
        case "spotify":
          return Music2;
        case "map":
          return MapPin;
        default:
          return Link2;
      }
  }
}

/** Tile colours for status/work tiles (notes use NOTE_COLORS). */
export const TILE_SWATCHES = [
  "#ffffff", "#f1efe9", "#fff4c2", "#ffe1d6", "#ffdce8", "#e9e1ff", "#dcecff", "#d9f5e4",
  "#0a0a0a", "#2563eb", "#7c5cff", "#ff5fb8", "#ff6b6b", "#ffb020", "#10b981", "#1f4d3a",
];
