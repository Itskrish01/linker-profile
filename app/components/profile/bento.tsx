import { resolveBentoTiles } from "~/lib/bento";
import type { RenderCtx } from "./parts";

/**
 * Bento layout renderer (placeholder — the full tile system replaces this).
 * Renders each resolved tile as a sized grid cell.
 */
export function BentoGrid({ ctx }: { ctx: RenderCtx }) {
  const tiles = resolveBentoTiles(ctx.profile);
  return (
    <div className="grid grid-cols-2 gap-3 @[640px]:grid-cols-4">
      {tiles.map(({ tile }) => (
        <div key={tile.id} className="lp-tile min-h-24 p-4 text-sm">
          {tile.id}
        </div>
      ))}
    </div>
  );
}
