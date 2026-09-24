import { Loader2, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { geocode, type Place } from "~/lib/map";
import { cn } from "~/lib/utils";

export interface PickedPlace {
  label: string;
  /** Absent when the user kept just the name (no search result). */
  lat?: number;
  lng?: number;
}

/**
 * Search for a place (Photon/OpenStreetMap) and pick one. Coordinates are
 * chosen here, in the editor, and stored — public pages never geocode.
 * If search is unavailable the typed name can still be used on its own.
 */
export function PlaceSearch({
  initial = "",
  onPick,
  autoFocus,
  className,
  compact,
}: {
  initial?: string;
  onPick: (p: PickedPlace) => void;
  autoFocus?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const [q, setQ] = useState(initial);
  const [results, setResults] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults([]);
      setState("idle");
      return;
    }
    const ctrl = new AbortController();
    setState("loading");
    const t = setTimeout(() => {
      geocode(query, ctrl.signal).then((r) => {
        if (ctrl.signal.aborted) return;
        setResults(r);
        setState("done");
      });
    }, 320);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const name = q.trim();

  return (
    <div className={cn("flex flex-col gap-2", className)} onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fog" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (results[0]) onPick(results[0]);
              else if (name && state !== "loading") onPick({ label: name });
            }
          }}
          placeholder="Search a city, neighbourhood or place"
          aria-label="Search for a place"
          className={cn("field !pl-9", compact && "!h-10")}
        />
        {state === "loading" && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-fog" />}
      </label>
      {(results.length > 0 || (state === "done" && name) || (state === "idle" && name.length >= 2)) && (
        <ul className="flex max-h-60 flex-col overflow-y-auto rounded-small bg-white p-1 shadow-hair" role="listbox" aria-label="Places">
          {results.map((r) => (
            <li key={`${r.label}-${r.lat}-${r.lng}`}>
              <button
                type="button"
                onClick={() => onPick(r)}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13.5px] text-ink transition hover:bg-cream"
              >
                <MapPin className="h-4 w-4 shrink-0 text-fog" />
                <span className="truncate">{r.label}</span>
              </button>
            </li>
          ))}
          {state === "done" && results.length === 0 && (
            <li className="px-2.5 py-2 text-[12.5px] text-fog">No places found — search may be unavailable right now.</li>
          )}
          {name && (
            <li>
              <button
                type="button"
                onClick={() => onPick({ label: name })}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-fog transition hover:bg-cream hover:text-ink"
              >
                <span className="grid h-4 w-4 shrink-0 place-items-center text-[15px] leading-none">“</span>
                <span className="truncate">
                  Use “<span className="font-medium text-ink">{name}</span>” without a pin
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
