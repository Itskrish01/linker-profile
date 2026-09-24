import { ArrowUpRight, Check, Copy, QrCode } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CURSOR_EFFECTS } from "~/lib/cursor-options";
import { LAYOUTS, THEMES } from "~/lib/design";
import { initials } from "~/lib/profile";
import type { ProfileDoc } from "~/lib/types";
import { fmt, shortDate, timeAgo, type DayPoint } from "./data";

/** Three colours that describe the card as it looks today. */
export function designSwatch(p: ProfileDoc): [string, string, string] {
  const d = p.design;
  const bg = d.background.type === "gradient" || d.background.type === "mesh" || d.background.type === "aurora" ? d.background.from : d.background.color;
  return [bg, d.card.color, d.buttons.color];
}

export function themeName(p: ProfileDoc): string {
  return THEMES.find((t) => t.id === p.design.themeId)?.name ?? "Custom";
}

export function SharePanel({
  profile,
  url,
  views,
  recent,
  copied,
  onCopy,
  onQr,
}: {
  profile: ProfileDoc;
  url: string;
  views: number;
  /** Most recent days, oldest first. */
  recent: DayPoint[];
  copied: boolean;
  onCopy: () => void;
  onQr: () => void;
}) {
  // Re-render once a minute so "updated 3m ago" stays honest.
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);

  const links = profile.blocks.filter((b) => b.type === "link");
  const live = links.filter((b) => b.enabled).length;
  const hidden = links.length - live;
  const layout = LAYOUTS.find((l) => l.id === profile.design.layout)?.name ?? profile.design.layout;
  const cursor = CURSOR_EFFECTS.find((c) => c.id === profile.design.cursor.effect);
  const swatch = designSwatch(profile);
  const bare = url.replace(/^https?:\/\//, "");

  const rows: [string, ReactNode][] = [
    [
      "theme",
      <span key="t" className="inline-flex items-center gap-2">
        <span className="flex -space-x-1" aria-hidden>
          {swatch.map((c, i) => (
            <span key={i} className="h-3 w-3 rounded-full ring-1 ring-white/30" style={{ background: c }} />
          ))}
        </span>
        {themeName(profile)}
      </span>,
    ],
    ["layout", layout],
    ["links", `${live} live${hidden ? ` · ${hidden} hidden` : ""}`],
    ["socials", String(profile.socials.length)],
    ["cursor", cursor && cursor.id !== "none" ? `${cursor.preview} ${cursor.name}` : "default"],
    ["updated", timeAgo(profile.updatedAt)],
  ];

  return (
    <section className="flex min-w-0" aria-labelledby="share-title">
      <div className="terminal relative isolate flex w-full flex-col overflow-hidden p-5">
        <div className="orb -right-16 -top-20 -z-10 h-44 w-44 opacity-[0.18]" aria-hidden />
        <div className="flex items-center justify-between">
          <div className="terminal-dots" aria-hidden>
            <span />
            <span />
            <span />
          </div>
          <h2 id="share-title" className="text-caption text-fog">
            your link
          </h2>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white/10 font-sans text-[13px] text-white ring-1 ring-white/15">
            {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(profile.displayName)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-sans text-[15px] font-medium text-white">{profile.displayName}</p>
            <p className="truncate text-[12px] text-fog">@{profile.username}</p>
          </div>
        </div>

        <p className="mt-5 break-all">
          <span className="text-fog">$ </span>
          <span className="text-white">open</span> {bare}
        </p>
        <p className="flex items-center gap-2 text-[#91c17a]">
          <span className="relative flex h-1.5 w-1.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#91c17a] opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#91c17a]" />
          </span>
          live · {fmt(views)} {views === 1 ? "view" : "views"} all time
        </p>

        <dl className="mt-4 grid grid-cols-[76px_minmax(0,1fr)] gap-y-0.5 border-t border-white/10 pt-4 text-[12.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-fog">{k}</dt>
              <dd className="truncate text-[#e6e6e6]">{v}</dd>
            </div>
          ))}
        </dl>

        {views > 0 && <RecentVisits days={recent} />}

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <button type="button" onClick={onCopy} className="btn btn-sm bg-white font-sans text-ink hover:bg-cream">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy link"}
          </button>
          <button type="button" onClick={onQr} className="btn btn-sm font-sans text-white shadow-[0_0_0_1px_rgba(255,255,255,0.2)] hover:bg-white/10">
            <QrCode className="h-3.5 w-3.5" /> QR code
          </button>
          <a
            href={`/${profile.username}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-sm font-sans text-white shadow-[0_0_0_1px_rgba(255,255,255,0.2)] hover:bg-white/10"
          >
            Open <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}

/** `$ linker-profile visits` — the last few days as tiny horizontal bars. */
function RecentVisits({ days }: { days: DayPoint[] }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const rows = [...days].reverse();
  return (
    <div className="mt-4 border-t border-white/10 pt-4 text-[12.5px]">
      <p>
        <span className="text-fog">$ </span>
        <span className="text-white">linker-profile visits</span> <span className="text-fog">--last {days.length}d</span>
      </p>
      <ul className="mt-1.5 flex flex-col gap-0.5">
        {rows.map((d, i) => (
          <li key={d.key} className="grid grid-cols-[76px_minmax(0,1fr)_40px] items-center">
            <span className="text-fog">{i === 0 ? "today" : shortDate(d.key).toLowerCase()}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
              <span className={i === 0 ? "block h-full rounded-full bg-[#91c17a]" : "block h-full rounded-full bg-white/60"} style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }} />
            </span>
            <span className="text-right tabular-nums text-[#e6e6e6]">{fmt(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
