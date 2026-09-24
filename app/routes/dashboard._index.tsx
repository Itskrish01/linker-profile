import type { MetaFunction } from "@remix-run/node";
import { useSearchParams } from "@remix-run/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SetupChecklist, buildSteps } from "~/components/overview/checklist";
import { RANGES, daySeries, fmt, pctChange, shortDate, sum, type RangeDays } from "~/components/overview/data";
import { Delta, Kpi, Meter, ShareBar, Sparkline, WeekColumns } from "~/components/overview/kpis";
import { SharePanel } from "~/components/overview/share-panel";
import { Shortcuts } from "~/components/overview/shortcuts";
import { TopLinks } from "~/components/overview/top-links";
import { ViewsChart } from "~/components/overview/views-chart";
import { ShareSheet } from "~/components/profile-card";
import { getProvider } from "~/lib/constants";
import { useEditor } from "~/lib/editor";
import { SITE_URL } from "~/lib/firebase";
import { cn } from "~/lib/utils";

export const meta: MetaFunction = () => [{ title: "Overview · Linker Profile" }];

const RANGE_KEY = "linker-profile.overview.range";

function useRange() {
  const [range, setRange] = useState<RangeDays>(30);
  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(RANGE_KEY));
      if (RANGES.includes(v as RangeDays)) setRange(v as RangeDays);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const set = useCallback((r: RangeDays) => {
    setRange(r);
    try {
      localStorage.setItem(RANGE_KEY, String(r));
    } catch {
      /* storage unavailable */
    }
  }, []);
  return [range, set] as const;
}

