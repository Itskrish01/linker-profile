import { motion } from "framer-motion";
import { Check, Copy, QrCode, Sparkles } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "~/lib/utils";
import { fmt, longDate, monotonePath, niceScale, shortDate, weekday, type DayPoint, type RangeDays } from "./data";
import { useWidth } from "./use-width";

const INK = "#0a0a0a";
const DOVE = "#d5d9e2";
const SURFACE = "#f9f8f6";

interface Props {
  series: DayPoint[];
  range: RangeDays;
  /** All-time views — decides between "quiet period" and "brand new card". */
  allTimeViews: number;
  copied: boolean;
  onCopy: () => void;
  onQr: () => void;
}

export function ViewsChart({ series, range, allTimeViews, copied, onCopy, onQr }: Props) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, "");
  const total = series.reduce((a, p) => a + p.value, 0);
  const empty = allTimeViews === 0 && total === 0;
  const height = width < 480 ? (empty ? 260 : 196) : 232;

  const geo = useMemo(() => {
    const n = series.length;
    const peakValue = Math.max(0, ...series.map((p) => p.value));
    const { max, step } = niceScale(peakValue);
    const ticks: number[] = [];
    for (let v = 0; v <= max; v += step) ticks.push(v);
    const labelW = Math.max(...ticks.map((t) => fmt(t).length)) * 7 + 10;
    const left = labelW;
    const right = 10;
    const top = 22;
    const bottom = 28;
    const plotW = Math.max(1, width - left - right);
    const plotH = height - top - bottom;
    const x = (i: number) => left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const y = (v: number) => top + plotH - (v / max) * plotH;
    const pts = series.map((p, i) => [x(i), y(p.value)] as [number, number]);
    const line = monotonePath(pts);
    const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${top + plotH} L${pts[0][0]},${top + plotH} Z` : "";
    const peak = peakValue > 0 ? series.findIndex((p) => p.value === peakValue) : -1;

    // A handful of evenly spaced date labels (always including the last day).
    const want = range === 7 ? 7 : width < 480 ? 3 : 5;
    const labelIdx = new Set<number>();
    for (let k = 0; k < want; k++) labelIdx.add(Math.round((k / Math.max(1, want - 1)) * (n - 1)));
    return { ticks, max, left, right, top, bottom, plotW, plotH, x, y, pts, line, area, peak, labelIdx };
  }, [series, width, height, range]);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const n = series.length;
    const i = Math.round(((px - geo.left) / geo.plotW) * (n - 1));
    setActive(Math.min(n - 1, Math.max(0, i)));
  };

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const n = series.length;
    setActive((cur) => {
      const c = cur ?? n - 1;
      if (e.key === "Home") return 0;
      if (e.key === "End") return n - 1;
      return Math.min(n - 1, Math.max(0, c + (e.key === "ArrowRight" ? 1 : -1)));
    });
  };

  const a = active !== null ? series[active] : null;
  const ax = active !== null ? geo.x(active) : 0;
  const ay = a ? geo.y(a.value) : 0;
  const baseY = geo.top + geo.plotH;

  return (
    <div ref={wrapRef} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className={cn("block overflow-visible outline-none", !empty && "cursor-crosshair")}
          role={empty ? "img" : "application"}
          aria-label={
            empty
              ? "Views chart — no views yet"
              : `Views per day for the last ${range} days, ${fmt(total)} in total. Use the arrow keys to read each day.`
          }
          tabIndex={empty ? -1 : 0}
          onPointerMove={empty ? undefined : onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={empty ? undefined : onKey}
          onFocus={() => !empty && setActive((c) => c ?? series.length - 1)}
          onBlur={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={INK} stopOpacity="0.10" />
              <stop offset="100%" stopColor={INK} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* y grid + ticks */}
          {geo.ticks.map((t) => (
            <g key={t}>
              <line
                x1={geo.left}
                x2={width - geo.right}
                y1={geo.y(t)}
                y2={geo.y(t)}
                stroke={DOVE}
                strokeOpacity={t === 0 ? 1 : 0.55}
                strokeDasharray={t === 0 && empty ? "2 5" : undefined}
                strokeLinecap="round"
              />
              {!empty && (
                <text x={geo.left - 10} y={geo.y(t)} dy="0.32em" textAnchor="end" className="fill-pewter font-mono text-[11px] tabular-nums">
                  {fmt(t)}
                </text>
              )}
            </g>
          ))}

          {/* x labels */}
          {series.map((p, i) =>
            geo.labelIdx.has(i) ? (
              <text
                key={p.key}
                x={geo.x(i)}
                y={height - 6}
                textAnchor={i === 0 && range !== 7 ? "start" : i === series.length - 1 && range !== 7 ? "end" : "middle"}
                className={cn("font-mono text-[11px]", i === series.length - 1 ? "fill-ink" : "fill-pewter")}
              >
                {i === series.length - 1 ? "Today" : range === 7 ? weekday(p.key) : shortDate(p.key)}
              </text>
            ) : null
          )}

          {empty ? (
            <GhostCurve left={geo.left} width={geo.plotW} top={geo.top} height={geo.plotH} />
          ) : (
            <motion.g
              key={range}
              initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.4 }}
              animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <path d={geo.area} fill={`url(#${gradId})`} />
              <path d={geo.line} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {range === 7 &&
                geo.pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3.5} fill={INK} stroke={SURFACE} strokeWidth={2} />)}
              {/* peak marker + label */}
              {geo.peak >= 0 && active === null && (
                <g>
                  <circle cx={geo.pts[geo.peak][0]} cy={geo.pts[geo.peak][1]} r={4.5} fill={INK} stroke={SURFACE} strokeWidth={2} />
                  <text
                    x={Math.min(width - geo.right - 14, Math.max(geo.left + 14, geo.pts[geo.peak][0]))}
                    y={geo.pts[geo.peak][1] - 11}
                    textAnchor="middle"
                    className="fill-ink font-mono text-[11px] font-medium"
                  >
                    {fmt(series[geo.peak].value)}
                  </text>
                </g>
              )}
              {/* today */}
              {geo.peak !== series.length - 1 && active === null && geo.pts.length > 0 && (
                <circle cx={geo.pts[geo.pts.length - 1][0]} cy={geo.pts[geo.pts.length - 1][1]} r={4} fill={SURFACE} stroke={INK} strokeWidth={2} />
              )}
            </motion.g>
          )}

          {/* crosshair */}
          {a && !empty && (
            <g pointerEvents="none">
              <line x1={ax} x2={ax} y1={geo.top - 6} y2={baseY} stroke={INK} strokeOpacity={0.25} />
              <circle cx={ax} cy={ay} r={5} fill={INK} stroke={SURFACE} strokeWidth={2.5} />
            </g>
          )}
        </svg>
      )}

      {/* tooltip */}
      {a && !empty && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-small bg-white px-3 py-2 shadow-lift"
          style={{ left: Math.min(width - 72, Math.max(72, ax)), top: Math.max(0, ay - 14) }}
          aria-live="polite"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-fog">{longDate(a.key)}</p>
          <p className="mt-0.5 text-[15px] font-medium text-ink">
            {fmt(a.value)} <span className="font-normal text-fog">{a.value === 1 ? "view" : "views"}</span>
          </p>
        </div>
      )}

      {/* quiet period (has views overall, none in this range) */}
      {!empty && total === 0 && (
        <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-[13px] text-fog">No views in the last {range} days.</p>
      )}

      {/* brand-new card */}
      {empty && width > 0 && (
        <div className="absolute inset-0 grid place-items-center px-4 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="flex max-w-sm flex-col items-center rounded-card bg-white/85 px-6 py-5 text-center shadow-hair backdrop-blur-sm"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sand">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="mt-3 text-[15px] font-medium text-ink">No views yet</p>
            <p className="mt-1 text-[13px] leading-snug text-fog">Share your link to get the first one — it lands here the moment someone visits.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={onCopy} className="btn-outline btn-sm">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy link"}
              </button>
              <button type="button" onClick={onQr} className="btn-ghost btn-sm">
                <QrCode className="h-3.5 w-3.5" /> Show QR
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Screen-reader table of the same values */}
      <table className="sr-only">
        <caption>Views per day</caption>
        <tbody>
          {series.map((p) => (
            <tr key={p.key}>
              <th scope="row">{p.key}</th>
              <td>{p.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A faint, dashed "what it could look like" curve for the empty state. */
function GhostCurve({ left, width, top, height }: { left: number; width: number; top: number; height: number }) {
  const shape = [0.08, 0.14, 0.1, 0.22, 0.3, 0.26, 0.4, 0.36, 0.52, 0.48, 0.62, 0.58, 0.74];
  const pts = shape.map((v, i) => [left + (i / (shape.length - 1)) * width, top + height - v * height] as [number, number]);
  return (
    <motion.path
      d={monotonePath(pts)}
      fill="none"
      stroke={DOVE}
      strokeWidth={2}
      strokeDasharray="1 7"
      strokeLinecap="round"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    />
  );
}
