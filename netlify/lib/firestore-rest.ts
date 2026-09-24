import { env, FIREBASE_PROJECT_ID } from "./env.ts";

/*
 * Minimal read-only Firestore REST client for Netlify functions (Node) and
 * edge functions (Deno). It uses only web-standard APIs and reads documents
 * that firestore.rules make world-readable (profiles, usernames, stats).
 */

type FsValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  mapValue?: { fields?: Record<string, FsValue> };
  arrayValue?: { values?: FsValue[] };
};

export function decodeValue(v: FsValue): unknown {
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.timestampValue !== undefined) return Date.parse(v.timestampValue);
  if (v.mapValue) return decodeFields(v.mapValue.fields ?? {});
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decodeValue);
  return null;
}

function decodeFields(fields: Record<string, FsValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = decodeValue(v);
  return out;
}

function baseUrl(): string {
  const emulator = env("FIRESTORE_EMULATOR_HOST");
  const root = emulator ? `http://${emulator}` : "https://firestore.googleapis.com";
  return `${root}/v1/projects/${FIREBASE_PROJECT_ID()}/databases/(default)/documents`;
}

/** Fetch one document; returns null when it doesn't exist or can't be read. */
export async function getDocument(path: string, timeoutMs = 4000): Promise<Record<string, unknown> | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl()}/${path}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const body = (await res.json()) as { fields?: Record<string, FsValue> };
    return decodeFields(body.fields ?? {});
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface PublicProfileRaw {
  uid: string;
  profile: Record<string, unknown>;
  views: number;
}

/** Resolve a username to its public profile document plus view count. */
export async function fetchPublicProfile(rawUsername: string): Promise<PublicProfileRaw | null> {
  const username = rawUsername.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9._-]{1,30}$/.test(username)) return null;
  const mapping = await getDocument(`usernames/${encodeURIComponent(username)}`);
  const uid = typeof mapping?.uid === "string" ? mapping.uid : "";
  if (!uid) return null;
  const [profile, stats] = await Promise.all([getDocument(`profiles/${uid}`), getDocument(`stats/${uid}`)]);
  if (!profile) return null;
  return { uid, profile, views: typeof stats?.views === "number" ? stats.views : 0 };
}
