import { useId } from "react";

/** Smooth (Catmull-Rom → cubic Bézier) path through evenly spaced points. */
function smoothPath(values: number[], w: number, h: number, pad = 4) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * w,
    pad + (1 - (v - min) / span) * (h - pad * 2),
  ]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return { d, last: pts[pts.length - 1] };
}

interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
  /** Faint area wash under the line. */
  area?: boolean;
  /** Dot on the most recent value. */
  endDot?: boolean;
  strokeWidth?: number;
}

/** Gestural sienna line chart — no axes, no grid. Decorative. */
export function Sparkline({
  values,
  width = 220,
  height = 64,
  className = "",
  area = true,
  endDot = true,
  strokeWidth = 2,
}: SparklineProps) {
  const id = useId().replace(/:/g, "");
  const { d, last } = smoothPath(values, width, height);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`block w-full overflow-visible ${className}`}
      aria-hidden="true"
    >
      {area ? (
        <>
          <defs>
            <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#5d2a1a" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#5d2a1a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${d} L${width},${height} L0,${height} Z`} fill={`url(#g${id})`} />
        </>
      ) : null}
      <path
        d={d}
        fill="none"
        stroke="#5d2a1a"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {endDot ? (
        <circle cx={last[0]} cy={last[1]} r={3.5} fill="#5d2a1a" stroke="#fff" strokeWidth={2} />
      ) : null}
    </svg>
  );
}
