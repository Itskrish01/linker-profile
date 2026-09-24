import { useEffect, useState } from "react";

/*
 * Tiny fetch-once-per-session loader for /api/social-widget. Results (and
 * failures) are cached in memory per query so re-renders, remounts and
 * multiple tiles for the same account never refetch. Each mount aborts its
 * own request on unmount.
 */

type Entry = { ok: true; data: unknown } | { ok: false };
const cache = new Map<string, Entry>();

export type WidgetState<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "error" };

function readCache<T>(key: string): WidgetState<T> | null {
  const hit = cache.get(key);
  if (!hit) return null;
  return hit.ok ? { status: "ready", data: hit.data as T } : { status: "error" };
}

export function useSocialWidget<T>(query: string | null, validate: (data: unknown) => data is T): WidgetState<T> {
  const key = query ?? "";
  const [state, setState] = useState<{ key: string; value: WidgetState<T> }>(() => ({
    key,
    value: readCache<T>(key) ?? { status: query ? "loading" : "error" },
  }));

  useEffect(() => {
    if (!query) {
      setState({ key, value: { status: "error" } });
      return;
    }
    const hit = readCache<T>(key);
    if (hit) {
      setState({ key, value: hit });
      return;
    }
    setState({ key, value: { status: "loading" } });
    const ctrl = new AbortController();
    fetch(`/api/social-widget?${query}`, { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const data: unknown = await res.json(); // an SPA fallback (HTML) throws here too
        if (!validate(data)) throw new Error("bad payload");
        cache.set(key, { ok: true, data });
        setState({ key, value: { status: "ready", data } });
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        cache.set(key, { ok: false });
        setState({ key, value: { status: "error" } });
      });
    return () => ctrl.abort();
    // `validate` is expected to be a stable module-level function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Until the effect catches up with a changed query, don't show stale data.
  if (state.key !== key) return readCache<T>(key) ?? { status: query ? "loading" : "error" };
  return state.value;
}
