import type { MetaFunction } from "@remix-run/node";
import { Link } from "@remix-run/react";
import { Eye, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { BentoCanvas, type CanvasActions, type Device } from "~/components/bento/canvas";
import { contentIcon } from "~/components/bento/glyphs";
import { TileInspector } from "~/components/bento/inspector";
import { BentoIntro } from "~/components/bento/intro";
import { useTileUpload } from "~/components/bento/use-tile-upload";
import { PageHeader, Row, Section, Segmented, Slider, Toggle } from "~/components/dashboard/controls";
import { patchBentoTile, reorderVisible, resolveBentoTiles, supportsImage, tileLabel } from "~/lib/bento";
import { getProvider } from "~/lib/constants";
import { applyTheme } from "~/lib/design";
import { useEditor } from "~/lib/editor";
import type { BentoConfig, BentoTile } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "Bento · Linker Profile" }];

export default function BentoPage() {
  const { profile, stats, update, updateDesign } = useEditor();
  const isBento = profile.design.layout === "bento";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const { upload, busy } = useTileUpload();

  useEffect(() => {
    if (window.innerWidth < 768) setDevice("phone");
  }, []);

  const all = useMemo(() => resolveBentoTiles(profile, true), [profile]);
  const selected = all.find((r) => r.tile.id === selectedId) ?? null;
  const hidden = all.filter((r) => r.tile.hidden);
  const visibleCount = all.length - hidden.length;

  const patch = useCallback((id: string, p: Partial<BentoTile>) => update((prev) => ({ bento: patchBentoTile(prev, id, p) })), [update]);
  const setBento = useCallback((p: Partial<BentoConfig>) => update((prev) => ({ bento: { ...prev.bento, ...p } })), [update]);

  const actions: CanvasActions = useMemo(
    () => ({
      select: setSelectedId,
      patch,
      reorder: (order) => update((prev) => ({ bento: reorderVisible(prev, order) })),
      upload: (id, file) => void upload(id, file),
    }),
    [patch, update, upload]
  );

  // Esc deselects; pasting an image drops it onto the selected tile.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement)) setSelectedId(null);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!selected || !supportsImage(selected.content)) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        void upload(selected.tile.id, file);
        return;
      }
      const text = e.clipboardData?.getData("text")?.trim() ?? "";
      if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif|avif)(\?\S*)?$/i.test(text)) {
        e.preventDefault();
        patch(selected.tile.id, { image: text });
        toast.success("Image added");
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  }, [selected, upload, patch]);

  const resetArrangement = () => {
    const prev = profile.bento.tiles;
    setBento({ tiles: [] });
    setSelectedId(null);
    toast(
      (t) => (
        <span className="flex items-center gap-3 text-sm">
          Tiles reset to their defaults.
          <button
            type="button"
            className="font-medium underline underline-offset-2"
            onClick={() => {
              setBento({ tiles: prev });
              toast.dismiss(t.id);
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 6000 }
    );
  };

  if (!isBento) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Bento" title={<>Arrange your tiles.</>} description="A free-form grid for the Bento layout — resize tiles, add photos and drag everything into place." />
        <BentoIntro
          onSwitch={() => {
            updateDesign((d) => ({ ...d, layout: "bento" }));
            toast.success("Switched to Bento");
          }}
          onTheme={() => {
            updateDesign((d) => applyTheme(d, "bento"));
            toast.success("Applied the Bento theme");
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Bento" title={<>Arrange your tiles.</>} description="Drag to rearrange, click a tile to resize it, recolour it or drop in a photo. Saved as you go.">
        <button type="button" onClick={resetArrangement} className="btn-ghost !h-10">
          <RotateCcw className="h-4 w-4" /> Reset tiles
        </button>
      </PageHeader>

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow">
              Canvas · {visibleCount} tiles{hidden.length > 0 && ` · ${hidden.length} hidden`}
            </p>
            <Segmented<Device>
              value={device}
              onChange={setDevice}
              options={[
                {
                  value: "phone",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Smartphone className="h-3.5 w-3.5" /> Phone
                    </span>
                  ),
                },
                {
                  value: "desktop",
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor className="h-3.5 w-3.5" /> Desktop
                    </span>
                  ),
                },
              ]}
            />
          </div>
          <BentoCanvas profile={profile} views={stats.views} device={device} selectedId={selectedId} busy={busy} actions={actions} />
          <p className="mt-2.5 text-center text-[12px] text-fog">
            Phones always show two columns. {device === "desktop" ? `Desktop uses ${profile.bento.columns}.` : ""}
          </p>
        </div>
        <div className="2xl:sticky 2xl:top-24">
          <TileInspector
            item={selected}
            profile={profile}
            busy={selected ? busy.has(selected.tile.id) : false}
            onPatch={(p) => selected && patch(selected.tile.id, p)}
            onUpload={(f) => selected && void upload(selected.tile.id, f)}
            onClose={() => setSelectedId(null)}
          />
        </div>
      </div>

      {hidden.length > 0 && (
        <Section title="Hidden tiles" description="Kept off your card. Bring one back and it returns to its old spot.">
          <div className="flex flex-wrap gap-2">
            {hidden.map((r) => {
              const l = tileLabel(r.content, profile);
              const p = r.content.kind === "social" ? getProvider(r.content.social.provider) : null;
              const Icon = p ? p.Icon : contentIcon(r.content);
              return (
                <button
                  key={r.tile.id}
                  type="button"
                  onClick={() => {
                    patch(r.tile.id, { hidden: false });
                    setSelectedId(r.tile.id);
                  }}
                  className="group inline-flex max-w-full items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-[13px] shadow-hair transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cream text-ink">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-fog">{l.kind}</span>
                  <span className="max-w-[12rem] truncate font-medium text-ink">{p ? p.label : l.title}</span>
                  <span className="ml-1 inline-flex items-center gap-1 text-[12px] font-medium text-fog group-hover:text-ink">
                    <Eye className="h-3.5 w-3.5" /> Show
                  </span>
                </button>
              );
            })}
          </div>
        </Section>
      )}

      <Section title="Grid" description="Spacing, corners and surface for every tile.">
        <div className="divide-y divide-dove/80">
          <Row label="Columns" hint="On wide screens. Phones always use two.">
            <Segmented<"3" | "4">
              value={String(profile.bento.columns) as "3" | "4"}
              onChange={(v) => setBento({ columns: v === "3" ? 3 : 4 })}
              options={[
                { value: "3", label: "3 columns" },
                { value: "4", label: "4 columns" },
              ]}
            />
          </Row>
          <Row label="Gap">
            <Slider value={profile.bento.gap} min={0} max={32} unit="px" onChange={(gap) => setBento({ gap })} />
          </Row>
          <Row label="Corner radius">
            <Slider value={profile.bento.radius} min={0} max={48} unit="px" onChange={(radius) => setBento({ radius })} />
          </Row>
          <Row label="Tile style" hint="Solid follows your theme's card.">
            <Segmented<BentoConfig["tileStyle"]>
              value={profile.bento.tileStyle}
              onChange={(tileStyle) => setBento({ tileStyle })}
              options={[
                { value: "solid", label: "Solid" },
                { value: "glass", label: "Glass" },
                { value: "outline", label: "Outline" },
              ]}
            />
          </Row>
          <Row label="Brand colours" hint="Tint social tiles with each platform's colour.">
            <Toggle checked={profile.bento.brandColors} onChange={(brandColors) => setBento({ brandColors })} label="Brand colours" />
          </Row>
        </div>
      </Section>

      <StyleHint />
    </div>
  );
}

function StyleHint() {
  return (
    <p className="text-center text-[12.5px] text-fog">
      Colours, fonts and backgrounds come from your theme — change them in <Link to="/dashboard/design" className="font-medium text-ink underline-offset-2 hover:underline">Design</Link>.
    </p>
  );
}
