import { motion, type TargetAndTransition, type Variants } from "framer-motion";
import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Eye,
  GraduationCap,
  Globe,
  Mail,
  MapPin,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { MapView } from "~/components/bento/widgets/map-view";
import { initials, toHref } from "~/lib/profile";
import type { Block, DesignConfig, LayoutId, ProfileDoc } from "~/lib/types";
import { cn, formattedNumber } from "~/lib/utils";

export interface RenderCtx {
  profile: ProfileDoc;
  design: DesignConfig;
  views: number;
  preview: boolean;
  onBlockClick: (block: Block) => void;
}

/* ------------------------------------------------------------------ */
/*  Motion                                                             */
/* ------------------------------------------------------------------ */

export function entranceVariants(design: DesignConfig): { container: Variants; item: Variants } {
  const e = design.motion.entrance;
  const hidden: Record<string, TargetAndTransition> = {
    none: {},
    fade: { opacity: 0 },
    rise: { opacity: 0, y: 18 },
    stagger: { opacity: 0, y: 14 },
    scale: { opacity: 0, scale: 0.94 },
    blur: { opacity: 0, filter: "blur(10px)" },
  };
  const shown = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
  return {
    container: {
      hidden: {},
      show: { transition: { staggerChildren: e === "stagger" || e === "blur" ? 0.06 : 0, delayChildren: 0.05 } },
    },
    item: {
      hidden: hidden[e] ?? {},
      show: { ...(e === "none" ? {} : shown), transition: { duration: 0.55, ease: [0.2, 0.8, 0.2, 1] } },
    },
  };
}

