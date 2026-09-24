import {
  AlignCenter,
  AlignLeft,
  AtSign,
  ImageMinus,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Palette,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BENTO_SIZES, NOTE_COLORS, supportsImage, supportsResize, tileSize, type BentoDevice, type ResolvedTile } from "~/lib/bento";
import { getProvider } from "~/lib/constants";
import type { BentoSize, BentoTile, Block } from "~/lib/types";
import { cn } from "~/lib/utils";
import { SizeGlyph, TILE_SWATCHES } from "./glyphs";
import { PlaceSearch, type PickedPlace } from "./place-search";

/* ================================================================== */
/*  The floating dark pill under the selected tile: sizes + actions.   */
/* ================================================================== */

export interface ToolbarActions {
  /** Size for the current device ("" resets a phone size to the desktop one). */
  setSize: (size: BentoSize | "") => void;
  patchTile: (patch: Partial<BentoTile>) => void;
  patchBlock: (blockId: string, patch: Partial<Block>) => void;
  uploadTileImage: (file: File) => void;
  uploadBlockImage: (blockId: string, file: File) => void;
  setPlace: (place: PickedPlace) => void;
  setSocialValue: (socialId: string, value: string) => void;
  refreshPreview: (blockId: string) => void;
}

type Pop = "color" | "link" | "place" | "social" | null;

