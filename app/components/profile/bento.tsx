import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Briefcase, Check, Copy, Eye, MapPin, Play, Quote } from "lucide-react";
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  isHeaderContent,
  luminance,
  parseHex,
  readableOn,
  resolveBentoTiles,
  tileSpans,
  type BentoContent,
  type ResolvedTile,
} from "~/lib/bento";
import { getProvider, socialHandle, socialHref } from "~/lib/constants";
import { toHref } from "~/lib/profile";
import type { BentoSize, BentoTile, Block, SocialLink } from "~/lib/types";
import { cn, formattedNumber } from "~/lib/utils";
import { Avatar, DisplayName, entranceVariants, Favicon, hostOf, spotifyEmbed, youtubeEmbed, type RenderCtx } from "./parts";

/* ================================================================== */
/*  Bento — a free-form tile grid. Public renderer + editable pieces.  */
/* ================================================================== */

/** Footprint family used to pick a tile's internal arrangement. */
type Shape = "s" | "w" | "t" | "l";

function shapeOf(size: BentoSize): Shape {
  switch (size) {
    case "1x1":
      return "s";
    case "2x1":
    case "4x1":
      return "w";
    case "1x2":
      return "t";
    default:
      return "l";
  }
}

/** CSS variables that size a grid cell (see `.lpb-cell`). */
export function cellStyle(item: ResolvedTile, columns: 3 | 4): CSSProperties {
  const s = tileSpans(item.tile, item.content, columns);
  return { "--cs-n": s.narrow, "--cs-w": s.wide, "--rs": s.rows } as CSSProperties;
}

/* ------------------------------------------------------------------ */
/*  Frame — grid container + scoped styles                             */
/* ------------------------------------------------------------------ */

export type BentoMode = "auto" | "narrow" | "wide";

/** CSS variables for tile radius/gap/glass — also needed by drag overlays. */
export function bentoVars(ctx: RenderCtx): CSSProperties {
  const b = ctx.profile.bento;
  return {
    "--lpb-cols-w": b.columns,
    "--lpb-gap": `${b.gap}px`,
    "--lpb-r": `${b.radius}px`,
    "--lpb-glass": `${Math.min(ctx.design.card.opacity, 62)}%`,
    "--lp-live": "#10b981",
    "--lpb-on-text": onTextColor(ctx.design.card.color, ctx.design.text.color),
  } as CSSProperties;
}

/**
 * A surface colour that contrasts with the theme's text colour — the card
 * colour when it already does (most themes), else black/white. Used for
 * pills, chips and map pins so they stay legible on translucent themes.
 */
function onTextColor(card: string, text: string): string {
  const lt = luminance(text);
  const lc = luminance(card);
  if (lt === null || lc === null) return card;
  const textDark = lt < 0.35;
  const cardLight = lc > 0.35;
  return textDark === cardLight ? card : readableOn(text);
}

/** 0 for greys, up to 1 for fully saturated colours. */
function chroma(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  return (Math.max(...rgb) - Math.min(...rgb)) / 255;
}

/** The tile stylesheet (global, `.lpb-*` scoped). */
export function BentoStyles() {
  return <style dangerouslySetInnerHTML={{ __html: BENTO_CSS }} />;
}

/**
 * Outer wrapper for the tile grid. Owns the size container that makes the
 * cells square, and injects the tile stylesheet. Render an element with the
 * `lpb-grid` class (plus `lpb-cell` children) inside it.
 */
