import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Briefcase, Check, Copy, Eye, Image as ImageIcon, MapPin, Play } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { GitHubGraph } from "~/components/bento/widgets/github-graph";
import { MapView } from "~/components/bento/widgets/map-view";
import { YouTubeLatest } from "~/components/bento/widgets/youtube-latest";
import {
  isHeaderContent,
  luminance,
  readableOn,
  resolveBentoTiles,
  tileSize,
  tileSpans,
  type BentoDevice,
  type ResolvedTile,
} from "~/lib/bento";
import { getProvider, socialHandle, socialHref } from "~/lib/constants";
import { getFont } from "~/lib/fonts";
import { toHref } from "~/lib/profile";
import type { BentoSize, BentoTile, Block, DesignConfig, ProfileDoc, SocialLink } from "~/lib/types";
import { cn, formattedNumber } from "~/lib/utils";
import { Avatar, entranceVariants, Favicon, hostOf, spotifyEmbed, youtubeEmbed, type RenderCtx } from "./parts";

/* ================================================================== */
/*  Bento — a bento.me-style page: a profile column and a tile grid.   */
/*  Public renderer + the editable pieces the Bento editor reuses.     */
/* ================================================================== */

/** Footprint family used to pick a tile's internal arrangement. */
export type Shape = "s" | "w" | "t" | "l" | "b";

export function shapeOf(size: BentoSize): Shape {
  switch (size) {
    case "1x1":
      return "s";
    case "2x1":
      return "w";
    case "1x2":
      return "t";
    case "2x2":
      return "l";
    case "bar":
      return "b";
  }
}

/** Container width (px) from which the two-column desktop page is used. */
export const DESKTOP_MIN = 860;

/** Whether the theme's tiles are dark (drives map style, graph colour…). */
export function isDarkDesign(d: DesignConfig): boolean {
  const card = luminance(d.card.color);
  const text = luminance(d.text.color);
  if (card === null) return (text ?? 0) > 0.5;
  // Very translucent cards show the page behind them: trust the text colour.
  if (d.card.opacity < 40 && text !== null) return text > 0.5;
  return card < 0.18;
}

/** Heading weight: bold like bento.me when the font has weights, else its own. */
function nameWeight(d: DesignConfig): number {
  const f = getFont(d.text.headingFont);
  if (!f.google) return 700;
  return /wght/.test(f.google) ? 700 : 400;
}

/** CSS variables for the page/tiles. Also needed by drag overlays. */
export function bentoVars(ctx: RenderCtx, device: BentoDevice): CSSProperties {
  const b = ctx.profile.bento;
  const gap = device === "desktop" ? b.gap : Math.round(Math.min(22, Math.max(12, b.gap * 0.5)));
  return {
    "--lpb-cols": device === "desktop" ? b.columns : 2,
    // Desktop gaps scale with the grid (bento.me: 40px at an 820px grid).
    "--lpb-gap": device === "desktop" ? `min(${gap}px, calc(${(gap / 820).toFixed(4)} * 100cqw))` : `${gap}px`,
    "--lpb-r": `${device === "desktop" ? b.radius : Math.max(0, Math.round(b.radius * 0.86))}px`,
    "--lpb-name-weight": nameWeight(ctx.design),
    "--lpb-name-style": ctx.design.text.headingItalic ? "italic" : "normal",
  } as CSSProperties;
}

