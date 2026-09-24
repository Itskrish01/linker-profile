import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "~/lib/utils";
import { fmt, monotonePath, weekday, type DayPoint } from "./data";
import { useWidth } from "./use-width";

/* ------------------------------------------------------------------ */
/*  Delta chip — the only place colour (a quiet green / red) appears    */
/* ------------------------------------------------------------------ */

export function Delta({ value, label, className }: { value: number | null; label?: string; className?: string }) {
  const up = value !== null && value > 0;
  const down = value !== null && value < 0;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : ArrowRight;
  if (value === null) return <span className={cn("block truncate text-[12px] text-fog", className)}>{label}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12px] text-fog", className)}>
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-1.5 py-[1px] font-mono text-[11px] font-medium",
          up ? "bg-[#e6f2e8] text-[#1c6b33]" : down ? "bg-[#fbebe8] text-[#a3321f]" : "bg-sand text-steel"
        )}
      >
        <Icon className="h-3 w-3" aria-hidden />
        {Math.abs(value)}%
        <span className="sr-only">{up ? "up" : down ? "down" : "no change"}</span>
      </span>
      {label && <span className="truncate">{label}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Micro visuals                                                      */
/* ------------------------------------------------------------------ */

export function Sparkline({ values, height = 36 }: { values: number[]; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const id = useId().replace(/:/g, "");
  const max = Math.max(...values, 0);
  const pad = 3;
  const pts = values.map(
    (v, i) => [pad + (i / Math.max(1, values.length - 1)) * (width - pad * 2), max ? pad + (height - pad * 2) * (1 - v / max) : height - pad] as [number, number]
  );
  const line = monotonePath(pts);
  const last = pts[pts.length - 1];
  return (
    <div ref={ref} style={{ height }} aria-hidden>
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible">
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#0a0a0a" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#0a0a0a" stopOpacity="0" />
            </linearGradient>
          </defs>
          {max === 0 ? (
            <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} stroke="#d5d9e2" strokeWidth={1.5} strokeDasharray="1 5" strokeLinecap="round" />
          ) : (
            <>
              <path d={`${line} L${last[0]},${height} L${pts[0][0]},${height} Z`} fill={`url(#${id})`} />
              <path d={line} fill="none" stroke="#0a0a0a" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={last[0]} cy={last[1]} r={3} fill="#0a0a0a" stroke="#f9f8f6" strokeWidth={2} />
            </>
          )}
        </svg>
      )}
    </div>
  );
}

/** Seven tiny columns, today in ink. */
export function WeekColumns({ days }: { days: DayPoint[] }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <div className="flex h-9 items-end gap-[3px]" aria-hidden>
      {days.map((d, i) => {
        const today = i === days.length - 1;
        return (
          <div key={d.key} className="flex flex-1 flex-col items-center gap-1" title={`${weekday(d.key)} · ${d.value}`}>
            <div
              className={cn("w-full max-w-[14px] rounded-t-[3px] rounded-b-[1px]", today ? "bg-ink" : "bg-dove")}
              style={{ height: `${Math.max(3, (d.value / max) * 26)}px` }}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Share-of-clicks bar split across the top links (ink → lighter steps). */
export function ShareBar({ parts }: { parts: { id: string; label: string; n: number }[] }) {
  const total = parts.reduce((a, p) => a + p.n, 0);
  const tones = ["#0a0a0a", "#3b3b3b", "#858585", "#b9bcc4", "#d5d9e2"];
  return (
    <div className="flex h-9 flex-col justify-end gap-1.5" aria-hidden>
      <div className="flex h-2 gap-[2px] overflow-hidden rounded-full bg-dove/60">
        {total > 0 &&
          parts.map((p, i) => (
            <div key={p.id} title={`${p.label} · ${p.n}`} style={{ width: `${(p.n / total) * 100}%`, background: tones[Math.min(i, tones.length - 1)] }} />
          ))}
      </div>
      <p className="truncate font-mono text-[11px] text-pewter">{total > 0 ? `top: ${parts[0].label}` : "no clicks yet"}</p>
    </div>
  );
}

/** A thin meter for a ratio. */
export function Meter({ pct, note }: { pct: number; note: string }) {
  return (
    <div className="flex h-9 flex-col justify-end gap-1.5" aria-hidden>
      <div className="relative h-2 overflow-hidden rounded-full bg-dove/60">
        <div className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-700" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="truncate font-mono text-[11px] text-pewter">{note}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  KPI cell                                                           */
/* ------------------------------------------------------------------ */

export function Kpi({
  label,
  value,
  unit,
  meta,
  visual,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  meta: ReactNode;
  visual: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 p-4 @md:p-5", className)}>
      <p className="eyebrow truncate">{label}</p>
      <p className="display flex items-baseline gap-1 text-[30px] leading-none text-ink @md:text-[36px]">
        {value}
        {unit && <span className="text-[18px] text-fog @md:text-[20px]">{unit}</span>}
      </p>
      <div className="flex h-5 min-w-0 items-center text-[12px] leading-5">{meta}</div>
      <div className="mt-auto">{visual}</div>
    </div>
  );
}