export function BentoFrame({
  ctx,
  mode = "auto",
  className,
  children,
}: {
  ctx: RenderCtx;
  /** "auto" follows the container width; the editor can force a device. */
  mode?: BentoMode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("lpb", className)} data-mode={mode} data-glow={chroma(ctx.design.text.accent) > 0.25 || undefined} style={bentoVars(ctx)}>
      <BentoStyles />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Public grid                                                        */
/* ------------------------------------------------------------------ */

export function BentoGrid({ ctx }: { ctx: RenderCtx }) {
  const items = useMemo(() => resolveBentoTiles(ctx.profile), [ctx.profile]);
  const reduce = useReducedMotion();
  const { container, item } = entranceVariants(ctx.design);
  const cols = ctx.profile.bento.columns;
  return (
    <BentoFrame ctx={ctx}>
      <motion.div
        className="lpb-grid"
        variants={reduce ? undefined : container}
        initial={reduce ? false : "hidden"}
        animate="show"
      >
        {items.map((it) => (
          <motion.div key={it.tile.id} variants={reduce ? undefined : item} className="lpb-cell" style={cellStyle(it, cols)}>
            <BentoTileView ctx={ctx} item={it} />
          </motion.div>
        ))}
      </motion.div>
    </BentoFrame>
  );
}

/* ------------------------------------------------------------------ */
/*  Tile                                                               */
/* ------------------------------------------------------------------ */

interface SurfaceProps {
  className: string;
  style: CSSProperties;
  "data-style": string;
  "data-shape": Shape;
  "data-photo"?: true;
  "data-tint"?: true;
  "data-edit"?: true;
}

interface TileProps {
  ctx: RenderCtx;
  tile: BentoTile;
  shape: Shape;
  edit: boolean;
  /** Usable background photo (already checked for load failures). */
  photo: string;
  onPhotoError: () => void;
  surface: SurfaceProps;
}

/**
 * One tile, filling its grid cell. In `edit` mode nothing navigates or plays
 * and embeds ignore the pointer, so the editor can select and drag.
 */
export function BentoTileView({ ctx, item, edit = false }: { ctx: RenderCtx; item: ResolvedTile; edit?: boolean }) {
  const { tile, content } = item;
  const [failed, setFailed] = useState<string | null>(null);
  const shape = shapeOf(tile.size);

  if (isHeaderContent(content) && content.kind === "block") {
    return <HeaderTile ctx={ctx} block={content.block} />;
  }

  const photo = tile.image && failed !== tile.image ? tile.image : "";
  // Links, embeds and image blocks lay out their own media; only other tiles
  // turn into full-bleed photo tiles.
  const ownMedia = content.kind === "block" && content.block.type !== "text";
  const surface = surfaceFor(ctx, tile, content, shape, !!photo && !ownMedia, edit);
  const props: TileProps = { ctx, tile, shape, edit, photo, onPhotoError: () => setFailed(tile.image), surface };

  switch (content.kind) {
    case "profile":
      return <ProfileTile {...props} />;
    case "status":
      return <StatusTile {...props} />;
    case "location":
      return <LocationTile {...props} />;
    case "work":
      return <WorkTile {...props} />;
    case "views":
      return <ViewsTile {...props} />;
    case "social":
      return <SocialTile {...props} social={content.social} />;
    case "block":
      return <BlockTile {...props} block={content.block} />;
  }
}

function surfaceFor(ctx: RenderCtx, tile: BentoTile, content: BentoContent, shape: Shape, photo: boolean, edit: boolean): SurfaceProps {
  const style: Record<string, string> = {};
  let tint: string | null = tile.color && /^#[0-9a-f]{6}$/i.test(tile.color) ? tile.color : null;
  let fg: string | null = tint ? readableOn(tint) : null;
  let bgImage: string | null = null;

  if (!tint && content.kind === "social" && ctx.profile.bento.brandColors) {
    const p = getProvider(content.social.provider);
    if (p.brand) {
      tint = p.brand;
      fg = p.brandText ?? "#ffffff";
      if (p.value === "instagram")
        bgImage = "radial-gradient(120% 120% at 20% 110%, #ffd776 0%, #f77737 22%, #e1306c 48%, #c13584 70%, #833ab4 100%)";
    }
  }
  if (tint && fg) {
    style.background = tint;
    if (bgImage) style.backgroundImage = bgImage;
    style["--t-bg"] = tint;
    style["--t-fg"] = fg;
    style["--t-muted"] = `color-mix(in srgb, ${fg} 74%, transparent)`;
    style["--t-accent"] = fg;
    style["--lp-text"] = fg;
    style["--lp-muted"] = `color-mix(in srgb, ${fg} 74%, transparent)`;
    style["--lp-accent"] = fg;
  }
  if (photo) {
    style["--t-fg"] = "#ffffff";
    style["--t-muted"] = "rgba(255,255,255,0.78)";
    style["--t-accent"] = "#ffffff";
    style["--t-bg"] = "#0a0a0a";
    style["--lp-text"] = "#ffffff";
    style["--lp-muted"] = "rgba(255,255,255,0.78)";
  }
  return {
    className: "lpb-tile",
    style: style as CSSProperties,
    "data-style": ctx.profile.bento.tileStyle,
    "data-shape": shape,
    ...(photo ? { "data-photo": true as const } : {}),
    ...(tint ? { "data-tint": true as const } : {}),
    ...(edit ? { "data-edit": true as const } : {}),
  };
}

/** The tile element: an anchor when it links somewhere (and not editing). */
function Surface({
  surface,
  edit,
  href,
  onClick,
  label,
  hover,
  children,
  extraClass,
}: {
  surface: SurfaceProps;
  edit: boolean;
  href?: string;
  onClick?: () => void;
  label?: string;
  hover?: boolean;
  children: ReactNode;
  extraClass?: string;
}) {
  const cls = cn(surface.className, extraClass);
  const hoverProp = hover ? { "data-hover": true } : {};
  if (href && !edit) {
    return (
      <a {...surface} {...hoverProp} className={cls} href={href} target="_blank" rel="noopener noreferrer me" aria-label={label} onClick={onClick}>
        {children}
      </a>
    );
  }
  if (onClick && !edit) {
    return (
      <button type="button" {...surface} {...hoverProp} className={cls} aria-label={label} onClick={onClick}>
        {children}
      </button>
    );
  }
  return (
    <div {...surface} {...(edit ? {} : hoverProp)} className={cls}>
      {children}
    </div>
  );
}

function Photo({ src, onError, className }: { src: string; onError: () => void; className?: string }) {
  return (
    <>
      <img src={src} alt="" loading="lazy" decoding="async" draggable={false} referrerPolicy="no-referrer" onError={onError} className={cn("lpb-photo lpb-zoom", className)} />
      <span className="lpb-scrim" aria-hidden />
    </>
  );
}

function Go({ className }: { className?: string }) {
  return (
    <span className={cn("lpb-go", className)} aria-hidden>
      <ArrowUpRight />
    </span>
  );
}

function Caption({ text, className }: { text: string; className?: string }) {
  if (!text.trim()) return null;
  return <p className={cn("lpb-caption", className)}>{text}</p>;
}

/* ------------------------------------------------------------------ */
/*  Built-in tiles                                                     */
/* ------------------------------------------------------------------ */

function ProfileTile({ ctx, tile, shape, edit, photo, onPhotoError, surface }: TileProps) {
  const { profile } = ctx;
  const handle = (
    <p className="lpb-handle">
      @{profile.username}
      {profile.pronouns && <span className="opacity-70"> · {profile.pronouns}</span>}
    </p>
  );

  if (photo) {
    return (
      <Surface surface={surface} edit={edit}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body lpb-end">
          <div className={cn("flex gap-3", shape === "w" ? "items-center" : "flex-col items-start")}>
            <Avatar ctx={ctx} className="lpb-avatar" style={{ ["--lp-avatar" as string]: shape === "s" ? "clamp(34px, 26cqmin, 56px)" : "clamp(44px, 22cqmin, 84px)", ["--lp-ring" as string]: "rgba(255,255,255,0.9)" }} />
            <div className="min-w-0">
              <Caption text={tile.caption} className="lpb-caption-eyebrow" />
              <DisplayName ctx={ctx} as="h2" className="lpb-name" style={{ fontSize: shape === "s" ? "clamp(15px, 11cqmin, 22px)" : "clamp(20px, 10cqmin, 44px)" }} />
              {handle}
            </div>
          </div>
        </div>
      </Surface>
    );
  }

  if (shape === "w") {
    return (
      <Surface surface={surface} edit={edit}>
        <div className="lpb-body lpb-row">
          <Avatar ctx={ctx} className="lpb-avatar shrink-0" style={{ ["--lp-avatar" as string]: "clamp(56px, 58cqmin, 132px)" }} />
          <div className="min-w-0 flex-1">
            <DisplayName ctx={ctx} as="h2" className="lpb-name" style={{ fontSize: "clamp(18px, 15cqmin, 34px)" }} />
            {handle}
            {profile.bio && <p className="lpb-bio mt-1.5 line-clamp-2">{profile.bio}</p>}
          </div>
        </div>
      </Surface>
    );
  }

  const big = shape === "l";
  return (
    <Surface surface={surface} edit={edit}>
      <span className="lpb-glow" aria-hidden />
      <div className="lpb-body">
        <div className="flex items-start justify-between gap-2">
          <Avatar
            ctx={ctx}
            className="lpb-avatar"
            style={{ ["--lp-avatar" as string]: shape === "s" ? "clamp(40px, 34cqmin, 76px)" : shape === "t" ? "clamp(52px, 44cqmin, 96px)" : "clamp(64px, 26cqmin, 124px)" }}
          />
          {big && profile.available && (
            <span className="lp-chip lp-chip-live lpb-chip-sm">
              <span className="lp-live-dot" aria-hidden />
              Available
            </span>
          )}
        </div>
        <div className="min-w-0">
          <DisplayName
            ctx={ctx}
            as="h2"
            className="lpb-name"
            style={{ fontSize: shape === "s" ? "clamp(15px, 11cqmin, 22px)" : shape === "t" ? "clamp(20px, 14cqmin, 30px)" : "clamp(26px, 12.5cqmin, 54px)" }}
          />
          {handle}
          {shape !== "s" && profile.bio && <p className={cn("lpb-bio mt-2", big ? "line-clamp-3" : "line-clamp-5")}>{profile.bio}</p>}
        </div>
      </div>
    </Surface>
  );
}

function StatusTile({ ctx, tile, shape, edit, photo, onPhotoError, surface }: TileProps) {
  const { profile } = ctx;
  const text = profile.status.text || (profile.available ? "Available for work" : "");
  const emoji = profile.status.text ? profile.status.emoji : "";
  const live = profile.available ? (
    <span className="lp-chip lp-chip-live lpb-chip-sm">
      <span className="lp-live-dot" aria-hidden />
      {shape === "s" || shape === "t" ? "Available" : "Available for work"}
    </span>
  ) : null;
  const glyph = emoji ? (
    <span className="lpb-emoji" aria-hidden>
      {emoji}
    </span>
  ) : (
    <span className="lpb-orb" aria-hidden>
      <span />
    </span>
  );

  if (photo) {
    return (
      <Surface surface={surface} edit={edit}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body lpb-end">
          <Caption text={tile.caption} />
          <p className="lpb-status-text line-clamp-2">
            {emoji && <span className="mr-1.5">{emoji}</span>}
            {text}
          </p>
          {live && profile.status.text && <div className="mt-2">{live}</div>}
        </div>
      </Surface>
    );
  }

  if (shape === "w") {
    return (
      <Surface surface={surface} edit={edit}>
        <span className="lpb-glow" aria-hidden />
        <div className="lpb-body lpb-row">
          <span className="lpb-emoji-well">{glyph}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="lpb-eyebrow">Now</span>
              {profile.status.text && live}
            </div>
            <p className="lpb-status-text mt-1 line-clamp-3">{text}</p>
          </div>
        </div>
      </Surface>
    );
  }

  return (
    <Surface surface={surface} edit={edit}>
      <span className="lpb-glow" aria-hidden />
      <div className="lpb-body">
        <div className="flex items-start justify-between gap-2">
          {glyph}
          {shape !== "s" && profile.status.text && live}
        </div>
        <div className="min-w-0">
          <span className="lpb-eyebrow">{profile.status.text ? "Now" : "Status"}</span>
          <p className={cn("lpb-status-text mt-1", shape === "s" ? "line-clamp-3" : "line-clamp-5")}>{text}</p>
          {shape === "s" && profile.status.text && live && <div className="mt-2">{live}</div>}
        </div>
      </div>
    </Surface>
  );
}

function LocationTile({ ctx, tile, shape, edit, photo, onPhotoError, surface }: TileProps) {
  const place = ctx.profile.location;
  const chip = (
    <span className="lpb-place">
      <MapPin aria-hidden />
      <span className="truncate">{place}</span>
    </span>
  );
  if (photo) {
    return (
      <Surface surface={surface} edit={edit}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body lpb-end">
          <Caption text={tile.caption} className="mb-2" />
          <div>{chip}</div>
        </div>
      </Surface>
    );
  }
  return (
    <Surface surface={surface} edit={edit} extraClass="lpb-mapwrap">
      <MapArt seed={place} />
      <span className="lpb-map-fade" aria-hidden />
      <span className="lpb-pin" aria-hidden>
        <span />
      </span>
      <div className="lpb-body lpb-end">
        {shape !== "s" && <span className="lpb-eyebrow lpb-eyebrow-map mb-1.5">Based in</span>}
        <div className="min-w-0">{chip}</div>
      </div>
    </Surface>
  );
}

function WorkTile({ ctx, tile, shape, edit, photo, onPhotoError, surface }: TileProps) {
  const work = ctx.profile.work;
  if (photo) {
    return (
      <Surface surface={surface} edit={edit}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body lpb-end">
          <Caption text={tile.caption} className="mb-2" />
          <span className="lpb-place">
            <Briefcase aria-hidden />
            <span className="truncate">{work}</span>
          </span>
        </div>
      </Surface>
    );
  }
  return (
    <Surface surface={surface} edit={edit}>
      <Briefcase className="lpb-watermark" aria-hidden />
      <div className={cn("lpb-body", shape === "w" && "lpb-row")}>
        <span className="lpb-badge lpb-badge-accent">
          <Briefcase aria-hidden />
        </span>
        <div className="min-w-0">
          <span className="lpb-eyebrow">Working on</span>
          <p className={cn("lpb-fact mt-1", shape === "s" ? "line-clamp-3" : "line-clamp-4")}>{work}</p>
        </div>
      </div>
    </Surface>
  );
}

function ViewsTile({ ctx, tile, shape, edit, photo, onPhotoError, surface }: TileProps) {
  const n = ctx.views;
  const num = n < 10000 ? n.toLocaleString("en-US") : formattedNumber(n);
  const label = n === 1 ? "profile view" : "profile views";
  if (photo) {
    return (
      <Surface surface={surface} edit={edit}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body lpb-end">
          <Caption text={tile.caption} className="mb-1" />
          <p className="lpb-number">{num}</p>
          <p className="lpb-sub">{label}</p>
        </div>
      </Surface>
    );
  }
  return (
    <Surface surface={surface} edit={edit}>
      <Sparkline seed={n} className={shape === "w" ? "lpb-spark lpb-spark-w" : "lpb-spark"} />
      <div className="lpb-body lpb-start">
        <div className="flex items-center gap-2">
          <span className="lpb-badge lpb-badge-sm">
            <Eye aria-hidden />
          </span>
          <span className="lpb-eyebrow">Views</span>
        </div>
        <div className="mt-auto pb-[18%]">
          <p className="lpb-number">{num}</p>
          <p className="lpb-sub">{label}</p>
        </div>
      </div>
    </Surface>
  );
}

/* ------------------------------------------------------------------ */
/*  Socials                                                            */
/* ------------------------------------------------------------------ */

const CTA: Partial<Record<string, string>> = {
  youtube: "Subscribe",
  twitch: "Watch",
  kick: "Watch",
  spotify: "Listen",
  applemusic: "Listen",
  soundcloud: "Listen",
  bandcamp: "Listen",
  email: "Email",
  phone: "Call",
  whatsapp: "Message",
  telegram: "Message",
  signal: "Message",
  calendly: "Book",
  website: "Visit",
  custom: "Open",
  patreon: "Support",
  kofi: "Support",
  buymeacoffee: "Support",
  gumroad: "Shop",
  etsy: "Shop",
  paypal: "Pay",
  cashapp: "Pay",
  venmo: "Pay",
};

function SocialTile({ ctx, tile, shape, edit, photo, onPhotoError, surface, social }: TileProps & { social: SocialLink }) {
  const p = getProvider(social.provider);
  const [copied, setCopied] = useState(false);
  const raw = socialHandle(social.provider, social.value);
  const handle = p.category === "contact" || !p.url ? raw : `@${raw}`;
  const cta = p.isCopiable ? (copied ? "Copied" : "Copy") : CTA[p.value] ?? "Follow";
  const Icon = p.Icon;

  const open = () => ctx.onBlockClick({ id: social.id, type: "link", title: p.label, url: social.value, subtitle: "", emoji: "", image: "", enabled: true, featured: false });
  const copy = () => {
    open();
    navigator.clipboard?.writeText(social.value.trim()).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      },
      () => {}
    );
  };
  const link = p.isCopiable ? { onClick: copy } : { href: socialHref(social.provider, social.value), onClick: open };
  const pill = (
    <span className="lpb-pill" aria-hidden>
      {p.isCopiable && (copied ? <Check /> : <Copy />)}
      {cta}
    </span>
  );

  if (photo) {
    return (
      <Surface surface={surface} edit={edit} hover label={`${p.label} ${handle}`} {...link}>
        <Photo src={photo} onError={onPhotoError} />
        <div className="lpb-body">
          <div className="flex items-start justify-between gap-2">
            <span className="lpb-badge lpb-badge-brand" style={{ background: p.brand ?? "rgba(255,255,255,0.18)", color: p.brandText ?? "#fff" }}>
              <Icon aria-hidden />
            </span>
            {shape !== "s" && pill}
          </div>
          <div className="min-w-0">
            <Caption text={tile.caption} className="mb-1" />
            <p className="lpb-sub truncate">{handle}</p>
          </div>
        </div>
      </Surface>
    );
  }

  return (
    <Surface surface={surface} edit={edit} hover label={`${p.label} ${handle}`} {...link}>
      <Icon className="lpb-watermark lpb-watermark-social" aria-hidden />
      <div className="lpb-body">
        <div className="flex items-start justify-between gap-2">
          <span className="lpb-social-icon">
            <Icon aria-hidden />
          </span>
          {pill}
        </div>
        <div className="min-w-0">
          <p className="lpb-title truncate">{p.label}</p>
          <p className="lpb-sub truncate">{handle}</p>
        </div>
      </div>
    </Surface>
  );
}

