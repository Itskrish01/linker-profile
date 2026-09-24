import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";

interface AuthState {
  user: User | null;
  /** True until Firebase has restored (or ruled out) a session in the browser. */
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });

  useEffect(() => {
    let unsub: (() => void) | undefined;
    let cancelled = false;
    // Loaded lazily so the auth SDK never runs during SSR.
    Promise.all([import("firebase/auth"), import("./firebase.client")]).then(
      ([{ onAuthStateChanged }, fb]) => {
        if (cancelled) return;
        fb.analytics();
        unsub = onAuthStateChanged(fb.auth(), (user) => setState({ user, loading: false }));
      }
    );
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
