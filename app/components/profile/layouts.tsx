import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Briefcase, MapPin } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import SocialLinks, { SocialItem } from "~/components/social-link";
import { getProvider } from "~/lib/constants";
import { toHref } from "~/lib/profile";
import type { Block } from "~/lib/types";
import { cn } from "~/lib/utils";
import {
  Avatar,
  Bio,
  BlockView,
  DisplayName,
  entranceVariants,
  Favicon,
  hostOf,
  Item,
  MetaChips,
  metaItems,
  StatusLine,
  Tags,
  ViewsBadge,
  visibleBlocks,
  type RenderCtx,
} from "./parts";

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

function Stagger({ ctx, children, className }: { ctx: RenderCtx; children: ReactNode; className?: string }) {
  const { container } = entranceVariants(ctx.design);
  return (
    <motion.div variants={container} initial="hidden" animate="show" className={className}>
      {children}
    </motion.div>
  );
}

function Blocks({ ctx, className, blocks }: { ctx: RenderCtx; className?: string; blocks?: Block[] }) {
  const list = blocks ?? visibleBlocks(ctx.profile);
  if (!list.length) return null;
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {list.map((b) => (
        <Item key={b.id} design={ctx.design}>
          <BlockView block={b} ctx={ctx} />
        </Item>
      ))}
    </div>
  );
}

function Socials({ ctx, where, className }: { ctx: RenderCtx; where: "top" | "bottom"; className?: string }) {
  const { design, profile } = ctx;
  if (design.socials.position !== where) return null;
  return (
    <Item design={design}>
      <SocialLinks
        socials={profile.socials}
        variant={design.socials.style}
        className={cn(design.text.align === "center" && "justify-center", className)}
        onOpen={(s) => ctx.onBlockClick({ id: s.id, type: "link", title: s.provider, url: s.value, subtitle: "", emoji: "", image: "", enabled: true, featured: false })}
      />
    </Item>
  );
}

const centered = (ctx: RenderCtx) => ctx.design.text.align === "center";

/* ------------------------------------------------------------------ */
/*  Classic — cover banner + overlapping avatar                        */
/* ------------------------------------------------------------------ */

export function Cover({ ctx, className }: { ctx: RenderCtx; className?: string }) {
  const { card } = ctx.design;
  if (card.cover === "none") return null;
  const style: React.CSSProperties =
    card.cover === "image" && card.coverImage
      ? { backgroundImage: `url("${card.coverImage}")`, backgroundSize: "cover", backgroundPosition: "center" }
      : card.cover === "accent"
        ? { background: "var(--lp-accent)" }
        : { backgroundImage: "linear-gradient(120deg, var(--lp-cover-from), var(--lp-cover-via), var(--lp-cover-to))" };
  return <div className={cn("h-32 @md:h-40", className)} style={style} />;
}