/* ------------------------------------------------------------------ */
/*  Blocks                                                             */
/* ------------------------------------------------------------------ */

function HeaderTile({ ctx, block }: { ctx: RenderCtx; block: Block }) {
  return (
    <div className="lpb-header">
      <h2 style={{ fontStyle: ctx.design.text.headingItalic ? "italic" : undefined }}>{block.title}</h2>
      <span aria-hidden />
    </div>
  );
}

function BlockTile(props: TileProps & { block: Block }) {
  const { block } = props;
  switch (block.type) {
    case "text":
      return <NoteTile {...props} />;
    case "image":
      return <ImageTile {...props} />;
    case "youtube":
      return youtubeEmbed(block.url) ? <YouTubeTile {...props} /> : <LinkTile {...props} />;
    case "spotify":
      return spotifyEmbed(block.url) ? <SpotifyTile {...props} /> : <LinkTile {...props} />;
    default:
      return <LinkTile {...props} />;
  }
}

function LinkTile({ ctx, tile, shape, edit, surface, block }: TileProps & { block: Block }) {
  // Links own their image layout: the tile image wins over the link preview.
  const candidates = [tile.image, block.image].filter((s) => s && s.trim());
  const [bad, setBad] = useState<string[]>([]);
  const img = candidates.find((s) => !bad.includes(s)) ?? "";
  const onErr = () => setBad((b) => [...b, img]);
  const title = block.title || hostOf(block.url);
  const host = hostOf(block.url);
  const click = () => ctx.onBlockClick(block);
  const photoSurface = img && shape === "s" ? withPhotoVars(surface) : surface;

  const badge = (
    <span className="lpb-badge">
      {block.emoji ? <span className="lpb-badge-emoji">{block.emoji}</span> : <Favicon url={block.url} className="lpb-favicon" />}
    </span>
  );

  // Small square with an image: full-bleed photo + scrim.
  if (img && shape === "s") {
    return (
      <Surface surface={photoSurface} edit={edit} hover href={toHref(block.url)} onClick={click} label={title}>
        <Photo src={img} onError={onErr} />
        <Go className="lpb-go-float" />
        <div className="lpb-body">
          <span className="lpb-badge lpb-badge-glass">{block.emoji ? <span className="lpb-badge-emoji">{block.emoji}</span> : <Favicon url={block.url} className="lpb-favicon" />}</span>
          <div className="min-w-0">
            <p className="lpb-title line-clamp-2">{title}</p>
            <p className="lpb-host truncate">{host}</p>
          </div>
        </div>
      </Surface>
    );
  }

  if (img) {
    return (
      <Surface surface={surface} edit={edit} hover href={toHref(block.url)} onClick={click} label={title} extraClass="lpb-media-tile">
        <div className="lpb-media">
          <img src={img} alt="" loading="lazy" decoding="async" draggable={false} referrerPolicy="no-referrer" onError={onErr} className="lpb-zoom" />
          {tile.caption && <span className="lpb-media-caption">{tile.caption}</span>}
        </div>
        <Go className="lpb-go-media" />
        <div className="lpb-media-text">
          {badge}
          <div className="min-w-0">
            <p className="lpb-title line-clamp-2">{title}</p>
            {block.subtitle && shape !== "t" && <p className="lpb-sub line-clamp-1">{block.subtitle}</p>}
            <p className="lpb-host truncate">{host}</p>
          </div>
        </div>
      </Surface>
    );
  }

  return (
    <Surface surface={surface} edit={edit} hover href={toHref(block.url)} onClick={click} label={title}>
      <Go className="lpb-go-float" />
      <div className="lpb-body">
        {badge}
        <div className="min-w-0">
          <p className={cn("lpb-title", shape === "l" ? "lpb-title-xl line-clamp-3" : shape === "s" ? "line-clamp-3" : "line-clamp-2")}>{title}</p>
          {block.subtitle && shape !== "s" && <p className="lpb-sub mt-0.5 line-clamp-2">{block.subtitle}</p>}
          <p className="lpb-host truncate">{host}</p>
        </div>
      </div>
    </Surface>
  );
}

