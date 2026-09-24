import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, type SortingStrategy } from "@dnd-kit/sortable";
import { EyeOff, ImageMinus, ImagePlus, Loader2, Palette, RotateCcw } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { BentoFrame, BentoTileView, bentoVars, cellStyle } from "~/components/profile/bento";
import type { RenderCtx } from "~/components/profile/parts";
import { BENTO_SIZES, resolveBentoTiles, supportsImage, supportsResize, tileLabel, type ResolvedTile } from "~/lib/bento";
import { backgroundStyle, designVars } from "~/lib/design";
import { googleFontsHref } from "~/lib/fonts";
import type { BentoSize, BentoTile, ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";
import { SizeGlyph, TILE_SWATCHES } from "./glyphs";

export type Device = "phone" | "desktop";

export interface CanvasActions {
  select: (id: string | null) => void;
  patch: (id: string, patch: Partial<BentoTile>) => void;
  reorder: (visibleOrder: string[]) => void;
  upload: (id: string, file: File) => void;
}

/** Items keep their grid slot while dragging — the grid itself reflows live. */
const noShift: SortingStrategy = () => null;

const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

export function BentoCanvas({
  profile,
  views,
  device,
  selectedId,
  busy,
  actions,
}: {
  profile: ProfileDoc;
  views: number;
  device: Device;
  selectedId: string | null;
  busy: ReadonlySet<string>;
  actions: CanvasActions;
}) {
  const design = profile.design;
  const ctx: RenderCtx = useMemo(() => ({ profile, design, views, preview: true, onBlockClick: () => {} }), [profile, design, views]);
  const items = useMemo(() => resolveBentoTiles(profile), [profile]);
  const ids = useMemo(() => items.map((i) => i.tile.id), [items]);

  const [order, setOrder] = useState<string[] | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const lastOver = useRef<UniqueIdentifier | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const byId = useMemo(() => new Map(items.map((i) => [i.tile.id, i])), [items]);
  const shown = (order ?? ids).map((id) => byId.get(id)).filter((x): x is ResolvedTile => !!x);
  const active = activeId ? byId.get(String(activeId)) : undefined;

  const onDragStart = (e: DragStartEvent) => {
    setActiveId(e.active.id);
    setOrder(ids);
    lastOver.current = null;
    actions.select(String(e.active.id));
  };
  const onDragOver = ({ active: a, over }: DragOverEvent) => {
    if (!over || over.id === a.id) {
      lastOver.current = null;
      return;
    }
    // Ignore the tile we just swapped with until the pointer leaves it,
    // otherwise differently-sized tiles ping-pong.
    if (over.id === lastOver.current) return;
    lastOver.current = over.id;
    setOrder((o) => {
      const cur = o ?? ids;
      const from = cur.indexOf(String(a.id));
      const to = cur.indexOf(String(over.id));
      return from < 0 || to < 0 ? cur : arrayMove(cur, from, to);
    });
  };
  const onDragEnd = (_: DragEndEvent) => {
    if (order && order.join("|") !== ids.join("|")) actions.reorder(order);
    setOrder(null);
    setActiveId(null);
  };
  const onDragCancel = () => {
    setOrder(null);
    setActiveId(null);
  };

  const fontsHref = googleFontsHref([design.text.headingFont, design.text.bodyFont]);
  const bg = backgroundStyle(design);
  if (design.background.type === "image" && design.background.imageUrl) {
    bg.backgroundImage = `url("${design.background.imageUrl}")`;
    bg.backgroundSize = "cover";
    bg.backgroundPosition = "center";
  }
  if (design.background.type === "aurora") {
    const b = design.background;
    bg.backgroundImage = `radial-gradient(60% 50% at 15% 20%, ${b.from} 0%, transparent 70%), radial-gradient(55% 50% at 85% 30%, ${b.via} 0%, transparent 70%), radial-gradient(60% 55% at 60% 90%, ${b.to} 0%, transparent 70%)`;
  }
  const themeVars = { ...designVars(design), ...bentoVars(ctx) } as CSSProperties;

  const selected = selectedId ? byId.get(selectedId) : undefined;

  return (
    <div
      ref={stageRef}
      className="bento-stage relative rounded-[20px] shadow-hair"
      style={{ ...themeVars, ...bg, textAlign: "left" }}
      onClick={() => actions.select(null)}
    >
      {fontsHref && <link rel="stylesheet" href={fontsHref} />}
      <style dangerouslySetInnerHTML={{ __html: EDIT_CSS }} />
      <div className={cn("mx-auto px-3 pb-20 pt-5 sm:px-6 sm:pt-7", device === "phone" ? "max-w-[390px]" : "max-w-[var(--lp-width)]")}>
        <DndContext
          sensors={sensors}
          collisionDetection={collision}
          measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          accessibility={{
            screenReaderInstructions: {
              draggable: "To move a tile, press space or enter. Use the arrow keys to move it, then press space or enter again to drop it, or escape to cancel.",
            },
          }}
        >
          <SortableContext items={shown.map((s) => s.tile.id)} strategy={noShift}>
            <BentoFrame ctx={ctx} mode={device === "phone" ? "narrow" : "wide"}>
              <div className="lpb-grid">
                {shown.map((it) => (
                  <SortableTile
                    key={it.tile.id}
                    item={it}
                    ctx={ctx}
                    profile={profile}
                    columns={profile.bento.columns}
                    selected={it.tile.id === selectedId}
                    busy={busy.has(it.tile.id)}
                    dropping={dropTarget === it.tile.id}
                    onSelect={actions.select}
                    onFileOver={setDropTarget}
                    onFile={(file) => actions.upload(it.tile.id, file)}
                  />
                ))}
              </div>
            </BentoFrame>
          </SortableContext>
          {mounted &&
            createPortal(
              <div style={themeVars}>
                <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" }}>
                  {active ? (
                    <div className="bento-lifted">
                      <BentoTileView ctx={ctx} item={active} edit />
                    </div>
                  ) : null}
                </DragOverlay>
              </div>,
              document.body
            )}
        </DndContext>
      </div>

      {selected && !activeId && (
        <TileToolbar
          key={selected.tile.id}
          stageRef={stageRef}
          item={selected}
          layoutKey={`${device}|${shown.map((s) => `${s.tile.id}:${s.tile.size}`).join(",")}|${profile.bento.columns}|${profile.bento.gap}`}
          busy={busy.has(selected.tile.id)}
          actions={actions}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function SortableTile({
  item,
  ctx,
  profile,
  columns,
  selected,
  busy,
  dropping,
  onSelect,
  onFileOver,
  onFile,
}: {
  item: ResolvedTile;
  ctx: RenderCtx;
  profile: ProfileDoc;
  columns: 3 | 4;
  selected: boolean;
  busy: boolean;
  dropping: boolean;
  onSelect: (id: string) => void;
  onFileOver: (id: string | null) => void;
  onFile: (file: File) => void;
}) {
  const id = item.tile.id;
  const { setNodeRef, attributes, listeners, isDragging } = useSortable({ id });
  const label = tileLabel(item.content, profile);
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  return (
    <div
      ref={setNodeRef}
      data-tile-id={id}
      className="lpb-cell bento-edit-cell"
      data-selected={selected || undefined}
      data-dragging={isDragging || undefined}
      style={cellStyle(item, columns)}
      {...attributes}
      {...listeners}
      aria-label={`${label.kind}: ${label.title}. ${item.tile.size.replace("x", " by ")} tile.`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onFocus={(e) => {
        if (e.target === e.currentTarget) onSelect(id);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e) || !supportsImage(item.content)) return;
        e.preventDefault();
        onFileOver(id);
      }}
      onDragLeave={() => onFileOver(null)}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        onFileOver(null);
        const f = Array.from(e.dataTransfer.files).find((x) => x.type.startsWith("image/"));
        if (f) {
          onSelect(id);
          onFile(f);
        }
      }}
    >
      {isDragging ? <div className="bento-slot" /> : <BentoTileView ctx={ctx} item={item} edit />}
      {!isDragging && <span className="bento-ring" aria-hidden />}
      {(busy || dropping) && (
        <span className="bento-busy" aria-hidden>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span>{busy ? "Uploading…" : "Drop to set image"}</span>
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating toolbar                                                   */
/* ------------------------------------------------------------------ */

function TileToolbar({
  stageRef,
  item,
  layoutKey,
  busy,
  actions,
}: {
  stageRef: React.RefObject<HTMLDivElement>;
  item: ResolvedTile;
  layoutKey: string;
  busy: boolean;
  actions: CanvasActions;
}) {
  const { tile, content } = item;
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [colorsOpen, setColorsOpen] = useState(false);
  const resizable = supportsResize(content);
  const imageable = supportsImage(content);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const el = stage.querySelector(`[data-tile-id="${CSS.escape(tile.id)}"]`);
      const bar = ref.current;
      if (!el || !bar) return setPos(null);
      const s = stage.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const w = bar.offsetWidth;
      const cx = r.left - s.left + r.width / 2;
      setPos({ left: Math.max(8, Math.min(s.width - w - 8, cx - w / 2)), top: r.bottom - s.top + 10 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    window.addEventListener("resize", measure);
    // Tiles animate size changes via layout; re-measure once they settle.
    const t = setTimeout(measure, 120);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      clearTimeout(t);
    };
  }, [stageRef, tile.id, layoutKey, tile.image, colorsOpen]);

  const btn = "grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white disabled:opacity-30";

  return (
    <div
      ref={ref}
      className="absolute z-30"
      style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? "visible" : "hidden" }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="bento-toolbar flex items-center gap-0.5 rounded-full bg-ink p-1 text-white" role="toolbar" aria-label="Tile tools">
        {resizable ? (
          BENTO_SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={`${s.label} · ${s.id.replace("x", "×")}`}
              aria-label={`${s.label} size`}
              aria-pressed={tile.size === s.id}
              onClick={() => actions.patch(tile.id, { size: s.id as BentoSize })}
              className={cn(btn, "w-9", tile.size === s.id && "!bg-white !text-ink")}
            >
              <SizeGlyph size={s.id} />
            </button>
          ))
        ) : (
          <span className="px-3 text-[12px] font-medium text-white/70">Section header</span>
        )}
        {imageable && (
          <>
            <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden />
            <button type="button" className={btn} title="Upload image" aria-label="Upload image" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            </button>
            {tile.image && (
              <button type="button" className={btn} title="Remove image" aria-label="Remove image" onClick={() => actions.patch(tile.id, { image: "" })}>
                <ImageMinus className="h-4 w-4" />
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) actions.upload(tile.id, f);
                e.target.value = "";
              }}
            />
          </>
        )}
        {!(content.kind === "block" && content.block.type === "header") && (
          <button
            type="button"
            className={cn(btn, colorsOpen && "bg-white/15")}
            title="Tile colour"
            aria-label="Tile colour"
            aria-expanded={colorsOpen}
            onClick={() => setColorsOpen((o) => !o)}
          >
            {tile.color ? <span className="h-4 w-4 rounded-full ring-2 ring-white/80" style={{ background: tile.color }} /> : <Palette className="h-4 w-4" />}
          </button>
        )}
        <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden />
        <button
          type="button"
          className={btn}
          title="Hide tile"
          aria-label="Hide tile"
          onClick={() => {
            actions.patch(tile.id, { hidden: true });
            actions.select(null);
          }}
        >
          <EyeOff className="h-4 w-4" />
        </button>
      </div>

      {colorsOpen && (
        <div className="absolute right-0 top-full mt-2 w-[248px] rounded-2xl bg-white p-3 text-ink shadow-lift" role="dialog" aria-label="Tile colour">
          <div className="mb-2 flex items-center justify-between">
            <p className="eyebrow">Tile colour</p>
            <button
              type="button"
              onClick={() => actions.patch(tile.id, { color: "" })}
              className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium transition", tile.color ? "text-ink hover:bg-cream" : "bg-cream text-fog")}
            >
              <RotateCcw className="h-3 w-3" /> Theme
            </button>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {TILE_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Use ${c}`}
                onClick={() => actions.patch(tile.id, { color: c })}
                className={cn("h-6 w-6 rounded-full shadow-hair transition hover:scale-110", tile.color.toLowerCase() === c && "ring-2 ring-ink ring-offset-2")}
                style={{ background: c }}
              />
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-full bg-cream py-1 pl-1 pr-3 text-[12px] text-fog">
            <span className="relative h-6 w-6 overflow-hidden rounded-full shadow-hair" style={{ background: tile.color || "conic-gradient(#ff6b6b,#ffe14d,#10b981,#0ea5e9,#7c5cff,#ff5fb8,#ff6b6b)" }}>
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(tile.color) ? tile.color : "#7c5cff"}
                onChange={(e) => actions.patch(tile.id, { color: e.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </span>
            Custom colour
            <span className="ml-auto font-mono uppercase text-ink">{tile.color || "—"}</span>
          </label>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const EDIT_CSS = `
.bento-edit-cell{cursor:grab;touch-action:manipulation;outline:none;border-radius:var(--lpb-r)}
.bento-edit-cell:active{cursor:grabbing}
.bento-edit-cell .lpb-tile{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .3s ease,filter .3s ease}
.bento-edit-cell:hover .lpb-tile{transform:translateY(-2px)}
.bento-ring{position:absolute;inset:-5px;border-radius:calc(var(--lpb-r) + 5px);pointer-events:none;opacity:0;transition:opacity .15s ease;box-shadow:0 0 0 2px #fff,0 0 0 4px #0a0a0a}
.bento-edit-cell:hover .bento-ring{opacity:.35}
.bento-edit-cell:focus-visible .bento-ring{opacity:.7}
.bento-edit-cell[data-selected] .bento-ring{opacity:1}
.bento-slot{position:absolute;inset:0;border-radius:var(--lpb-r);border:2px dashed color-mix(in srgb,var(--lp-text) 28%,transparent);background:color-mix(in srgb,var(--lp-text) 5%,transparent)}
.bento-lifted{position:relative;width:100%;height:100%;cursor:grabbing;transform:rotate(-1.6deg) scale(1.035);filter:drop-shadow(0 28px 40px rgba(0,0,0,.28)) drop-shadow(0 6px 12px rgba(0,0,0,.12));transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.bento-busy{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:var(--lpb-r);background:rgba(10,10,10,.55);color:#fff;font-size:12px;font-weight:500;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.bento-toolbar{box-shadow:0 14px 34px -12px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08) inset}
@media (prefers-reduced-motion: reduce){.bento-edit-cell .lpb-tile,.bento-lifted{transition:none}.bento-edit-cell:hover .lpb-tile{transform:none}}
`;
