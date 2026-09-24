import type { MetaFunction } from "@remix-run/node";
import { Link } from "@remix-run/react";
import { Eye, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AddBar } from "~/components/bento/add-bar";
import { BentoCanvas, type CanvasActions, type PendingTile } from "~/components/bento/canvas";
import { contentIcon } from "~/components/bento/glyphs";
import type { ToolbarActions } from "~/components/bento/inspector";
import { BentoIntro } from "~/components/bento/intro";
import type { PickedPlace } from "~/components/bento/place-search";
import { useTileUpload } from "~/components/bento/use-tile-upload";
import { Row, Section, Segmented, Slider, Toggle } from "~/components/dashboard/controls";
import {
  blockTileId,
  classifyUrl,
  fullTileList,
  normalizeUrl,
  patchBentoTile,
  reorderVisible,
  resolveBentoTiles,
  socialTileId,
  tileLabel,
  TILE_STYLES,
  type BentoDevice,
  type ResolvedTile,
} from "~/lib/bento";
import { getProvider, socialHandle } from "~/lib/constants";
import { applyTheme } from "~/lib/design";
import { useEditor } from "~/lib/editor";
import { SITE_URL } from "~/lib/firebase";
import { uid } from "~/lib/id";
import { newBlock, newSocial } from "~/lib/profile";
import type { BentoConfig, BentoTile, BentoTileStyle, Block, ProfileDoc } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "Bento · Linker Profile" }];

type Coords = { lat?: number; lng?: number; zoom?: number };

/** Copy of `obj` with coordinates from `p` (or without any, if `p` has none). */
function withCoords<T extends Coords>(obj: T, p: PickedPlace): T {
  // Firestore rejects `undefined`, so drop the keys instead of clearing them.
  const { lat: _lat, lng: _lng, zoom, ...rest } = obj;
  if (p.lat === undefined || p.lng === undefined) return rest as T;
  return { ...rest, lat: p.lat, lng: p.lng, zoom: zoom ?? 11 } as T;
}

/** Patch for adding content and placing its tile at the end of the grid. */
function appendTile(prev: ProfileDoc, patch: Partial<ProfileDoc>, tileId: string): Partial<ProfileDoc> {
  const next = { ...prev, ...patch } as ProfileDoc;
  const tiles = fullTileList(next);
  const i = tiles.findIndex((t) => t.id === tileId);
  if (i >= 0) tiles.push(tiles.splice(i, 1)[0]);
  return { ...patch, bento: { ...next.bento, tiles } };
}

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