/** Measure an element's width and pick the page arrangement. */
export function useBentoDevice(ref: React.RefObject<HTMLElement>, forced?: BentoDevice): BentoDevice {
  const [device, setDevice] = useState<BentoDevice>(() =>
    forced ?? (typeof window !== "undefined" && window.innerWidth >= DESKTOP_MIN + 40 ? "desktop" : "mobile")
  );
  useLayoutEffect(() => {
    if (forced) {
      setDevice(forced);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const measure = () => setDevice(el.getBoundingClientRect().width >= DESKTOP_MIN ? "desktop" : "mobile");
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, forced]);
  return forced ?? device;
}

/** Grid placement for a tile. */
export function cellStyle(item: ResolvedTile, device: BentoDevice, columns: 3 | 4): CSSProperties {
  const s = tileSpans(item.tile, item.content, device, columns);
  return { gridColumn: `span ${s.cols}`, gridRow: `span ${s.rows}` };
}

/** The page/tile stylesheet (global, `.lpb-*` scoped). */
export function BentoStyles() {
  return <style dangerouslySetInnerHTML={{ __html: BENTO_CSS }} />;
}

/* ------------------------------------------------------------------ */
/*  Shell — profile column + grid column                              */
/* ------------------------------------------------------------------ */

export function BentoShell({
  ctx,
  device,
  side,
  children,
  className,
  shellRef,
  edit,
}: {
  ctx: RenderCtx;
  device: BentoDevice;
  side: ReactNode;
  children: ReactNode;
  className?: string;
  shellRef?: React.Ref<HTMLDivElement>;
  edit?: boolean;
}) {
  return (
    <div
      ref={shellRef}
      className={cn("lpb", className)}
      data-device={device}
      data-style={ctx.profile.bento.tileStyle}
      data-dark={isDarkDesign(ctx.design) || undefined}
      data-edit={edit || undefined}
      style={bentoVars(ctx, device)}
    >
      <BentoStyles />
      <div className="lpb-page">
        <aside className="lpb-side">{side}</aside>
        <div className="lpb-main">
          <div className="lpb-gridwrap">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Inline text (editor)                                               */
/* ------------------------------------------------------------------ */

/**
 * An auto-growing textarea that looks exactly like the text it replaces.
 * Stops pointer/key events so tile dragging never steals typing.
 */
export function InlineText({
  value,
  onChange,
  placeholder,
  className,
  style,
  multiline = false,
  maxLength,
  autoFocus,
  onAutoFocused,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  multiline?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  onAutoFocused?: () => void;
  label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  };
  useLayoutEffect(fit, [value]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let w = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth !== w) {
        w = el.offsetWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!autoFocus || !ref.current) return;
    const el = ref.current;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    onAutoFocused?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      placeholder={placeholder}
      maxLength={maxLength}
      aria-label={label}
      spellCheck
      className={cn("lpb-inline", className)}
      style={style}
      onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, " "))}
      onKeyDown={(e) => {
        e.stopPropagation();
        if ((!multiline && e.key === "Enter") || e.key === "Escape") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Profile column                                                     */
/* ------------------------------------------------------------------ */

export interface ProfileEditApi {
  patchProfile: (patch: Partial<ProfileDoc>) => void;
  avatar: ReactNode;
}

export function BentoProfile({ ctx, edit }: { ctx: RenderCtx; edit?: ProfileEditApi }) {
  const { profile, design } = ctx;
  const name = profile.displayName.trim() || `@${profile.username}`;
  return (
    <div className="lpb-profile">
      {edit ? edit.avatar : !design.avatar.hidden && <Avatar ctx={ctx} className="lpb-avatar" />}
      <div className="lpb-ident">
        {edit ? (
          <InlineText
            label="Display name"
            value={profile.displayName}
            placeholder="Your name"
            maxLength={60}
            className="lpb-name"
            onChange={(displayName) => edit.patchProfile({ displayName })}
          />
        ) : (
          <h1 className="lpb-name">
            {name}
            {design.extras.verified && (
              <svg viewBox="0 0 24 24" className="lpb-verified" aria-label="Verified">
                <path
                  fill="currentColor"
                  d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3L2.6 16l1-3-1-3 2.6-1.9 1-3 3.2.1z"
                />
                <path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="var(--lp-card-solid)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </h1>
        )}
        {edit ? (
          <InlineText
            label="Bio"
            value={profile.bio}
            placeholder="Add a bio — who you are, what you make…"
            multiline
            maxLength={400}
            className="lpb-bio"
            onChange={(bio) => edit.patchProfile({ bio })}
          />
        ) : (
          profile.bio && <p className="lpb-bio">{profile.bio}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Public page                                                        */
/* ------------------------------------------------------------------ */

export function BentoGrid({ ctx }: { ctx: RenderCtx }) {
  const items = useMemo(() => resolveBentoTiles(ctx.profile), [ctx.profile]);
  const ref = useRef<HTMLDivElement>(null);
  const device = useBentoDevice(ref);
  const reduce = useReducedMotion();
  const { container, item } = entranceVariants(ctx.design);
  const cols = ctx.profile.bento.columns;
  return (
    <div ref={ref}>
      <BentoShell ctx={ctx} device={device} side={<BentoProfile ctx={ctx} />}>
        <motion.div className="lpb-grid" variants={reduce ? undefined : container} initial={reduce ? false : "hidden"} animate="show">
          {items.map((it) => (
            <motion.div key={it.tile.id} variants={reduce ? undefined : item} className="lpb-cell" style={cellStyle(it, device, cols)}>
              <BentoTileView ctx={ctx} item={it} device={device} />
            </motion.div>
          ))}
        </motion.div>
      </BentoShell>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tile                                                               */
/* ------------------------------------------------------------------ */

/** What the editor passes to make a tile's text editable in place. */
export interface TileEditApi {
  patchBlock: (blockId: string, patch: Partial<Block>) => void;
  patchTile: (patch: Partial<BentoTile>) => void;
  patchProfile: (patch: Partial<ProfileDoc>) => void;
  selected: boolean;
  /** Focus this tile's main text field once (new notes, titles…). */
  autoFocus: boolean;
  onAutoFocused: () => void;
}

interface TileProps {
  ctx: RenderCtx;
  tile: BentoTile;
  shape: Shape;
  edit?: TileEditApi;
}

/**
 * One tile, filling its grid cell. With `edit` nothing navigates or plays,
 * embeds ignore the pointer and texts become editable in place.
 */
export function BentoTileView({ ctx, item, device, edit }: { ctx: RenderCtx; item: ResolvedTile; device: BentoDevice; edit?: TileEditApi }) {
  const { tile, content } = item;
  const shape = shapeOf(tileSize(tile, device));
  const props: TileProps = { ctx, tile, shape, edit };

  if (isHeaderContent(content) && content.kind === "block") return <SectionTitle ctx={ctx} block={content.block} edit={edit} />;

  switch (content.kind) {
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

/** The tile element: an anchor when it links somewhere (and not editing). */
function Surface({
  shape,
  edit,
  href,
  onClick,
  label,
  className,
  style,
  children,
  tint,
  photo,
  flush,
}: {
  shape: Shape;
  edit?: TileEditApi;
  href?: string;
  onClick?: () => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Tile background colour (#rrggbb) — text flips to stay readable. */
  tint?: string | null;
  /** Full-bleed photo tile: white text. */
  photo?: boolean;
  /** No inner padding (media tiles). */
  flush?: boolean;
}) {
  const vars: Record<string, string> = {};
  if (tint) {
    const fg = readableOn(tint);
    vars["--t-bg"] = tint;
    vars["--t-fg"] = fg;
  }
  if (photo) vars["--t-fg"] = "#ffffff";
  const common = {
    className: cn("lpb-tile", className),
    "data-shape": shape,
    "data-tint": tint ? true : undefined,
    "data-photo": photo || undefined,
    "data-flush": flush || undefined,
    style: { ...vars, ...style } as CSSProperties,
  };
  const interactive = !edit && (href || onClick);
  if (href && !edit) {
    return (
      <a {...common} data-hover href={href} target="_blank" rel="noopener noreferrer me" aria-label={label} onClick={onClick}>
        {children}
      </a>
    );
  }
  if (onClick && !edit) {
    return (
      <button type="button" {...common} data-hover aria-label={label} onClick={onClick}>
        {children}
      </button>
    );
  }
  return (
    <div {...common} data-hover={interactive || undefined}>
      {children}
    </div>
  );
}

/** Image with load-failure tracking. */
function useImg(src: string | undefined) {
  const [failed, setFailed] = useState<string | null>(null);
  const ok = !!src && src.trim() !== "" && failed !== src;
  return { ok, src: src ?? "", onError: () => setFailed(src ?? "") };
}

function Img({ src, onError, className, alt = "" }: { src: string; onError: () => void; className?: string; alt?: string }) {
  return (
    <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} referrerPolicy="no-referrer" onError={onError} className={className} />
  );
}

/** Rounded media well (link previews, covers). */
function Media({ src, onError }: { src: string; onError: () => void }) {
  return (
    <span className="lpb-media">
      <Img src={src} onError={onError} />
    </span>
  );
}

/** Photo filling the whole tile, with a soft scrim for legible text. */
function PhotoFill({ src, onError, scrim = true }: { src: string; onError: () => void; scrim?: boolean }) {
  return (
    <>
      <Img src={src} onError={onError} className="lpb-photo" />
      {scrim && <span className="lpb-scrim" aria-hidden />}
    </>
  );
}

function Arrow() {
  return (
    <span className="lpb-arrow" aria-hidden>
      <ArrowUpRight />
    </span>
  );
}

/** A caption pill floating over media (map place names, image captions). */
function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("lpb-chip", className)}>{children}</span>;
}

/* ------------------------------------------------------------------ */
/*  Blocks                                                             */
/* ------------------------------------------------------------------ */

function SectionTitle({ ctx, block, edit }: { ctx: RenderCtx; block: Block; edit?: TileEditApi }) {
  const style = { fontStyle: ctx.design.text.headingItalic ? "italic" : undefined } as CSSProperties;
  return (
    <div className="lpb-section">
      {edit ? (
        <InlineText
          label="Section title"
          value={block.title}
          placeholder="Section title"
          maxLength={60}
          className="lpb-section-title"
          style={style}
          autoFocus={edit.autoFocus}
          onAutoFocused={edit.onAutoFocused}
          onChange={(title) => edit.patchBlock(block.id, { title })}
        />
      ) : (
        <h2 className="lpb-section-title" style={style}>
          {block.title}
        </h2>
      )}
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
      return youtubeEmbed(block.url) ? <VideoTile {...props} /> : <LinkTile {...props} />;
    case "spotify":
      return spotifyEmbed(block.url) ? <SpotifyTile {...props} /> : <LinkTile {...props} />;
    case "map":
      return (
        <MapTile
          {...props}
          label={block.title}
          lat={block.lat}
          lng={block.lng}
          zoom={block.zoom}
          onLabel={props.edit ? (title) => props.edit!.patchBlock(block.id, { title }) : undefined}
        />
      );
    default:
      return <LinkTile {...props} />;
  }
}

/** Favicon / emoji in a rounded hairline square. */
function LinkBadge({ block }: { block: Block }) {
  return (
    <span className="lpb-badge">
      {block.emoji ? <span className="lpb-badge-emoji">{block.emoji}</span> : <Favicon url={block.url} className="lpb-favicon" />}
    </span>
  );
}

function LinkTile({ ctx, tile, shape, edit, block }: TileProps & { block: Block }) {
  const cover = useImg(tile.image || block.image);
  const host = hostOf(block.url);
  const title = block.title || host || "Untitled link";
  const showMedia = cover.ok && (shape === "w" || shape === "t" || shape === "l");
  const titleNode = edit ? (
    <InlineText
      label="Link title"
      value={block.title}
      placeholder={host || "Link title"}
      maxLength={90}
      multiline={false}
      className={cn("lpb-title", host && "lpb-ph-solid")}
      autoFocus={edit.autoFocus}
      onAutoFocused={edit.onAutoFocused}
      onChange={(t) => edit.patchBlock(block.id, { title: t })}
    />
  ) : (
    <p className="lpb-title lpb-clamp">{title}</p>
  );

  const texts = (
    <div className="lpb-texts">
      {titleNode}
      {host && <p className="lpb-sub lpb-1line">{host}</p>}
    </div>
  );

  return (
    <Surface
      shape={shape}
      edit={edit}
      href={toHref(block.url)}
      onClick={() => ctx.onBlockClick(block)}
      label={title}
      className={cn("lpb-link", showMedia && "lpb-has-media")}
    >
      {shape === "b" ? (
        <>
          <LinkBadge block={block} />
          {texts}
          <Arrow />
        </>
      ) : (
        <>
          <div className="lpb-stack">
            <LinkBadge block={block} />
            {texts}
          </div>
          {showMedia && <Media src={cover.src} onError={cover.onError} />}
        </>
      )}
    </Surface>
  );
}

/* Notes ------------------------------------------------------------- */

const NOTE_TYPE: Record<Shape, { base: number; ref: number; room: number }> = {
  s: { base: 18, ref: 175, room: 70 },
  w: { base: 21, ref: 175, room: 130 },
  t: { base: 19, ref: 175, room: 160 },
  l: { base: 28, ref: 390, room: 260 },
  b: { base: 16, ref: 68, room: 44 },
};

/** Font size that fits the note's text to its tile. */
export function noteFont(shape: Shape, text: string): string {
  const t = NOTE_TYPE[shape];
  const len = Math.max(1, text.trim().length + (text.match(/\n/g)?.length ?? 0) * 18);
  const k = Math.max(0.6, Math.min(1, Math.sqrt(t.room / len)));
  const px = Math.round(t.base * k * 10) / 10;
  const cq = ((px * 100) / t.ref).toFixed(2);
  return `clamp(${Math.min(13, px)}px, ${cq}cqmin, ${px}px)`;
}

function NoteTile({ tile, shape, edit, block }: TileProps & { block: Block }) {
  const color = block.color && /^#[0-9a-f]{6}$/i.test(block.color) ? block.color : tile.color && /^#[0-9a-f]{6}$/i.test(tile.color) ? tile.color : null;
  const photo = useImg(tile.image);
  const align = block.align === "center" ? "center" : "left";
  const style = { fontSize: noteFont(shape, block.title || "Write something"), textAlign: align } as CSSProperties;
  return (
    <Surface shape={shape} edit={edit} tint={photo.ok ? null : color} photo={photo.ok} className="lpb-note" style={{ justifyContent: align === "center" ? "center" : undefined }}>
      {photo.ok && <PhotoFill src={photo.src} onError={photo.onError} />}
      {edit ? (
        <InlineText
          label="Note"
          value={block.title}
          placeholder="Write something…"
          multiline
          maxLength={600}
          className="lpb-note-text"
          style={style}
          autoFocus={edit.autoFocus}
          onAutoFocused={edit.onAutoFocused}
          onChange={(title) => edit.patchBlock(block.id, { title })}
        />
      ) : (
        <p className="lpb-note-text" style={style}>
          {block.title}
        </p>
      )}
    </Surface>
  );
}

/* Images ------------------------------------------------------------ */

/** Uploaded images may be inline data URLs; everything else gets a scheme. */
function imageSrc(url: string): string {
  const u = url.trim();
  if (!u) return "";
  return /^(data:|blob:)/i.test(u) ? u : toHref(u);
}

function ImageTile({ ctx, shape, edit, block }: TileProps & { block: Block }) {
  const img = useImg(imageSrc(block.url));
  const caption = block.title;
  const showCaption = !!caption.trim() || (edit?.selected ?? false);
  return (
    <Surface
      shape={shape}
      edit={edit}
      flush
      href={block.href ? toHref(block.href) : undefined}
      onClick={block.href ? () => ctx.onBlockClick({ ...block, url: block.href ?? block.url }) : undefined}
      label={caption || "Image"}
      className="lpb-image"
      photo
    >
      {img.ok ? (
        <PhotoFill src={img.src} onError={img.onError} scrim={false} />
      ) : (
        <span className="lpb-empty-media" aria-hidden>
          <ImageIcon />
        </span>
      )}
      {showCaption && (
        <Chip className="lpb-chip-caption">
          {edit ? (
            <InlineText
              label="Caption"
              value={caption}
              placeholder="Add a caption"
              maxLength={80}
              className="lpb-chip-input"
              onChange={(title) => edit.patchBlock(block.id, { title })}
            />
          ) : (
            caption
          )}
        </Chip>
      )}
      {block.href && !edit && <Arrow />}
    </Surface>
  );
}

function VideoTile({ ctx, shape, edit, block }: TileProps & { block: Block }) {
  const src = youtubeEmbed(block.url) ?? "";
  const id = src.split("/").pop() ?? "";
  const thumb = useImg(id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "");
  const [playing, setPlaying] = useState(false);

  if (playing && !edit) {
    return (
      <div className="lpb-tile lpb-video" data-shape={shape} data-flush>
        <iframe
          src={`${src}?autoplay=1&rel=0`}
          title={block.title || "YouTube video"}
          className="lpb-embed"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <Surface
      shape={shape}
      edit={edit}
      flush
      photo
      className="lpb-video"
      label={block.title ? `Play ${block.title}` : "Play video"}
      onClick={() => {
        ctx.onBlockClick(block);
        setPlaying(true);
      }}
    >
      {thumb.ok ? <PhotoFill src={thumb.src} onError={thumb.onError} /> : <span className="lpb-video-fallback" aria-hidden />}
      <span className="lpb-play" aria-hidden>
        <Play />
      </span>
      {block.title && shape !== "s" && <Chip className="lpb-chip-caption">{block.title}</Chip>}
    </Surface>
  );
}

function SpotifyTile({ ctx, shape, edit, block }: TileProps & { block: Block }) {
  const src = spotifyEmbed(block.url) ?? "";
  const kind = src.split("/embed/")[1]?.split("/")[0] ?? "track";
  if (edit || shape === "s" || shape === "b") {
    const p = getProvider("spotify");
    return (
      <Surface shape={shape} edit={edit} href={toHref(block.url)} onClick={() => ctx.onBlockClick(block)} className="lpb-social lpb-spotify" label="Spotify">
        <SocialLayout
          shape={shape}
          badge={<BrandBadge provider="spotify" />}
          name={block.title || `Spotify ${kind}`}
          handle={edit && shape !== "s" && shape !== "b" ? "Plays as an embed on your page" : hostOf(block.url)}
          pill={<Pill brand={p.brand} text="Listen" />}
        />
      </Surface>
    );
  }
  return (
    <div className="lpb-tile lpb-spotify-embed" data-shape={shape} data-flush>
      <iframe
        src={`${src}?utm_source=generator`}
        title={block.title || "Spotify"}
        className="lpb-embed"
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      />
    </div>
  );
}

/* Maps -------------------------------------------------------------- */

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A quiet, neutral street-map drawing used until a place has coordinates. */
export function MapPlaceholder({ seed, dark, pin = true }: { seed: string; dark: boolean; pin?: boolean }) {
  const paths = useMemo(() => {
    const r = rng(hashStr(seed || "map"));
    const roads: string[] = [];
    for (let i = 0; i < 5; i++) {
      const y = 10 + r() * 80;
      roads.push(`M-5 ${y.toFixed(1)} C 30 ${(y + (r() - 0.5) * 30).toFixed(1)}, 70 ${(y + (r() - 0.5) * 30).toFixed(1)}, 105 ${(y + (r() - 0.5) * 20).toFixed(1)}`);
    }
    for (let i = 0; i < 4; i++) {
      const x = 8 + r() * 84;
      roads.push(`M${x.toFixed(1)} -5 C ${(x + (r() - 0.5) * 30).toFixed(1)} 35, ${(x + (r() - 0.5) * 30).toFixed(1)} 65, ${(x + (r() - 0.5) * 20).toFixed(1)} 105`);
    }
    const wy = 20 + r() * 60;
    const water = `M-5 ${wy} C 25 ${wy + 14}, 45 ${wy - 10}, 70 ${wy + 6} S 100 ${wy + 20}, 110 ${wy + 12} L110 ${wy + 26} C 90 ${wy + 34}, 60 ${wy + 10}, 40 ${wy + 20} S 5 ${wy + 24}, -5 ${wy + 16} Z`;
    const parks = Array.from({ length: 3 }, () => ({ x: r() * 90, y: r() * 90, w: 8 + r() * 14, h: 6 + r() * 10 }));
    return { roads, water, parks };
  }, [seed]);
  const c = dark
    ? { land: "#1d2024", road: "#2c3036", major: "#353a41", water: "#16222e", park: "#1c2a22" }
    : { land: "#eef0ec", road: "#ffffff", major: "#fdfdfb", water: "#d6e6f2", park: "#dfe9d8" };
  return (
    <svg className="lpb-map-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="100" height="100" fill={c.land} />
      {paths.parks.map((p, i) => (
        <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="2" fill={c.park} />
      ))}
      <path d={paths.water} fill={c.water} />
      {paths.roads.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={i % 3 === 0 ? c.major : c.road} strokeWidth={i % 3 === 0 ? 2.2 : 1.1} strokeLinecap="round" />
      ))}
      {pin && (
        <g transform="translate(50 50)">
          <circle r="7" fill="currentColor" opacity="0.16" />
          <circle r="3.4" fill="#fff" />
          <circle r="2.2" fill="currentColor" />
        </g>
      )}
    </svg>
  );
}

function MapTile({
  ctx,
  shape,
  edit,
  label,
  lat,
  lng,
  zoom,
  onLabel,
}: TileProps & { label: string; lat?: number; lng?: number; zoom?: number; onLabel?: (v: string) => void }) {
  const dark = isDarkDesign(ctx.design);
  const has = typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng);
  const chip =
    label || edit ? (
      <Chip className="lpb-chip-map">
        <MapPin aria-hidden />
        {edit && onLabel ? (
          <InlineText label="Place name" value={label} placeholder="Place name" maxLength={60} className="lpb-chip-input" onChange={onLabel} />
        ) : (
          <span className="lpb-1line">{label}</span>
        )}
      </Chip>
    ) : null;
  const href = has
    ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${Math.round(zoom ?? 11)}/${lat}/${lng}`
    : label
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(label)}`
      : undefined;
  return (
    <Surface shape={shape} edit={edit} flush href={href} label={label ? `Map: ${label}` : "Map"} className="lpb-map">
      {has ? (
        <>
          {/* Drawn underneath: shows through wherever map tiles can't load. */}
          <MapPlaceholder seed={label} dark={dark} pin={false} />
          <MapView lat={lat!} lng={lng!} zoom={shape === "b" ? Math.max(3, (zoom ?? 11) - 2) : zoom ?? 11} dark={dark} className="lpb-mapview">
            {chip}
          </MapView>
        </>
      ) : (
        <>
          <MapPlaceholder seed={label} dark={dark} />
          {chip}
        </>
      )}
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
  linkedin: "Connect",
  github: "Follow",
  substack: "Subscribe",
  medium: "Follow",
};

function BrandBadge({ provider }: { provider: string }) {
  const p = getProvider(provider);
  const Icon = p.Icon;
  const bg =
    p.value === "instagram"
      ? "radial-gradient(120% 120% at 20% 110%, #ffd776 0%, #f77737 22%, #e1306c 48%, #c13584 70%, #833ab4 100%)"
      : p.brand ?? "var(--lp-text)";
  return (
    <span className="lpb-badge lpb-badge-brand" style={{ background: bg, color: p.brandText ?? (p.brand ? "#ffffff" : "var(--lp-card-solid)") }}>
      <Icon aria-hidden />
    </span>
  );
}

function Pill({ brand, text, icon }: { brand?: string; text: string; icon?: ReactNode }) {
  const bg = brand ?? "var(--lp-text)";
  return (
    <span className="lpb-pill" style={{ background: bg, color: brand ? readableOn(brand) : "var(--lp-card-solid)" }} aria-hidden>
      {icon}
      {text}
    </span>
  );
}

/** Badge / name / handle / pill in the arrangement for a footprint. */
function SocialLayout({
  shape,
  badge,
  name,
  handle,
  pill,
  nameNode,
  media,
  widget,
}: {
  shape: Shape;
  badge: ReactNode;
  name: string;
  handle: string;
  pill: ReactNode;
  nameNode?: ReactNode;
  media?: ReactNode;
  widget?: ReactNode;
}) {
  const texts = (
    <div className="lpb-texts">
      {nameNode ?? <p className="lpb-title lpb-1line">{name}</p>}
      {handle && <p className="lpb-sub lpb-1line lpb-handle">{handle}</p>}
    </div>
  );
  if (shape === "b") {
    return (
      <>
        {badge}
        {texts}
        {pill}
      </>
    );
  }
  if (widget) {
    return (
      <>
        <div className="lpb-head">
          {badge}
          {texts}
          <span className="lpb-head-pill">{pill}</span>
        </div>
        <div className="lpb-widget">{widget}</div>
      </>
    );
  }
  return (
    <>
      <div className="lpb-stack">
        <div className="lpb-toprow">
          {badge}
          <span className="lpb-top-pill">{pill}</span>
        </div>
        {texts}
      </div>
      {media}
    </>
  );
}

function SocialTile({ ctx, tile, shape, edit, social }: TileProps & { social: SocialLink }) {
  const p = getProvider(social.provider);
  const [copied, setCopied] = useState(false);
  const cover = useImg(tile.image);
  const raw = socialHandle(social.provider, social.value);
  const handle = p.category === "contact" || !p.url ? raw : `@${raw}`;
  const cta = p.isCopiable ? (copied ? "Copied" : "Copy") : CTA[p.value] ?? "Follow";
  const name = tile.caption || p.label;
  const tint =
    // Near-black brands (X, GitHub, TikTok…) stay on the plain tile colour.
    ctx.profile.bento.brandColors && p.brand && !cover.ok && (luminance(p.brand) ?? 0) > 0.02
      ? `color-mix(in srgb, ${p.brand} 9%, var(--lpb-surface))`
      : undefined;

  const open = () =>
    ctx.onBlockClick({ id: social.id, type: "link", title: p.label, url: social.value, subtitle: "", emoji: "", image: "", enabled: true, featured: false });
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
  const pill = <Pill brand={p.brand} text={cta} icon={p.isCopiable ? copied ? <Check /> : <Copy /> : undefined} />;

  const big = shape === "w" || shape === "l";
  let widget: ReactNode = null;
  if (big && p.value === "github") {
    const dark = isDarkDesign(ctx.design);
    widget = (
      <div className="lpb-gh" style={{ color: dark ? "#39d353" : "#2da44e" }}>
        <GitHubGraph username={raw} weeks={shape === "l" ? 17 : 30} />
      </div>
    );
  } else if (big && p.value === "youtube") {
    widget = <YouTubeLatest handle={raw} count={shape === "l" ? 2 : 3} className="lpb-yt" />;
  }

  const media = cover.ok && shape !== "s" && shape !== "b" ? <Media src={cover.src} onError={cover.onError} /> : null;
  const nameNode = edit ? (
    <InlineText label="Tile title" value={tile.caption} placeholder={p.label} maxLength={60} className="lpb-title lpb-ph-solid" onChange={(caption) => edit.patchTile({ caption })} />
  ) : undefined;

  return (
    <Surface
      shape={shape}
      edit={edit}
      label={`${p.label} ${handle}`}
      className={cn("lpb-social", media && "lpb-has-media", widget && "lpb-has-widget")}
      style={tint ? ({ "--t-bg": tint } as CSSProperties) : undefined}
      {...link}
    >
      {cover.ok && shape === "s" && <PhotoFill src={cover.src} onError={cover.onError} />}
      <SocialLayout shape={shape} badge={<BrandBadge provider={p.value} />} name={name} handle={handle} pill={pill} nameNode={nameNode} media={media} widget={widget} />
    </Surface>
  );
}

/* ------------------------------------------------------------------ */
/*  Built-in tiles                                                     */
/* ------------------------------------------------------------------ */

function StatusTile({ ctx, tile, shape, edit }: TileProps) {
  const { profile } = ctx;
  const photo = useImg(tile.image);
  const color = tile.color && /^#[0-9a-f]{6}$/i.test(tile.color) ? tile.color : null;
  const text = profile.status.text || (profile.available && !edit ? "Available for work" : "");
  const live = profile.available ? (
    <span className="lpb-live">
      <span className="lpb-live-dot" aria-hidden />
      {shape === "s" || shape === "t" ? "Available" : "Available for work"}
    </span>
  ) : null;
  const textNode = edit ? (
    <InlineText
      label="Status"
      value={profile.status.text}
      placeholder="What are you up to?"
      multiline
      maxLength={120}
      className="lpb-status-text"
      style={{ fontSize: noteFont(shape, profile.status.text || "What are you up to?") }}
      onChange={(t) => edit.patchProfile({ status: { ...profile.status, text: t } })}
    />
  ) : (
    <p className="lpb-status-text" style={{ fontSize: noteFont(shape, text) }}>
      {text}
    </p>
  );
  return (
    <Surface shape={shape} edit={edit} tint={photo.ok ? null : color} photo={photo.ok} className="lpb-status">
      {photo.ok && <PhotoFill src={photo.src} onError={photo.onError} />}
      {shape === "b" ? (
        <>
          {profile.status.emoji && <span className="lpb-emoji">{profile.status.emoji}</span>}
          <div className="lpb-texts">{textNode}</div>
          {live}
        </>
      ) : (
        <>
          <div className="lpb-toprow">
            {profile.status.emoji ? <span className="lpb-emoji">{profile.status.emoji}</span> : <span className="lpb-eyebrow">Now</span>}
            {profile.status.text && shape !== "s" && live}
          </div>
          <div className="lpb-texts lpb-status-body">
            {textNode}
            {(!profile.status.text || shape === "s") && live && <div className="lpb-live-row">{live}</div>}
          </div>
        </>
      )}
    </Surface>
  );
}

function IconBadge({ children }: { children: ReactNode }) {
  return <span className="lpb-badge lpb-badge-icon">{children}</span>;
}

function WorkTile({ ctx, tile, shape, edit }: TileProps) {
  const { profile } = ctx;
  const photo = useImg(tile.image);
  const color = tile.color && /^#[0-9a-f]{6}$/i.test(tile.color) ? tile.color : null;
  const title = edit ? (
    <InlineText label="Work" value={profile.work} placeholder="Where you work" maxLength={80} className="lpb-title lpb-work-text" onChange={(work) => edit.patchProfile({ work })} />
  ) : (
    <p className="lpb-title lpb-clamp lpb-work-text">{profile.work}</p>
  );
  return (
    <Surface shape={shape} edit={edit} tint={photo.ok ? null : color} photo={photo.ok} className="lpb-work">
      {photo.ok && <PhotoFill src={photo.src} onError={photo.onError} />}
      {shape === "b" ? (
        <>
          <IconBadge>
            <Briefcase />
          </IconBadge>
          <div className="lpb-texts">
            {title}
            <p className="lpb-sub">Work</p>
          </div>
        </>
      ) : (
        <>
          <IconBadge>
            <Briefcase />
          </IconBadge>
          <div className="lpb-texts lpb-bottom">
            <p className="lpb-sub">Work</p>
            {title}
          </div>
        </>
      )}
    </Surface>
  );
}

function ViewsTile({ ctx, shape, edit }: TileProps) {
  const n = ctx.views;
  const label = n === 1 ? "profile view" : "profile views";
  return (
    <Surface shape={shape} edit={edit} className="lpb-views">
      {shape === "b" ? (
        <>
          <IconBadge>
            <Eye />
          </IconBadge>
          <div className="lpb-texts lpb-views-inline">
            <p className="lpb-views-n">{formattedNumber(n)}</p>
            <p className="lpb-sub">{label}</p>
          </div>
        </>
      ) : (
        <>
          <IconBadge>
            <Eye />
          </IconBadge>
          <div className="lpb-texts lpb-bottom">
            <p className="lpb-views-n">{formattedNumber(n)}</p>
            <p className="lpb-sub">{label}</p>
          </div>
        </>
      )}
    </Surface>
  );
}

function LocationTile(props: TileProps) {
  const { ctx, tile, edit } = props;
  return (
    <MapTile
      {...props}
      label={ctx.profile.location}
      lat={tile.lat}
      lng={tile.lng}
      zoom={tile.zoom}
      onLabel={edit ? (location) => edit.patchProfile({ location }) : undefined}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */

const BENTO_CSS = `
.lpb{--lpb-hair:color-mix(in srgb,var(--lp-text) 8%,transparent);--lpb-hair-2:color-mix(in srgb,var(--lp-text) 14%,transparent);--lpb-surface:var(--lp-card-solid);--lpb-sub:color-mix(in srgb,var(--lp-text) 52%,transparent);text-align:left;color:var(--lp-text);font-family:var(--lp-body)}
.lpb *{box-sizing:border-box}
.lpb-page{display:flex;flex-direction:column;gap:40px;width:100%;max-width:560px;margin:0 auto}
.lpb[data-device=desktop] .lpb-page{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,820px);column-gap:clamp(40px,5.5cqw,88px);align-items:start;max-width:none}
.lpb[data-device=desktop] .lpb-side{position:sticky;top:clamp(24px,7vh,72px);padding-top:4px}
.lpb-main{min-width:0}
.lpb-gridwrap{container-type:inline-size;width:100%}

/* Profile column */
.lpb-profile{display:flex;flex-direction:column;align-items:flex-start;gap:28px;padding:0 4px}
.lpb[data-device=mobile] .lpb-profile{gap:22px;padding:8px 4px 0}
.lpb .lpb-avatar,.lpb-avatar-edit{--lp-avatar:184px}
.lpb[data-device=mobile] .lpb-avatar,.lpb[data-device=mobile] .lpb-avatar-edit{--lp-avatar:120px}
.lpb .lpb-avatar{box-shadow:0 0 0 1px var(--lpb-hair),0 1px 2px rgba(0,0,0,.04)}
.lpb .lpb-avatar.lp-avatar-hexagon{box-shadow:none}
.lpb-ident{display:flex;flex-direction:column;gap:12px;width:100%;min-width:0}
.lpb-name{margin:0;font-family:var(--lp-heading);font-weight:var(--lpb-name-weight,700);font-style:var(--lpb-name-style,normal);font-size:44px;line-height:1.08;letter-spacing:-.035em;color:var(--lp-text);overflow-wrap:anywhere;text-wrap:balance}
.lpb[data-device=mobile] .lpb-name{font-size:32px;letter-spacing:-.03em}
.lpb-verified{display:inline-block;width:.62em;height:.62em;margin-left:.2em;vertical-align:.02em;color:var(--lp-accent)}
.lpb-bio{margin:0;font-size:20px;line-height:1.5;letter-spacing:-.01em;color:var(--lp-bio-color,var(--lp-muted));white-space:pre-line;overflow-wrap:anywhere;max-width:34ch}
.lpb[data-device=mobile] .lpb-bio{font-size:17px;max-width:none}

/* Grid: square cells, half-cell rows (bars) */
.lpb-grid{--cols:var(--lpb-cols,4);--gap:var(--lpb-gap,40px);--cell:calc((100cqw - (var(--cols) - 1) * var(--gap)) / var(--cols));display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-auto-rows:calc((var(--cell) - var(--gap)) / 2);grid-auto-flow:row dense;gap:var(--gap)}
.lpb-cell{position:relative;min-width:0;container-type:size}

/* Tile surface */
.lpb-tile{--pad:clamp(14px,13.5cqmin,24px);position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;isolation:isolate;border-radius:var(--lpb-r);background:var(--t-bg,var(--lpb-surface));color:var(--t-fg,var(--lp-text));padding:var(--pad);text-align:left;text-decoration:none;font:inherit;border:0;margin:0;-webkit-tap-highlight-color:transparent;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s ease}
.lpb-tile::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t-fg,var(--lp-text)) 8%,transparent)}
.lpb-tile[data-photo]::after{box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.lpb-tile[data-flush]{padding:0}
.lpb-tile[data-shape=b]{--pad:clamp(10px,24cqh,16px);flex-direction:row;align-items:center;gap:12px;padding:0 clamp(14px,5cqw,20px)}
button.lpb-tile{cursor:pointer;width:100%}
.lpb[data-style=clean] .lpb-tile{box-shadow:0 2px 4px rgba(0,0,0,.04)}
.lpb[data-style=clean][data-dark] .lpb-tile{box-shadow:0 2px 6px rgba(0,0,0,.25)}
.lpb[data-style=clean] .lpb-tile[data-hover]:hover{transform:translateY(-3px);box-shadow:0 14px 32px -14px rgba(0,0,0,.18),0 2px 4px rgba(0,0,0,.04)}
.lpb[data-style=glass]{--lpb-surface:color-mix(in srgb,var(--lp-card-solid) 58%,transparent)}
.lpb[data-style=glass] .lpb-tile{-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 8px 24px -16px rgba(0,0,0,.25)}
.lpb[data-style=glass] .lpb-tile::after{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t-fg,var(--lp-text)) 14%,transparent)}
.lpb[data-style=glass] .lpb-tile[data-hover]:hover{transform:translateY(-3px)}
.lpb[data-style=outline]{--lpb-surface:transparent}
.lpb[data-style=outline] .lpb-tile::after{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--t-fg,var(--lp-text)) 18%,transparent)}
.lpb[data-style=outline] .lpb-tile[data-hover]:hover{background:var(--t-bg,color-mix(in srgb,var(--lp-text) 4%,transparent))}
.lpb[data-style=theme]{--lpb-surface:var(--lp-card)}
.lpb[data-style=theme] .lpb-tile{border:var(--lp-border);box-shadow:var(--lp-shadow);-webkit-backdrop-filter:blur(var(--lp-card-blur));backdrop-filter:blur(var(--lp-card-blur))}
.lpb[data-style=theme] .lpb-tile::after{display:none}
.lpb[data-style=theme] .lpb-tile[data-hover]:hover{transform:translate(-2px,-3px)}

/* Tile typography */
.lpb-title{margin:0;font-size:clamp(13px,8cqmin,14.5px);font-weight:600;line-height:1.3;letter-spacing:-.01em;color:inherit;overflow-wrap:anywhere}
.lpb-sub{margin:0;font-size:clamp(11.5px,7cqmin,12.5px);line-height:1.35;color:color-mix(in srgb,var(--t-fg,var(--lp-text)) 50%,transparent)}
.lpb-tile[data-photo] .lpb-sub{color:rgba(255,255,255,.8)}
.lpb-eyebrow{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,var(--t-fg,var(--lp-text)) 50%,transparent)}
.lpb-1line{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.lpb-tile[data-shape=b] .lpb-clamp{-webkit-line-clamp:1}
.lpb-texts{display:flex;flex-direction:column;gap:3px;min-width:0;position:relative;z-index:2}
.lpb-tile[data-shape=b] .lpb-texts{flex:1}
.lpb-bottom{margin-top:auto}
.lpb-stack{display:flex;flex-direction:column;gap:12px;min-width:0;position:relative;z-index:2}
.lpb-toprow{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;position:relative;z-index:2}

/* Badges & pills */
.lpb-badge{--b:clamp(30px,23cqmin,40px);width:var(--b);height:var(--b);flex:0 0 var(--b);display:grid;place-items:center;border-radius:calc(var(--b) * .27);background:var(--lpb-surface);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--lp-text) 10%,transparent);position:relative;z-index:2;overflow:hidden}
.lpb-tile[data-shape=b] .lpb-badge{--b:clamp(28px,52cqh,34px)}
.lpb-badge svg{width:52%;height:52%}
.lpb-badge .lpb-favicon{width:56%;height:56%;border-radius:4px;opacity:1}
.lpb-badge-emoji{font-size:calc(var(--b) * .5);line-height:1}
.lpb-badge-brand{box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.lpb[data-dark] .lpb-badge-brand{box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.lpb-badge-icon{background:color-mix(in srgb,var(--t-fg,var(--lp-text)) 6%,transparent);box-shadow:none;color:var(--t-fg,var(--lp-text))}
.lpb-badge-icon svg{width:46%;height:46%}
.lpb-tile[data-photo] .lpb-badge-icon{background:rgba(255,255,255,.18);color:#fff}
.lpb-pill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:600;letter-spacing:-.005em;white-space:nowrap;flex-shrink:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.lpb-pill svg{width:12px;height:12px}
.lpb-top-pill,.lpb-head-pill{display:flex;flex-shrink:0}
.lpb-arrow{margin-left:auto;display:grid;place-items:center;width:28px;height:28px;flex:0 0 28px;border-radius:999px;color:color-mix(in srgb,var(--t-fg,var(--lp-text)) 55%,transparent);transition:transform .2s ease}
.lpb-arrow svg{width:16px;height:16px}
.lpb-tile[data-hover]:hover .lpb-arrow{transform:translate(2px,-2px)}
.lpb-tile[data-photo] .lpb-arrow{position:absolute;top:12px;right:12px;background:rgba(0,0,0,.35);color:#fff;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);z-index:4}
.lpb-chip{position:absolute;left:12px;bottom:12px;z-index:4;display:inline-flex;align-items:center;gap:5px;max-width:calc(100% - 24px);padding:6px 11px;border-radius:999px;background:rgba(255,255,255,.92);color:#111;font-size:12px;font-weight:600;line-height:1.2;letter-spacing:-.005em;box-shadow:0 1px 2px rgba(0,0,0,.08),0 4px 14px -6px rgba(0,0,0,.2);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.lpb-chip svg{width:13px;height:13px;flex-shrink:0;color:#ff5a36}
.lpb[data-dark] .lpb-chip-map{background:rgba(24,26,30,.88);color:#f4f4f5}
.lpb-tile[data-shape=b] .lpb-chip{bottom:50%;transform:translateY(50%)}

/* Media */
.lpb-media{position:relative;display:block;overflow:hidden;border-radius:calc(var(--lpb-r) * .5);background:color-mix(in srgb,var(--lp-text) 5%,transparent);z-index:2}
.lpb-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.lpb-media::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
.lpb-has-media[data-shape=w]{flex-direction:row;gap:16px}
.lpb-has-media[data-shape=w] .lpb-stack{flex:1}
.lpb-has-media[data-shape=w] .lpb-media{flex:0 0 48%;margin:calc(var(--pad) * -.35) calc(var(--pad) * -.35) calc(var(--pad) * -.35) 0}
.lpb-has-media[data-shape=t] .lpb-media,.lpb-has-media[data-shape=l] .lpb-media{flex:1;min-height:0;margin:16px calc(var(--pad) * -.35) calc(var(--pad) * -.35)}
.lpb-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.lpb-tile[data-hover]:hover .lpb-photo{transform:scale(1.035)}
.lpb-scrim{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,.55) 100%)}
.lpb-tile[data-photo]{--t-bg:#1b1c1f;color:#fff}
.lpb-empty-media{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(135deg,color-mix(in srgb,var(--lp-text) 5%,var(--lp-card-solid)),color-mix(in srgb,var(--lp-text) 11%,var(--lp-card-solid)));color:color-mix(in srgb,var(--lp-text) 35%,transparent)}
.lpb-empty-media svg{width:28px;height:28px}
.lpb-embed{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:inherit}
.lpb-spotify-embed{--t-bg:#121212}

/* Links */
.lpb-link .lpb-stack{gap:clamp(8px,7cqmin,14px)}
.lpb-link[data-shape=s] .lpb-title{-webkit-line-clamp:3}
.lpb-link[data-shape=b] .lpb-texts{flex-direction:row;align-items:baseline;gap:8px}
.lpb-link[data-shape=b] .lpb-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:1}
.lpb-link[data-shape=b] .lpb-sub{flex-shrink:2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-link[data-shape=b] .lpb-inline{width:auto;field-sizing:content;min-width:4ch;max-width:75%;flex-shrink:0}

/* Socials */
.lpb-social .lpb-stack{height:100%;justify-content:space-between}
.lpb-social[data-shape=t] .lpb-stack,.lpb-social[data-shape=l] .lpb-stack{height:auto;gap:14px}
.lpb-social.lpb-has-media[data-shape=w] .lpb-stack{height:100%}
.lpb-social[data-shape=w]:not(.lpb-has-media):not(.lpb-has-widget) .lpb-texts{margin-top:auto}
.lpb-social[data-shape=t]:not(.lpb-has-media) .lpb-stack,.lpb-social[data-shape=l]:not(.lpb-has-media) .lpb-stack{height:100%;justify-content:space-between}
.lpb-social[data-photo] .lpb-badge-brand{box-shadow:0 0 0 1px rgba(255,255,255,.3)}
.lpb-head{display:flex;align-items:center;gap:12px;min-width:0;position:relative;z-index:2}
.lpb-head .lpb-texts{flex:1}
.lpb-widget{margin-top:auto;padding-top:14px;min-height:0;display:flex;align-items:flex-end;overflow:hidden;position:relative;z-index:2}
.lpb-widget:empty{display:none}
.lpb-gh{width:100%}
.lpb-yt{width:100%}
.lpb-has-widget:has(.lpb-widget:empty) .lpb-head{flex-direction:column;align-items:flex-start;justify-content:space-between;height:100%;gap:8px}
.lpb-has-widget:has(.lpb-widget:empty) .lpb-head .lpb-texts{flex:0 1 auto;width:100%}
.lpb[data-edit] .lpb-widget,.lpb[data-edit] .lpb-embed{pointer-events:none}
.lpb-spotify .lpb-badge-brand{background:#1db954!important}

/* Notes / status / work / views */
.lpb-note{justify-content:flex-start}
.lpb-note-text{margin:0;width:100%;font-weight:500;line-height:1.32;letter-spacing:-.015em;white-space:pre-wrap;overflow-wrap:anywhere;position:relative;z-index:2;color:inherit}
.lpb-note[data-shape=b]{align-items:center}
.lpb-note[data-photo]{justify-content:flex-end}
.lpb-status{justify-content:space-between}
.lpb-status-text{margin:0;font-weight:500;line-height:1.3;letter-spacing:-.015em;white-space:pre-wrap;overflow-wrap:anywhere;color:inherit}
.lpb-status-body{margin-top:auto;gap:10px}
.lpb-status[data-shape=b] .lpb-status-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-emoji{font-size:clamp(22px,17cqmin,30px);line-height:1}
.lpb-live{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;background:color-mix(in srgb,#10b981 14%,transparent);color:color-mix(in srgb,#059669 80%,var(--t-fg,var(--lp-text)));font-size:11.5px;font-weight:600;white-space:nowrap;flex-shrink:0}
.lpb[data-dark] .lpb-live{color:#34d399}
.lpb-live-dot{width:7px;height:7px;border-radius:999px;background:#10b981;box-shadow:0 0 0 3px color-mix(in srgb,#10b981 25%,transparent)}
.lpb-live-row{display:flex}
.lpb-work,.lpb-views{justify-content:space-between}
.lpb-work-text{font-size:clamp(13.5px,9cqmin,16px)}
.lpb-views-n{margin:0;font-size:clamp(22px,18cqmin,34px);font-weight:700;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.lpb-views-inline{flex-direction:row!important;align-items:baseline;gap:8px!important}
.lpb-views-inline .lpb-views-n{font-size:20px}

/* Video */
.lpb-video-fallback{position:absolute;inset:0;background:radial-gradient(120% 90% at 20% 0%,#3a3a3a 0%,#161616 55%,#0b0b0b 100%)}
.lpb-play{position:absolute;left:50%;top:50%;z-index:3;display:grid;place-items:center;width:clamp(40px,26cqmin,58px);height:clamp(40px,26cqmin,58px);margin:calc(clamp(40px,26cqmin,58px) / -2) 0 0 calc(clamp(40px,26cqmin,58px) / -2);border-radius:999px;background:rgba(255,255,255,.94);color:#0a0a0a;box-shadow:0 8px 24px -8px rgba(0,0,0,.5);transition:transform .25s ease}
.lpb-play svg{width:40%;height:40%;margin-left:8%;fill:currentColor}
.lpb-tile[data-hover]:hover .lpb-play{transform:scale(1.08)}
.lpb-video[data-shape=b] .lpb-play{left:auto;right:10px;margin-left:0}

/* Maps */
.lpb-map{color:#2f7bf6}
.lpb[data-dark] .lpb-map{color:#5b9dff}
.lpb-map-art{position:absolute;inset:0;width:100%;height:100%}
.lpb-mapview{background:transparent!important}

/* Section titles */
.lpb-section{position:absolute;inset:0;display:flex;align-items:flex-end;padding:0 4px 2px}
.lpb-section-title{margin:0;width:100%;font-family:var(--lp-body);font-size:20px;font-weight:700;letter-spacing:-.02em;line-height:1.25;color:var(--lp-text)}

/* Small cells: drop secondary bits */
@container (max-width:140px){.lpb-top-pill{display:none}}
@container (max-height:136px){.lpb-tile[data-shape=s] .lpb-handle{display:none}.lpb-link[data-shape=s] .lpb-title{-webkit-line-clamp:2}}
@container (max-width:250px){.lpb-tile[data-shape=b] .lpb-pill,.lpb-tile[data-shape=b] .lpb-live{display:none}}

/* Editor: inline fields look like the text they edit */
:where(.lpb-inline){display:block;width:100%;margin:0;padding:0;border:0;outline:none;background:transparent;resize:none;overflow:hidden;font:inherit;color:inherit;letter-spacing:inherit;line-height:inherit;text-align:inherit;border-radius:6px;cursor:text;transition:box-shadow .15s ease,background .15s ease}
.lpb-inline{resize:none;overflow:hidden;outline:none;border:0}
.lpb-inline::placeholder{color:currentColor;opacity:.38}
.lpb-inline.lpb-ph-solid::placeholder{opacity:1}
.lpb-inline:hover{background:color-mix(in srgb,currentColor 5%,transparent)}
.lpb-inline:focus{background:color-mix(in srgb,currentColor 6%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,currentColor 9%,transparent)}
textarea.lpb-name,textarea.lpb-bio,textarea.lpb-section-title{display:block}
.lpb-chip-input{min-width:9ch;width:auto;field-sizing:content;max-width:100%}
.lpb-tile[data-shape=b] .lpb-inline.lpb-title{white-space:nowrap}

@media (prefers-reduced-motion: reduce){.lpb-tile,.lpb-photo,.lpb-arrow,.lpb-play{transition:none!important}.lpb-tile[data-hover]:hover{transform:none!important}.lpb-tile[data-hover]:hover .lpb-photo{transform:none}}
`;
