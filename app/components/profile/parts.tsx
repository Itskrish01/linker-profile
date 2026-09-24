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
import type { ReactNode } from "react";
import { initials, toHref } from "~/lib/profile";
import type { Block, DesignConfig, ProfileDoc } from "~/lib/types";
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

export function Item({ children, className, design }: { children: ReactNode; className?: string; design: DesignConfig }) {
  const { item } = entranceVariants(design);
  return (
    <motion.div variants={item} className={className}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Identity                                                           */
/* ------------------------------------------------------------------ */

export function Avatar({ ctx, className, style, size }: { ctx: RenderCtx; className?: string; style?: React.CSSProperties; size?: number }) {
  const { profile, design } = ctx;
  if (design.avatar.hidden) return null;
  if (size) style = { ...style, ["--lp-avatar" as string]: `${size}px` };
  const shape = `lp-avatar lp-avatar-${design.avatar.shape}`;
  if (!profile.avatarUrl) {
    return (
      <div
        className={cn(shape, "grid place-items-center select-none", className)}
        style={{ ...style, fontFamily: "var(--lp-heading)", fontSize: "calc(var(--lp-avatar) * 0.36)", color: "var(--lp-text)" }}
        aria-hidden
      >
        {initials(profile.displayName)}
      </div>
    );
  }
  return <img src={profile.avatarUrl} alt={profile.displayName} className={cn(shape, className)} style={style} />;
}

export function DisplayName({
  ctx,
  className,
  italicLast,
  as: Tag = "h1",
}: {
  ctx: RenderCtx;
  className?: string;
  italicLast?: boolean;
  as?: "h1" | "h2";
}) {
  const { profile, design } = ctx;
  const words = profile.displayName.trim().split(/\s+/);
  const last = words.length > 1 && italicLast ? words.pop() : null;
  return (
    <Tag
      className={cn("lp-heading", className)}
      style={{ fontSize: "var(--lp-name-size)", fontStyle: design.text.headingItalic ? "italic" : undefined }}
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
          className="ml-2 inline-block h-[0.5em] w-[0.5em] -translate-y-[0.1em] align-middle"
          style={{ color: "var(--lp-accent)" }}
        />
      )}
    </Tag>
  );
}

export function StatusLine({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const { profile } = ctx;
  if (!profile.status.text && !profile.available) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {profile.available && (
        <span className="lp-chip">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Available for work
        </span>
      )}
      {profile.status.text && (
        <span className="lp-chip">
          {profile.status.emoji && <span aria-hidden>{profile.status.emoji}</span>}
          {profile.status.text}
        </span>
      )}
    </div>
  );
}

export function Bio({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.profile.bio) return null;
  return <p className={cn("whitespace-pre-line text-[15px] leading-relaxed lp-muted", className)}>{ctx.profile.bio}</p>;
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

export function MetaChips({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const items = metaItems(ctx.profile);
  if (!items.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((m) =>
        m.href ? (
          <a key={m.key} href={m.href} target="_blank" rel="noopener noreferrer" className="lp-chip hover:opacity-80">
            {m.icon}
            <span className="max-w-[16rem] truncate">{m.label}</span>
          </a>
        ) : (
          <span key={m.key} className="lp-chip">
            {m.icon}
            <span className="max-w-[16rem] truncate">{m.label}</span>
          </span>
        )
      )}
    </div>
  );
}

export function Tags({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.profile.tags.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {ctx.profile.tags.map((t) => (
        <span
          key={t}
          className="rounded-full px-2.5 py-1 text-xs"
          style={{ boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--lp-text) 16%, transparent)" }}
        >
          #{t}
        </span>
      ))}
    </div>
  );
}

export function ViewsBadge({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  if (!ctx.design.extras.showViews) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs lp-muted", className)} title={`${ctx.views} profile views`}>
      <Eye className="h-3.5 w-3.5" />
      {formattedNumber(ctx.views)} {ctx.views === 1 ? "view" : "views"}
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
  const host = hostOf(url);
  if (!host || host === "#") return null;
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
      alt=""
      loading="lazy"
      className={cn("h-5 w-5 rounded-[5px]", className)}
    />
  );
}

export function LinkButton({ block, ctx, className }: { block: Block; ctx: RenderCtx; className?: string }) {
  const { design } = ctx;
  const b = design.buttons;
  return (
    <a
      href={toHref(block.url)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => ctx.onBlockClick(block)}
      data-align={b.align}
      data-featured={block.featured}
      className={cn("lp-btn", `lp-btn-${b.style}`, `lp-hover-${b.hover}`, className)}
    >
      {b.showIcons && (
        <span className="lp-btn-icon" aria-hidden>
          {block.emoji ? block.emoji : <Favicon url={block.url} />}
        </span>
      )}
      <span className="lp-btn-label">
        <span className="block truncate">{block.title || hostOf(block.url)}</span>
        {block.subtitle && <span className="block truncate text-[12.5px] font-normal opacity-70">{block.subtitle}</span>}
      </span>
      {b.showIcons && <ArrowUpRight className="lp-btn-end h-4 w-4" aria-hidden />}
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

export function BlockView({ block, ctx, className }: { block: Block; ctx: RenderCtx; className?: string }) {
  switch (block.type) {
    case "link":
      return <LinkButton block={block} ctx={ctx} className={className} />;
    case "header":
      return (
        <h2 className={cn("lp-heading pt-3 text-[1.35rem]", className)} style={{ fontStyle: ctx.design.text.headingItalic ? "italic" : undefined }}>
          {block.title}
        </h2>
      );
    case "text":
      return <p className={cn("whitespace-pre-line text-[15px] leading-relaxed", className)}>{block.title}</p>;
    case "divider":
      return (
        <hr
          className={cn("my-2 border-0 h-px", className)}
          style={{ background: "color-mix(in srgb, var(--lp-text) 14%, transparent)" }}
        />
      );
    case "image":
      if (!block.url) return null;
      return (
        <figure className={cn("overflow-hidden", className)} style={{ borderRadius: "var(--lp-tile-radius)" }}>
          <img src={toHref(block.url)} alt={block.title || ""} loading="lazy" className="block w-full object-cover" />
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
    case "spotify": {
      const src = spotifyEmbed(block.url);
      if (!src) return null;
      const compact = /\/(track|episode)\//.test(src);
      return (
        <iframe
          src={src}
          title={block.title || "Spotify"}
          className={cn("w-full", className)}
          style={{ borderRadius: 14, height: compact ? 152 : 352 }}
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