export default function BentoPage() {
  const { profile, stats, update, updateDesign } = useEditor();
  const isBento = profile.design.layout === "bento";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [device, setDevice] = useState<BentoDevice>("desktop");
  const [pending, setPending] = useState<PendingTile[]>([]);
  const { upload, busy } = useTileUpload();
  const latest = useRef(profile);
  latest.current = profile;

  useEffect(() => {
    if (window.innerWidth < 900) setDevice("mobile");
  }, []);

  const all = useMemo(() => resolveBentoTiles(profile, true, true), [profile]);
  const hidden = all.filter((r) => r.tile.hidden);

  const setBento = useCallback((p: Partial<BentoConfig>) => update((prev) => ({ bento: { ...prev.bento, ...p } })), [update]);
  const patchTile = useCallback((id: string, p: Partial<BentoTile>) => update((prev) => ({ bento: patchBentoTile(prev, id, p) })), [update]);
  const patchBlock = useCallback(
    (id: string, p: Partial<Block>) => update((prev) => ({ blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...p } : b)) })),
    [update]
  );
  const patchProfile = useCallback((p: Partial<ProfileDoc>) => update(p), [update]);

  const reveal = useCallback((tileId: string, focus = false) => {
    setSelectedId(tileId);
    if (focus) setFocusId(tileId);
  }, []);

  /* ---------------- adding ---------------- */

  const addBlock = useCallback(
    (block: Block, focus = false) => {
      update((prev) => appendTile(prev, { blocks: [...prev.blocks, block] }, blockTileId(block.id)));
      reveal(blockTileId(block.id), focus);
    },
    [update, reveal]
  );

  const fillPreview = useCallback(
    async (blockId: string, url: string, loud: boolean) => {
      try {
        const { fetchLinkPreview } = await import("~/lib/profile-service.client");
        const pv = await fetchLinkPreview(url);
        update((prev) => ({
          blocks: prev.blocks.map((b) =>
            b.id === blockId
              ? { ...b, title: loud ? pv.title || b.title : b.title || pv.title || "", image: loud ? pv.image || b.image : b.image || pv.image || "" }
              : b
          ),
        }));
        if (loud) toast.success("Preview updated");
      } catch (e) {
        if (loud) toast.error(e instanceof Error ? e.message : "Couldn't read that page.");
      }
    },
    [update]
  );

  const addUrl = useCallback(
    (raw: string): boolean => {
      const url = normalizeUrl(raw);
      if (!url) {
        toast.error("That doesn't look like a link.");
        return false;
      }
      const kind = classifyUrl(url);
      switch (kind.kind) {
        case "social": {
          const p = getProvider(kind.provider);
          const dup = latest.current.socials.find(
            (s) => s.provider === kind.provider && socialHandle(s.provider, s.value).toLowerCase() === socialHandle(kind.provider, kind.value).toLowerCase()
          );
          if (dup) {
            reveal(socialTileId(dup.id));
            toast(`${p.label} is already on your page`);
            return true;
          }
          const s = newSocial(kind.provider, kind.value);
          update((prev) => appendTile(prev, { socials: [...prev.socials, s] }, socialTileId(s.id)));
          reveal(socialTileId(s.id));
          toast.success(`${p.label} added`);
          return true;
        }
        case "youtube":
          addBlock(newBlock("youtube", { url }));
          return true;
        case "spotify":
          addBlock(newBlock("spotify", { url }));
          return true;
        case "image":
          addBlock(newBlock("image", { url }));
          return true;
        case "link": {
          const b = newBlock("link", { url });
          addBlock(b);
          void fillPreview(b.id, url, false);
          return true;
        }
      }
    },
    [addBlock, fillPreview, reveal, update]
  );

  const addImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("That file isn't an image.");
        return;
      }
      const id = uid("up_");
      const preview = URL.createObjectURL(file);
      setPending((p) => [...p, { id, preview }]);
      void upload(id, file, "cover", (url) => addBlock(newBlock("image", { url }))).finally(() => {
        setPending((p) => p.filter((x) => x.id !== id));
        URL.revokeObjectURL(preview);
      });
    },
    [upload, addBlock]
  );

  const addNote = () => addBlock(newBlock("text", { title: "" }), true);
  const addSection = () => addBlock(newBlock("header", { title: "" }), true);
  const addMap = (p: PickedPlace) => addBlock(withCoords(newBlock("map", { title: p.label }), p));

  /* ---------------- removing (with undo) ---------------- */

  const remove = useCallback(
    (item: ResolvedTile) => {
      const snap = latest.current;
      const c = item.content;
      const undo = (label: string, restore: (p: ProfileDoc) => Partial<ProfileDoc>) =>
        toast(
          (t) => (
            <span className="flex items-center gap-3 text-sm">
              {label}
              <button
                type="button"
                className="font-medium underline underline-offset-2"
                onClick={() => {
                  update(restore);
                  toast.dismiss(t.id);
                }}
              >
                Undo
              </button>
            </span>
          ),
          { duration: 6000, id: `undo-${item.tile.id}` }
        );
      setSelectedId(null);

      if (c.kind === "block") {
        const idx = snap.blocks.findIndex((b) => b.id === c.block.id);
        update((prev) => ({
          blocks: prev.blocks.filter((b) => b.id !== c.block.id),
          bento: { ...prev.bento, tiles: fullTileList(prev).filter((t) => t.id !== item.tile.id) },
        }));
        undo(`${tileLabel(c, snap).kind} deleted.`, (prev) => {
          const blocks = prev.blocks.slice();
          if (!blocks.some((b) => b.id === c.block.id)) blocks.splice(Math.min(idx, blocks.length), 0, c.block);
          return { blocks, bento: { ...prev.bento, tiles: snap.bento.tiles.length ? fullTileList(snap) : prev.bento.tiles } };
        });
        return;
      }
      if (c.kind === "social") {
        const idx = snap.socials.findIndex((s) => s.id === c.social.id);
        update((prev) => ({
          socials: prev.socials.filter((s) => s.id !== c.social.id),
          bento: { ...prev.bento, tiles: fullTileList(prev).filter((t) => t.id !== item.tile.id) },
        }));
        undo(`${getProvider(c.social.provider).label} removed.`, (prev) => {
          const socials = prev.socials.slice();
          if (!socials.some((s) => s.id === c.social.id)) socials.splice(Math.min(idx, socials.length), 0, c.social);
          return { socials, bento: { ...prev.bento, tiles: fullTileList(snap) } };
        });
        return;
      }
      if (c.kind === "views") {
        setBento({ showViews: false });
        undo("Views tile hidden.", (prev) => ({ bento: { ...prev.bento, showViews: true } }));
        return;
      }
      patchTile(item.tile.id, { hidden: true });
      undo(`${tileLabel(c, snap).kind} tile hidden.`, (prev) => ({ bento: patchBentoTile(prev, item.tile.id, { hidden: false }) }));
    },
    [update, setBento, patchTile]
  );

  /* ---------------- per-tile toolbar ---------------- */

  const toolbarFor = useCallback(
    (item: ResolvedTile): ToolbarActions => {
      const id = item.tile.id;
      const c = item.content;
      return {
        setSize: (size) =>
          device === "desktop"
            ? size && patchTile(id, { size })
            : patchTile(id, { mobileSize: !size || size === item.tile.size ? "" : size }),
        patchTile: (p) => patchTile(id, p),
        patchBlock,
        uploadTileImage: (file) => void upload(id, file, "cover", (url) => patchTile(id, { image: url })),
        uploadBlockImage: (blockId, file) => void upload(id, file, "cover", (url) => patchBlock(blockId, { url })),
        setPlace: (p) => {
          if (c.kind === "location") {
            update((prev) => {
              const next = { ...prev, location: p.label };
              return { location: p.label, bento: { ...prev.bento, tiles: fullTileList(next).map((t) => (t.id === "location" ? withCoords(t, p) : t)) } };
            });
          } else if (c.kind === "block") {
            update((prev) => ({ blocks: prev.blocks.map((b) => (b.id === c.block.id ? withCoords({ ...b, title: p.label }, p) : b)) }));
          }
          if (p.lat === undefined) toast("Saved the name — pick a search result to pin it on the map.");
        },
        setSocialValue: (socialId, value) => update((prev) => ({ socials: prev.socials.map((s) => (s.id === socialId ? { ...s, value } : s)) })),
        refreshPreview: (blockId) => {
          const b = latest.current.blocks.find((x) => x.id === blockId);
          const url = b && normalizeUrl(b.url);
          if (url) void fillPreview(blockId, url, true);
        },
      };
    },
    [device, patchTile, patchBlock, upload, update, fillPreview]
  );

  const actions: CanvasActions = useMemo(
    () => ({
      select: setSelectedId,
      patchTile,
      patchBlock,
      patchProfile,
      reorder: (order) => update((prev) => ({ bento: reorderVisible(prev, order) })),
      remove,
      uploadTileImage: (id, file) => void upload(id, file, "cover", (url) => patchTile(id, { image: url })),
      uploadAvatar: (file) => void upload("avatar", file, "avatar", (avatarUrl) => update({ avatarUrl })),
      toolbar: toolbarFor,
    }),
    [patchTile, patchBlock, patchProfile, update, remove, upload, toolbarFor]
  );

  const copyLink = async () => {
    const url = `${SITE_URL}/${profile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast(url);
    }
  };

  /* ---------------- keyboard & paste ---------------- */

  useEffect(() => {
    if (!isBento) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isTyping(e.target)) setSelectedId(null);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target)) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        addImage(file);
        return;
      }
      const text = e.clipboardData?.getData("text")?.trim() ?? "";
      if (text && normalizeUrl(text)) {
        e.preventDefault();
        addUrl(text);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  }, [isBento, addImage, addUrl]);

  const resetArrangement = () => {
    const prev = latest.current.bento;
    setBento({ tiles: [] });
    setSelectedId(null);
    toast(
      (t) => (
        <span className="flex items-center gap-3 text-sm">
          Tiles reset to their default sizes and order.
          <button
            type="button"
            className="font-medium underline underline-offset-2"
            onClick={() => {
              setBento({ tiles: prev.tiles });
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
        <header className="mb-2">
          <p className="eyebrow">Bento</p>
          <h1 className="display mt-1 text-[44px] leading-[1.04] sm:text-heading">A page of tiles.</h1>
        </header>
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
    <div className="flex flex-col gap-6 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Bento · {device === "desktop" ? "Desktop" : "Mobile"} layout</p>
          <h1 className="display mt-1 text-[32px] leading-[1.05] sm:text-[40px]">Edit your page in place.</h1>
        </div>
        <p className="max-w-md text-[13.5px] leading-snug text-fog">
          Click any text to edit it · drag tiles to arrange · paste a link or an image anywhere.
          {device === "mobile" && " Sizes you pick now apply to phones only."}
        </p>
      </header>

      <BentoCanvas
        profile={profile}
        views={stats.views}
        device={device}
        selectedId={selectedId}
        focusId={focusId}
        onFocused={() => setFocusId(null)}
        busy={busy}
        pending={pending}
        avatarBusy={busy.has("avatar")}
        actions={actions}
      />

      {hidden.length > 0 && (
        <Section title="Hidden tiles" description="Kept off your page. Bring one back and it returns to its old spot.">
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
                    patchTile(r.tile.id, { hidden: false });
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

      <Section
        title="Page settings"
        description="How tiles look across your whole page."
        aside={
          <button type="button" onClick={resetArrangement} className="btn-ghost !h-9 text-[13px]">
            <RotateCcw className="h-4 w-4" /> Reset tiles
          </button>
        }
      >
        <div className="divide-y divide-dove/80">
          <Row label="Tile style" hint="Clean is bento.me's hairline look. Theme uses your theme's card borders and shadows.">
            <Segmented<BentoTileStyle>
              value={profile.bento.tileStyle}
              onChange={(tileStyle) => setBento({ tileStyle })}
              options={TILE_STYLES.map((s) => ({ value: s.id, label: s.label }))}
            />
          </Row>
          <Row label="Gap" hint="At full desktop width — scales down with the grid.">
            <Slider value={profile.bento.gap} min={8} max={56} unit="px" onChange={(gap) => setBento({ gap })} />
          </Row>
          <Row label="Corner radius">
            <Slider value={profile.bento.radius} min={0} max={40} unit="px" onChange={(radius) => setBento({ radius })} />
          </Row>
          <Row label="Columns" hint="On desktop. Phones always use two.">
            <Segmented<"3" | "4">
              value={String(profile.bento.columns) as "3" | "4"}
              onChange={(v) => setBento({ columns: v === "3" ? 3 : 4 })}
              options={[
                { value: "3", label: "3 columns" },
                { value: "4", label: "4 columns" },
              ]}
            />
          </Row>
          <Row label="Brand colours" hint="A light wash of each platform's colour on social tiles.">
            <Toggle checked={profile.bento.brandColors} onChange={(brandColors) => setBento({ brandColors })} label="Brand colours" />
          </Row>
          <Row label="Views tile" hint="Show your profile view count as a tile (otherwise it sits in the footer, if enabled in Design).">
            <Toggle
              checked={profile.bento.showViews}
              onChange={(showViews) => {
                setBento({ showViews });
                if (showViews) setSelectedId("views");
              }}
              label="Views tile"
            />
          </Row>
        </div>
      </Section>

      <p className="text-center text-[12.5px] text-fog">
        Colours, fonts and backgrounds come from your theme — change them in{" "}
        <Link to="/dashboard/design" className="font-medium text-ink underline-offset-2 hover:underline">
          Design
        </Link>
        .
      </p>

      <AddBar
        device={device}
        onDevice={(d) => setDevice(d)}
        onCopy={copyLink}
        onAddUrl={addUrl}
        onAddImage={addImage}
        onAddNote={addNote}
        onAddMap={addMap}
        onAddSection={addSection}
      />
    </div>
  );
}
