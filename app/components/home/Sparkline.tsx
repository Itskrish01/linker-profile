import { motion, useReducedMotion } from "framer-motion";

/** Smooth (Catmull-Rom → cubic Bézier) path through evenly spaced points. */
function smoothPath(values: number[], w: number, h: number, pad = 6) {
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
  /** Dot on the most recent value. */
  endDot?: boolean;
}

/**
 * Minimal line chart: a single 1.5px ink stroke, no axes, no grid, no fill.
 * Draws itself in the first time it scrolls into view. Decorative.
 */
export function Sparkline({ values, width = 480, height = 120, className = "", endDot = true }: SparklineProps) {
  const reduce = useReducedMotion();
  const { d, last } = smoothPath(values, width, height);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`block w-full overflow-visible ${className}`}
      aria-hidden="true"
    >
      <motion.path
        d={d}
        fill="none"
        stroke="#0a0a0a"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      />
      {endDot ? (
        <motion.circle
          cx={last[0]}
          cy={last[1]}
          r={3}
          fill="#0a0a0a"
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.4, duration: 0.3 }}
        />
      ) : null}
    </svg>
  );
}