/** Uploaded images may be data:/blob: URLs — never prefix those. */
function imageSrc(url: string): string {
  const u = url.trim();
  return /^(data:|blob:)/i.test(u) ? u : toHref(u);
}

function withPhotoVars(s: SurfaceProps): SurfaceProps {
  return {
    ...s,
    "data-photo": true,
    style: {
      ...s.style,
      ["--t-fg" as string]: "#ffffff",
      ["--t-muted" as string]: "rgba(255,255,255,0.78)",
      ["--t-bg" as string]: "#0a0a0a",
      ["--lp-text" as string]: "#ffffff",
    },
  };
}

function NoteTile({ tile, shape, edit, photo, onPhotoError, surface, block }: TileProps & { block: Block }) {
  return (
    <Surface surface={surface} edit={edit} extraClass={photo ? undefined : "lpb-note"}>
      {photo && <Photo src={photo} onError={onPhotoError} />}
      <div className={cn("lpb-body", photo ? "lpb-end" : "lpb-start")}>
        {!photo && <Quote className="lpb-quote" aria-hidden />}
        {photo && <Caption text={tile.caption} className="mb-1" />}
        <p className={cn("lpb-note-text", shape === "s" && "lpb-note-sm")}>{block.title}</p>
      </div>
    </Surface>
  );
}

