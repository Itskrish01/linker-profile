import type { MetaFunction } from "@remix-run/node";
import { ArrowRight, ImagePlus, LayoutGrid, Loader2, RotateCcw, Shuffle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "@remix-run/react";
import toast from "react-hot-toast";
import { ColorField, OptionCard, PageHeader, Row, Section, Segmented, Slider, Toggle } from "~/components/dashboard/controls";
import {
  applyTheme,
  backgroundStyle,
  DEFAULT_DESIGN,
  designVars,
  GRADIENT_PRESETS,
  LAYOUTS,
  patternImage,
  THEMES,
} from "~/lib/design";
import { useEditor } from "~/lib/editor";
import { FONTS, getFont, googleFontsHref } from "~/lib/fonts";
import type {
  AvatarShape,
  BackgroundType,
  ButtonStyle,
  DesignConfig,
  HoverEffect,
  LayoutId,
  PatternId,
} from "~/lib/types";
import { cn } from "~/lib/utils";

export const meta: MetaFunction = () => [{ title: "Design · Linker Profile" }];

const ALL_FONTS_HREF = googleFontsHref(FONTS.map((f) => f.id));

export default function DesignPage() {
  const { profile, updateDesign } = useEditor();
  const d = profile.design;
  const [params, setParams] = useSearchParams();

  // Deep link from the public theme gallery: /dashboard/design?apply=<themeId>
  useEffect(() => {
    const id = params.get("apply");
    if (!id) return;
    const theme = THEMES.find((t) => t.id === id);
    if (theme) {
      updateDesign((cur) => applyTheme(cur, id));
      toast.success(`Applied ${theme.name}`);
    }
    setParams({}, { replace: true });
  }, [params, setParams, updateDesign]);

  function set<K extends Exclude<keyof DesignConfig, "themeId" | "layout">>(key: K, patch: Partial<DesignConfig[K]>) {
    updateDesign((cur) => ({ ...cur, [key]: { ...(cur[key] as object), ...patch } }));
  }

  const surprise = () => {
    const theme = THEMES[Math.floor(Math.random() * THEMES.length)];
    const layout = LAYOUTS[Math.floor(Math.random() * LAYOUTS.length)].id;
    const hovers: HoverEffect[] = ["lift", "grow", "shine", "wobble", "glow", "slide"];
    updateDesign((cur) => {
      const next = applyTheme(cur, theme.id);
      return { ...next, layout, buttons: { ...next.buttons, hover: hovers[Math.floor(Math.random() * hovers.length)] } };
    });
    toast(`${theme.name} × ${layout}`, { icon: "🎲" });
  };

  return (
    <div className="flex flex-col gap-6">
      {ALL_FONTS_HREF && <link rel="stylesheet" href={ALL_FONTS_HREF} />}
      <PageHeader eyebrow="Design" title={<>Make it unmistakably yours.</>} description="Start from a theme, then tune every surface. Changes preview live and save automatically.">
        <div className="flex gap-2">
          <button type="button" onClick={surprise} className="btn-primary !h-10">
            <Shuffle className="h-4 w-4" /> Surprise me
          </button>
          <button
            type="button"
            onClick={() => updateDesign((cur) => ({ ...DEFAULT_DESIGN, cursor: cur.cursor, extras: cur.extras }))}
            className="btn-ghost !h-10"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </div>
      </PageHeader>

      <Section title="Themes" description="One click restyles everything. Your content stays put.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
          {THEMES.map((t) => (
            <ThemeCard key={t.id} themeId={t.id} selected={d.themeId === t.id} onClick={() => updateDesign((cur) => applyTheme(cur, t.id))} />
          ))}
        </div>
      </Section>

      <Section title="Layout" description="Eight ways to arrange the same card.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LAYOUTS.map((l) => (
            <OptionCard key={l.id} selected={d.layout === l.id} onClick={() => updateDesign((cur) => ({ ...cur, layout: l.id }))} label={l.name} description={l.description}>
              <LayoutThumb id={l.id} />
            </OptionCard>
          ))}
        </div>
        {d.layout === "bento" && (
          <Link
            to="/dashboard/bento"
            className="mt-4 flex items-center justify-between gap-3 rounded-small bg-white px-4 py-3 text-[13.5px] font-medium text-ink shadow-hair transition hover:shadow-lift"
          >
            <span className="flex items-center gap-2.5">
              <LayoutGrid className="h-4 w-4 shrink-0" />
              Arrange tiles, resize them and add images in the Bento editor
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </Section>

      <BackgroundSection d={d} set={set} />

      <Section title="Card" description="The surface your content sits on.">
        <div className="divide-y divide-dove/80">
          <Row label="Surface colour"><ColorField value={d.card.color} onChange={(color) => set("card", { color })} /></Row>
          <Row label="Opacity" hint="Lower it for glassy cards over busy backgrounds."><Slider value={d.card.opacity} min={0} max={100} unit="%" onChange={(opacity) => set("card", { opacity })} /></Row>
          <Row label="Backdrop blur"><Slider value={d.card.blur} min={0} max={40} unit="px" onChange={(blur) => set("card", { blur })} /></Row>
          <Row label="Corner radius"><Slider value={d.card.radius} min={0} max={48} unit="px" onChange={(radius) => set("card", { radius })} /></Row>
          <Row label="Border"><Slider value={d.card.borderWidth} min={0} max={6} unit="px" onChange={(borderWidth) => set("card", { borderWidth })} /></Row>
          {d.card.borderWidth > 0 && <Row label="Border colour"><ColorField value={d.card.borderColor} onChange={(borderColor) => set("card", { borderColor })} /></Row>}
          <Row label="Shadow">
            <Segmented value={d.card.shadow} onChange={(shadow) => set("card", { shadow })} options={[{ value: "none", label: "None" }, { value: "soft", label: "Soft" }, { value: "float", label: "Float" }, { value: "hard", label: "Hard" }, { value: "glow", label: "Glow" }]} />
          </Row>
          <Row label="Width">
            <Segmented value={d.card.width} onChange={(width) => set("card", { width })} options={[{ value: "narrow", label: "Narrow" }, { value: "normal", label: "Normal" }, { value: "wide", label: "Wide" }]} />
          </Row>
          <Row label="Padding">
            <Segmented value={d.card.padding} onChange={(padding) => set("card", { padding })} options={[{ value: "compact", label: "Compact" }, { value: "comfortable", label: "Comfy" }, { value: "spacious", label: "Airy" }]} />
          </Row>
          <Row label="Cover banner" hint="Used by Classic and Split layouts.">
            <Segmented value={d.card.cover} onChange={(cover) => set("card", { cover })} options={[{ value: "none", label: "None" }, { value: "gradient", label: "Gradient" }, { value: "accent", label: "Accent" }, { value: "image", label: "Image" }]} />
          </Row>
          {d.card.cover === "image" && (
            <Row label="Cover image">
              <ImageInput kind="cover" value={d.card.coverImage} onChange={(coverImage) => set("card", { coverImage })} />
            </Row>
          )}
          <Row label="3D tilt" hint="The card leans toward the pointer."><Toggle checked={d.card.tilt} onChange={(tilt) => set("card", { tilt })} /></Row>
        </div>
      </Section>

      <Section title="Typography" description="Twenty-three typefaces. Mix a display face with a body face.">
        <p className="label">Heading font</p>
        <FontGrid value={d.text.headingFont} onChange={(headingFont) => set("text", { headingFont })} />
        <p className="label mt-6">Body font</p>
        <FontGrid value={d.text.bodyFont} onChange={(bodyFont) => set("text", { bodyFont })} small />
        <div className="mt-6 divide-y divide-dove/80">
          <Row label="Italic headings"><Toggle checked={d.text.headingItalic} onChange={(headingItalic) => set("text", { headingItalic })} /></Row>
          <Row label="Name size">
            <Segmented value={d.text.nameSize} onChange={(nameSize) => set("text", { nameSize })} options={[{ value: "sm", label: "S" }, { value: "md", label: "M" }, { value: "lg", label: "L" }, { value: "xl", label: "XL" }]} />
          </Row>
          <Row label="Alignment">
            <Segmented value={d.text.align} onChange={(align) => set("text", { align })} options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }]} />
          </Row>
          <Row label="Text colour"><ColorField value={d.text.color} onChange={(color) => set("text", { color })} /></Row>
          <Row label="Muted text"><ColorField value={d.text.muted} onChange={(muted) => set("text", { muted })} /></Row>
          <Row label="Accent" hint="Badges, highlights and some layouts."><ColorField value={d.text.accent} onChange={(accent) => set("text", { accent })} /></Row>
        </div>
      </Section>

      <Section title="Buttons" description="How your links look and move.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" style={designVars(d)}>
          {(["fill", "outline", "soft", "glass", "brutal", "underline"] as ButtonStyle[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => set("buttons", { style: s })}
              className={cn("rounded-small p-3 text-left transition", d.buttons.style === s ? "ring-2 ring-ink" : "shadow-hair hover:shadow-lift")}
              style={{ ...backgroundStyle(d), textAlign: "left" }}
            >
              <span className={cn("lp-btn pointer-events-none !min-h-[40px] !text-[13px]", `lp-btn-${s}`)} data-align="center">
                <span className="lp-btn-label">Aa link</span>
              </span>
              <span className="mt-2 block font-sans text-xs capitalize text-ink" style={{ color: d.text.color }}>
                {s}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-5 divide-y divide-dove/80">
          <Row label="Shape">
            <Segmented value={d.buttons.shape} onChange={(shape) => set("buttons", { shape })} options={[{ value: "pill", label: "Pill" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }]} />
          </Row>
          <Row label="Hover effect">
            <Segmented
              value={d.buttons.hover}
              onChange={(hover) => set("buttons", { hover })}
              options={(["none", "lift", "grow", "shine", "wobble", "glow", "slide"] as HoverEffect[]).map((h) => ({ value: h, label: h[0].toUpperCase() + h.slice(1) }))}
            />
          </Row>
          <Row label="Button colour"><ColorField value={d.buttons.color} onChange={(color) => set("buttons", { color })} /></Row>
          <Row label="Button text"><ColorField value={d.buttons.textColor} onChange={(textColor) => set("buttons", { textColor })} /></Row>
          <Row label="Label alignment">
            <Segmented value={d.buttons.align} onChange={(align) => set("buttons", { align })} options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }]} />
          </Row>
          <Row label="Link previews" hint="Show each link's preview image as a thumbnail, or as a large image card.">
            <Segmented
              value={d.buttons.preview}
              onChange={(preview) => set("buttons", { preview })}
              options={[{ value: "icon", label: "Icon" }, { value: "thumbnail", label: "Thumbnail" }, { value: "card", label: "Card" }]}
            />
          </Row>
          <Row label="Icons & arrows"><Toggle checked={d.buttons.showIcons} onChange={(showIcons) => set("buttons", { showIcons })} /></Row>
        </div>
      </Section>

      <Section title="Avatar">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {(["circle", "rounded", "square", "arch", "blob", "hexagon"] as AvatarShape[]).map((s) => (
            <button key={s} type="button" onClick={() => set("avatar", { shape: s })} className={cn("flex flex-col items-center gap-2 rounded-small bg-white p-3 transition", d.avatar.shape === s ? "ring-2 ring-ink" : "shadow-hair hover:shadow-lift")}>
              <span className={cn("lp-avatar block !shadow-none", `lp-avatar-${s}`)} style={{ width: 44, height: 44, background: "#fbe1d1" }} />
              <span className="text-xs capitalize">{s}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 divide-y divide-dove/80">
          <Row label="Size">
            <Segmented value={d.avatar.size} onChange={(size) => set("avatar", { size })} options={[{ value: "sm", label: "S" }, { value: "md", label: "M" }, { value: "lg", label: "L" }, { value: "xl", label: "XL" }]} />
          </Row>
          <Row label="Ring"><Toggle checked={d.avatar.ring} onChange={(ring) => set("avatar", { ring })} /></Row>
          {d.avatar.ring && <Row label="Ring colour"><ColorField value={d.avatar.ringColor} onChange={(ringColor) => set("avatar", { ringColor })} /></Row>}
          <Row label="Hide avatar"><Toggle checked={d.avatar.hidden} onChange={(hidden) => set("avatar", { hidden })} /></Row>
        </div>
      </Section>

      <Section title="Motion">
        <div className="divide-y divide-dove/80">
          <Row label="Entrance" hint="How the card appears when someone lands.">
            <Segmented
              value={d.motion.entrance}
              onChange={(entrance) => set("motion", { entrance })}
              options={[{ value: "none", label: "None" }, { value: "fade", label: "Fade" }, { value: "rise", label: "Rise" }, { value: "stagger", label: "Stagger" }, { value: "scale", label: "Scale" }, { value: "blur", label: "Blur" }]}
            />
          </Row>
          <Row label="Gentle float" hint="The card bobs slowly, like it's on water."><Toggle checked={d.motion.float} onChange={(float) => set("motion", { float })} /></Row>
        </div>
      </Section>

      <Section title="Extras">
        <div className="divide-y divide-dove/80">
          <Row label="Show view count"><Toggle checked={d.extras.showViews} onChange={(showViews) => set("extras", { showViews })} /></Row>
          <Row label="Share button & QR code"><Toggle checked={d.extras.showShare} onChange={(showShare) => set("extras", { showShare })} /></Row>
          <Row label="Verified tick" hint="A small badge next to your name."><Toggle checked={d.extras.verified} onChange={(verified) => set("extras", { verified })} /></Row>
          <Row label="“Made with Linker Profile”"><Toggle checked={d.extras.showBadge} onChange={(showBadge) => set("extras", { showBadge })} /></Row>
        </div>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ThemeCard({ themeId, selected, onClick }: { themeId: string; selected: boolean; onClick: () => void }) {
  const theme = THEMES.find((t) => t.id === themeId)!;
  const td = applyTheme(DEFAULT_DESIGN, themeId);
  return (
    <OptionCard selected={selected} onClick={onClick} label={theme.name} description={theme.description}>
      <div className="relative h-32 overflow-hidden" style={{ ...backgroundStyle(td), ...designVars(td) }}>
        {td.background.type === "aurora" && (
          <div className="absolute inset-0" style={{ background: `radial-gradient(at 20% 20%, ${td.background.from}, transparent 60%), radial-gradient(at 80% 30%, ${td.background.via}, transparent 55%), radial-gradient(at 50% 90%, ${td.background.to}, transparent 60%)`, opacity: 0.8 }} />
        )}
        <div className="lp-card absolute inset-x-5 top-4 bottom-[-12px] flex flex-col gap-2 p-3" style={{ borderRadius: Math.min(td.card.radius, 18) }}>
          <span className="lp-heading text-[22px] leading-none" style={{ fontStyle: td.text.headingItalic ? "italic" : undefined, color: td.text.color }}>
            Aa
          </span>
          <span className={cn("lp-btn pointer-events-none !min-h-[18px] !p-0", `lp-btn-${td.buttons.style}`)} style={{ height: 16 }} />
          <span className={cn("lp-btn pointer-events-none !min-h-[18px] !p-0 opacity-80", `lp-btn-${td.buttons.style}`)} style={{ height: 16 }} />
        </div>
      </div>
    </OptionCard>
  );
}

function LayoutThumb({ id }: { id: LayoutId }) {
  const bar = "h-1.5 rounded-full bg-ink/80";
  const btn = "h-2.5 rounded-full bg-ink/15";
  const frame = "relative flex h-28 items-center justify-center bg-cream p-3";
  switch (id) {
    case "classic":
      return (
        <div className={frame}>
          <div className="h-full w-20 overflow-hidden rounded-lg bg-white shadow-hair">
            <div className="h-6 bg-sand" />
            <div className="-mt-3 ml-2 h-6 w-6 rounded-full border-2 border-white bg-ink/20" />
            <div className="space-y-1 p-2">
              <div className={cn(bar, "w-10")} />
              <div className={btn} />
              <div className={btn} />
            </div>
          </div>
        </div>
      );
    case "stack":
      return (
        <div className={frame}>
          <div className="flex h-full w-20 flex-col items-center gap-1 rounded-lg bg-white p-2 shadow-hair">
            <div className="h-5 w-5 rounded-full bg-ink/20" />
            <div className={cn(bar, "w-10")} />
            <div className={cn(btn, "w-full")} />
            <div className={cn(btn, "w-full")} />
            <div className={cn(btn, "w-full")} />
          </div>
        </div>
      );
    case "split":
      return (
        <div className={cn(frame, "gap-1.5")}>
          <div className="h-full w-12 space-y-1 rounded-lg bg-white p-2 shadow-hair">
            <div className="h-4 w-4 rounded-full bg-ink/20" />
            <div className={cn(bar, "w-8")} />
          </div>
          <div className="h-full w-16 space-y-1 rounded-lg bg-white p-2 shadow-hair">
            <div className={btn} />
            <div className={btn} />
            <div className={btn} />
          </div>
        </div>
      );
    case "bento":
      return (
        <div className={frame}>
          <div className="grid h-full w-24 grid-cols-3 grid-rows-3 gap-1">
            <div className="col-span-2 row-span-2 rounded-md bg-white shadow-hair" />
            <div className="rounded-md bg-white shadow-hair" />
            <div className="rounded-md bg-sand" />
            <div className="col-span-2 rounded-md bg-white shadow-hair" />
            <div className="rounded-md bg-white shadow-hair" />
          </div>
        </div>
      );
    case "editorial":
      return (
        <div className={cn(frame, "flex-col items-start justify-center gap-1.5 bg-cream px-6")}>
          <span className="text-[20px] font-medium tracking-[-0.03em] leading-none text-ink">Ada M.</span>
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex w-full items-center gap-2 border-t border-ink/10 pt-1">
              <span className="font-mono text-[8px] text-fog">0{n}</span>
              <div className={cn(bar, "h-1 w-12 bg-ink/50")} />
            </div>
          ))}
        </div>
      );
    case "minimal":
      return (
        <div className={cn(frame, "flex-col gap-1.5 bg-white")}>
          <div className={cn(bar, "w-12")} />
          <span className="text-[9px] text-fog">Portfolio →</span>
          <span className="text-[9px] text-fog">Writing →</span>
          <span className="text-[9px] text-fog">Contact →</span>
        </div>
      );
    case "terminal":
      return (
        <div className={cn(frame, "bg-[#050805]")}>
          <div className="h-full w-24 rounded-md border border-[#1f3d1f] bg-[#0b120b] p-1.5 font-mono text-[7px] leading-tight text-[#39ff14]">
            <div className="mb-1 flex gap-0.5">
              <span className="h-1 w-1 rounded-full bg-[#ff5f57]" />
              <span className="h-1 w-1 rounded-full bg-[#febc2e]" />
              <span className="h-1 w-1 rounded-full bg-[#28c840]" />
            </div>
            $ whoami
            <br />
            &gt; [01] site
            <br />
            &gt; [02] blog
            <br />$ ▋
          </div>
        </div>
      );
    case "badge":
      return (
        <div className={cn(frame, "flex-col gap-0")}>
          <div className="h-5 w-2.5 bg-ink/70" />
          <div className="w-16 overflow-hidden rounded-md bg-white shadow-hair">
            <div className="h-2 bg-ink/70" />
            <div className="flex flex-col items-center gap-1 p-1.5">
              <div className="h-5 w-5 rounded bg-ink/20" />
              <div className={cn(bar, "h-1 w-8")} />
              <div className="flex h-2 gap-[1px]">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span key={i} className={cn("w-[1.5px]", i % 3 ? "bg-ink/70" : "bg-transparent")} />
                ))}
              </div>
            </div>
          </div>
        </div>
      );
  }
}

