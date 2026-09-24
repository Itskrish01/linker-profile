import { useMemo } from "react";
import { useSocialWidget } from "./use-social-widget";

/*
 * GitHub contribution graph, bento.me style: the most recent `weeks` columns
 * of rounded squares that stretch to the container's width. Every colour is
 * `currentColor` at a level-based opacity, so the caller sets the hue with a
 * text colour. If the data can't be loaded (e.g. local dev without Netlify
 * functions), a deterministic placeholder graph is drawn faintly instead.
 */

interface GitHubData {
  user: string;
  total: number;
  weeks: number[][];
}

function isGitHubData(d: unknown): d is GitHubData {
  const v = d as GitHubData;
  return !!v && typeof v === "object" && Array.isArray(v.weeks) && v.weeks.every((w) => Array.isArray(w));
}

const LEVEL_OPACITY = [0.1, 0.32, 0.52, 0.76, 1];

const CSS = `
@keyframes lpw-gh-shimmer{0%,100%{opacity:.06}50%{opacity:.16}}
.lpw-gh-shimmer{animation:lpw-gh-shimmer 1.6s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.lpw-gh-shimmer{animation:none;opacity:.1}}
`;

/** FNV-1a string hash → 32-bit seed. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A plausible-looking graph: busier weekdays, streaky weeks. Same username → same picture. */
function placeholderWeeks(username: string, count: number): number[][] {
  const rand = rng(hash(username.toLowerCase() || "github"));
  const out: number[][] = [];
  for (let w = 0; w < count; w++) {
    const intensity = 0.25 + rand() * 0.75; // how active this week is
    const week: number[] = [];
    for (let d = 0; d < 7; d++) {
      const weekday = d > 0 && d < 6 ? 1 : 0.45;
      const r = rand() * intensity * weekday;
      week.push(r < 0.12 ? 0 : r < 0.3 ? 1 : r < 0.5 ? 2 : r < 0.68 ? 3 : 4);
    }
    out.push(week);
  }
  return out;
}

function cx(...c: (string | false | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function GitHubGraph({ username, weeks = 20, className }: { username: string; weeks?: number; className?: string }) {
  const user = username.trim().replace(/^@/, "");
  const valid = /^[a-zA-Z0-9-]{1,39}$/.test(user);
  const state = useSocialWidget<GitHubData>(valid ? `kind=github&user=${encodeURIComponent(user)}` : null, isGitHubData);
  const cols = Math.max(1, Math.min(53, Math.round(weeks)));

  const fallback = useMemo(() => placeholderWeeks(user, cols), [user, cols]);

  const mode = state.status === "ready" ? "ready" : state.status === "loading" ? "loading" : "fallback";
  let grid: number[][];
  if (state.status === "ready") {
    grid = state.data.weeks.slice(-cols);
    // Pad on the left if the account's graph is shorter than asked for.
    while (grid.length < cols) grid = [[0, 0, 0, 0, 0, 0, 0], ...grid];
  } else if (mode === "loading") {
    grid = Array.from({ length: cols }, () => [0, 0, 0, 0, 0, 0, 0]);
  } else {
    grid = fallback;
  }

  const gap = cols > 30 ? 2 : 3;
  const label =
    state.status === "ready"
      ? `${state.data.total.toLocaleString("en")} GitHub contributions in the last year by ${user}`
      : `GitHub contributions by ${user}`;

  return (
    <div
      role="img"
      aria-label={label}
      aria-busy={mode === "loading" || undefined}
      data-state={mode}
      className={cx("w-full", className)}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gridTemplateRows: "repeat(7, auto)",
        gridAutoFlow: "column",
        gap,
        opacity: mode === "fallback" ? 0.4 : 1,
      }}
    >
      <style>{CSS}</style>
      {grid.map((week, c) =>
        Array.from({ length: 7 }, (_, d) => {
          const level = week[d];
          const empty = level === undefined; // future days in the current week
          return (
            <span
              key={`${c}-${d}`}
              className={cx("block aspect-square", mode === "loading" && "lpw-gh-shimmer")}
              style={{
                gridColumn: c + 1,
                gridRow: d + 1,
                borderRadius: "22%",
                background: "currentColor",
                opacity: empty ? 0 : mode === "loading" ? undefined : LEVEL_OPACITY[Math.max(0, Math.min(4, level))],
                animationDelay: mode === "loading" ? `${(c * 45 + d * 20) % 1600}ms` : undefined,
              }}
            />
          );
        }),
      )}
    </div>
  );
}
