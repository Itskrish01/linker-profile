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
  UserRound,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { sizeInfo, type BentoContent } from "~/lib/bento";
import type { BentoSize } from "~/lib/types";
import { cn } from "~/lib/utils";

/**
 * A tiny 4×2 grid with the tile's footprint filled in — used on size buttons.
 */
export function SizeGlyph({ size, className }: { size: BentoSize; className?: string }) {
  const s = sizeInfo(size);
  const cells = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      const on = c < s.cols && r < s.rows;
      cells.push(<rect key={`${r}${c}`} x={c * 5} y={r * 5} width={4} height={4} rx={1.1} fill="currentColor" opacity={on ? 1 : 0.22} />);
    }
  // Merge the footprint into one rounded block so it reads as a single tile.
  return (
    <svg viewBox="0 0 19 9" className={cn("h-[10px] w-[21px]", className)} aria-hidden>
      {cells}
      <rect x={0} y={0} width={s.cols * 5 - 1} height={s.rows * 5 - 1} rx={1.4} fill="currentColor" />
    </svg>
  );
}

export function contentIcon(c: BentoContent): LucideIcon {
  switch (c.kind) {
    case "profile":
      return UserRound;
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
        default:
          return Link2;
      }
  }
}

/** Curated tile colours that look good as full tile backgrounds. */
export const TILE_SWATCHES = [
  "#0a0a0a", "#ffffff", "#f2ede5", "#fbe1d1", "#ffe14d", "#ffb020",
  "#ff6b6b", "#ff5fb8", "#c4b5fd", "#7c5cff", "#2563eb", "#0ea5e9",
  "#a7f3d0", "#10b981", "#1f4d3a", "#3b3b3b",
];
