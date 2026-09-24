import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import SocialLinks, { SocialItem } from "~/components/social-link";
import { getProvider } from "~/lib/constants";
import { toHref } from "~/lib/profile";
import type { Block, DesignConfig, SocialLink } from "~/lib/types";
import { cn } from "~/lib/utils";
import {
  AvailablePill,
  Avatar,
  Bio,
  BlockView,
  DisplayName,
  EmptyLinks,
  entranceVariants,
  fullNumber,
  Handle,
  hostOf,
  Item,
  linkVariant,
  MetaRow,
  metaItems,
  PreviewImg,
  readableOn,
  StatusLine,
  StatusPill,
  Tags,
  useImage,
  viewsLabel,
  visibleBlocks,
  type RenderCtx,
} from "./parts";
import { BentoGrid } from "./bento";

export interface LayoutProps {
  ctx: RenderCtx;
}

/* ------------------------------------------------------------------ */
/*  Shared shells                                                      */
/* ------------------------------------------------------------------ */

/** Card surface with optional 3D tilt that follows the pointer. */
export const TiltCard = forwardRef<HTMLDivElement, { ctx: RenderCtx; className?: string; children: ReactNode; style?: React.CSSProperties }>(
  function TiltCard({ ctx, className, children, style }, ref) {
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 180, damping: 18 });
    const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 180, damping: 18 });
    const tilt = ctx.design.card.tilt;
    return (
      <motion.div
        ref={ref}
        className={cn("lp-card relative", ctx.design.motion.float && "lp-float", className)}
        style={tilt ? { ...style, rotateX: rx, rotateY: ry, transformPerspective: 900 } : style}
        onPointerMove={
          tilt
            ? (e) => {
                const r = e.currentTarget.getBoundingClientRect();
                mx.set((e.clientX - r.left) / r.width - 0.5);
                my.set((e.clientY - r.top) / r.height - 0.5);
              }
            : undefined
        }
        onPointerLeave={
          tilt
            ? () => {
                mx.set(0);
                my.set(0);
              }
            : undefined
        }
      >
        {children}
      </motion.div>
    );
  }
);

