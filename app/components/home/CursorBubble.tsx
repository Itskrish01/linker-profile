import type { CursorPointerId } from "~/lib/types";

/**
 * Tiny line-drawn previews of Linker Profile's custom pointers, drawn in the page's
 * own ink — used as a legend in the cursor section.
 */
export function PointerGlyph({ id, className = "h-5 w-5" }: { id: CursorPointerId; className?: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      {id === "dot" ? (
        <>
          <circle cx="10" cy="10" r="3" fill="currentColor" />
          <circle cx="10" cy="10" r="7" {...common} opacity="0.25" />
        </>
      ) : id === "ring" ? (
        <>
          <circle cx="10" cy="10" r="6.5" {...common} />
          <circle cx="10" cy="10" r="1.5" fill="currentColor" />
        </>
      ) : id === "crosshair" ? (
        <>
          <path d="M10 2.5v5M10 12.5v5M2.5 10h5M12.5 10h5" {...common} />
          <circle cx="10" cy="10" r="0.9" fill="currentColor" />
        </>
      ) : id === "emoji" ? (
        <>
          <circle cx="10" cy="10" r="7" {...common} />
          <path d="M7 11.8c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5" {...common} />
          <circle cx="7.6" cy="8.2" r="0.9" fill="currentColor" />
          <circle cx="12.4" cy="8.2" r="0.9" fill="currentColor" />
        </>
      ) : id === "ink" ? (
        <path d="M4 3.5 16 9l-5.2 1.6L8.8 16z" {...common} strokeLinejoin="round" fill="currentColor" />
      ) : id === "hidden" ? (
        <circle cx="10" cy="10" r="6.5" {...common} strokeDasharray="2 2.6" />
      ) : (
        <path d="M5 3v12.5l3.4-3.2 2.4 5 2-1-2.3-4.8H15z" {...common} strokeLinejoin="round" />
      )}
    </svg>
  );
}
