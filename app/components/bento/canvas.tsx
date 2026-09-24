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
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, type SortingStrategy } from "@dnd-kit/sortable";
import { motion, useReducedMotion } from "framer-motion";
import { Camera, ClipboardPaste, ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  BentoProfile,
  BentoShell,
  BentoStyles,
  BentoTileView,
  bentoVars,
  cellStyle,
  isDarkDesign,
  type TileEditApi,
} from "~/components/profile/bento";
import { Avatar, type RenderCtx } from "~/components/profile/parts";
import { isHeaderContent, resolveBentoTiles, supportsImage, tileLabel, tileSize, type BentoDevice, type ResolvedTile } from "~/lib/bento";
import { backgroundStyle, designVars } from "~/lib/design";
import { googleFontsHref } from "~/lib/fonts";
import type { BentoTile, Block, ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";
import { TileToolbar, type ToolbarActions } from "./inspector";

export interface CanvasActions {
  select: (id: string | null) => void;
  patchTile: (id: string, patch: Partial<BentoTile>) => void;
  patchBlock: (blockId: string, patch: Partial<Block>) => void;
  patchProfile: (patch: Partial<ProfileDoc>) => void;
  reorder: (visibleOrder: string[]) => void;
  remove: (item: ResolvedTile) => void;
  uploadTileImage: (id: string, file: File) => void;
  uploadAvatar: (file: File) => void;
  /** Toolbar actions bound to one tile. */
  toolbar: (item: ResolvedTile) => ToolbarActions;
}

export interface PendingTile {
  id: string;
  preview: string;
}

/** Items keep their grid slot while dragging — the grid itself reflows live. */
const noShift: SortingStrategy = () => null;

const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

/**
 * The editable page: the user's real Bento page (theme, profile column and
 * grid) with in-place editing, drag-to-reorder and a toolbar per tile.
 */
export function BentoCanvas({
  profile,
  views,
  device,
  selectedId,
  focusId,
  onFocused,
  busy,
  pending,
  avatarBusy,
  actions,
}: {
  profile: ProfileDoc;
  views: number;
  device: BentoDevice;
  selectedId: string | null;
  focusId: string | null;
  onFocused: () => void;
  busy: ReadonlySet<string>;
  pending: PendingTile[];
  avatarBusy: boolean;
  actions: CanvasActions;
}) {
  const design = profile.design;
  const ctx: RenderCtx = useMemo(() => ({ profile, design, views, preview: true, onBlockClick: () => {} }), [profile, design, views]);
  const items = useMemo(() => resolveBentoTiles(profile, false, true), [profile]);
  const ids = useMemo(() => items.map((i) => i.tile.id), [items]);
  const columns = profile.bento.columns;

  const [order, setOrder] = useState<string[] | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const lastOver = useRef<UniqueIdentifier | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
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
    (document.activeElement as HTMLElement | null)?.blur?.();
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
  const onDragEnd = () => {
    if (order && order.join("|") !== ids.join("|")) actions.reorder(order);
    setOrder(null);
    setActiveId(null);
  };
  const onDragCancel = () => {
    setOrder(null);
    setActiveId(null);
  };

  // Bring a newly added / selected tile into view.
  useEffect(() => {
    if (!selectedId) return;
    const el = stageRef.current?.querySelector(`[data-tile-id="${CSS.escape(selectedId)}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 140) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selectedId, items.length]);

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
  const themeVars = designVars(design);
  const selected = selectedId ? byId.get(selectedId) : undefined;

  const avatar = (
    <AvatarEdit ctx={ctx} busy={avatarBusy} onFile={actions.uploadAvatar} />
  );

  return (
    <div
      ref={stageRef}
      className={cn("bento-stage relative", device === "mobile" ? "bento-stage-mobile" : "bento-stage-desktop")}
      onClick={() => actions.select(null)}
    >
      {fontsHref && <link rel="stylesheet" href={fontsHref} />}
      <style dangerouslySetInnerHTML={{ __html: EDIT_CSS }} />
      <div className={cn("bento-surface lp-root", device === "mobile" && "bento-phone")} style={{ ...themeVars, ...bg, textAlign: "left" }}>
        <BentoShell
          ctx={ctx}
          device={device}
          edit
          side={<BentoProfile ctx={ctx} edit={{ patchProfile: actions.patchProfile, avatar }} />}
        >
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
                draggable:
                  "To move a tile, press space or enter. Use the arrow keys to move it, then press space or enter again to drop it, or escape to cancel. Press delete to remove it.",
              },
            }}
          >
            <SortableContext items={shown.map((s) => s.tile.id)} strategy={noShift}>
              <div className="lpb-grid">
                {shown.map((it) => (
                  <SortableTile
                    key={it.tile.id}
                    item={it}
                    ctx={ctx}
                    profile={profile}
                    device={device}
                    columns={columns}
                    selected={it.tile.id === selectedId}
                    busy={busy.has(it.tile.id)}
                    dropping={dropTarget === it.tile.id}
                    autoFocus={focusId === it.tile.id}
                    onFocused={onFocused}
                    actions={actions}
                    onFileOver={setDropTarget}
                  />
                ))}
                {pending.map((p) => (
                  <div key={p.id} className="lpb-cell" style={{ gridColumn: "span 2", gridRow: "span 4" }}>
                    <div className="lpb-tile" data-flush data-photo>
                      <img src={p.preview} alt="" className="lpb-photo" style={{ filter: "saturate(.6) brightness(.9)" }} />
                      <span className="bento-busy">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Uploading…</span>
                      </span>
                    </div>
                  </div>
                ))}
                {shown.length === 0 && pending.length === 0 && <EmptyGrid device={device} />}
              </div>
            </SortableContext>
            {mounted &&
              createPortal(
                <div className="lp-root" style={{ ...themeVars, position: "relative", zIndex: 1000, textAlign: "left" }}>
                  <div className="lpb" data-device={device} data-style={profile.bento.tileStyle} data-dark={isDarkDesign(design) || undefined} data-edit style={bentoVars(ctx, device)}>
                    <BentoStyles />
                    <DragOverlay dropAnimation={{ duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" }}>
                      {active ? (
                        <div className="lpb-cell bento-lifted" style={{ width: "100%", height: "100%" }}>
                          <BentoTileView ctx={ctx} item={active} device={device} />
                        </div>
                      ) : null}
                    </DragOverlay>
                  </div>
                </div>,
                document.body
              )}
          </DndContext>
        </BentoShell>
      </div>

      {selected && !activeId && (
        <TileToolbar
          key={`${selected.tile.id}:${device}`}
          stageRef={stageRef}
          item={selected}
          device={device}
          layoutKey={`${device}|${shown.map((s) => `${s.tile.id}:${tileSize(s.tile, device)}`).join(",")}|${columns}|${profile.bento.gap}`}
          busy={busy.has(selected.tile.id)}
          actions={actions.toolbar(selected)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function AvatarEdit({ ctx, busy, onFile }: { ctx: RenderCtx; busy: boolean; onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const forced = ctx.design.avatar.hidden ? { ...ctx, design: { ...ctx.design, avatar: { ...ctx.design.avatar, hidden: false } } } : ctx;
  return (
    <div className={cn("lpb-avatar-edit bento-avatar", ctx.design.avatar.hidden && "opacity-50")}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          input.current?.click();
        }}
        className="bento-avatar-btn"
        aria-label={ctx.profile.avatarUrl ? "Change profile photo" : "Add a profile photo"}
        title={ctx.design.avatar.hidden ? "Your avatar is hidden in Design" : "Change photo"}
      >
        <Avatar ctx={forced} className="lpb-avatar" />
        <span className="bento-avatar-hover" aria-hidden>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          <span>{busy ? "Uploading" : ctx.profile.avatarUrl ? "Change" : "Add photo"}</span>
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function EmptyGrid({ device }: { device: BentoDevice }) {
  return (
    <div className="bento-empty" style={{ gridColumn: `1 / -1`, gridRow: device === "desktop" ? "span 4" : "span 6" }}>
      <span className="bento-empty-icon">
        <ClipboardPaste className="h-5 w-5" />
      </span>
      <p className="bento-empty-title">Your grid is empty</p>
      <p className="bento-empty-body">Paste a link anywhere on this page — or use the bar below to add links, photos, notes and maps.</p>
    </div>
  );
}

function SortableTile({
  item,
  ctx,
  profile,
  device,
  columns,
  selected,
  busy,
  dropping,
  autoFocus,
  onFocused,
  actions,
  onFileOver,
}: {
  item: ResolvedTile;
  ctx: RenderCtx;
  profile: ProfileDoc;
  device: BentoDevice;
  columns: 3 | 4;
  selected: boolean;
  busy: boolean;
  dropping: boolean;
  autoFocus: boolean;
  onFocused: () => void;
  actions: CanvasActions;
  onFileOver: (id: string | null) => void;
}) {
  const id = item.tile.id;
  const reduce = useReducedMotion();
  const { setNodeRef, attributes, listeners, isDragging } = useSortable({ id });
  const label = tileLabel(item.content, profile);
  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  const header = isHeaderContent(item.content);
  const imageable = item.content.kind === "block" ? item.content.block.type !== "header" && supportsImage(item.content) : supportsImage(item.content);

  const edit: TileEditApi = {
    patchBlock: actions.patchBlock,
    patchTile: (p) => actions.patchTile(id, p),
    patchProfile: actions.patchProfile,
    selected,
    autoFocus,
    onAutoFocused: onFocused,
  };
  const size = tileSize(item.tile, device);

  return (
    <motion.div
      ref={setNodeRef}
      layout={reduce ? false : "position"}
      transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.7 }}
      data-tile-id={id}
      className={cn("lpb-cell bento-cell", header && "bento-cell-header")}
      data-selected={selected || undefined}
      data-dragging={isDragging || undefined}
      style={cellStyle(item, device, columns) as CSSProperties}
      {...attributes}
      {...listeners}
      aria-label={`${label.kind}: ${label.title}.${header ? "" : ` ${size === "bar" ? "Bar" : size.replace("x", " by ")} tile.`}`}
      onClick={(e) => {
        e.stopPropagation();
        actions.select(id);
      }}
      onFocus={(e) => {
        if (e.target === e.currentTarget) actions.select(id);
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Delete" || e.key === "Backspace")) {
          e.preventDefault();
          actions.remove(item);
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e) || !imageable) return;
        e.preventDefault();
        onFileOver(id);
      }}
      onDragLeave={() => onFileOver(null)}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        onFileOver(null);
        const f = Array.from(e.dataTransfer.files).find((x) => x.type.startsWith("image/"));
        if (!f || !imageable) return;
        actions.select(id);
        if (item.content.kind === "block" && item.content.block.type === "image") actions.toolbar(item).uploadBlockImage(item.content.block.id, f);
        else actions.uploadTileImage(id, f);
      }}
    >
      {isDragging ? <div className="bento-slot" /> : <BentoTileView ctx={ctx} item={item} device={device} edit={edit} />}
      {!isDragging && (
        <>
          <span className="bento-ring" aria-hidden />
          <button
            type="button"
            className="bento-del"
            aria-label={`Remove ${label.kind.toLowerCase()}`}
            title={item.content.kind === "block" || item.content.kind === "social" ? "Delete" : "Hide"}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              actions.remove(item);
            }}
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        </>
      )}
      {(busy || dropping) && (
        <span className="bento-busy" aria-hidden>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span>{busy ? "Uploading…" : "Drop to set image"}</span>
        </span>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

const EDIT_CSS = `
.bento-stage{border-radius:28px;min-width:0}
.bento-surface{border-radius:28px;box-shadow:0 0 0 1px rgba(10,10,10,.08),0 24px 60px -40px rgba(15,23,42,.35);padding:clamp(28px,4vw,64px) clamp(20px,4vw,64px) 140px;min-height:calc(100dvh - 200px);overflow:visible}
.bento-phone{width:390px;max-width:100%;margin:0 auto;border-radius:44px;padding:28px 18px 120px;box-shadow:0 0 0 10px #0a0a0a,0 0 0 11px #2a2a2a,0 40px 80px -40px rgba(0,0,0,.45);min-height:780px}
.bento-stage-mobile{padding:18px 0 40px}
.bento-stage .lpb[data-device=desktop] .lpb-side{top:96px}
.bento-cell{cursor:grab;touch-action:manipulation;outline:none;border-radius:var(--lpb-r)}
.bento-cell:active{cursor:grabbing}
.bento-cell .lpb-tile{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .3s ease}
.bento-cell:hover .lpb-tile{transform:translateY(-2px)}
.bento-cell[data-selected] .lpb-tile{transform:none}
.bento-ring{position:absolute;inset:-5px;border-radius:calc(var(--lpb-r) + 5px);pointer-events:none;opacity:0;transition:opacity .15s ease;box-shadow:0 0 0 2px color-mix(in srgb,var(--lp-text) 55%,transparent)}
.bento-cell-header .bento-ring{inset:-4px -8px;border-radius:12px}
.bento-cell:hover .bento-ring{opacity:.35}
.bento-cell:focus-visible .bento-ring{opacity:.8}
.bento-cell[data-selected] .bento-ring{opacity:1;box-shadow:0 0 0 2px var(--lp-text)}
.bento-del{position:absolute;left:-10px;top:-10px;z-index:20;display:grid;place-items:center;width:28px;height:28px;border-radius:999px;background:#fff;color:#0a0a0a;border:0;cursor:pointer;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 4px 12px -2px rgba(0,0,0,.25);opacity:0;transform:scale(.8);transition:opacity .15s ease,transform .15s ease}
.bento-cell:hover .bento-del,.bento-cell[data-selected] .bento-del,.bento-cell:focus-within .bento-del{opacity:1;transform:scale(1)}
.bento-del:hover{background:#0a0a0a;color:#fff}
@media (hover:none){.bento-del{opacity:1;transform:scale(1)}}
.bento-slot{position:absolute;inset:0;border-radius:var(--lpb-r);border:2px dashed color-mix(in srgb,var(--lp-text) 24%,transparent);background:color-mix(in srgb,var(--lp-text) 4%,transparent)}
.bento-lifted{position:relative;cursor:grabbing;transform:rotate(-1.4deg) scale(1.03);filter:drop-shadow(0 28px 40px rgba(0,0,0,.22)) drop-shadow(0 6px 12px rgba(0,0,0,.1))}
.bento-busy{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:var(--lpb-r);background:rgba(10,10,10,.5);color:#fff;font-size:12px;font-weight:500;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.bento-toolbar{box-shadow:0 14px 34px -12px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08) inset}
.bento-avatar{position:relative;width:var(--lp-avatar);height:var(--lp-avatar);flex-shrink:0}
.bento-avatar-btn{position:relative;display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;border-radius:999px}
.bento-avatar-hover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:999px;background:rgba(10,10,10,.45);color:#fff;font:500 13px/1 Inter,ui-sans-serif,system-ui,sans-serif;opacity:0;transition:opacity .15s ease}
.bento-avatar-btn:hover .bento-avatar-hover,.bento-avatar-btn:focus-visible .bento-avatar-hover{opacity:1}
.bento-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:24px;border-radius:var(--lpb-r);border:2px dashed color-mix(in srgb,var(--lp-text) 16%,transparent);color:var(--lp-text)}
.bento-empty-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:color-mix(in srgb,var(--lp-text) 6%,transparent);margin-bottom:6px}
.bento-empty-title{margin:0;font-weight:700;font-size:17px;letter-spacing:-.01em}
.bento-empty-body{margin:0;max-width:34ch;font-size:14px;line-height:1.45;color:color-mix(in srgb,var(--lp-text) 55%,transparent)}
@media (prefers-reduced-motion: reduce){.bento-cell .lpb-tile,.bento-del{transition:none}.bento-cell:hover .lpb-tile{transform:none}}
`;