export default function Overview() {
  const { profile, stats } = useEditor();
  const [params] = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const [range, setRange] = useRange();
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const url = `${SITE_URL}/${profile.username}`;

  const copy = useCallback(() => {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => setQrOpen(true));
  }, [url]);

  /* ---- views ---------------------------------------------------- */
  const series = useMemo(() => daySeries(stats.days, range), [stats.days, range]);
  const prevSeries = useMemo(() => (range < 90 ? daySeries(stats.days, range, range) : null), [stats.days, range]);
  const week = useMemo(() => daySeries(stats.days, 7), [stats.days]);
  const rangeViews = sum(series);
  const viewsDelta = prevSeries ? pctChange(rangeViews, sum(prevSeries)) : null;
  const today = week[6]?.value ?? 0;
  const yesterday = week[5]?.value ?? 0;
  const peak = series.reduce((best, p) => (p.value > best.value ? p : best), { key: "", value: 0 });
  const avg = rangeViews / range;

  /* ---- clicks --------------------------------------------------- */
  const clickParts = useMemo(() => {
    const label = (id: string) => {
      const b = profile.blocks.find((x) => x.id === id);
      if (b) return b.title || b.url || "Link";
      const s = profile.socials.find((x) => x.id === id);
      return s ? getProvider(s.provider).label : null;
    };
    const known = Object.entries(stats.clicks)
      .map(([id, n]) => ({ id, n, label: label(id) }))
      .filter((p): p is { id: string; n: number; label: string } => p.label !== null && p.n > 0)
      .sort((a, b) => b.n - a.n);
    const top = known.slice(0, 4);
    const rest = known.slice(4).reduce((a, p) => a + p.n, 0);
    return { total: known.reduce((a, p) => a + p.n, 0), count: known.length, parts: rest ? [...top, { id: "rest", n: rest, label: "Other" }] : top };
  }, [stats.clicks, profile.blocks, profile.socials]);
  const ctr = stats.views ? (clickParts.total / stats.views) * 100 : 0;

  /* ---- setup ---------------------------------------------------- */
  const steps = useMemo(() => buildSteps(profile, stats.views, () => setQrOpen(true)), [profile, stats.views]);

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = profile.displayName.split(" ")[0] || profile.username;
  const summary =
    stats.views === 0
      ? "Your card is live. Share it and the numbers start here."
      : rangeViews === 0
        ? `No visits in the last ${range} days — a good moment to share your link again.`
        : `${fmt(rangeViews)} ${rangeViews === 1 ? "person" : "people"} stopped by in the last ${range} days${
            viewsDelta !== null && viewsDelta !== 0 ? `, ${Math.abs(viewsDelta)}% ${viewsDelta > 0 ? "more" : "fewer"} than before` : ""
          }.`;

  return (
    <div className="@container flex flex-col gap-5">
      {/* ---- header ---- */}
      <header className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2">
            {welcome ? "Welcome to Linker Profile" : "Overview"}
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-steel">
              <span className="relative flex h-1.5 w-1.5" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22a55b] opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#22a55b]" />
              </span>
              live
            </span>
          </p>
          <h1 className="display mt-1 text-[40px] leading-[1.04] @xl:text-heading">{welcome ? "Your card is live." : `${greeting}, ${first}.`}</h1>
          <p className="mt-2 max-w-xl text-[15px] text-fog">{welcome ? "Everything saves automatically. Finish the steps below, then share it everywhere." : summary}</p>
        </div>
        <div className="inline-flex shrink-0 gap-0.5 rounded-full bg-white p-1 shadow-hair" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={range === r} onClick={() => setRange(r)} className={cn("tab-pill", range === r && "tab-pill-active")}>
              {r}d
            </button>
          ))}
        </div>
      </header>

      {/* ---- KPI strip ---- */}
      <section className="surface grid grid-cols-2 overflow-hidden @3xl:grid-cols-4" aria-label="Key numbers">
        <Kpi
          className="border-b border-r border-dove/80 @3xl:border-b-0"
          label={`Views · ${range}d`}
          value={fmt(rangeViews)}
          meta={
            <Delta
              value={viewsDelta}
              label={!prevSeries ? "the full 90-day window" : viewsDelta !== null ? `vs prior ${range}d` : rangeViews ? "all new this period" : "no visits yet"}
            />
          }
          visual={<Sparkline values={series.map((p) => p.value)} />}
        />
        <Kpi
          className="border-b border-dove/80 @3xl:border-b-0 @3xl:border-r"
          label="Today"
          value={fmt(today)}
          meta={<Delta value={pctChange(today, yesterday)} label={`${fmt(yesterday)} yesterday`} />}
          visual={<WeekColumns days={week} />}
        />
        <Kpi
          className="border-r border-dove/80"
          label="Link clicks"
          value={fmt(clickParts.total)}
          meta={<span className="text-[12px] text-fog">all time · {clickParts.count} {clickParts.count === 1 ? "link" : "links"}</span>}
          visual={<ShareBar parts={clickParts.parts} />}
        />
        <Kpi
          label="Click-through"
          value={ctr >= 10 || ctr === 0 ? String(Math.round(ctr)) : ctr.toFixed(1)}
          unit="%"
          meta={<span className="text-[12px] text-fog">clicks per view, all time</span>}
          visual={<Meter pct={ctr} note={stats.views ? `${fmt(clickParts.total)} of ${fmt(stats.views)} views` : "waiting for visitors"} />}
        />
      </section>

      {/* ---- views chart ---- */}
      <section className="surface p-5 @md:p-6" aria-labelledby="views-title">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h2 id="views-title" className="text-[17px] font-medium text-ink">
              Profile views
            </h2>
            <p className="mt-0.5 text-[13.5px] text-fog">Daily visits, last {range} days</p>
          </div>
          {rangeViews > 0 && (
            <dl className="flex gap-6 @xl:text-right">
              <div>
                <dt className="eyebrow">Best day</dt>
                <dd className="mt-0.5 font-mono text-[13px] text-ink">
                  {fmt(peak.value)} <span className="text-fog">· {shortDate(peak.key)}</span>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Daily avg</dt>
                <dd className="mt-0.5 font-mono text-[13px] text-ink">{avg >= 10 ? Math.round(avg) : avg.toFixed(1)}</dd>
              </div>
            </dl>
          )}
        </div>
        <ViewsChart series={series} range={range} allTimeViews={stats.views} copied={copied} onCopy={copy} onQr={() => setQrOpen(true)} />
      </section>

      {/* ---- links + share ---- */}
      <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <TopLinks profile={profile} clicks={stats.clicks} />
        <SharePanel profile={profile} url={url} views={stats.views} recent={week.slice(-5)} copied={copied} onCopy={copy} onQr={() => setQrOpen(true)} />
      </div>

      {/* ---- setup + shortcuts ---- */}
      <SetupChecklist steps={steps} />
      <Shortcuts profile={profile} />

      <ShareSheet open={qrOpen} onClose={() => setQrOpen(false)} profile={profile} />
    </div>
  );
}
