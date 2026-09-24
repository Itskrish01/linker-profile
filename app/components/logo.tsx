import { Link } from "@remix-run/react";
import { cn } from "~/lib/utils";

/** Two interlocking strokes inside a black disc — a "link" reduced to a mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-6 w-6", className)} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#0a0a0a" />
      <path d="M8.2 13.9 13.9 8.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M10.6 7.4 11.5 6.5a3 3 0 0 1 4.2 4.2l-.9.9M13.4 16.6l-.9.9a3 3 0 0 1-4.2-4.2l.9-.9"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2 text-ink", className)} aria-label="Linker Profile home">
      <LogoMark />
      <span className="text-[17px] font-medium tracking-[-0.02em]">Linker Profile</span>
    </Link>
  );
}
