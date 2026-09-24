/** Read an environment variable in both Netlify runtimes (Node functions and Deno edge functions). */
export function env(key: string): string | undefined {
  const g = globalThis as unknown as {
    Netlify?: { env?: { get(k: string): string | undefined } };
    process?: { env?: Record<string, string | undefined> };
  };
  return g.Netlify?.env?.get(key) ?? g.process?.env?.[key];
}

export const FIREBASE_PROJECT_ID = () => env("FIREBASE_PROJECT_ID") ?? "linker-profile-e8109";