function Stagger({ ctx, children, className, style }: { ctx: RenderCtx; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const { container } = entranceVariants(ctx.design);
  return (
    <motion.div variants={container} initial="hidden" animate="show" className={className} style={style}>
      {children}
    </motion.div>
  );
}

/** In "card" preview mode, pair up consecutive non-featured image links into a 2-up grid. */
function halfFlags(list: Block[], design: DesignConfig): boolean[] {
  if (design.buttons.preview !== "card") return list.map(() => false);
  const flags = list.map((b) => b.type === "link" && !!b.image?.trim() && !b.featured);
  let run: number[] = [];
  const flush = () => {
    if (run.length % 2 === 1) flags[run[run.length - 1]] = false;
    run = [];
  };
  list.forEach((_, i) => (flags[i] ? run.push(i) : flush()));
  flush();
  return flags;
}

function Blocks({ ctx, className, blocks }: { ctx: RenderCtx; className?: string; blocks?: Block[] }) {
  const list = blocks ?? visibleBlocks(ctx.profile);
  if (!list.length) return <EmptyLinks ctx={ctx} className={className} />;
  const halves = halfFlags(list, ctx.design);
  return (
    <div className={cn("lp-links", className)} data-grid={halves.some(Boolean) || undefined}>
      {list.map((b, i) => (
        <Item key={b.id} design={ctx.design} className={cn(halves[i] && "lp-half")}>
          <BlockView block={b} ctx={ctx} compact={halves[i]} />
        </Item>
      ))}
    </div>
  );
}

const socialAsBlock = (s: SocialLink): Block => ({
  id: s.id,
  type: "link",
  title: s.provider,
  url: s.value,
  subtitle: "",
  emoji: "",
  image: "",
  enabled: true,
  featured: false,
});

const liveSocials = (ctx: RenderCtx) =>
  ctx.design.socials.position === "hidden" ? [] : ctx.profile.socials.filter((s) => s.value.trim());

function Socials({ ctx, where, className }: { ctx: RenderCtx; where: "top" | "bottom" | "any"; className?: string }) {
  const { design, profile } = ctx;
  if (design.socials.position === "hidden") return null;
  if (where !== "any" && design.socials.position !== where) return null;
  if (!profile.socials.some((s) => s.value.trim())) return null;
  return (
    <Item design={design}>
      <SocialLinks
        socials={profile.socials}
        variant={design.socials.style}
        className={cn(design.text.align === "center" && "justify-center", className)}
        onOpen={(s) => ctx.onBlockClick(socialAsBlock(s))}
      />
    </Item>
  );
}

const centered = (ctx: RenderCtx) => ctx.design.text.align === "center";

/* ------------------------------------------------------------------ */
/*  Classic — cover banner + overlapping avatar                        */
/* ------------------------------------------------------------------ */

export function Cover({ ctx, className, style }: { ctx: RenderCtx; className?: string; style?: React.CSSProperties }) {
  const { card } = ctx.design;
  if (card.cover === "none") return null;
  const image = card.cover === "image" && card.coverImage;
  return (
    <div
      aria-hidden
      className={cn("lp-cover", className)}
      data-cover={image ? "image" : card.cover === "accent" ? "accent" : "gradient"}
      style={image ? { ...style, backgroundImage: `url("${card.coverImage}")` } : style}
    />
  );
}

export function ClassicLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const hasCover = design.card.cover !== "none";
  const hasAvatar = !design.avatar.hidden;
  const center = centered(ctx);
  const jc = center ? "justify-center" : undefined;
  return (
    <TiltCard ctx={ctx} className="overflow-hidden">
      <Cover ctx={ctx} />
      <Stagger
        ctx={ctx}
        className={cn("flex flex-col gap-4", center && "items-center")}
        style={{ padding: hasCover && hasAvatar ? "0 var(--lp-pad) var(--lp-pad)" : "var(--lp-pad)" }}
      >
        {hasAvatar && (
          <Item design={design} className={cn("flex w-full items-end justify-between gap-3", center && "flex-col items-center")}>
            <Avatar ctx={ctx} style={hasCover ? { marginTop: "calc(var(--lp-avatar) / -2)", position: "relative" } : undefined} />
            {!center && <AvailablePill ctx={ctx} className="mb-1.5" />}
          </Item>
        )}
        <Item design={design} className="flex flex-col gap-1.5">
          <DisplayName ctx={ctx} />
          <Handle ctx={ctx} />
        </Item>
        {profile.bio && (
          <Item design={design} className="max-w-[46ch]">
            <Bio ctx={ctx} />
          </Item>
        )}
        {metaItems(profile).length > 0 && (
          <Item design={design}>
            <MetaRow ctx={ctx} className={jc} />
          </Item>
        )}
        {(profile.status.text || (profile.available && (center || !hasAvatar))) && (
          <Item design={design}>
            <StatusLine ctx={ctx} hideAvailable={!center && hasAvatar} className={jc} />
          </Item>
        )}
        <Socials ctx={ctx} where="top" className="-ml-1.5" />
        {profile.tags.length > 0 && (
          <Item design={design}>
            <Tags ctx={ctx} className={jc} />
          </Item>
        )}
        <Blocks ctx={ctx} className="mt-3 w-full" />
        <Socials ctx={ctx} where="bottom" className="pt-1" />
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Stack — the classic link-in-bio column                             */
/* ------------------------------------------------------------------ */

export function StackLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const center = centered(ctx);
  const jc = center ? "justify-center" : undefined;
  return (
    <TiltCard ctx={ctx} style={{ padding: "var(--lp-pad)" }}>
      <Stagger ctx={ctx} className={cn("flex flex-col gap-4", center && "items-center")}>
        {!design.avatar.hidden && (
          <Item design={design} className={cn("mb-1", center && "lp-halo")}>
            <Avatar ctx={ctx} />
          </Item>
        )}
        <Item design={design} className="flex flex-col gap-1.5">
          <DisplayName ctx={ctx} />
          <Handle ctx={ctx} />
        </Item>
        {(profile.status.text || profile.available) && (
          <Item design={design}>
            <StatusLine ctx={ctx} className={jc} />
          </Item>
        )}
        {profile.bio && (
          <Item design={design} className="max-w-[44ch]">
            <Bio ctx={ctx} />
          </Item>
        )}
        <Socials ctx={ctx} where="top" />
        <Blocks ctx={ctx} className="mt-2 w-full" />
        {metaItems(profile).length > 0 && (
          <Item design={design} className="mt-1">
            <MetaRow ctx={ctx} className={jc} />
          </Item>
        )}
        {profile.tags.length > 0 && (
          <Item design={design}>
            <Tags ctx={ctx} className={jc} />
          </Item>
        )}
        <Socials ctx={ctx} where="bottom" />
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Split — identity column + links column                             */
/* ------------------------------------------------------------------ */

export function SplitLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const hasCover = design.card.cover !== "none";
  const hasAvatar = !design.avatar.hidden;
  const links = visibleBlocks(profile);
  const linkCount = links.filter((b) => b.type === "link").length;
  return (
    <Stagger ctx={ctx} className="grid gap-4 text-left @[640px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @[640px]:items-start">
      <Item design={design} className="@[640px]:sticky @[640px]:top-6">
        <TiltCard ctx={ctx} className="overflow-hidden">
          <Cover ctx={ctx} style={{ height: 96 }} />
          <div
            className="flex flex-col gap-4"
            style={{ padding: hasCover && hasAvatar ? "0 var(--lp-pad) var(--lp-pad)" : "var(--lp-pad)" }}
          >
            {hasAvatar && (
              <div className="flex items-end justify-between gap-3">
                <Avatar ctx={ctx} style={hasCover ? { marginTop: "calc(var(--lp-avatar) / -2)", position: "relative" } : undefined} />
                <AvailablePill ctx={ctx} label="Available" className="mb-1" />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <DisplayName ctx={ctx} />
              <Handle ctx={ctx} />
            </div>
            <StatusLine ctx={ctx} hideAvailable={hasAvatar} />
            <Bio ctx={ctx} />
            <MetaRow ctx={ctx} className="flex-col gap-2" />
            <Tags ctx={ctx} />
            {liveSocials(ctx).length > 0 && (
              <div className="border-t pt-4" style={{ borderColor: "var(--lp-hair)" }}>
                <SocialLinks
                  socials={profile.socials}
                  variant={design.socials.style}
                  className="-ml-1.5"
                  onOpen={(s) => ctx.onBlockClick(socialAsBlock(s))}
                />
              </div>
            )}
          </div>
        </TiltCard>
      </Item>
      <Item design={design}>
        <div className="lp-card flex flex-col gap-4" style={{ padding: "var(--lp-pad)" }}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="lp-heading text-[1.35rem]" style={{ fontStyle: design.text.headingItalic ? "italic" : undefined }}>
              Links
            </p>
            {linkCount > 0 && <span className="font-mono text-xs tabular-nums lp-muted">{String(linkCount).padStart(2, "0")}</span>}
          </div>
          <Blocks ctx={ctx} blocks={links} />
        </div>
      </Item>
    </Stagger>
  );
}

/* ------------------------------------------------------------------ */
/*  Bento — rendered by the dedicated tile system in ./bento           */
/* ------------------------------------------------------------------ */

export function BentoLayout({ ctx }: LayoutProps) {
  return <BentoGrid ctx={ctx} />;
}

/* ------------------------------------------------------------------ */
/*  Editorial — magazine spread with a numbered index                  */
/* ------------------------------------------------------------------ */

function EditorialRow({ block, n, ctx }: { block: Block; n: number; ctx: RenderCtx }) {
  const { design } = ctx;
  const img = useImage(block.image);
  const variant = linkVariant(block, design, img.ok);
  const hair = { borderColor: "var(--lp-hair-strong)" };
  const title = block.title || hostOf(block.url);
  return (
    <a
      href={toHref(block.url)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => ctx.onBlockClick(block)}
      className="group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-start gap-x-3 border-t py-4 transition-[padding] duration-300 hover:pl-2 motion-reduce:transition-none"
      style={hair}
    >
      <span className="pt-[0.55rem] font-mono text-xs tabular-nums lp-muted">{String(n).padStart(2, "0")}</span>
      <span className="min-w-0">
        <span className={cn("lp-heading block text-balance text-[1.55rem] !leading-[1.1]", block.featured && "italic")}>
          {design.buttons.showIcons && block.emoji && variant === "button" && <span className="mr-2 not-italic">{block.emoji}</span>}
          {title}
        </span>
        {block.subtitle && <span className="mt-1 block text-[13.5px] lp-muted">{block.subtitle}</span>}
      </span>
      <span className="flex items-center gap-3 pt-1.5 text-xs lp-muted transition-colors group-hover:text-[color:var(--lp-text)]">
        {variant === "thumb" ? (
          <span className="block h-11 w-16 overflow-hidden" style={{ borderRadius: 4 }}>
            <PreviewImg
              src={block.image}
              onError={img.onError}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
            />
          </span>
        ) : (
          <span className="hidden @[480px]:inline">{hostOf(block.url)}</span>
        )}
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
      {variant === "card" && (
        <span className="col-span-2 col-start-2 mt-3 block aspect-[2.2/1] overflow-hidden" style={{ borderRadius: "max(2px, calc(var(--lp-tile-radius) * 0.4))" }}>
          <PreviewImg
            src={block.image}
            onError={img.onError}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </span>
      )}
    </a>
  );
}

export function EditorialLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const blocks = visibleBlocks(profile);
  let n = 0;
  const hair = { borderColor: "var(--lp-hair-strong)" };
  const socials = liveSocials(ctx);
  const byline = [profile.pronouns, profile.work, profile.location].filter(Boolean);
  return (
    <TiltCard ctx={ctx} style={{ padding: "var(--lp-pad)" }}>
      <Stagger ctx={ctx} className="flex flex-col gap-6 text-left">
        <Item design={design} className="flex items-center justify-between gap-3 border-b pb-3" style={hair}>
          <span className="flex min-w-0 items-center gap-3">
            <Avatar ctx={ctx} size={34} className="!shadow-none" />
            <span className="lp-eyebrow truncate">@{profile.username}</span>
          </span>
          <span className="lp-eyebrow shrink-0">Est. {new Date(profile.createdAt).getFullYear()}</span>
        </Item>
        <Item design={design}>
          <DisplayName ctx={ctx} italicLast className="!leading-[0.95]" />
        </Item>
        {profile.bio && (
          <Item design={design}>
            <p className="lp-heading max-w-[36ch] whitespace-pre-line text-balance text-[1.3rem] !leading-snug" style={{ letterSpacing: "-0.005em" }}>
              {profile.bio}
            </p>
          </Item>
        )}
        {(byline.length > 0 || profile.status.text || profile.available) && (
          <Item design={design} className="flex flex-col gap-3">
            {byline.length > 0 && (
              <p className="text-sm lp-muted">
                {byline.map((b, i) => (
                  <span key={b}>
                    {i > 0 && <span className="lp-dot" aria-hidden />}
                    {b}
                  </span>
                ))}
              </p>
            )}
            <StatusLine ctx={ctx} />
          </Item>
        )}

        <div className="mt-2">
          <Item design={design} className="mb-2 flex items-baseline justify-between">
            <p className="lp-eyebrow">Index</p>
            {blocks.length > 0 && <p className="lp-eyebrow tabular-nums">{String(blocks.filter((b) => b.type === "link").length).padStart(2, "0")} entries</p>}
          </Item>
          {blocks.map((b) => {
            if (b.type === "link") {
              n += 1;
              return (
                <Item key={b.id} design={design}>
                  <EditorialRow block={b} n={n} ctx={ctx} />
                </Item>
              );
            }
            if (b.type === "header") {
              return (
                <Item key={b.id} design={design}>
                  <p className="lp-eyebrow mb-1 mt-8 border-b pb-2" style={hair}>
                    {b.title}
                  </p>
                </Item>
              );
            }
            return (
              <Item key={b.id} design={design} className="py-3">
                <BlockView block={b} ctx={ctx} />
              </Item>
            );
          })}
          {blocks.length > 0 ? <div className="border-t" style={hair} /> : <EmptyLinks ctx={ctx} />}
        </div>

        {socials.length > 0 && (
          <Item design={design} className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm">
            <span className="lp-eyebrow">Elsewhere</span>
            {socials.map((s) => (
              <SocialItem
                key={s.id}
                social={s}
                variant="bare"
                onOpen={(so) => ctx.onBlockClick(socialAsBlock(so))}
                className="underline decoration-[color:var(--lp-hair-strong)] underline-offset-4 transition-colors hover:decoration-current"
              >
                {getProvider(s.provider).label}
              </SocialItem>
            ))}
          </Item>
        )}
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Minimal — words and arrows                                         */
/* ------------------------------------------------------------------ */

function MinimalRow({ block, ctx }: { block: Block; ctx: RenderCtx }) {
  const { design } = ctx;
  const img = useImage(block.image);
  const variant = linkVariant(block, design, img.ok);
  const center = centered(ctx);
  return (
    <a
      href={toHref(block.url)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => ctx.onBlockClick(block)}
      className={cn("group flex items-center gap-3 py-2.5 text-[17px]", center && "justify-center")}
    >
      {variant !== "button" ? (
        <span className="block h-7 w-7 shrink-0 overflow-hidden rounded-md" style={{ boxShadow: "0 0 0 1px var(--lp-hair)" }}>
          <PreviewImg src={block.image} onError={img.onError} className="h-full w-full object-cover" />
        </span>
      ) : (
        design.buttons.showIcons && block.emoji && <span aria-hidden className="w-7 shrink-0 text-center">{block.emoji}</span>
      )}
      <span className="min-w-0 truncate underline decoration-transparent decoration-1 underline-offset-[5px] transition-colors group-hover:decoration-current">
        {block.title || hostOf(block.url)}
      </span>
      <span className="lp-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden>
        →
      </span>
    </a>
  );
}

export function MinimalLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const center = centered(ctx);
  const blocks = visibleBlocks(profile);
  return (
    <div style={{ padding: "var(--lp-pad) 4px" }}>
      <Stagger ctx={ctx} className={cn("flex flex-col gap-6", center && "items-center")}>
        {!design.avatar.hidden && (
          <Item design={design}>
            <Avatar ctx={ctx} size={60} />
          </Item>
        )}
        <Item design={design} className="flex flex-col gap-2">
          <DisplayName ctx={ctx} style={{ fontSize: "clamp(1.8rem, 7cqi, 2.3rem)" }} />
          <Handle ctx={ctx} />
          {profile.bio && <Bio ctx={ctx} className="mt-2 max-w-[42ch]" />}
        </Item>
        <div className="flex w-full flex-col border-t pt-3" style={{ borderColor: "var(--lp-hair)" }}>
          {blocks.map((b) =>
            b.type === "link" ? (
              <Item key={b.id} design={design}>
                <MinimalRow block={b} ctx={ctx} />
              </Item>
            ) : (
              <Item key={b.id} design={design} className="py-2">
                <BlockView block={b} ctx={ctx} />
              </Item>
            )
          )}
          {blocks.length === 0 && <EmptyLinks ctx={ctx} />}
        </div>
        {metaItems(profile).length > 0 && (
          <Item design={design}>
            <MetaRow ctx={ctx} className={center ? "justify-center" : undefined} />
          </Item>
        )}
        <Socials ctx={ctx} where="any" className="-ml-1.5" />
      </Stagger>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Terminal — a shell session                                         */
/* ------------------------------------------------------------------ */

export function TerminalLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const prompt = (cmd: string) => (
    <p>
      <span className="lp-accent">{profile.username}@linker-profile</span>
      <span className="lp-muted">:~$ </span>
      {cmd}
    </p>
  );
  let n = 0;
  const meta = metaItems(profile);
  const socials = liveSocials(ctx);
  const since = new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  return (
    <TiltCard ctx={ctx} className="overflow-hidden text-left">
      <div className="relative flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: "var(--lp-border-color)" }}>
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="pointer-events-none absolute inset-x-16 truncate text-center text-xs lp-muted">
          {profile.username}@linker-profile: ~ — zsh
        </span>
      </div>
      <Stagger ctx={ctx} className="flex flex-col gap-4 text-[13.5px] leading-relaxed" style={{ padding: "var(--lp-pad)" }}>
        <Item design={design} className="flex items-center gap-4">
          <Avatar ctx={ctx} size={60} style={{ boxShadow: "0 0 0 1px color-mix(in srgb, var(--lp-accent) 45%, transparent)" }} />
          <div className="min-w-0">
            {prompt("whoami")}
            <p className="text-[17px] font-semibold tracking-[-0.01em]">
              {profile.displayName}
              {profile.pronouns && <span className="font-normal lp-muted"> ({profile.pronouns})</span>}
            </p>
          </div>
        </Item>
        {profile.bio && (
          <Item design={design}>
            {prompt("cat bio.txt")}
            <p className="whitespace-pre-line" style={{ color: "var(--lp-bio-color)" }}>
              {profile.bio}
            </p>
          </Item>
        )}
        {(profile.status.text || profile.available) && (
          <Item design={design}>
            {prompt("status")}
            {profile.available && (
              <p>
                <span className="lp-accent">●</span> open to work
              </p>
            )}
            {profile.status.text && (
              <p>
                <span className="lp-muted">›</span> {profile.status.emoji && `${profile.status.emoji} `}
                {profile.status.text}
              </p>
            )}
          </Item>
        )}
        {meta.length > 0 && (
          <Item design={design}>
            {prompt("env | grep ME_")}
            {meta.map((m) => (
              <p key={m.key} className="truncate">
                <span className="lp-muted">ME_{m.key.toUpperCase()}=</span>&quot;{m.label}&quot;
              </p>
            ))}
          </Item>
        )}
        <Item design={design} className="flex flex-col">
          {prompt("ls ./links")}
          {visibleBlocks(profile).map((b) => {
            if (b.type !== "link") {
              return (
                <div key={b.id} className="py-1">
                  {b.type === "header" ? <p className="lp-accent"># {b.title}</p> : <BlockView block={b} ctx={ctx} />}
                </div>
              );
            }
            n += 1;
            return (
              <a
                key={b.id}
                href={toHref(b.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => ctx.onBlockClick(b)}
                className="group -mx-2 flex items-center gap-3 rounded px-2 py-1 transition-colors hover:bg-[color:var(--lp-accent)] hover:text-[color:var(--lp-card-solid)]"
              >
                <span className="lp-muted group-hover:text-inherit">[{String(n).padStart(2, "0")}]</span>
                <span className="min-w-0 flex-1 truncate">
                  {design.buttons.showIcons && b.emoji && `${b.emoji} `}
                  {b.title || hostOf(b.url)}
                  {b.featured && <span className="lp-accent group-hover:text-inherit"> *</span>}
                </span>
                <span className="hidden shrink-0 text-xs opacity-60 @[420px]:inline">→ {hostOf(b.url)}</span>
              </a>
            );
          })}
          {n === 0 && <p className="lp-muted">total 0</p>}
        </Item>
        {socials.length > 0 && (
          <Item design={design}>
            {prompt("ls ./elsewhere")}
            <div className="flex flex-wrap gap-x-4">
              {socials.map((s) => (
                <SocialItem
                  key={s.id}
                  social={s}
                  variant="bare"
                  onOpen={(so) => ctx.onBlockClick(socialAsBlock(so))}
                  className="hover:underline"
                >
                  {getProvider(s.provider).value}/
                </SocialItem>
              ))}
            </div>
          </Item>
        )}
        {design.extras.showViews && (
          <Item design={design}>
            {prompt("uptime")}
            <p title={`${fullNumber(ctx.views)} profile ${viewsLabel(ctx.views)}`}>
              <span className="lp-muted">up since {since},</span> <span className="lp-accent">{fullNumber(ctx.views)}</span>{" "}
              <span className="lp-muted">{ctx.views === 1 ? "visitor" : "visitors"}</span>
            </p>
          </Item>
        )}
        <Item design={design}>
          <p className="lp-caret">
            <span className="lp-accent">{profile.username}@linker-profile</span>
            <span className="lp-muted">:~$</span>
          </p>
        </Item>
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Badge — conference lanyard ID                                      */
/* ------------------------------------------------------------------ */

function barcode(seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const bars: number[] = [];
  for (let i = 0; i < 46; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    bars.push(1 + (Math.abs(h) % 3));
  }
  return bars;
}

export function BadgeLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const year = new Date(profile.createdAt).getFullYear();
  return (
    <div className="flex flex-col items-center">
      {/* lanyard strap + clip */}
      <div className="lp-strap" aria-hidden />
      <div className="lp-clip" aria-hidden />
      <TiltCard ctx={ctx} className="w-full overflow-hidden text-center">
        <div
          className="relative flex items-center justify-between px-5 pb-3 pt-5 text-[10px] font-semibold uppercase tracking-[0.22em]"
          style={{
            background: "linear-gradient(135deg, var(--lp-accent), color-mix(in srgb, var(--lp-accent) 82%, #000))",
            color: readableOn(design.text.accent),
          }}
        >
          <span>Linker Profile Pass</span>
          <span
            className="absolute left-1/2 top-2 h-2.5 w-14 -translate-x-1/2 rounded-full"
            style={{ background: "var(--lp-card-solid)", boxShadow: "inset 0 1px 2px rgba(0,0,0,.35)" }}
          />
          <span className="tabular-nums">{year}</span>
        </div>
        <Stagger ctx={ctx} className="flex w-full flex-col items-center gap-4" style={{ padding: "var(--lp-pad)" }}>
          {!design.avatar.hidden && (
            <Item design={design}>
              <Avatar ctx={ctx} />
            </Item>
          )}
          <Item design={design} className="flex flex-col items-center gap-1.5">
            <DisplayName ctx={ctx} />
            {profile.work && <p className="text-[12.5px] font-semibold uppercase tracking-[0.16em] lp-accent">{profile.work}</p>}
            {(profile.location || profile.pronouns) && (
              <p className="text-sm lp-muted">
                {[profile.location, profile.pronouns].filter(Boolean).map((x, i) => (
                  <span key={x}>
                    {i > 0 && <span className="lp-dot" aria-hidden />}
                    {x}
                  </span>
                ))}
              </p>
            )}
          </Item>
          {(profile.available || profile.status.text) && (
            <Item design={design} className="flex flex-wrap justify-center gap-2">
              <AvailablePill ctx={ctx} />
              <StatusPill ctx={ctx} />
            </Item>
          )}
          {profile.bio && (
            <Item design={design} className="max-w-[36ch]">
              <Bio ctx={ctx} />
            </Item>
          )}
          <Socials ctx={ctx} where="top" className="justify-center" />
          <Blocks ctx={ctx} className="mt-1 w-full text-left" />
          <Socials ctx={ctx} where="bottom" className="justify-center" />
          <Item design={design} className="relative mt-2 flex w-full flex-col items-center gap-2 pt-5">
            {/* perforated tear line with punched notches */}
            <span className="absolute inset-x-0 top-0 border-t-2 border-dashed" style={{ borderColor: "var(--lp-hair-strong)" }} aria-hidden />
            <div className="flex h-11 items-stretch gap-[2px]" aria-hidden>
              {barcode(profile.username).map((w, i) => (
                <span key={i} style={{ width: w, background: i % 2 ? "transparent" : "var(--lp-text)" }} />
              ))}
            </div>
            <p className="font-mono text-[11px] tracking-[0.3em] lp-muted">@{profile.username.toUpperCase()}</p>
          </Item>
        </Stagger>
      </TiltCard>
    </div>
  );
}
