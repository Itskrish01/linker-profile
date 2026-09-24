import { Link } from "@remix-run/react";

/** Serif "Linker" wordmark with a small ink dot. */
export function Wordmark({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" }) {
  return (
    <Link
      to="/"
      aria-label="Linker home"
      className={`group inline-flex items-baseline gap-[3px] rounded-full font-serif font-normal leading-none tracking-[-0.02em] text-ink ${
        size === "md" ? "text-[28px]" : "text-[24px]"
      } ${className}`}
    >
      <span>
        <em className="italic">L</em>inker
      </span>
      <span
        aria-hidden="true"
        className="inline-block h-[7px] w-[7px] translate-y-[-1px] rounded-full bg-ink transition-transform duration-300 group-hover:scale-125"
      />
    </Link>
  );
}
