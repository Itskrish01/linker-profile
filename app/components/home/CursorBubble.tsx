import { motion, useReducedMotion } from "framer-motion";

const TINTS = {
  green: { bg: "#dcefd9", fg: "#2f5a35", arrow: "#5f9a66" },
  blue: { bg: "#dce8fa", fg: "#2b4a7a", arrow: "#6d8fc4" },
  peach: { bg: "#fbe1d1", fg: "#5d2a1a", arrow: "#c98a6a" },
} as const;

export type BubbleTint = keyof typeof TINTS;

interface CursorBubbleProps {
  initials: string;
  tint: BubbleTint;
  /** Which way the pointer arrow points (it sits at that corner of the bubble). */
  direction?: "left" | "right";
  className?: string;
  /** Drift path in px, e.g. [[0,0],[14,-8],[4,10]]. */
  path?: [number, number][];
  duration?: number;
  delay?: number;
}

/**
 * Signature motif: a tinted avatar bubble with a small directional pointer,
 * like a collaborator's cursor drifting across a canvas.
 */
export function CursorBubble({
  initials,
  tint,
  direction = "left",
  className = "",
  path = [
    [0, 0],
    [12, -10],
    [-6, 8],
    [0, 0],
  ],
  duration = 9,
  delay = 0,
}: CursorBubbleProps) {
  const reduce = useReducedMotion();
  const t = TINTS[tint];
  const flip = direction === "right";

  return (
    <motion.div
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 select-none ${className}`}
      initial={reduce ? false : { opacity: 0, scale: 0.8 }}
      animate={
        reduce
          ? { opacity: 1 }
          : {
              opacity: 1,
              scale: 1,
              x: path.map((p) => p[0]),
              y: path.map((p) => p[1]),
            }
      }
      transition={{
        opacity: { duration: 0.5, delay },
        scale: { duration: 0.5, delay },
        x: { duration, delay, repeat: Infinity, ease: "easeInOut" },
        y: { duration, delay, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      <div className={`flex items-start ${flip ? "flex-row-reverse" : ""}`}>
        <svg
          width="16"
          height="18"
          viewBox="0 0 16 18"
          className={`-mb-1 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)] ${flip ? "-scale-x-100 -ml-1" : "-mr-1"}`}
        >
          <path
            d="M1.5 1.2 14 7.6c.7.4.6 1.4-.2 1.6l-5.1 1.4-2.3 4.9c-.3.7-1.4.6-1.6-.1L1.1 2.1c-.2-.6.5-1.2 1-.9Z"
            fill={t.arrow}
            stroke="#fff"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="mt-3 grid h-9 w-9 place-items-center rounded-full text-[12px] font-480 tracking-wide ring-2 ring-white"
          style={{ backgroundColor: t.bg, color: t.fg }}
        >
          {initials}
        </span>
      </div>
    </motion.div>
  );
}
