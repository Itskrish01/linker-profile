import { Link, useSearchParams } from "@remix-run/react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy, MousePointer2, Palette, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "~/components/dashboard/controls";
import { getProvider } from "~/lib/constants";
import { useEditor } from "~/lib/editor";
import { SITE_URL } from "~/lib/firebase";
import { dayKey } from "~/lib/profile";
import { cn, formattedNumber } from "~/lib/utils";

function lastNDays(days: Record<string, number>, n: number) {
  const out: { key: string; value: number }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = dayKey(d);
    out.push({ key, value: days[key] ?? 0 });
  }
  return out;
}

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const w = 600;
  const h = 160;
  const max = Math.max(1, ...values);
  const step = w / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => [i * step, h - 12 - (v / max) * (h - 28)] as const);
  // Smooth the line with simple cubic segments.
  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
  }, "");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("w-full overflow-visible", className)} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#0a0a0a" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0a0a0a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L ${w} ${h} L 0 ${h} Z`} fill="url(#spark-fill)" />
      <motion.path
        d={d}
        fill="none"
        stroke="#0a0a0a"
        strokeWidth={1.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
    </svg>
  );
}

function Stat({ label, value, delta, children }: { label: string; value: string; delta?: string; children?: React.ReactNode }) {
  return (
    <div className="surface flex flex-col justify-between gap-6 p-6">
      <p className="text-sm text-fog">{label}</p>
      <div>
        <p className="display text-[40px] leading-none text-ink">{value}</p>
        {delta && <p className="mt-2 text-[13px] text-fog">{delta}</p>}
      </div>
      {children}
    </div>
  );
}

export default function Overview() {
  const { profile, stats } = useEditor();
  const [params] = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const [copied, setCopied] = useState(false);
  const url = `${SITE_URL}/${profile.username}`;

  const series = useMemo(() => lastNDays(stats.days, 30), [stats.days]);
  const last7 = series.slice(-7).reduce((a, b) => a + b.value, 0);
  const prev7 = series.slice(-14, -7).reduce((a, b) => a + b.value, 0);
  const change = prev7 ? Math.round(((last7 - prev7) / prev7) * 100) : null;
  const totalClicks = Object.values(stats.clicks).reduce((a, b) => a + b, 0);
  const ctr = stats.views ? Math.round((totalClicks / stats.views) * 100) : 0;

  const rows = useMemo(() => {
    const labelFor = (id: string) => {
      const b = profile.blocks.find((x) => x.id === id);
      if (b) return { label: b.title || b.url, kind: b.emoji || "🔗" };
      const s = profile.socials.find((x) => x.id === id);
      if (s) return { label: getProvider(s.provider).label, kind: "↗" };
      return null;
    };
    return Object.entries(stats.clicks)
      .map(([id, n]) => ({ id, n, meta: labelFor(id) }))
      .filter((r): r is { id: string; n: number; meta: { label: string; kind: string } } => r.meta !== null)
      .sort((a, b) => b.n - a.n)
      .slice(0, 8);
  }, [stats.clicks, profile.blocks, profile.socials]);
  const maxClicks = Math.max(1, ...rows.map((r) => r.n));

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = profile.displayName.split(" ")[0] || profile.username;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={welcome ? "Welcome to Linker" : "Overview"}
        title={
          <>
            {welcome ? "Your card is" : `${greeting},`} {welcome ? "live" : first}.
          </>
        }
        description={welcome ? "Everything saves automatically. Add your links, pick a theme, and share it everywhere." : "Here's how your card is doing."}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Profile views" value={formattedNumber(stats.views)} delta={change === null ? `${last7} in the last 7 days` : `${change >= 0 ? "↑" : "↓"} ${Math.abs(change)}% vs previous week`} />
        <Stat label="Link clicks" value={formattedNumber(totalClicks)} delta={`${rows.length} link${rows.length === 1 ? "" : "s"} clicked`} />
        <Stat label="Click-through" value={`${ctr}%`} delta="clicks per view" />
      </div>

      <div className="surface p-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-sm text-fog">Views, last 30 days</p>
            <p className="mt-1 text-[22px] font-medium">{formattedNumber(series.reduce((a, b) => a + b.value, 0))}</p>
          </div>
          <p className="eyebrow">
            {series[0]?.key.slice(5)} → {series[series.length - 1]?.key.slice(5)}
          </p>
        </div>
        <Sparkline values={series.map((s) => s.value)} className="mt-4 h-40" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="surface p-6">
          <p className="text-sm text-fog">Top links</p>
          {rows.length === 0 ? (
            <p className="mt-6 pb-4 text-sm text-fog">No clicks yet. Share your card and they&apos;ll show up here in real time.</p>
          ) : (
            <ul className="mt-3 divide-y divide-dove">
              {rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-6 text-center" aria-hidden>{r.meta.kind}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{r.meta.label}</p>
                    <div className="mt-1.5 h-1 rounded-full bg-cream">
                      <div className="h-1 rounded-full bg-ink" style={{ width: `${(r.n / maxClicks) * 100}%` }} />
                    </div>
                  </div>
                  <span className="w-10 text-right font-mono text-sm">{r.n}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="terminal relative overflow-hidden p-5">
            <div className="flex items-center justify-between">
              <div className="terminal-dots">
                <span />
                <span />
                <span />
              </div>
              <span className="text-caption text-fog">your link</span>
            </div>
            <p className="mt-4 break-all">
              <span className="text-fog">$ open </span>
              {url.replace(/^https?:\/\//, "")}
            </p>
            <p className="text-[#91c17a]">✓ live · {formattedNumber(stats.views)} views</p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
                className="btn btn-sm bg-white font-sans text-ink hover:bg-cream"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy link"}
              </button>
              <a href={`/${profile.username}`} target="_blank" rel="noreferrer" className="btn btn-sm font-sans text-white shadow-[0_0_0_1px_rgba(255,255,255,0.2)] hover:bg-white/10">
                Open <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { to: "/dashboard/links", label: "Add a link", icon: Plus },
              { to: "/dashboard/design", label: "Try a theme", icon: Palette },
              { to: "/dashboard/cursor", label: "Pick a cursor", icon: MousePointer2 },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="surface flex flex-col gap-6 p-4 transition hover:shadow-hair">
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{label} →</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
