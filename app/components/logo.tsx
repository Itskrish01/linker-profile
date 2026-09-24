import { Link } from "@remix-run/react";
import { cn } from "~/lib/utils";

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("group inline-flex items-baseline gap-0.5 text-ink", className)} aria-label="Linker home">
      <span className="font-serif text-[28px] leading-none tracking-[-0.02em]">
        <em>L</em>inker
      </span>
      <span className="h-1.5 w-1.5 rounded-full bg-ink transition-colors group-hover:bg-sienna" />
    </Link>
  );
}