function FontGrid({ value, onChange, small }: { value: string; onChange: (id: string) => void; small?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-7">
      {FONTS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          title={f.label}
          className={cn("flex flex-col items-start gap-1 rounded-small bg-white px-3 py-2.5 text-left transition", value === f.id ? "ring-2 ring-ink" : "shadow-hair hover:shadow-lift")}
        >
          <span className={cn("leading-none text-ink", small ? "text-lg" : "text-2xl")} style={{ fontFamily: f.stack }}>
            Aa
          </span>
          <span className="w-full truncate text-[11px] text-fog">{f.label}</span>
        </button>
      ))}
      <span className="sr-only">Selected: {getFont(value).label}</span>
    </div>
  );
}

function ImageInput({ kind, value, onChange }: { kind: "cover" | "background"; value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const { uploadImage } = await import("~/lib/profile-service.client");
      const { url } = await uploadImage(file, kind);
      onChange(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex w-full flex-col gap-2 sm:w-72">
      <div className="flex gap-2">
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        <button type="button" onClick={() => ref.current?.click()} className="btn-outline !h-9 shrink-0 !bg-white text-sm shadow-hair" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Upload
        </button>
        <input
          value={value.startsWith("data:") ? "(uploaded image)" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="or paste a URL"
          className="h-9 min-w-0 flex-1 rounded-full bg-white px-3 text-sm shadow-hair outline-none"
        />
      </div>
      {value && <div className="h-16 rounded-small bg-cover bg-center shadow-hair" style={{ backgroundImage: `url("${value}")` }} />}
    </div>
  );
}

function BackgroundSection({
  d,
  set,
}: {
  d: DesignConfig;
  set: <K extends Exclude<keyof DesignConfig, "themeId" | "layout">>(key: K, patch: Partial<DesignConfig[K]>) => void;
}) {
  const b = d.background;
  const types: { value: BackgroundType; label: string }[] = [
    { value: "solid", label: "Solid" },
    { value: "gradient", label: "Gradient" },
    { value: "mesh", label: "Mesh" },
    { value: "aurora", label: "Aurora" },
    { value: "pattern", label: "Pattern" },
    { value: "image", label: "Image" },
  ];
  const patterns: PatternId[] = ["dots", "grid", "diagonal", "checker", "plus", "waves", "noise"];
  const usesGradient = b.type === "gradient" || b.type === "mesh" || b.type === "aurora";
  return (
    <Section title="Background" description="Behind the card. Aurora animates; mesh and gradient stay still.">
      <Segmented value={b.type} onChange={(type) => set("background", { type })} options={types} />
      <div className="mt-5 divide-y divide-dove/80">
        {b.type !== "gradient" && (
          <Row label={b.type === "solid" ? "Colour" : "Base colour"}>
            <ColorField value={b.color} onChange={(color) => set("background", { color })} />
          </Row>
        )}
        {usesGradient && (
          <>
            <div className="py-3">
              <p className="mb-2 text-sm font-medium">Presets</p>
              <div className="flex flex-wrap gap-2">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    title={g.name}
                    onClick={() => set("background", { from: g.from, via: g.via, to: g.to })}
                    className="h-9 w-9 rounded-full shadow-hair transition hover:scale-110"
                    style={{ background: `linear-gradient(135deg, ${g.from}, ${g.via}, ${g.to})` }}
                  />
                ))}
              </div>
            </div>
            <Row label="From"><ColorField value={b.from} onChange={(from) => set("background", { from })} swatches={false} /></Row>
            <Row label="Via"><ColorField value={b.via} onChange={(via) => set("background", { via })} swatches={false} /></Row>
            <Row label="To"><ColorField value={b.to} onChange={(to) => set("background", { to })} swatches={false} /></Row>
          </>
        )}
        {b.type === "gradient" && (
          <Row label="Angle"><Slider value={b.angle} min={0} max={360} unit="°" onChange={(angle) => set("background", { angle })} /></Row>
        )}
        {b.type === "pattern" && (
          <>
            <div className="py-3">
              <p className="mb-2 text-sm font-medium">Pattern</p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {patterns.map((p) => {
                  const img = patternImage(p, "#0a0a0a33");
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => set("background", { pattern: p })}
                      className={cn("flex flex-col items-center gap-1 rounded-small bg-white p-2", b.pattern === p ? "ring-2 ring-ink" : "shadow-hair")}
                    >
                      <span className="h-10 w-full rounded-md bg-cream" style={{ backgroundImage: img.image, backgroundSize: img.size }} />
                      <span className="text-[11px] capitalize">{p}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <Row label="Pattern colour"><ColorField value={b.patternColor} onChange={(patternColor) => set("background", { patternColor })} /></Row>
          </>
        )}
        {b.type === "image" && (
          <>
            <Row label="Image"><ImageInput kind="background" value={b.imageUrl} onChange={(imageUrl) => set("background", { imageUrl })} /></Row>
            <Row label="Blur"><Slider value={b.blur} min={0} max={40} unit="px" onChange={(blur) => set("background", { blur })} /></Row>
          </>
        )}
        <Row label="Dim" hint="Darken the background for contrast."><Slider value={b.dim} min={0} max={80} unit="%" onChange={(dim) => set("background", { dim })} /></Row>
      </div>
    </Section>
  );
}
