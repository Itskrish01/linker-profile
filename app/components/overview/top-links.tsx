import { Link } from "@remix-run/react";
import { ArrowRight, EyeOff, Lightbulb, Link2, Plus, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Favicon, hostOf, useImage } from "~/components/profile/parts";
import { getProvider, socialHandle } from "~/lib/constants";
import type { Block, ProfileDoc, SocialLink } from "~/lib/types";
import { cn } from "~/lib/utils";
import { fmt } from "./data";

type Row =
  | { kind: "block"; id: string; n: number; block: Block }
  | { kind: "social"; id: string; n: number; social: SocialLink };

const LIMIT = 7;

export function TopLinks({ profile, clicks }: { profile: ProfileDoc; clicks: Record<string, number> }) {
  const [all, setAll] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const b of profile.blocks) {
      if (b.type === "link" || clicks[b.id]) out.push({ kind: "block", id: b.id, n: clicks[b.id] ?? 0, block: b });
    }
    for (const s of profile.socials) out.push({ kind: "social", id: s.id, n: clicks[s.id] ?? 0, social: s });
    // Stable: by clicks, then keep the card's own order.
    return out.map((r, i) => ({ r, i })).sort((a, b) => b.r.n - a.r.n || a.i - b.i).map(({ r }) => r);
  }, [profile.blocks, profile.socials, clicks]);

  const total = rows.reduce((a, r) => a + r.n, 0);
  const max = Math.max(1, ...rows.map((r) => r.n));
  const shown = all ? rows : rows.slice(0, LIMIT);

  return (
    <section className="surface flex min-w-0 flex-col p-5 @md:p-6" aria-labelledby="top-links-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="top-links-title" className="text-[17px] font-medium text-ink">
            Top links
          </h2>
          <p className="mt-0.5 text-[13.5px] text-fog">
            {total > 0 ? `${fmt(total)} click${total === 1 ? "" : "s"} across ${rows.filter((r) => r.n > 0).length} of ${rows.length}, all time` : "Clicks appear here live, the moment they happen."}
          </p>
        </div>
        <Link to="/dashboard/links" className="btn-ghost btn-sm shrink-0 !px-2.5 text-fog hover:text-ink">
          Manage <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-mock border border-dashed border-dove px-6 py-10 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-hair">
            <Link2 className="h-4 w-4" />
          </span>
          <p className="mt-3 text-[15px] font-medium">No links yet</p>
          <p className="mt-1 max-w-[260px] text-[13px] text-fog">Add a link or two and we&apos;ll rank them by clicks right here.</p>
          <Link to="/dashboard/links" className="btn-outline btn-sm mt-4">
            <Plus className="h-3.5 w-3.5" /> Add a link
          </Link>
        </div>
      ) : (
        <>
          <ol className="mt-4 flex flex-col">
            {shown.map((r, i) => (
              <LinkRow key={r.id} row={r} rank={i + 1} share={total ? r.n / total : 0} rel={r.n / max} />
            ))}
          </ol>
          {rows.length > LIMIT && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 self-start font-mono text-[12px] text-fog underline-offset-4 hover:text-ink hover:underline">
              {all ? "Show fewer" : `Show all ${rows.length}`}
            </button>
          )}
          {rows.length < 5 && (
            <div className="mt-auto pt-5">
              <div className="flex items-start gap-3 rounded-mock border border-dashed border-dove px-4 py-3.5">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-fog" aria-hidden />
                <p className="text-[13px] leading-snug text-fog">
                  {total === 0 ? (
                    <>
                      <span className="text-ink">Clicks land here live.</span> Star your best link as featured so it&apos;s the first thing visitors tap.
                    </>
                  ) : (
                    <>
                      <span className="text-ink">Room for more.</span> Every link you{" "}
                      <Link to="/dashboard/links" className="link">
                        add
                      </Link>{" "}
                      gets ranked here as the clicks come in.
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function LinkRow({ row, rank, share, rel }: { row: Row; rank: number; share: number; rel: number }) {
  const title = row.kind === "block" ? row.block.title || hostOf(row.block.url) || "Untitled link" : getProvider(row.social.provider).label;
  const sub = row.kind === "block" ? hostOf(row.block.url) : `@${socialHandle(row.social.provider, row.social.value)}`;
  const hidden = row.kind === "block" && !row.block.enabled;
  const featured = row.kind === "block" && row.block.featured;
  const zero = row.n === 0;

  return (
    <li className="group flex items-center gap-3 rounded-small px-1 py-2.5 transition-colors hover:bg-white/70 @md:gap-3.5">
      <span className="w-5 shrink-0 text-right font-mono text-[11px] text-pewter tabular-nums">{String(rank).padStart(2, "0")}</span>
      <Thumb row={row} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className={cn("truncate text-[14px] font-medium", zero ? "text-steel" : "text-ink")}>{title}</p>
          {featured && <Star className="h-3 w-3 shrink-0 fill-ink text-ink" aria-label="Featured" />}
          {hidden && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sand px-1.5 font-mono text-[10px] text-steel">
              <EyeOff className="h-2.5 w-2.5" /> hidden
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2.5">
          <p className="w-[40%] max-w-[180px] shrink-0 truncate font-mono text-[11.5px] text-fog">{sub}</p>
          <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-dove/60" aria-hidden>
            <div className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-700" style={{ width: `${rel * 100}%` }} />
          </div>
        </div>
      </div>
      <div className="w-[52px] shrink-0 text-right">
        <p className={cn("font-mono text-[14px] tabular-nums", zero ? "text-pewter" : "text-ink")}>{fmt(row.n)}</p>
        <p className="font-mono text-[10.5px] text-pewter tabular-nums">{Math.round(share * 100)}%</p>
      </div>
    </li>
  );
}

function Thumb({ row }: { row: Row }) {
  const img = useImage(row.kind === "block" ? row.block.image : undefined);
  const base = "grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[9px] bg-white shadow-hair";
  if (row.kind === "social") {
    const { Icon } = getProvider(row.social.provider);
    return (
      <span className={base} aria-hidden>
        <Icon className="h-4 w-4 text-ink" />
      </span>
    );
  }
  if (img.ok) {
    return (
      <span className={base} aria-hidden>
        <img src={row.block.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={img.onError} className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span className={cn(base, "text-[17px]")} aria-hidden>
      {row.block.emoji ? row.block.emoji : <Favicon url={row.block.url} className="h-[18px] w-[18px]" />}
    </span>
  );
}