export function TileToolbar({
  stageRef,
  item,
  device,
  layoutKey,
  busy,
  actions,
}: {
  stageRef: React.RefObject<HTMLDivElement>;
  item: ResolvedTile;
  device: BentoDevice;
  layoutKey: string;
  busy: boolean;
  actions: ToolbarActions;
}) {
  const { tile, content } = item;
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const block = content.kind === "block" ? content.block : null;
  const current = tileSize(tile, device);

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
      setPos({ left: Math.max(8, Math.min(s.width - w - 8, cx - w / 2)), top: r.bottom - s.top + 12 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    window.addEventListener("resize", measure);
    // Tiles animate into place; measure again once they settle.
    const t1 = setTimeout(measure, 180);
    const t2 = setTimeout(measure, 450);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [stageRef, tile.id, layoutKey, pop]);

  const btn = "grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-30";
  const toggle = (p: Pop) => setPop((cur) => (cur === p ? null : p));

  // Contextual actions.
  const extra: ReactNode[] = [];
  const imageButton = (label: string, onFile: (f: File) => void) => (
    <span key="img" className="contents">
      <button type="button" className={btn} title={label} aria-label={label} disabled={busy} onClick={() => fileRef.current?.click()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </span>
  );

  if (block?.type === "text") {
    extra.push(
      <button key="color" type="button" className={cn(btn, pop === "color" && "bg-white/15")} title="Note colour" aria-label="Note colour" aria-expanded={pop === "color"} onClick={() => toggle("color")}>
        {block.color ? <span className="h-4 w-4 rounded-full ring-2 ring-white/80" style={{ background: block.color }} /> : <Palette className="h-4 w-4" />}
      </button>,
      <button
        key="align"
        type="button"
        className={btn}
        title={block.align === "center" ? "Align left" : "Centre text"}
        aria-label={block.align === "center" ? "Align left" : "Centre text"}
        onClick={() => actions.patchBlock(block.id, { align: block.align === "center" ? "left" : "center" })}
      >
        {block.align === "center" ? <AlignCenter className="h-4 w-4" /> : <AlignLeft className="h-4 w-4" />}
      </button>
    );
  }
  if (block && (block.type === "link" || block.type === "youtube" || block.type === "spotify" || block.type === "image")) {
    extra.push(
      <button
        key="link"
        type="button"
        className={cn(btn, pop === "link" && "bg-white/15")}
        title={block.type === "image" ? "Link this image" : "Edit link"}
        aria-label={block.type === "image" ? "Link this image" : "Edit link"}
        aria-expanded={pop === "link"}
        onClick={() => toggle("link")}
      >
        <Link2 className="h-4 w-4" />
      </button>
    );
  }
  if (content.kind === "social") {
    extra.push(
      <button key="social" type="button" className={cn(btn, pop === "social" && "bg-white/15")} title="Edit handle" aria-label="Edit handle" aria-expanded={pop === "social"} onClick={() => toggle("social")}>
        <AtSign className="h-4 w-4" />
      </button>
    );
  }
  if (content.kind === "location" || block?.type === "map") {
    extra.push(
      <button key="place" type="button" className={cn(btn, pop === "place" && "bg-white/15")} title="Change location" aria-label="Change location" aria-expanded={pop === "place"} onClick={() => toggle("place")}>
        <MapPin className="h-4 w-4" />
      </button>
    );
  }
  if (content.kind === "status" || content.kind === "work") {
    extra.push(
      <button key="color" type="button" className={cn(btn, pop === "color" && "bg-white/15")} title="Tile colour" aria-label="Tile colour" aria-expanded={pop === "color"} onClick={() => toggle("color")}>
        {tile.color ? <span className="h-4 w-4 rounded-full ring-2 ring-white/80" style={{ background: tile.color }} /> : <Palette className="h-4 w-4" />}
      </button>
    );
  }
  if (block?.type === "image") {
    extra.push(imageButton("Replace image", (f) => actions.uploadBlockImage(block.id, f)));
  } else if (supportsImage(content)) {
    extra.push(imageButton(tile.image ? "Replace cover image" : "Add a cover image", actions.uploadTileImage));
    if (tile.image) {
      extra.push(
        <button key="rm" type="button" className={btn} title="Remove image" aria-label="Remove image" onClick={() => actions.patchTile({ image: "" })}>
          <ImageMinus className="h-4 w-4" />
        </button>
      );
    }
  }

  const resizable = supportsResize(content);
  if (!resizable && !extra.length) return null;

  return (
    <div
      ref={ref}
      className="absolute z-30"
      style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? "visible" : "hidden" }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="bento-toolbar flex items-center gap-0.5 rounded-full bg-ink p-1 text-white" role="toolbar" aria-label="Tile tools">
        {resizable &&
          BENTO_SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={`${s.label}${device === "mobile" ? " on phones" : ""}`}
              aria-label={`${s.label} size`}
              aria-pressed={current === s.id}
              onClick={() => actions.setSize(s.id)}
              className={cn(btn, current === s.id && "!bg-white !text-ink")}
            >
              <SizeGlyph size={s.id} />
            </button>
          ))}
        {resizable && device === "mobile" && tile.mobileSize && (
          <button type="button" className={btn} title="Use the desktop size" aria-label="Use the desktop size on phones" onClick={() => actions.setSize("")}>
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
        {resizable && extra.length > 0 && <span className="mx-1 h-5 w-px shrink-0 bg-white/20" aria-hidden />}
        {extra}
      </div>

      {pop && (
        <div className="bento-pop absolute left-1/2 top-full mt-2 w-[300px] -translate-x-1/2 rounded-2xl bg-white p-3 text-left text-ink shadow-lift" role="dialog" aria-label="Tile settings">
          <div className="mb-2 flex items-center justify-between">
            <p className="eyebrow">
              {pop === "color" ? "Colour" : pop === "link" ? (block?.type === "image" ? "Image link" : "Link") : pop === "place" ? "Location" : "Profile"}
            </p>
            <button type="button" onClick={() => setPop(null)} className="grid h-6 w-6 place-items-center rounded-full text-fog hover:bg-cream hover:text-ink" aria-label="Close">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {pop === "color" && block?.type === "text" && (
            <div className="grid grid-cols-9 gap-1.5">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  title={c.label}
                  aria-label={`${c.label} note`}
                  aria-pressed={(block.color ?? "") === c.value}
                  onClick={() => actions.patchBlock(block.id, { color: c.value })}
                  className={cn(
                    "h-7 w-7 rounded-full shadow-hair transition hover:scale-110",
                    (block.color ?? "") === c.value && "ring-2 ring-ink ring-offset-2"
                  )}
                  style={{ background: c.value || "linear-gradient(135deg,#fff 50%,#eceae6 50%)" }}
                />
              ))}
            </div>
          )}
          {pop === "color" && block?.type !== "text" && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-8 gap-1.5">
                {TILE_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Use ${c}`}
                    onClick={() => actions.patchTile({ color: c })}
                    className={cn("h-6 w-6 rounded-full shadow-hair transition hover:scale-110", tile.color.toLowerCase() === c && "ring-2 ring-ink ring-offset-2")}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <button type="button" onClick={() => actions.patchTile({ color: "" })} className="self-start rounded-full px-2 py-1 text-[12px] font-medium text-fog hover:bg-cream hover:text-ink">
                Reset to tile colour
              </button>
            </div>
          )}
          {pop === "link" && block && <LinkFields block={block} actions={actions} />}
          {pop === "social" && content.kind === "social" && (
            <SocialField key={content.social.id} value={content.social.value} provider={content.social.provider} onCommit={(v) => actions.setSocialValue(content.social.id, v)} />
          )}
          {pop === "place" && (
            <PlaceSearch
              compact
              autoFocus
              onPick={(p) => {
                actions.setPlace(p);
                setPop(null);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/** Text field that commits on blur / Enter. */
function CommitInput({ value, onCommit, placeholder, label, type = "text" }: { value: string; onCommit: (v: string) => void; placeholder?: string; label: string; type?: string }) {
  const [v, setV] = useState(value);
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-fog">{label}</span>
      <input
        type={type}
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== value && onCommit(v.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="field !h-10 text-[13.5px]"
      />
    </label>
  );
}

function LinkFields({ block, actions }: { block: Block; actions: ToolbarActions }) {
  if (block.type === "image") {
    return (
      <div className="flex flex-col gap-2">
        <CommitInput key={`h${block.id}`} label="Opens when clicked" type="url" value={block.href ?? ""} placeholder="https://…" onCommit={(href) => actions.patchBlock(block.id, { href })} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      <CommitInput key={`u${block.id}`} label="URL" type="url" value={block.url} placeholder="https://…" onCommit={(url) => actions.patchBlock(block.id, { url })} />
      {block.type === "link" && (
        <>
          <CommitInput key={`t${block.id}`} label="Title" value={block.title} placeholder="Uses the page title" onCommit={(title) => actions.patchBlock(block.id, { title })} />
          <button
            type="button"
            onClick={() => actions.refreshPreview(block.id)}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-[12px] font-medium text-fog hover:bg-cream hover:text-ink"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Fetch title & preview image
          </button>
        </>
      )}
    </div>
  );
}

function SocialField({ value, provider, onCommit }: { value: string; provider: string; onCommit: (v: string) => void }) {
  const p = getProvider(provider);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-[13px] font-medium">
        <p.Icon className="h-4 w-4" /> {p.label}
      </div>
      <CommitInput label={p.url ? "Username or URL" : "URL"} value={value} placeholder={p.placeholder ?? "username"} onCommit={(v) => v && onCommit(v)} />
    </div>
  );
}
