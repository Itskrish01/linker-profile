import { Reorder, useDragControls, AnimatePresence, motion } from "framer-motion";
import {
  AlignLeft,
  ChevronDown,
  GripVertical,
  Heading,
  Image as ImageIcon,
  Link2,
  MapPin,
  Minus,
  Music2,
  Star,
  Trash2,
  Youtube,
} from "lucide-react";
import { useState, type ComponentType } from "react";
import { Toggle, TextInput } from "~/components/dashboard/controls";
import { PlaceSearch } from "~/components/bento/place-search";
import { LinkPreviewField } from "~/components/dashboard/link-preview-field";
import { hostOf } from "~/components/profile/parts";
import type { Block, BlockType } from "~/lib/types";
import { cn } from "~/lib/utils";

export const BLOCK_TYPES: { type: BlockType; label: string; icon: ComponentType<{ className?: string }>; hint: string }[] = [
  { type: "link", label: "Link", icon: Link2, hint: "A button to anywhere" },
  { type: "header", label: "Header", icon: Heading, hint: "Group links under a title" },
  { type: "text", label: "Text", icon: AlignLeft, hint: "A short paragraph" },
  { type: "youtube", label: "YouTube", icon: Youtube, hint: "Embed a video" },
  { type: "spotify", label: "Spotify", icon: Music2, hint: "Embed a track or playlist" },
  { type: "image", label: "Image", icon: ImageIcon, hint: "Show a picture" },
  { type: "divider", label: "Divider", icon: Minus, hint: "A quiet line" },
  { type: "map", label: "Map", icon: MapPin, hint: "Show a place on a map" },
];

const QUICK_EMOJI = ["🔗", "🚀", "✍️", "🎨", "🎧", "📸", "🛍️", "📅", "💌", "☕", "🎮", "📚", "💼", "🌱", "⭐"];

