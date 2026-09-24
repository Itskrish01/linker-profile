import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { isCursorActive, mountCursor } from "~/lib/cursor-engine";
import type { CursorConfig } from "~/lib/types";
import { cn } from "~/lib/utils";

/**
 * Mount cursor effects on `ref.current`. Remounts when the config's content or
 * `contained` changes and cleans up on unmount. No-op for inactive configs.
 */
export function useCursorEffect(
  ref: RefObject<HTMLElement>,
  config: CursorConfig | null | undefined,
  contained: boolean
): void {
  const key = isCursorActive(config) ? JSON.stringify(config) : "";

  useEffect(() => {
    const host = ref.current;
    if (!host || !key) return;
    return mountCursor(host, JSON.parse(key) as CursorConfig, { contained });
  }, [ref, key, contained]);
}

/** A relatively positioned box that previews a cursor config inside itself. */
export function CursorPlayground({
  config,
  className,
  children,
}: {
  config: CursorConfig;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useCursorEffect(ref, config, true);
  return (
    <div ref={ref} className={cn("relative", className)}>
      {children}
    </div>
  );
}