function ImageTile({ tile, edit, photo, onPhotoError, surface, block }: TileProps & { block: Block }) {
  const [broken, setBroken] = useState(false);
  const src = photo || (!broken && block.url ? imageSrc(block.url) : "");
  const caption = tile.caption || block.title;
  const s = src ? withPhotoVars(surface) : surface;
  return (
    <Surface surface={s} edit={edit} extraClass="lpb-image-tile">
      {src ? (
        <img
          src={src}
          alt={block.title || ""}
          loading="lazy"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={photo ? onPhotoError : () => setBroken(true)}
          className="lpb-photo lpb-zoom"
        />
      ) : (
        <div className="lpb-body lpb-center">
          <span className="lpb-eyebrow">Image</span>
        </div>
      )}
      {caption && src && (
        <>
          <span className="lpb-scrim lpb-scrim-soft" aria-hidden />
          <span className="lpb-photo-caption">{caption}</span>
        </>
      )}
    </Surface>
  );
}

function YouTubeTile({ ctx, tile, edit, photo, onPhotoError, surface, block }: TileProps & { block: Block }) {
  const embed = youtubeEmbed(block.url) ?? "";
  const id = embed.split("/embed/")[1] ?? "";
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState<"max" | "hq">("max");
  const title = tile.caption || block.title;

  if (playing && !edit) {
    return (
      <div {...surface} className={cn(surface.className, "lpb-video")}>
        <iframe
          src={`${embed}?autoplay=1&rel=0&modestbranding=1`}
          title={block.title || "YouTube video"}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  const src = photo || `https://i.ytimg.com/vi/${id}/${thumb === "max" ? "maxresdefault" : "hqdefault"}.jpg`;
  return (
    <Surface
      surface={withPhotoVars(surface)}
      edit={edit}
      hover
      label={`Play ${block.title || "video"}`}
      onClick={() => {
        ctx.onBlockClick(block);
        setPlaying(true);
      }}
      extraClass="lpb-video"
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className={cn("lpb-photo lpb-zoom", !photo && thumb === "hq" && "lpb-yt-hq")}
        onLoad={(e) => {
          // YouTube serves a 120px placeholder when there is no max-res thumbnail.
          if (!photo && thumb === "max" && e.currentTarget.naturalWidth < 200) setThumb("hq");
        }}
        onError={() => (photo ? onPhotoError() : setThumb("hq"))}
      />
      <span className="lpb-scrim" aria-hidden />
      <span className="lpb-play" aria-hidden>
        <Play />
      </span>
      {title && (
        <div className="lpb-body lpb-end">
          <p className="lpb-title line-clamp-2">{title}</p>
          <p className="lpb-host">YouTube</p>
        </div>
      )}
    </Surface>
  );
}

function SpotifyTile({ edit, surface, block }: TileProps & { block: Block }) {
  const src = spotifyEmbed(block.url) ?? "";
  return (
    <div {...surface} className={cn(surface.className, "lpb-spotify")}>
      <iframe
        src={src}
        title={block.title || "Spotify"}
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        style={{ pointerEvents: edit ? "none" : undefined }}
      />
      {edit && <span className="absolute inset-0" aria-hidden />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Decorative art                                                     */
/* ------------------------------------------------------------------ */

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stylised street map, seeded by the place name — no external tiles. */
function MapArt({ seed }: { seed: string }) {
  const m = useMemo(() => {
    const r = rng(hashStr(seed.toLowerCase() || "map"));
    const angle = -28 + r() * 56;
    const step = 30 + r() * 12;
    const minor: string[] = [];
    for (let x = -300; x <= 300; x += step) minor.push(`M${x.toFixed(1)} -300V300`);
    let y = -300;
    while (y <= 300) {
      minor.push(`M-300 ${y.toFixed(1)}H300`);
      y += step * (0.8 + r() * 0.7);
    }
    const parks = Array.from({ length: 3 }, () => ({
      x: Math.round(r() * 8 - 4) * step + 3,
      y: Math.round(r() * 8 - 4) * step + 3,
      w: step * (1 + Math.floor(r() * 2)) - 6,
      h: step * (1 + Math.floor(r() * 2)) - 6,
    }));
    const side = r() < 0.5 ? -1 : 1;
    const ry = side * (70 + r() * 60);
    const amp = 30 + r() * 50;
    const river = `M-320 ${ry} C -170 ${ry - amp}, -70 ${ry + amp}, 40 ${ry} S 210 ${ry - amp}, 320 ${ry + amp * 0.5}`;
    const a1 = -80 + r() * 160;
    const a2 = -80 + r() * 160;
    const major = [
      `M-320 ${(-50 + r() * 100).toFixed(1)} Q 0 ${a1.toFixed(1)} 320 ${(-50 + r() * 100).toFixed(1)}`,
      `M${(-50 + r() * 100).toFixed(1)} -320 Q ${a2.toFixed(1)} 0 ${(-50 + r() * 100).toFixed(1)} 320`,
    ];
    return { angle, minor: minor.join(""), parks, river, major };
  }, [seed]);
  return (
    <svg className="lpb-map" viewBox="-200 -200 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <g transform={`rotate(${m.angle.toFixed(1)})`}>
        {m.parks.map((p, i) => (
          <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={5} className="lpb-map-park" />
        ))}
        <path d={m.minor} className="lpb-map-street" />
        <path d={m.river} className="lpb-map-water" />
        {m.major.map((d, i) => (
          <path key={i} d={d} className="lpb-map-road" />
        ))}
      </g>
    </svg>
  );
}

function Sparkline({ seed, className }: { seed: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const d = useMemo(() => {
    const r = rng(seed + 7);
    const pts: number[] = [];
    let v = 0.35;
    for (let i = 0; i < 16; i++) {
      v = Math.min(0.95, Math.max(0.08, v + (r() - 0.42) * 0.22));
      pts.push(v);
    }
    pts[pts.length - 1] = Math.max(pts[pts.length - 1], 0.8);
    const xs = pts.map((_, i) => (i / (pts.length - 1)) * 100);
    const ys = pts.map((p) => 40 - p * 34);
    let line = `M0 ${ys[0].toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      const cx = (xs[i - 1] + xs[i]) / 2;
      line += ` C ${cx.toFixed(2)} ${ys[i - 1].toFixed(2)}, ${cx.toFixed(2)} ${ys[i].toFixed(2)}, ${xs[i].toFixed(2)} ${ys[i].toFixed(2)}`;
    }
    return { line, area: `${line} L100 40 L0 40 Z`, end: { x: 100, y: ys[ys.length - 1] } };
  }, [seed]);
  return (
    <svg className={className} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--t-accent)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--t-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={d.area} fill={`url(#g${id})`} />
      <path d={d.line} fill="none" stroke="var(--t-accent)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */

const BENTO_CSS = `
.lpb{container:lpb/inline-size;text-align:left;--gap:var(--lpb-gap,12px)}
.lpb-grid{--cols:2;--cell:calc((100cqi - (var(--cols) - 1) * var(--gap)) / var(--cols));display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-auto-rows:calc((var(--cell) - 3 * var(--gap)) / 4);grid-auto-flow:row dense;gap:var(--gap)}
.lpb-cell{position:relative;min-width:0;grid-column:span var(--cs-n);grid-row:span var(--rs)}
.lpb[data-mode="wide"] .lpb-grid{--cols:var(--lpb-cols-w)}
.lpb[data-mode="wide"] .lpb-cell{grid-column:span var(--cs-w)}
@container lpb (min-width: 640px){
  .lpb[data-mode="auto"] .lpb-grid{--cols:var(--lpb-cols-w)}
  .lpb[data-mode="auto"] .lpb-cell{grid-column:span var(--cs-w)}
}

.lpb-tile{
  position:absolute;inset:0;display:block;overflow:hidden;isolation:isolate;
  container-type:size;border-radius:var(--lpb-r);text-align:left;
  --t-fg:var(--lp-text);--t-muted:var(--lp-muted);--t-accent:var(--lp-accent);--t-bg:var(--lpb-on-text,var(--lp-card-solid));
  --t-hair:color-mix(in srgb,var(--t-fg) 11%,transparent);
  --t-wash:color-mix(in srgb,var(--t-fg) 6%,transparent);
  --pad:clamp(12px,9cqmin,24px);
  --ir:max(6px,calc(var(--lpb-r) - var(--pad) * .6));
  color:var(--t-fg);font:inherit;-webkit-tap-highlight-color:transparent;
  transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .3s ease,background-color .3s ease;
}
.lpb-tile[data-style="solid"]{background:var(--lp-card);border:var(--lp-border);box-shadow:var(--lp-shadow),inset 0 0 0 1px color-mix(in srgb,var(--lp-text) 6%,transparent);-webkit-backdrop-filter:blur(var(--lp-card-blur));backdrop-filter:blur(var(--lp-card-blur))}
.lpb-tile[data-style="glass"]{background:color-mix(in srgb,var(--lp-card-solid) var(--lpb-glass),transparent);-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--lp-text) 10%,transparent),inset 0 1px 0 rgba(255,255,255,.28),0 12px 32px -18px rgba(0,0,0,.35)}
.lpb-tile[data-style="outline"]{background:transparent;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--lp-text) 20%,transparent)}
.lpb-tile[data-tint]{-webkit-backdrop-filter:none;backdrop-filter:none}
.lpb-tile[data-style="outline"][data-tint]{box-shadow:none}
.lpb-tile[data-photo]{background:#111}
.lpb-tile[data-hover]{cursor:pointer}
.lpb-tile[data-hover]:hover{transform:translateY(-3px)}
.lpb-tile[data-hover]:active{transform:translateY(-1px) scale(.985)}
.lpb-tile[data-style="outline"][data-hover]:not([data-tint]):not([data-photo]):hover{background:var(--t-wash)}
.lpb-tile:focus-visible{outline:2px solid var(--lp-accent);outline-offset:3px}
.lpb-tile[data-edit]{cursor:inherit}

.lpb-body{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:space-between;padding:var(--pad);min-width:0}
.lpb-end{justify-content:flex-end}
.lpb-start{justify-content:flex-start}
.lpb-center{align-items:center;justify-content:center;text-align:center}
.lpb-row{flex-direction:row;align-items:center;justify-content:flex-start;gap:clamp(12px,9cqmin,26px)}
.lpb-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}
.lpb-zoom{transition:transform 1s cubic-bezier(.2,.8,.2,1)}
.lpb-tile[data-hover]:hover .lpb-zoom{transform:scale(1.05)}
.lpb-scrim{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.26) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,0) 45%,rgba(0,0,0,.66) 100%)}
.lpb-scrim-soft{background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,.55) 100%)}
.lpb-tile[data-photo] .lpb-body{text-shadow:0 1px 14px rgba(0,0,0,.28)}

.lpb-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(80% 60% at 100% 0%,color-mix(in srgb,var(--t-accent) 9%,transparent),transparent 72%)}
.lpb-tile[data-tint] .lpb-glow,.lpb:not([data-glow]) .lpb-glow,.lpb-tile[data-style="outline"] .lpb-glow{display:none}

.lpb-eyebrow{display:inline-block;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--t-muted);line-height:1.2}
.lpb-title{font-size:clamp(13.5px,8.2cqmin,19px);font-weight:600;line-height:1.22;letter-spacing:-.012em;color:var(--t-fg);text-wrap:balance}
.lpb-title-xl{font-family:var(--lp-heading);font-weight:500;font-size:clamp(20px,9cqmin,32px);line-height:1.08;letter-spacing:-.02em}
.lpb-sub{font-size:clamp(12px,6.6cqmin,14px);line-height:1.35;color:var(--t-muted)}
.lpb-host{margin-top:3px;font-family:ui-monospace,'Geist Mono',SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:-.01em;color:var(--t-muted)}
.lpb-handle{margin-top:4px;font-family:ui-monospace,'Geist Mono',SFMono-Regular,Menlo,monospace;font-size:clamp(11px,6.4cqmin,13px);color:var(--t-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-name{color:var(--t-fg);line-height:1.02}
.lpb-bio{font-size:clamp(12.5px,6.8cqmin,15px);line-height:1.5;color:color-mix(in srgb,var(--t-fg) 72%,var(--t-muted))}
.lpb-caption{font-family:var(--lp-heading);font-size:clamp(15px,9cqmin,26px);line-height:1.1;letter-spacing:-.015em;color:#fff}
.lpb-caption-eyebrow{margin-bottom:6px;font-family:inherit;font-size:clamp(11px,5.4cqmin,13px);font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.85}
.lpb-chip-sm{min-height:24px!important;padding:2px 9px!important;font-size:11.5px!important;gap:6px!important;white-space:nowrap}
.lpb-tile[data-photo] .lp-chip-live,.lpb-tile[data-tint] .lp-chip-live{background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);color:var(--t-fg)}

.lpb-avatar{flex-shrink:0}
.lpb-tile[data-photo] .lpb-avatar{box-shadow:0 0 0 3px rgba(255,255,255,.9),0 8px 24px -8px rgba(0,0,0,.5)}

.lpb-badge{display:grid;place-items:center;flex-shrink:0;width:clamp(32px,23cqmin,50px);height:clamp(32px,23cqmin,50px);border-radius:clamp(9px,7cqmin,14px);background:var(--t-wash);box-shadow:inset 0 0 0 1px var(--t-hair);color:var(--t-fg);overflow:hidden}
.lpb-badge svg{width:46%;height:46%}
.lpb-badge-sm{width:26px;height:26px;border-radius:8px}
.lpb-badge-accent{background:color-mix(in srgb,var(--t-accent) 14%,transparent);color:var(--t-accent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t-accent) 22%,transparent)}
.lpb-badge-glass{background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.lpb-badge-brand{box-shadow:0 6px 18px -6px rgba(0,0,0,.45)}
.lpb-badge-emoji{font-size:clamp(16px,12cqmin,26px);line-height:1}
.lpb-favicon{width:56%!important;height:56%!important;border-radius:22%!important}

.lpb-go{position:absolute;z-index:3;display:grid;place-items:center;width:clamp(24px,15cqmin,32px);height:clamp(24px,15cqmin,32px);border-radius:9999px;background:var(--t-wash);box-shadow:inset 0 0 0 1px var(--t-hair);color:var(--t-fg);transition:transform .35s cubic-bezier(.2,.8,.2,1),background-color .25s ease,color .25s ease}
.lpb-go svg{width:52%;height:52%}
.lpb-go-float{top:var(--pad);right:var(--pad)}
.lpb-tile[data-photo] .lpb-go{background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff}
.lpb-tile[data-hover]:hover .lpb-go{transform:translate(2px,-2px);background:var(--t-fg);color:var(--t-bg)}
.lpb-tile[data-photo][data-hover]:hover .lpb-go{background:#fff;color:#0a0a0a}

.lpb-media{position:absolute;z-index:1;overflow:hidden;border-radius:var(--ir);background:var(--t-wash);box-shadow:inset 0 0 0 1px var(--t-hair);left:var(--pad);right:var(--pad);top:var(--pad);height:calc(58% - var(--pad))}
.lpb-media img{width:100%;height:100%;object-fit:cover;display:block}
.lpb-media-caption{position:absolute;left:8px;bottom:8px;max-width:calc(100% - 16px);padding:3px 9px;border-radius:9999px;font-size:11px;font-weight:600;color:#fff;background:rgba(0,0,0,.42);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-go-media{top:calc(var(--pad) + 8px);right:calc(var(--pad) + 8px);background:rgba(255,255,255,.85);color:#0a0a0a;box-shadow:0 4px 14px -4px rgba(0,0,0,.35)}
.lpb-media-text{position:absolute;z-index:2;left:var(--pad);right:var(--pad);bottom:var(--pad);top:calc(58% + var(--pad) * .6);display:flex;flex-direction:column;justify-content:flex-end;gap:clamp(6px,3cqmin,10px);min-width:0}
.lpb-media-text .lpb-badge{width:clamp(26px,9cqmin,36px);height:clamp(26px,9cqmin,36px);border-radius:9px}
.lpb-media-text .lpb-title{font-size:clamp(14px,5.4cqmin,20px)}
.lpb-media-text .lpb-sub{font-size:clamp(12px,3.6cqmin,14px)}
@container (min-aspect-ratio: 3/2){
  .lpb-media{top:var(--pad);bottom:var(--pad);left:auto;right:var(--pad);height:auto;width:calc(50% - var(--pad))}
  .lpb-go-media{top:calc(var(--pad) + 8px);right:calc(var(--pad) + 8px)}
  .lpb-media-text{top:var(--pad);right:calc(50% + var(--pad) * .4);justify-content:space-between}
  .lpb-media-text .lpb-badge{width:clamp(30px,20cqmin,44px);height:clamp(30px,20cqmin,44px);border-radius:12px}
  .lpb-media-text .lpb-title{font-size:clamp(14px,9cqmin,21px)}
  .lpb-media-text .lpb-sub{font-size:clamp(12px,6.6cqmin,14px)}
}
.lpb-tile[data-hover]:hover .lpb-media .lpb-zoom{transform:scale(1.05)}

.lpb-emoji{font-size:clamp(30px,26cqmin,64px);line-height:1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.12))}
.lpb-emoji-well{display:grid;place-items:center;flex-shrink:0;width:clamp(56px,62cqmin,120px);height:clamp(56px,62cqmin,120px);border-radius:calc(var(--ir) + 4px);background:var(--t-wash);box-shadow:inset 0 0 0 1px var(--t-hair)}
.lpb-emoji-well .lpb-emoji{font-size:clamp(28px,34cqmin,60px)}
.lpb-orb{position:relative;display:grid;place-items:center;width:clamp(30px,22cqmin,48px);height:clamp(30px,22cqmin,48px)}
.lpb-orb::before{content:"";position:absolute;inset:0;border-radius:9999px;background:color-mix(in srgb,#10b981 22%,transparent);animation:lpb-breathe 2.4s ease-in-out infinite}
.lpb-orb span{width:42%;height:42%;border-radius:9999px;background:#10b981;box-shadow:0 0 0 3px color-mix(in srgb,#10b981 30%,transparent),0 0 18px #10b981}
@keyframes lpb-breathe{0%,100%{transform:scale(.75);opacity:.9}50%{transform:scale(1.1);opacity:.4}}
.lpb-status-text{font-family:var(--lp-heading);font-size:clamp(15px,9.5cqmin,26px);line-height:1.15;letter-spacing:-.015em;color:var(--t-fg);text-wrap:balance}
.lpb-tile[data-shape="w"] .lpb-status-text{font-size:clamp(16px,13cqmin,28px)}
.lpb-tile[data-shape="l"] .lpb-status-text{font-size:clamp(22px,10cqmin,40px)}

.lpb-fact{font-family:var(--lp-heading);font-size:clamp(15px,9.5cqmin,26px);line-height:1.12;letter-spacing:-.015em;color:var(--t-fg);text-wrap:balance}
.lpb-watermark{position:absolute;right:-8%;bottom:-10%;width:62cqmin;height:62cqmin;color:var(--t-fg);opacity:.05;transform:rotate(-14deg);pointer-events:none}
.lpb-watermark-social{opacity:.1;right:-10%;bottom:-16%;width:72cqmin;height:72cqmin;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.lpb-tile[data-hover]:hover .lpb-watermark-social{transform:rotate(-6deg) scale(1.06)}
.lpb-tile:not([data-tint]) .lpb-watermark-social{opacity:.05}
.lpb-social-icon{display:grid;place-items:center;width:clamp(30px,22cqmin,52px);height:clamp(30px,22cqmin,52px);color:var(--t-fg)}
.lpb-social-icon svg{width:100%;height:100%}
.lpb-tile:not([data-tint]) .lpb-social-icon{width:clamp(34px,24cqmin,52px);height:clamp(34px,24cqmin,52px);border-radius:clamp(9px,7cqmin,14px);background:var(--t-wash);box-shadow:inset 0 0 0 1px var(--t-hair)}
.lpb-tile:not([data-tint]) .lpb-social-icon svg{width:50%;height:50%}
.lpb-pill{display:inline-flex;align-items:center;gap:4px;height:clamp(22px,13cqmin,28px);padding:0 clamp(8px,6cqmin,12px);border-radius:9999px;font-size:clamp(10.5px,6cqmin,12.5px);font-weight:600;letter-spacing:-.01em;white-space:nowrap;background:var(--t-fg);color:var(--t-bg);box-shadow:0 4px 12px -6px rgba(0,0,0,.4);transition:transform .25s ease}
.lpb-pill svg{width:12px;height:12px}
.lpb-tile[data-hover]:hover .lpb-pill{transform:scale(1.05)}
.lpb-tile[data-photo] .lpb-pill{background:#fff;color:#0a0a0a}

.lpb-map{position:absolute;inset:0;width:100%;height:100%}
.lpb-map-street{fill:none;stroke:color-mix(in srgb,var(--t-fg) 8%,transparent);stroke-width:2.2}
.lpb-map-park{fill:color-mix(in srgb,#34c759 16%,transparent)}
.lpb-map-water{fill:none;stroke:color-mix(in srgb,#4f9cf9 26%,transparent);stroke-width:28;stroke-linecap:round}
.lpb-map-road{fill:none;stroke:color-mix(in srgb,var(--t-fg) 13%,transparent);stroke-width:7;stroke-linecap:round}
.lpb-map-fade{position:absolute;inset:0;pointer-events:none;background:radial-gradient(75% 75% at 50% 45%,transparent 40%,color-mix(in srgb,var(--t-bg) 55%,transparent) 100%)}
.lpb-pin{position:absolute;left:50%;top:44%;z-index:1;width:18px;height:18px;margin:-9px 0 0 -9px}
.lpb-pin::before{content:"";position:absolute;inset:-14px;border-radius:9999px;background:color-mix(in srgb,var(--t-accent) 24%,transparent);animation:lpb-ping 2.2s cubic-bezier(0,0,.2,1) infinite}
.lpb-pin span{position:absolute;inset:0;border-radius:9999px;background:var(--t-accent);box-shadow:0 0 0 3.5px var(--t-bg),0 6px 16px -2px rgba(0,0,0,.35)}
@keyframes lpb-ping{0%{transform:scale(.4);opacity:1}80%,100%{transform:scale(1.5);opacity:0}}
.lpb-place{display:inline-flex;align-items:center;gap:6px;max-width:100%;height:clamp(28px,16cqmin,34px);padding:0 12px 0 9px;border-radius:9999px;font-size:clamp(12.5px,7cqmin,14.5px);font-weight:600;letter-spacing:-.01em;color:var(--t-fg);background:color-mix(in srgb,var(--t-bg) 78%,transparent);box-shadow:inset 0 0 0 1px var(--t-hair),0 6px 18px -8px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.lpb-place svg{width:14px;height:14px;flex-shrink:0;color:var(--t-accent)}
.lpb-tile[data-photo] .lpb-place{background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);color:#fff}
.lpb-tile[data-photo] .lpb-place svg{color:#fff}
.lpb-eyebrow-map{padding:0 2px}

.lpb-number{font-family:var(--lp-heading);font-size:clamp(30px,24cqmin,68px);line-height:.95;letter-spacing:-.04em;font-variant-numeric:tabular-nums;color:var(--t-fg)}
.lpb-tile[data-shape="w"] .lpb-number{font-size:clamp(30px,34cqmin,72px)}
.lpb-spark{position:absolute;left:0;right:0;bottom:0;width:100%;height:34%;pointer-events:none}
.lpb-spark-w{left:42%;width:58%;height:60%}

.lpb-note{background-image:linear-gradient(color-mix(in srgb,var(--t-accent) 6%,transparent),color-mix(in srgb,var(--t-accent) 6%,transparent))}
.lpb-quote{width:clamp(18px,12cqmin,28px);height:clamp(18px,12cqmin,28px);color:var(--t-accent);opacity:.8;flex-shrink:0;fill:currentColor;stroke-width:0}
.lpb-note-text{margin-top:clamp(6px,4cqmin,14px);font-family:var(--lp-heading);font-size:clamp(15px,7.4cqmin,24px);line-height:1.28;letter-spacing:-.012em;color:var(--t-fg);white-space:pre-line;overflow:hidden;flex:1;min-height:0;-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 22px),transparent)}
.lpb-note-sm{font-size:clamp(13px,8cqmin,17px)}
.lpb-tile[data-photo] .lpb-note-text{flex:0 0 auto;-webkit-mask-image:none;mask-image:none;max-height:60%}

.lpb-photo-caption{position:absolute;z-index:2;left:var(--pad);bottom:var(--pad);right:var(--pad);font-size:clamp(12.5px,6.6cqmin,15px);font-weight:600;line-height:1.3;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.35)}

.lpb-video{background:#000}
.lpb-yt-hq{transform:scale(1.34)}
.lpb-tile[data-hover]:hover .lpb-yt-hq{transform:scale(1.4)}
.lpb-play{position:absolute;left:50%;top:50%;z-index:3;display:grid;place-items:center;width:clamp(48px,26cqmin,72px);height:calc(clamp(48px,26cqmin,72px) * .7);margin:calc(clamp(48px,26cqmin,72px) * -.35) 0 0 calc(clamp(48px,26cqmin,72px) * -.5);border-radius:28%/40%;background:#ff0033;color:#fff;box-shadow:0 10px 30px -8px rgba(255,0,51,.6);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.lpb-play svg{width:38%;height:38%;fill:currentColor;margin-left:6%}
.lpb-tile[data-hover]:hover .lpb-play{transform:scale(1.08)}
.lpb-spotify{background:#121212}
.lpb-spotify iframe{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:inherit}

.lpb-header{position:absolute;inset:0;display:flex;align-items:flex-end;gap:14px;padding:0 4px 6px}
.lpb-header h2{font-family:var(--lp-heading);font-size:clamp(17px,2.4cqi,24px);line-height:1.1;letter-spacing:-.02em;color:var(--lp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-header span{flex:1;height:1px;margin-bottom:.45em;background:color-mix(in srgb,var(--lp-text) 14%,transparent)}

@media (prefers-reduced-motion: reduce){
  .lpb-tile,.lpb-zoom,.lpb-go,.lpb-pill,.lpb-play,.lpb-watermark-social{transition:none!important}
  .lpb-tile[data-hover]:hover,.lpb-tile[data-hover]:hover .lpb-zoom{transform:none}
  .lpb-pin::before,.lpb-orb::before{animation:none}
}
`;