export function Item({
  children,
  className,
  design,
  style,
}: {
  children: ReactNode;
  className?: string;
  design: DesignConfig;
  style?: React.CSSProperties;
}) {
  const { item } = entranceVariants(design);
  return (
    <motion.div variants={item} className={className} style={style}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Identity                                                           */
/* ------------------------------------------------------------------ */

export function Avatar({ ctx, className, style, size }: { ctx: RenderCtx; className?: string; style?: React.CSSProperties; size?: number }) {
  const { profile, design } = ctx;
  const [failed, setFailed] = useState<string | null>(null);
  if (design.avatar.hidden) return null;
  if (size) style = { ...style, ["--lp-avatar" as string]: `${size}px` };
  const shape = `lp-avatar lp-avatar-${design.avatar.shape}`;
  if (!profile.avatarUrl || failed === profile.avatarUrl) {
    return (
      <div className={cn(shape, "lp-avatar-empty grid place-items-center select-none", className)} style={style} aria-hidden>
        <span>{initials(profile.displayName) || "✦"}</span>
      </div>
    );
  }
  return (
    <img
      src={profile.avatarUrl}
      alt={profile.displayName}
      className={cn(shape, className)}
      style={style}
      onError={() => setFailed(profile.avatarUrl)}
    />
  );
}

export function DisplayName({
  ctx,
  className,
  italicLast,
  as: Tag = "h1",
  style,
}: {
  ctx: RenderCtx;
  className?: string;
  italicLast?: boolean;
  as?: "h1" | "h2";
  style?: React.CSSProperties;
}) {
  const { profile, design } = ctx;
  const words = (profile.displayName.trim() || `@${profile.username}`).split(/\s+/);
  const last = words.length > 1 && italicLast ? words.pop() : null;
  return (
    <Tag
      className={cn("lp-heading lp-name", className)}
      style={{ fontSize: "var(--lp-name-size)", fontStyle: design.text.headingItalic ? "italic" : undefined, ...style }}
    >
      {words.join(" ")}
      {last && (
        <>
          {" "}
          <em style={{ fontStyle: "italic" }}>{last}</em>
        </>
      )}
      {design.extras.verified && (
        <BadgeCheck
          aria-label="Verified"
          className="ml-[0.18em] inline-block h-[0.52em] w-[0.52em] -translate-y-[0.08em] align-middle"
          style={{ color: "var(--lp-accent)" }}
        />
      )}
    </Tag>
  );
}

/** "@handle · pronouns" line under the name. */
export function Handle({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const { profile } = ctx;
  return (
    <p className={cn("lp-handle", className)}>
      <span>@{profile.username}</span>
      {profile.pronouns && (
        <>
          <span className="lp-dot" aria-hidden />
          <span>{profile.pronouns}</span>
        </>
      )}
    </p>
  );
}

export function AvailablePill({ ctx, className, label = "Available for work" }: { ctx: RenderCtx; className?: string; label?: string }) {
  if (!ctx.profile.available) return null;
  return (
    <span className={cn("lp-chip lp-chip-live", className)}>
      <span className="lp-live-dot" aria-hidden />
      {label}
    </span>
  );
}

export function StatusPill({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const { status } = ctx.profile;
  if (!status.text) return null;
  return (
    <span className={cn("lp-chip", className)}>
      {status.emoji && <span aria-hidden>{status.emoji}</span>}
      <span className="truncate">{status.text}</span>
    </span>
  );
}

export function StatusLine({ ctx, className, hideAvailable }: { ctx: RenderCtx; className?: string; hideAvailable?: boolean }) {
  const { profile } = ctx;
  const showAvail = profile.available && !hideAvailable;
  if (!profile.status.text && !showAvail) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {showAvail && <AvailablePill ctx={ctx} />}
      <StatusPill ctx={ctx} />
    </div>
  );
}

export function Bio({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.profile.bio) return null;
  return <p className={cn("lp-bio whitespace-pre-line text-balance", className)}>{ctx.profile.bio}</p>;
}

export function metaItems(profile: ProfileDoc) {
  const items: { key: string; icon: ReactNode; label: string; href?: string }[] = [];
  if (profile.location) items.push({ key: "location", icon: <MapPin className="h-3.5 w-3.5" />, label: profile.location });
  if (profile.work) items.push({ key: "work", icon: <Briefcase className="h-3.5 w-3.5" />, label: profile.work });
  if (profile.education) items.push({ key: "education", icon: <GraduationCap className="h-3.5 w-3.5" />, label: profile.education });
  if (profile.website)
    items.push({
      key: "website",
      icon: <Globe className="h-3.5 w-3.5" />,
      label: profile.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
      href: toHref(profile.website),
    });
  if (profile.email) items.push({ key: "email", icon: <Mail className="h-3.5 w-3.5" />, label: profile.email, href: `mailto:${profile.email}` });
  return items;
}

/** Quiet inline row of location / work / website — icons + text, no pills. */
export function MetaRow({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const items = metaItems(ctx.profile);
  if (!items.length) return null;
  return (
    <div className={cn("lp-meta", className)}>
      {items.map((m) =>
        m.href ? (
          <a key={m.key} href={m.href} target="_blank" rel="noopener noreferrer me" className="lp-meta-item lp-meta-link">
            {m.icon}
            <span className="max-w-[16rem] truncate">{m.label}</span>
          </a>
        ) : (
          <span key={m.key} className="lp-meta-item">
            {m.icon}
            <span className="max-w-[16rem] truncate">{m.label}</span>
          </span>
        )
      )}
    </div>
  );
}

/** @deprecated kept for compatibility — renders the quieter MetaRow. */
export const MetaChips = MetaRow;

export function Tags({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.profile.tags.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {ctx.profile.tags.map((t) => (
        <span key={t} className="lp-tag">
          <span className="opacity-50">#</span>
          {t}
        </span>
      ))}
    </div>
  );
}

/** Black or white — whichever reads better on the given hex colour. */
export function readableOn(hex: string): string {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#ffffff";
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#0a0a0a" : "#ffffff";
}

/* ------------------------------------------------------------------ */
/*  Views                                                              */
/* ------------------------------------------------------------------ */

export const viewsLabel = (n: number) => (n === 1 ? "view" : "views");
export const fullNumber = (n: number) => n.toLocaleString("en-US");
/** Compact under the hood but keeps precision for small numbers (2,481 not 2.5K). */
export const statNumber = (n: number) => (n < 10000 ? fullNumber(n) : formattedNumber(n));

/**
 * Layouts that render the view counter inside the card themselves, so the
 * footer meta bar leaves it out. Add a layout here if it shows views inline.
 * (Bento only does so when its optional views tile is on — see ProfileFooter.)
 */
export const INLINE_VIEWS_LAYOUTS: LayoutId[] = ["terminal"];

export function ViewsBadge({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.design.extras.showViews) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 tabular-nums", className)} title={`${fullNumber(ctx.views)} profile ${viewsLabel(ctx.views)}`}>
      <Eye className="h-3.5 w-3.5" aria-hidden />
      <span>
        <strong className="font-semibold">{formattedNumber(ctx.views)}</strong> {viewsLabel(ctx.views)}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Blocks                                                             */
/* ------------------------------------------------------------------ */

export function hostOf(url: string): string {
  try {
    return new URL(toHref(url)).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function Favicon({ url, className }: { url: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const host = hostOf(url);
  if (!host || host === "#") return null;
  if (failed) return <Globe className={cn("h-[18px] w-[18px] opacity-70", className)} aria-hidden />;
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
      alt=""
      loading="lazy"
      className={cn("h-5 w-5 rounded-[5px]", className)}
      onError={() => setFailed(true)}
    />
  );
}

/** Tracks whether a (possibly broken) preview image is usable. */
export function useImage(src: string | undefined) {
  const [failed, setFailed] = useState<string | null>(null);
  const ok = !!src && src.trim() !== "" && failed !== src;
  return { ok, onError: () => setFailed(src ?? "") };
}

/** Emoji or favicon fallback for a link. */
export function LinkGlyph({ block, className }: { block: Block; className?: string }) {
  return block.emoji ? <span className={className}>{block.emoji}</span> : <Favicon url={block.url} className={className} />;
}

export function PreviewImg({
  src,
  onError,
  className,
  alt = "",
}: {
  src: string;
  onError: () => void;
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      onError={onError}
      className={className}
    />
  );
}

/** How a link should render given the design's preview style. */
export function linkVariant(block: Block, design: DesignConfig, hasImage: boolean): "button" | "thumb" | "card" {
  const mode = design.buttons.preview ?? "thumbnail";
  if (mode === "icon" || !hasImage) return "button";
  if (mode === "card") return "card";
  return block.featured ? "card" : "thumb";
}

function linkProps(block: Block, ctx: RenderCtx) {
  return {
    href: toHref(block.url),
    target: "_blank",
    rel: "noopener noreferrer",
    onClick: () => ctx.onBlockClick(block),
  } as const;
}

export function LinkButton({ block, ctx, className, compact }: { block: Block; ctx: RenderCtx; className?: string; compact?: boolean }) {
  const { design } = ctx;
  const b = design.buttons;
  const img = useImage(block.image);
  const variant = linkVariant(block, design, img.ok);
  const title = block.title || hostOf(block.url);

  if (variant === "card") {
    return (
      <a
        {...linkProps(block, ctx)}
        data-featured={block.featured}
        data-compact={compact || undefined}
        className={cn("lp-lcard", `lp-btn-${b.style}`, `lp-hover-${b.hover}`, className)}
      >
        <span className="lp-lcard-media">
          <PreviewImg src={block.image} onError={img.onError} />
        </span>
        <span className="lp-lcard-body">
          <span className="lp-lcard-text">
            <span className="lp-lcard-title">{title}</span>
            {block.subtitle && <span className="lp-lcard-sub">{block.subtitle}</span>}
            <span className="lp-lcard-host">
              {b.showIcons && <LinkGlyph block={block} className="lp-lcard-glyph" />}
              <span className="truncate">{hostOf(block.url)}</span>
            </span>
          </span>
          <span className="lp-lcard-go" aria-hidden>
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </span>
      </a>
    );
  }

  const thumb = variant === "thumb";
  return (
    <a
      {...linkProps(block, ctx)}
      data-align={b.align}
      data-featured={block.featured}
      data-thumb={thumb || undefined}
      className={cn("lp-btn", `lp-btn-${b.style}`, `lp-hover-${b.hover}`, className)}
    >
      {thumb ? (
        <span className="lp-btn-thumb" aria-hidden>
          <PreviewImg src={block.image} onError={img.onError} />
        </span>
      ) : (
        b.showIcons && (
          <span className="lp-btn-icon" aria-hidden>
            <LinkGlyph block={block} />
          </span>
        )
      )}
      <span className="lp-btn-label">
        <span className="block truncate">{title}</span>
        {block.subtitle && <span className="lp-btn-sub">{block.subtitle}</span>}
      </span>
      {(b.showIcons || thumb) && (
        <span className="lp-btn-end" aria-hidden>
          {b.showIcons && <ArrowUpRight className="h-4 w-4" />}
        </span>
      )}
    </a>
  );
}

export function youtubeEmbed(url: string): string | null {
  try {
    const u = new URL(toHref(url));
    let id = "";
    if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1);
    else if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2];
    else id = u.searchParams.get("v") ?? "";
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

export function spotifyEmbed(url: string): string | null {
  try {
    const u = new URL(toHref(url));
    if (!u.hostname.includes("spotify.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean).filter((p) => !p.startsWith("intl-"));
    if (parts.length < 2) return null;
    return `https://open.spotify.com/embed/${parts[0]}/${parts[1]}`;
  } catch {
    return null;
  }
}

export function BlockView({ block, ctx, className, compact }: { block: Block; ctx: RenderCtx; className?: string; compact?: boolean }) {
  switch (block.type) {
    case "link":
      return <LinkButton block={block} ctx={ctx} className={className} compact={compact} />;
    case "header":
      return (
        <h2 className={cn("lp-section-title", className)} style={{ fontStyle: ctx.design.text.headingItalic ? "italic" : undefined }}>
          {block.title}
        </h2>
      );
    case "text":
      return <p className={cn("lp-bio whitespace-pre-line", className)}>{block.title}</p>;
    case "divider":
      return <hr className={cn("lp-divider", className)} />;
    case "image":
      if (!block.url) return null;
      return (
        <figure className={cn("overflow-hidden", className)} style={{ borderRadius: "var(--lp-tile-radius)" }}>
          <img src={/^(data:|blob:)/i.test(block.url.trim()) ? block.url.trim() : toHref(block.url)} alt={block.title || ""} loading="lazy" className="block w-full object-cover" />
          {block.title && <figcaption className="px-1 pt-2 text-xs lp-muted">{block.title}</figcaption>}
        </figure>
      );
    case "youtube": {
      const src = youtubeEmbed(block.url);
      if (!src) return null;
      return (
        <div className={cn("overflow-hidden", className)} style={{ borderRadius: "var(--lp-tile-radius)" }}>
          <iframe
            src={src}
            title={block.title || "YouTube video"}
            className="aspect-video w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    case "map": {
      if (typeof block.lat !== "number" || typeof block.lng !== "number") return null;
      return (
        <div className={cn("relative h-40 overflow-hidden", className)} style={{ borderRadius: "var(--lp-tile-radius)", color: "var(--lp-accent)" }}>
          <MapView lat={block.lat} lng={block.lng} zoom={block.zoom ?? 11}>
            {block.title && (
              <span className="absolute bottom-2.5 left-2.5 inline-flex max-w-[calc(100%-20px)] items-center gap-1 truncate rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#111] shadow-sm">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{block.title}</span>
              </span>
            )}
          </MapView>
        </div>
      );
    }
    case "spotify": {
      const src = spotifyEmbed(block.url);
      if (!src) return null;
      const compactEmbed = /\/(track|episode)\//.test(src);
      return (
        <iframe
          src={src}
          title={block.title || "Spotify"}
          className={cn("w-full", className)}
          style={{ borderRadius: 14, height: compactEmbed ? 152 : 352 }}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      );
    }
  }
}

export function visibleBlocks(profile: ProfileDoc): Block[] {
  return profile.blocks.filter((b) => b.enabled && (b.type === "divider" || b.title.trim() || b.url.trim()));
}

/** Placeholder shown in the editor preview when there is nothing to show yet. */
export function EmptyLinks({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.preview) return null;
  return (
    <div className={cn("lp-empty", className)}>
      <span className="lp-empty-icon" aria-hidden>
        <ArrowUpRight className="h-4 w-4" />
      </span>
      <span>Your links will appear here</span>
    </div>
  );
}
