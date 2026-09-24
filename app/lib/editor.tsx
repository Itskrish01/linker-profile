import type { User } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { DesignConfig, ProfileDoc, StatsDoc } from "./types";

export type SaveState = "saved" | "pending" | "saving" | "error";

interface EditorValue {
  user: User;
  profile: ProfileDoc;
  stats: StatsDoc;
  saveState: SaveState;
  /** Patch top-level profile fields; saved to Firestore after a short debounce. */
  update: (patch: Partial<ProfileDoc> | ((p: ProfileDoc) => Partial<ProfileDoc>)) => void;
  /** Patch design fields using an updater on the current design. */
  updateDesign: (fn: (d: DesignConfig) => DesignConfig) => void;
  flush: () => Promise<void>;
  /** Replace local state after an out-of-band write (e.g. username change). */
  replace: (p: ProfileDoc) => void;
}

const EditorContext = createContext<EditorValue | null>(null);

export function useEditor(): EditorValue {
  const v = useContext(EditorContext);
  if (!v) throw new Error("useEditor must be used inside <EditorProvider>");
  return v;
}

const SAVE_DELAY = 700;

export function EditorProvider({
  user,
  initial,
  stats,
  children,
}: {
  user: User;
  initial: ProfileDoc;
  stats: StatsDoc;
  children: ReactNode;
}) {
  const [profile, setProfile] = useState(initial);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const latest = useRef(profile);
  const dirty = useRef(new Set<keyof ProfileDoc>());
  const timer = useRef<ReturnType<typeof setTimeout>>();

  latest.current = profile;

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current.size) return;
    const keys = Array.from(dirty.current);
    dirty.current.clear();
    const patch: Partial<ProfileDoc> = {};
    for (const k of keys) (patch as Record<string, unknown>)[k] = latest.current[k];
    setSaveState("saving");
    try {
      const { saveProfile } = await import("./profile-service.client");
      await saveProfile(user.uid, patch);
      setSaveState(dirty.current.size ? "pending" : "saved");
    } catch (e) {
      console.error(e);
      keys.forEach((k) => dirty.current.add(k));
      setSaveState("error");
    }
  }, [user.uid]);

  const schedule = useCallback(() => {
    setSaveState("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  const update = useCallback<EditorValue["update"]>(
    (patchOrFn) => {
      setProfile((prev) => {
        const patch = typeof patchOrFn === "function" ? patchOrFn(prev) : patchOrFn;
        (Object.keys(patch) as (keyof ProfileDoc)[]).forEach((k) => dirty.current.add(k));
        return { ...prev, ...patch };
      });
      schedule();
    },
    [schedule]
  );

  const updateDesign = useCallback<EditorValue["updateDesign"]>(
    (fn) => update((p) => ({ design: fn(p.design) })),
    [update]
  );

  const replace = useCallback((p: ProfileDoc) => setProfile(p), []);

  // Save before the tab closes / the editor unmounts.
  useEffect(() => {
    const onHide = () => {
      if (dirty.current.size) void flush();
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      onHide();
    };
  }, [flush]);

  // Adopt remote changes (another tab/device) when we have nothing pending.
  useEffect(() => {
    if (!dirty.current.size && initial.updatedAt > latest.current.updatedAt) setProfile(initial);
  }, [initial]);

  return (
    <EditorContext.Provider value={{ user, profile, stats, saveState, update, updateDesign, flush, replace }}>
      {children}
    </EditorContext.Provider>
  );
}
