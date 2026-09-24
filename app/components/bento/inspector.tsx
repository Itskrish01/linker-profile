import { Link } from "@remix-run/react";
import { ArrowRight, Eye, ImageMinus, ImagePlus, Keyboard, Loader2, MousePointerClick, Move, RotateCcw, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ColorField, Toggle } from "~/components/dashboard/controls";
import { BENTO_SIZES, supportsImage, supportsResize, tileLabel, type ResolvedTile } from "~/lib/bento";
import { getProvider } from "~/lib/constants";
import type { BentoTile, ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";
import { contentIcon, SizeGlyph } from "./glyphs";

function editLink(item: ResolvedTile): { to: string; label: string } | null {
  const c = item.content;
  switch (c.kind) {
    case "profile":
    case "status":
    case "location":
    case "work":
      return { to: "/dashboard/profile", label: "Edit profile" };
    case "views":
      return { to: "/dashboard/design", label: "View counter settings" };
    case "social":
      return { to: "/dashboard/links", label: "Edit social" };
    case "block":
      return { to: "/dashboard/links", label: c.block.type === "link" ? "Edit link" : "Edit block" };
  }
}

function Field({ label, hint, children, aside }: { label: string; hint?: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="border-t border-dove/70 py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className={cn("flex items-center justify-between gap-3", children && "mb-2.5")}>
        <p className="text-[13px] font-medium text-ink">{label}</p>
        {aside}
      </div>
      {children}
      {hint && <p className="mt-2 text-[12px] leading-snug text-fog">{hint}</p>}
    </div>
  );
}

export function TileInspector({
  item,
  profile,
  busy,
  onPatch,
  onUpload,
  onClose,
}: {
  item: ResolvedTile | null;
  profile: ProfileDoc;
  busy: boolean;
  onPatch: (patch: Partial<BentoTile>) => void;
  onUpload: (file: File) => void;
  onClose: () => void;
}) {
  if (!item) return <InspectorEmpty />;
  const { tile, content } = item;
  const label = tileLabel(content, profile);
  const Icon = contentIcon(content);
  const link = editLink(item);
  const provider = content.kind === "social" ? getProvider(content.social.provider) : null;
  const title = provider ? provider.label : label.title;

  return (
    <aside className="surface p-5" aria-label="Tile settings">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-hair">
          {provider ? <provider.Icon className="h-[18px] w-[18px]" /> : <Icon className="h-[18px] w-[18px]" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{label.kind} tile</p>
          <p className="truncate text-[15px] font-medium text-ink">{title}</p>
        </div>
        <button type="button" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-fog transition hover:bg-white hover:text-ink" aria-label="Close tile settings">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div>
        {supportsResize(content) ? (
          <Field label="Size" aside={<span className="font-mono text-[11px] text-fog">{tile.size.replace("x", " × ")}</span>}>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tile size">
              {BENTO_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={tile.size === s.id}
                  onClick={() => onPatch({ size: s.id })}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-small px-2 py-2.5 text-[12px] font-medium transition",
                    tile.size === s.id ? "bg-ink text-white" : "bg-white text-fog shadow-hair hover:text-ink"
                  )}
                >
                  <SizeGlyph size={s.id} className="h-[12px] w-[25px]" />
                  {s.label}
                </button>
              ))}
            </div>
          </Field>
        ) : (
          <Field label="Size" hint="Section headers always span the full width." aside={<span className="font-mono text-[11px] text-fog">full × short</span>} />
        )}

        {supportsImage(content) && (
          <Field
            label="Image"
            hint={content.kind === "block" && content.block.type === "link" ? "Replaces the link's preview image." : "Fills the tile, with a soft scrim so text stays readable."}
          >
            <ImageField image={tile.image} busy={busy} onUpload={onUpload} onChange={(image) => onPatch({ image })} />
          </Field>
        )}

        {supportsImage(content) && (
          <Field label="Caption" hint="Shown over the image." aside={<span className="text-[11px] text-pewter">{tile.caption.length}/60</span>}>
            <input
              className="field !h-10"
              value={tile.caption}
              maxLength={60}
              placeholder={tile.image ? "Say something about it" : "Add an image first"}
              onChange={(e) => onPatch({ caption: e.target.value })}
              aria-label="Caption"
            />
          </Field>
        )}

        {!(content.kind === "block" && content.block.type === "header") && (
          <Field
            label="Colour"
            hint={provider?.brand && profile.bento.brandColors ? "Overrides the brand colour." : "Text switches to black or white automatically."}
            aside={
              tile.color ? (
                <button type="button" onClick={() => onPatch({ color: "" })} className="inline-flex items-center gap-1 text-[12px] font-medium text-fog hover:text-ink">
                  <RotateCcw className="h-3 w-3" /> Theme
                </button>
              ) : (
                <span className="text-[12px] text-fog">Theme</span>
              )
            }
          >
            <div className="[&>div>div:last-child]:!justify-start [&>div]:!items-start">
              <ColorField value={tile.color || profile.design.card.color} onChange={(color) => onPatch({ color })} />
            </div>
          </Field>
        )}

        <Field label="Show on card" aside={<Toggle checked={!tile.hidden} onChange={(v) => onPatch({ hidden: !v })} label="Show on card" />} />

        {link && (
          <div className="pt-4">
            <Link to={link.to} className="btn-outline btn-sm w-full justify-between">
              {link.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}

function ImageField({ image, busy, onUpload, onChange }: { image: string; busy: boolean; onUpload: (f: File) => void; onChange: (url: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(image.startsWith("data:") ? "" : image);
  useEffect(() => setUrl(image.startsWith("data:") ? "" : image), [image]);
  const commit = () => {
    const v = url.trim();
    if (v === image) return;
    if (!v || /^https?:\/\//i.test(v)) onChange(v);
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-fog shadow-hair transition hover:text-ink"
          aria-label={image ? "Replace image" : "Upload image"}
        >
          {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5" />}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-ink/50 text-white">
              <Loader2 className="h-4 w-4 animate-spin" />
            </span>
          )}
        </button>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> {image ? "Replace" : "Upload"}
          </button>
          {image && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => onChange("")}>
              <ImageMinus className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            e.target.value = "";
          }}
        />
      </div>
      <input
        className="field !h-10 text-[13px]"
        placeholder="…or paste an image URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        aria-label="Image URL"
      />
    </div>
  );
}

function InspectorEmpty() {
  const tips: { icon: ReactNode; title: string; body: string }[] = [
    { icon: <MousePointerClick className="h-4 w-4" />, title: "Click a tile", body: "Resize it, give it a colour or an image." },
    { icon: <Move className="h-4 w-4" />, title: "Drag to rearrange", body: "The grid packs itself as you move tiles around." },
    { icon: <ImagePlus className="h-4 w-4" />, title: "Drop a photo on a tile", body: "Or select one and paste an image from your clipboard." },
    { icon: <Keyboard className="h-4 w-4" />, title: "Keyboard friendly", body: "Tab to a tile, press space to lift it, arrows to move." },
    { icon: <Eye className="h-4 w-4" />, title: "Hide what you don't need", body: "Hidden tiles wait in the tray below the canvas." },
  ];
  return (
    <aside className="surface p-5" aria-label="Tile settings">
      <p className="eyebrow">Inspector</p>
      <p className="mt-1 text-[15px] font-medium text-ink">Select a tile to edit it</p>
      <ul className="mt-4 flex flex-col gap-3.5">
        {tips.map((t) => (
          <li key={t.title} className="flex gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-ink shadow-hair">{t.icon}</span>
            <div>
              <p className="text-[13px] font-medium text-ink">{t.title}</p>
              <p className="text-[12.5px] leading-snug text-fog">{t.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