export function ClassicLayout({ ctx }: LayoutProps) {
  const { design } = ctx;
  const hasCover = design.card.cover !== "none";
  const center = centered(ctx);
  return (
    <TiltCard ctx={ctx} className="overflow-hidden">
      <Cover ctx={ctx} />
      <Stagger ctx={ctx} className="relative flex flex-col gap-4" >
        <div style={{ padding: "0 var(--lp-pad) var(--lp-pad)" }} className="flex flex-col gap-4">
          <Item design={design} className={cn("flex items-end justify-between gap-3", center && "flex-col items-center")}>
            <Avatar
              ctx={ctx}
              style={{ marginTop: hasCover && !design.avatar.hidden ? "calc(var(--lp-avatar) / -2)" : "var(--lp-pad)" }}
            />
            {!center && <ViewsBadge ctx={ctx} className="mb-1" />}
          </Item>
          <Item design={design} className="flex flex-col gap-1.5" >
            <DisplayName ctx={ctx} />
            {ctx.profile.pronouns && <p className="text-sm lp-muted">{ctx.profile.pronouns} · @{ctx.profile.username}</p>}
            {!ctx.profile.pronouns && <p className="text-sm lp-muted">@{ctx.profile.username}</p>}
          </Item>
          <Item design={design}>
            <StatusLine ctx={ctx} className={cn(center && "justify-center")} />
          </Item>
          <Item design={design}>
            <Bio ctx={ctx} />
          </Item>
          <Item design={design}>
            <MetaChips ctx={ctx} className={cn(center && "justify-center")} />
          </Item>
          <Socials ctx={ctx} where="top" />
          <Item design={design}>
            <Tags ctx={ctx} className={cn(center && "justify-center")} />
          </Item>
          <Blocks ctx={ctx} className="mt-2" />
          <Socials ctx={ctx} where="bottom" className="pt-2" />
          {center && (
            <Item design={design} className="flex justify-center">
              <ViewsBadge ctx={ctx} />
            </Item>
          )}
        </div>
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Stack — the classic link-in-bio column                             */
/* ------------------------------------------------------------------ */

export function StackLayout({ ctx }: LayoutProps) {
  const { design } = ctx;
  const center = centered(ctx);
  return (
    <TiltCard ctx={ctx} style={{ padding: "var(--lp-pad)" }}>
      <Stagger ctx={ctx} className={cn("flex flex-col gap-4", center && "items-center")}>
        <Item design={design}>
          <Avatar ctx={ctx} />
        </Item>
        <Item design={design} className="flex flex-col gap-1">
          <DisplayName ctx={ctx} />
          <p className="text-sm lp-muted">@{ctx.profile.username}{ctx.profile.pronouns && ` · ${ctx.profile.pronouns}`}</p>
        </Item>
        <Item design={design}>
          <StatusLine ctx={ctx} className={cn(center && "justify-center")} />
        </Item>
        <Item design={design} className="max-w-[46ch]">
          <Bio ctx={ctx} />
        </Item>
        <Socials ctx={ctx} where="top" />
        <Blocks ctx={ctx} className="mt-2 w-full" />
        <Item design={design}>
          <MetaChips ctx={ctx} className={cn(center && "justify-center")} />
        </Item>
        <Item design={design}>
          <Tags ctx={ctx} className={cn(center && "justify-center")} />
        </Item>
        <Socials ctx={ctx} where="bottom" />
        <Item design={design}>
          <ViewsBadge ctx={ctx} />
        </Item>
      </Stagger>
    </TiltCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Split — identity column + links column                             */
/* ------------------------------------------------------------------ */

export function SplitLayout({ ctx }: LayoutProps) {
  const { design } = ctx;
  return (
    <Stagger ctx={ctx} className="grid gap-4 @[640px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @[640px]:items-start">
      <Item design={design} className="@[640px]:sticky @[640px]:top-6">
        <TiltCard ctx={ctx} className="overflow-hidden">
          <Cover ctx={ctx} className="!h-24" />
          <div className="flex flex-col gap-4" style={{ padding: "var(--lp-pad)" }}>
            <Avatar ctx={ctx} style={design.card.cover !== "none" ? { marginTop: "calc(var(--lp-pad) * -1 - var(--lp-avatar) / 2)" } : undefined} />
            <div className="flex flex-col gap-1">
              <DisplayName ctx={ctx} />
              <p className="text-sm lp-muted">@{ctx.profile.username}{ctx.profile.pronouns && ` · ${ctx.profile.pronouns}`}</p>
            </div>
            <StatusLine ctx={ctx} />
            <Bio ctx={ctx} />
            <MetaChips ctx={ctx} />
            <Tags ctx={ctx} />
            {design.socials.position !== "hidden" && (
              <SocialLinks socials={ctx.profile.socials} variant={design.socials.style} />
            )}
            <ViewsBadge ctx={ctx} />
          </div>
        </TiltCard>
      </Item>
      <Item design={design}>
        <div className="lp-card flex flex-col gap-3" style={{ padding: "var(--lp-pad)" }}>
          <p className="text-xs uppercase tracking-[0.14em] lp-muted">Links</p>
          <Blocks ctx={ctx} />
        </div>
      </Item>
    </Stagger>
  );
}

/* ------------------------------------------------------------------ */
/*  Bento — everything is a tile                                       */
/* ------------------------------------------------------------------ */

export function BentoLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const blocks = visibleBlocks(profile);
  const tile = "lp-tile relative overflow-hidden";
  const pad = { padding: "calc(var(--lp-pad) * 0.8)" };
  return (
    <Stagger ctx={ctx} className="grid grid-cols-2 gap-3 @[640px]:grid-cols-4">
      <Item design={design} className={cn(tile, "col-span-2 row-span-2 flex flex-col justify-between gap-6")}>
        <div style={pad} className="flex h-full flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <Avatar ctx={ctx} />
            <ViewsBadge ctx={ctx} />
          </div>
          <div className="flex flex-col gap-2">
            <DisplayName ctx={ctx} />
            <Bio ctx={ctx} />
          </div>
        </div>
      </Item>

      {(profile.status.text || profile.available) && (
        <Item design={design} className={cn(tile, "col-span-2 flex items-center gap-4")}>
          <div style={pad} className="flex items-center gap-4">
            <span className="text-4xl" aria-hidden>{profile.status.emoji || "🟢"}</span>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] lp-muted">{profile.available ? "Available for work" : "Now"}</p>
              <p className="text-[15px] font-480">{profile.status.text}</p>
            </div>
          </div>
        </Item>
      )}

      {profile.location && (
        <Item design={design} className={cn(tile, "flex flex-col justify-between aspect-square")}>
          <div style={pad} className="flex h-full flex-col justify-between">
            <MapPin className="h-6 w-6 lp-accent" />
            <div>
              <p className="text-xs lp-muted">Based in</p>
              <p className="text-[15px] font-480 leading-tight">{profile.location}</p>
            </div>
          </div>
        </Item>
      )}
      {profile.work && (
        <Item design={design} className={cn(tile, "flex flex-col justify-between aspect-square")}>
          <div style={pad} className="flex h-full flex-col justify-between">
            <Briefcase className="h-6 w-6 lp-accent" />
            <div>
              <p className="text-xs lp-muted">Working on</p>
              <p className="text-[15px] font-480 leading-tight">{profile.work}</p>
            </div>
          </div>
        </Item>
      )}

      {design.socials.position !== "hidden" &&
        profile.socials
          .filter((s) => s.value.trim())
          .map((s) => {
            const p = getProvider(s.provider);
            return (
              <Item key={s.id} design={design} className={cn(tile, "aspect-square")}>
                <SocialItem social={s} variant="bare" className="flex h-full w-full flex-col justify-between transition-transform hover:scale-[1.02]">
                  <div style={pad} className="flex h-full w-full flex-col justify-between">
                    <p.Icon className="h-8 w-8" />
                    <span className="text-sm font-480">{p.label}</span>
                  </div>
                </SocialItem>
              </Item>
            );
          })}

      {blocks.map((b) => {
        if (b.type === "link") {
          return (
            <Item key={b.id} design={design} className={cn(tile, "col-span-2", b.featured && "row-span-2")}>
              <a
                href={toHref(b.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => ctx.onBlockClick(b)}
                className={cn("group flex h-full flex-col justify-between gap-6", `lp-hover-${design.buttons.hover}`)}
                style={pad}
              >
                <div className="flex items-start justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl text-2xl" style={{ background: "color-mix(in srgb, var(--lp-text) 6%, transparent)" }}>
                    {b.emoji || <Favicon url={b.url} className="h-6 w-6" />}
                  </span>
                  <ArrowUpRight className="h-5 w-5 opacity-50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </div>
                <div>
                  <p className={cn("font-480 leading-snug", b.featured ? "lp-heading text-3xl" : "text-[15px]")}>{b.title || hostOf(b.url)}</p>
                  <p className="mt-0.5 truncate text-xs lp-muted">{b.subtitle || hostOf(b.url)}</p>
                </div>
              </a>
            </Item>
          );
        }
        if (b.type === "header") {
          return (
            <Item key={b.id} design={design} className="col-span-full pt-4">
              <BlockView block={b} ctx={ctx} />
            </Item>
          );
        }
        if (b.type === "divider") return null;
        return (
          <Item key={b.id} design={design} className={cn(tile, b.type === "text" ? "col-span-2" : "col-span-full @[640px]:col-span-2")}>
            <div style={b.type === "text" ? pad : undefined}>
              <BlockView block={b} ctx={ctx} />
            </div>
          </Item>
        );
      })}
    </Stagger>
  );
}

/* ------------------------------------------------------------------ */
/*  Editorial — magazine spread with a numbered index                  */
/* ------------------------------------------------------------------ */

export function EditorialLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const blocks = visibleBlocks(profile);
  let n = 0;
  const hair = { borderColor: "color-mix(in srgb, var(--lp-text) 14%, transparent)" };
  return (
    <TiltCard ctx={ctx} style={{ padding: "var(--lp-pad)" }}>
      <Stagger ctx={ctx} className="flex flex-col gap-6 text-left">
        <Item design={design} className="flex items-center justify-between gap-3 border-b pb-3 text-xs uppercase tracking-[0.16em] lp-muted" >
          <span className="flex items-center gap-3" style={hair}>
            <Avatar ctx={ctx} size={36} className="!shadow-none" />
            Linker — @{profile.username}
          </span>
          <ViewsBadge ctx={ctx} className="normal-case tracking-normal" />
        </Item>
        <Item design={design}>
          <DisplayName ctx={ctx} italicLast className="text-balance !leading-[0.95]" />
        </Item>
        {profile.bio && (
          <Item design={design}>
            <p className="lp-heading max-w-[40ch] whitespace-pre-line text-[1.3rem] !leading-snug" style={{ letterSpacing: "-0.005em" }}>
              {profile.bio}
            </p>
          </Item>
        )}
        <Item design={design}>
          <p className="text-sm lp-muted">
            {[profile.pronouns, profile.work, profile.location].filter(Boolean).join("  ·  ")}
          </p>
        </Item>
        <Item design={design}>
          <StatusLine ctx={ctx} />
        </Item>

        <div className="mt-2">
          <Item design={design}>
            <p className="mb-2 text-xs uppercase tracking-[0.16em] lp-muted">Index</p>
          </Item>
          {blocks.map((b) => {
            if (b.type === "link") {
              n += 1;
              return (
                <Item key={b.id} design={design}>
                  <a
                    href={toHref(b.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => ctx.onBlockClick(b)}
                    className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 border-t py-4 transition-[padding] hover:pl-2"
                    style={hair}
                  >
                    <span className="font-mono text-xs lp-muted">{String(n).padStart(2, "0")}</span>
                    <span className={cn("lp-heading text-[1.6rem] !leading-tight", b.featured && "italic")}>
                      {b.emoji && <span className="mr-2 not-italic">{b.emoji}</span>}
                      {b.title || hostOf(b.url)}
                    </span>
                    <span className="flex items-center gap-1 text-xs lp-muted group-hover:text-[color:var(--lp-text)]">
                      <span className="hidden @[480px]:inline">{hostOf(b.url)}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </a>
                </Item>
              );
            }
            if (b.type === "header") {
              return (
                <Item key={b.id} design={design}>
                  <p className="mb-1 mt-8 border-b pb-2 text-xs uppercase tracking-[0.16em] lp-muted" style={hair}>{b.title}</p>
                </Item>
              );
            }
            return (
              <Item key={b.id} design={design} className="py-3">
                <BlockView block={b} ctx={ctx} />
              </Item>
            );
          })}
          {blocks.length > 0 && <div className="border-t" style={hair} />}
        </div>

        {design.socials.position !== "hidden" && profile.socials.some((s) => s.value.trim()) && (
          <Item design={design} className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm">
            <span className="text-xs uppercase tracking-[0.16em] lp-muted">Elsewhere</span>
            {profile.socials
              .filter((s) => s.value.trim())
              .map((s) => (
                <SocialItem key={s.id} social={s} variant="bare" className="underline-offset-4 hover:underline">
                  {getProvider(s.provider).label} ↗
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

export function MinimalLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  const center = centered(ctx);
  return (
    <div style={{ padding: "var(--lp-pad) 0" }}>
      <Stagger ctx={ctx} className={cn("flex flex-col gap-5", center && "items-center")}>
        <Item design={design}>
          <Avatar ctx={ctx} size={56} />
        </Item>
        <Item design={design}>
          <DisplayName ctx={ctx} className="!text-[1.9rem]" />
          <Bio ctx={ctx} className="mt-2 max-w-[42ch]" />
        </Item>
        <div className="flex w-full flex-col">
          {visibleBlocks(profile).map((b) =>
            b.type === "link" ? (
              <Item key={b.id} design={design}>
                <a
                  href={toHref(b.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => ctx.onBlockClick(b)}
                  className={cn("group flex items-center gap-2 py-2 text-[17px]", center && "justify-center")}
                >
                  {b.emoji && <span aria-hidden>{b.emoji}</span>}
                  <span className="underline decoration-transparent underline-offset-4 transition group-hover:decoration-current">
                    {b.title || hostOf(b.url)}
                  </span>
                  <span className="lp-muted transition group-hover:translate-x-1">→</span>
                </a>
              </Item>
            ) : (
              <Item key={b.id} design={design} className="py-2">
                <BlockView block={b} ctx={ctx} />
              </Item>
            )
          )}
        </div>
        <Socials ctx={ctx} where="top" />
        <Socials ctx={ctx} where="bottom" />
        <Item design={design}>
          <ViewsBadge ctx={ctx} />
        </Item>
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
      <span className="lp-accent">{profile.username}@linker</span>
      <span className="lp-muted">:~$ </span>
      {cmd}
    </p>
  );
  let n = 0;
  const meta = metaItems(profile);
  return (
    <TiltCard ctx={ctx} className="overflow-hidden text-left">
      <div className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: "var(--lp-border-color)" }}>
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 truncate text-xs lp-muted">{profile.username} — zsh — 80×24</span>
      </div>
      <Stagger ctx={ctx} className="flex flex-col gap-3 text-[13.5px] leading-relaxed" >
        <div style={{ padding: "var(--lp-pad)" }} className="flex flex-col gap-3">
          <Item design={design} className="flex items-center gap-4">
            <Avatar ctx={ctx} size={64} />
            <div>
              {prompt("whoami")}
              <p className="text-base font-480">
                {profile.displayName}
                {profile.pronouns && <span className="lp-muted"> ({profile.pronouns})</span>}
              </p>
            </div>
          </Item>
          {profile.bio && (
            <Item design={design}>
              {prompt("cat bio.txt")}
              <p className="whitespace-pre-line lp-muted">{profile.bio}</p>
            </Item>
          )}
          {meta.length > 0 && (
            <Item design={design}>
              {prompt("env | grep ME_")}
              {meta.map((m) => (
                <p key={m.key}>
                  <span className="lp-muted">ME_{m.key.toUpperCase()}=</span>&quot;{m.label}&quot;
                </p>
              ))}
            </Item>
          )}
          <Item design={design}>{prompt("ls ./links")}</Item>
          {visibleBlocks(profile).map((b) => {
            if (b.type !== "link") {
              return (
                <Item key={b.id} design={design}>
                  {b.type === "header" ? <p className="lp-accent"># {b.title}</p> : <BlockView block={b} ctx={ctx} />}
                </Item>
              );
            }
            n += 1;
            return (
              <Item key={b.id} design={design}>
                <a
                  href={toHref(b.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => ctx.onBlockClick(b)}
                  className="group -mx-2 flex items-center gap-3 rounded px-2 py-1 transition-colors hover:bg-[color:var(--lp-accent)] hover:text-[color:var(--lp-card-solid)]"
                >
                  <span className="lp-muted group-hover:text-inherit">[{String(n).padStart(2, "0")}]</span>
                  <span className="flex-1 truncate">
                    {b.emoji && `${b.emoji} `}
                    {b.title || hostOf(b.url)}
                  </span>
                  <span className="hidden text-xs opacity-70 @[420px]:inline">→ {hostOf(b.url)}</span>
                </a>
              </Item>
            );
          })}
          {design.socials.position !== "hidden" && profile.socials.some((s) => s.value.trim()) && (
            <Item design={design}>
              {prompt("ls ./elsewhere")}
              <div className="flex flex-wrap gap-x-4">
                {profile.socials
                  .filter((s) => s.value.trim())
                  .map((s) => (
                    <SocialItem key={s.id} social={s} variant="bare" className="hover:underline">
                      {getProvider(s.provider).value}/
                    </SocialItem>
                  ))}
              </div>
            </Item>
          )}
          <Item design={design} className="flex items-center justify-between">
            <p className="lp-caret">
              <span className="lp-accent">{profile.username}@linker</span>
              <span className="lp-muted">:~$</span>
            </p>
            <ViewsBadge ctx={ctx} />
          </Item>
        </div>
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
  for (let i = 0; i < 42; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    bars.push(1 + (Math.abs(h) % 3));
  }
  return bars;
}

export function BadgeLayout({ ctx }: LayoutProps) {
  const { design, profile } = ctx;
  return (
    <div className="flex flex-col items-center">
      {/* lanyard strap + clip */}
      <div className="h-16 w-9 rounded-b-sm" style={{ background: "var(--lp-accent)", opacity: 0.9 }} aria-hidden />
      <div className="-mt-1 mb-[-10px] h-6 w-14 rounded-md border-2 bg-gradient-to-b from-zinc-200 to-zinc-400" style={{ borderColor: "#a1a1aa" }} aria-hidden />
      <TiltCard ctx={ctx} className="w-full overflow-hidden text-center">
        <div className="relative flex items-center justify-between px-5 py-3 text-[10px] font-480 uppercase tracking-[0.2em]" style={{ background: "var(--lp-accent)", color: "var(--lp-card-solid)" }}>
          <span>Linker Pass</span>
          <span className="absolute left-1/2 top-2 h-2.5 w-12 -translate-x-1/2 rounded-full" style={{ background: "var(--lp-card-solid)", opacity: 0.9 }} />
          <span>{new Date(profile.createdAt).getFullYear()}</span>
        </div>
        <Stagger ctx={ctx} className="flex flex-col items-center gap-4" >
          <div className="flex w-full flex-col items-center gap-4" style={{ padding: "var(--lp-pad)" }}>
            <Item design={design}>
              <Avatar ctx={ctx} />
            </Item>
            <Item design={design} className="flex flex-col items-center gap-1">
              <DisplayName ctx={ctx} />
              {profile.work && <p className="text-sm font-480 uppercase tracking-[0.12em] lp-accent">{profile.work}</p>}
              {(profile.location || profile.pronouns) && (
                <p className="text-sm lp-muted">{[profile.location, profile.pronouns].filter(Boolean).join(" · ")}</p>
              )}
            </Item>
            <Item design={design} className="max-w-[36ch]">
              <Bio ctx={ctx} />
            </Item>
            <Socials ctx={ctx} where="top" className="justify-center" />
            <Blocks ctx={ctx} className="w-full text-left" />
            <Socials ctx={ctx} where="bottom" className="justify-center" />
            <Item design={design} className="mt-2 flex w-full flex-col items-center gap-1.5 border-t border-dashed pt-4" >
              <div className="flex h-10 items-stretch gap-[2px]" aria-hidden>
                {barcode(profile.username).map((w, i) => (
                  <span key={i} style={{ width: w, background: i % 2 ? "transparent" : "var(--lp-text)" }} />
                ))}
              </div>
              <p className="font-mono text-[11px] tracking-[0.3em] lp-muted">@{profile.username.toUpperCase()}</p>
              <ViewsBadge ctx={ctx} />
            </Item>
          </div>
        </Stagger>
      </TiltCard>
    </div>
  );
}