export function BlockEditor({
  block,
  clicks,
  onChange,
  onRemove,
}: {
  block: Block;
  clicks: number;
  onChange: (patch: Partial<Block>) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  const [open, setOpen] = useState(!block.title && !block.url && block.type !== "divider");
  const meta = BLOCK_TYPES.find((t) => t.type === block.type) ?? BLOCK_TYPES[0];
  const Icon = meta.icon;
  const summary =
    block.type === "divider"
      ? "Divider"
      : block.title || (block.url ? hostOf(block.url) : `Untitled ${meta.label.toLowerCase()}`);

  return (
    <Reorder.Item
      value={block.id}
      dragListener={false}
      dragControls={controls}
      className={cn("rounded-small bg-white shadow-hair", !block.enabled && "opacity-60")}
      whileDrag={{ scale: 1.02, boxShadow: "0 0 0 1px rgba(4,23,43,0.05), 0 20px 25px -5px rgba(0,0,0,0.1)" }}
    >
      <div className="flex items-center gap-2 p-2 pr-3">
        <button
          type="button"
          onPointerDown={(e) => controls.start(e)}
          className="grid h-9 w-7 cursor-grab touch-none place-items-center rounded-lg text-pewter hover:bg-cream hover:text-ink active:cursor-grabbing"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-small bg-cream text-base">
          {block.type === "link" && block.image ? (
            <img src={block.image} alt="" className="h-full w-full rounded-small object-cover" />
          ) : block.type === "link" && block.emoji ? (
            block.emoji
          ) : (
            <Icon className="h-4 w-4 text-fog" />
          )}
        </span>
        <button type="button" onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left">
          <p className="truncate text-[14.5px] font-medium text-ink">{summary}</p>
          <p className="truncate text-xs text-fog">
            {meta.label}
            {block.type === "link" && block.url && ` · ${hostOf(block.url)}`}
            {block.type === "link" && ` · ${clicks} click${clicks === 1 ? "" : "s"}`}
          </p>
        </button>
        {block.type === "link" && (
          <button
            type="button"
            onClick={() => onChange({ featured: !block.featured })}
            className={cn("grid h-8 w-8 place-items-center rounded-full transition", block.featured ? "bg-sand text-ink" : "text-pewter hover:bg-cream hover:text-ink")}
            aria-label={block.featured ? "Unfeature" : "Feature this link"}
            title="Feature (highlight) this link"
          >
            <Star className={cn("h-4 w-4", block.featured && "fill-current")} />
          </button>
        )}
        <Toggle checked={block.enabled} onChange={(v) => onChange({ enabled: v })} label={block.enabled ? "Hide" : "Show"} />
        <button type="button" onClick={() => setOpen((o) => !o)} className="grid h-8 w-8 place-items-center rounded-full text-fog hover:bg-cream" aria-label="Edit" aria-expanded={open}>
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="flex flex-col gap-4 border-t border-dove px-4 pb-4 pt-4">
              <Fields block={block} onChange={onChange} />
              <div className="flex justify-end">
                <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] text-ink hover:bg-sand">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

function Fields({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  switch (block.type) {
    case "link":
      return (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Title" value={block.title} onChange={(title) => onChange({ title })} placeholder="My portfolio" maxLength={80} />
            <TextInput label="URL" value={block.url} onChange={(url) => onChange({ url })} placeholder="https://…" type="url" />
          </div>
          <TextInput label="Subtitle" value={block.subtitle} onChange={(subtitle) => onChange({ subtitle })} placeholder="Optional second line" maxLength={80} />
          <LinkPreviewField block={block} onChange={onChange} />
          <div>
            <p className="label">Icon</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                aria-label="Custom emoji"
                value={block.emoji}
                onChange={(e) => onChange({ emoji: Array.from(e.target.value).slice(-2).join("") })}
                placeholder="🙂"
                className="h-9 w-14 rounded-small border border-dove bg-white text-center text-lg outline-none focus:border-ink/40"
              />
              <button type="button" onClick={() => onChange({ emoji: "" })} className={cn("h-9 rounded-small px-3 text-xs", !block.emoji ? "bg-ink text-white" : "bg-cream text-fog")}>
                Favicon
              </button>
              {QUICK_EMOJI.map((e) => (
                <button key={e} type="button" onClick={() => onChange({ emoji: e })} className={cn("grid h-9 w-9 place-items-center rounded-small text-lg hover:bg-cream", block.emoji === e && "bg-cream ring-1 ring-ink")}>
                  {e}
                </button>
              ))}
            </div>
          </div>
        </>
      );
    case "header":
      return <TextInput label="Header text" value={block.title} onChange={(title) => onChange({ title })} placeholder="Projects" maxLength={60} />;
    case "text":
      return <TextInput label="Text" value={block.title} onChange={(title) => onChange({ title })} placeholder="Say something…" maxLength={400} multiline />;
    case "youtube":
      return <TextInput label="YouTube URL" value={block.url} onChange={(url) => onChange({ url })} placeholder="https://youtube.com/watch?v=…" hint="Videos and Shorts both work." />;
    case "spotify":
      return <TextInput label="Spotify URL" value={block.url} onChange={(url) => onChange({ url })} placeholder="https://open.spotify.com/track/…" hint="Tracks, albums, playlists, episodes and shows." />;
    case "image":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Image URL" value={block.url} onChange={(url) => onChange({ url })} placeholder="https://…/photo.jpg" />
          <TextInput label="Caption" value={block.title} onChange={(title) => onChange({ title })} placeholder="Optional" maxLength={120} />
        </div>
      );
    case "divider":
      return <p className="text-sm text-fog">A divider has no settings — drag it where you want a pause.</p>;
    case "map":
      return (
        <div className="flex flex-col gap-4">
          <TextInput label="Place name" value={block.title} onChange={(title) => onChange({ title })} placeholder="Lisbon, Portugal" maxLength={60} />
          <div>
            <p className="label">Pin</p>
            <PlaceSearch
              compact
              onPick={(p) => onChange(p.lat !== undefined && p.lng !== undefined ? { title: p.label, lat: p.lat, lng: p.lng, zoom: block.zoom ?? 11 } : { title: p.label })}
            />
            <p className="hint">
              {typeof block.lat === "number" && typeof block.lng === "number"
                ? `Pinned at ${block.lat.toFixed(3)}, ${block.lng.toFixed(3)}.`
                : "No pin yet — the map shows once you pick a place."}
            </p>
          </div>
        </div>
      );
  }
}
