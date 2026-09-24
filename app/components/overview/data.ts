import { dayKey } from "~/lib/profile";
import { formattedNumber } from "~/lib/utils";

export type RangeDays = 7 | 30 | 90;
export const RANGES: RangeDays[] = [7, 30, 90];

export interface DayPoint {
  key: string;
  value: number;
}

/** `n` consecutive UTC days ending `offset` days before today (oldest first). */
export function daySeries(days: Record<string, number>, n: number, offset = 0): DayPoint[] {
  const out: DayPoint[] = [];
  const now = Date.now();
  for (let i = n - 1 + offset; i >= offset; i--) {
    const key = dayKey(new Date(now - i * 86400000));
    out.push({ key, value: days[key] ?? 0 });
  }
  return out;
}

export const sum = (pts: DayPoint[]) => pts.reduce((a, p) => a + p.value, 0);

/** Percent change, or null when there is nothing to compare against. */
export function pctChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** 1,234 below ten thousand, 12K above. */
export function fmt(n: number): string {
  return n < 10000 ? n.toLocaleString("en-US") : formattedNumber(n);
}

const asDate = (key: string) => new Date(`${key}T00:00:00Z`);

export function shortDate(key: string): string {
  return asDate(key).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function weekday(key: string): string {
  return asDate(key).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export function longDate(key: string): string {
  return asDate(key).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export function timeAgo(ms: number): string {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** A "nice" axis maximum and step for 0-based ticks (≈4 intervals). */
export function niceScale(max: number, intervals = 4): { max: number; step: number } {
  if (max <= 0) return { max: 4, step: 1 };
  const raw = max / intervals;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = Math.max(1, nice * mag);
  const niceStep = Number.isInteger(step) ? step : Math.ceil(step);
  return { max: Math.ceil(max / niceStep) * niceStep, step: niceStep };
}

/**
 * Monotone cubic (Fritsch–Carlson) path through points — smooth, but never
 * overshoots below zero or above a peak the way a naive bezier does.
 */
export function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    slope[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const t: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    t[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / slope[i - 1] + (dx[i] + 2 * dx[i - 1]) / slope[i]);
  }
  t[n - 1] = slope[n - 2];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}
