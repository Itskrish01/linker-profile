import { AnimatePresence, motion } from "framer-motion";
import { Check, Heading, ImagePlus, Link2, MapPin, Monitor, Smartphone, StickyNote } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useToasterStore } from "react-hot-toast";
import type { BentoDevice } from "~/lib/bento";
import { cn } from "~/lib/utils";
import { PlaceSearch, type PickedPlace } from "./place-search";

/* ================================================================== */
/*  bento.me's floating bottom bar: share · add things · device.       */
/* ================================================================== */

type Panel = "link" | "map" | null;

export function AddBar({
  device,
  onDevice,
  onCopy,
  onAddUrl,
  onAddImage,
  onAddNote,
  onAddMap,
  onAddSection,
}: {
  device: BentoDevice;
  onDevice: (d: BentoDevice) => void;
  onCopy: () => Promise<void> | void;
  /** Returns false when the URL was rejected (keeps the panel open). */
  onAddUrl: (url: string) => boolean;
  onAddImage: (file: File) => void;
  onAddNote: () => void;
  onAddMap: (place: PickedPlace) => void;
  onAddSection: () => void;
}) {
  const [panel, setPanel] = useState<Panel>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // Toasts (e.g. "Undo") sit at the bottom centre too: lift the bar above them.
  const { toasts } = useToasterStore();
  const lift = toasts.filter((t) => t.visible).length * 58;

  useEffect(() => {
    if (!panel) return;
    const onDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setPanel(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  const copy = async () => {
    await onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3 transition-transform duration-300 ease-out sm:bottom-6"
      style={{ transform: lift ? `translateY(-${lift}px)` : undefined }}
    >
      <div ref={barRef} className="pointer-events-auto relative" onClick={(e) => e.stopPropagation()}>
        <AnimatePresence>
          {panel && (
            <motion.div
              key={panel}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="absolute bottom-full left-1/2 mb-3 w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl bg-white p-3 shadow-lift"
            >
              {panel === "link" && (
                <LinkPanel
                  onSubmit={(url) => {
                    if (onAddUrl(url)) setPanel(null);
                  }}
                />
              )}
              {panel === "map" && (
                <div>
                  <p className="eyebrow mb-2">Add a map</p>
                  <PlaceSearch
                    compact
                    autoFocus
                    onPick={(p) => {
                      onAddMap(p);
                      setPanel(null);
                    }}
                  />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-1 rounded-full bg-white p-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_18px_40px_-16px_rgba(15,23,42,0.35)]" role="toolbar" aria-label="Add to your page">
          <button type="button" onClick={copy} className="btn-primary !h-10 !px-4 text-[13px]" aria-label="Copy link to your page">
            {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy link"}</span>
          </button>
          <span className="mx-1 h-6 w-px bg-dove" aria-hidden />
          <BarButton label="Add a link" active={panel === "link"} onClick={() => setPanel((p) => (p === "link" ? null : "link"))}>
            <Link2 className="h-[18px] w-[18px]" />
          </BarButton>
          <BarButton label="Add an image" onClick={() => fileRef.current?.click()}>
            <ImagePlus className="h-[18px] w-[18px]" />
          </BarButton>
          <BarButton label="Add a note" onClick={onAddNote}>
            <StickyNote className="h-[18px] w-[18px]" />
          </BarButton>
          <BarButton label="Add a map" active={panel === "map"} onClick={() => setPanel((p) => (p === "map" ? null : "map"))}>
            <MapPin className="h-[18px] w-[18px]" />
          </BarButton>
          <BarButton label="Add a section title" onClick={onAddSection}>
            <Heading className="h-[18px] w-[18px]" />
          </BarButton>
          <span className="mx-1 h-6 w-px bg-dove" aria-hidden />
          <div className="flex rounded-full bg-cream p-0.5" role="radiogroup" aria-label="Edit layout for">
            {(["desktop", "mobile"] as BentoDevice[]).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={device === d}
                aria-label={d === "desktop" ? "Desktop layout" : "Mobile layout"}
                title={d === "desktop" ? "Desktop layout" : "Mobile layout"}
                onClick={() => onDevice(d)}
                className={cn("grid h-9 w-9 place-items-center rounded-full transition", device === d ? "bg-white text-ink shadow-hair" : "text-fog hover:text-ink")}
              >
                {d === "desktop" ? <Monitor className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              </button>
            ))}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAddImage(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </div>
  );
}

function BarButton({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-expanded={active}
      className={cn("grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-cream", active && "bg-cream")}
    >
      {children}
    </button>
  );
}

function LinkPanel({ onSubmit }: { onSubmit: (url: string) => void }) {
  const [v, setV] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onSubmit(v.trim());
      }}
    >
      <p className="eyebrow mb-2">Add a link</p>
      <div className="flex gap-2">
        <input
          ref={ref}
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder="Paste any link — site, GitHub, X, YouTube…"
          aria-label="Link URL"
          className="field !h-10 flex-1 text-[13.5px]"
          inputMode="url"
          autoComplete="off"
        />
        <button type="submit" className="btn-primary !h-10 !px-4 text-[13px]" disabled={!v.trim()}>
          Add
        </button>
      </div>
      <p className="mt-2 text-[12px] leading-snug text-fog">Profiles on GitHub, X, Instagram, YouTube and 60+ other sites become social tiles.</p>
    </form>
  );
}
