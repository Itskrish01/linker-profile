import { connectFirestoreEmulator, doc, getDoc, getFirestore, type Firestore } from "firebase/firestore/lite";
import { getFirebaseApp, USE_EMULATORS } from "./firebase";
import { normalizeProfile, normalizeStats } from "./profile";
import type { ProfileDoc, StatsDoc } from "./types";
import { normalizeUsername } from "./username";

let _db: Firestore | null = null;
function db(): Firestore {
  if (!_db) {
    _db = getFirestore(getFirebaseApp());
    if (USE_EMULATORS) connectFirestoreEmulator(_db, "127.0.0.1", 8080);
  }
  return _db;
}

/**
 * Server-side read of a public profile via the lightweight Firestore REST
 * client. Profiles, username mappings and stats are world-readable in
 * `firestore.rules`, so no admin credentials are required.
 */
export async function getPublicProfile(
  rawUsername: string
): Promise<{ profile: ProfileDoc; stats: StatsDoc } | null> {
  const username = normalizeUsername(rawUsername);
  if (!username) return null;
  const mapping = await getDoc(doc(db(), "usernames", username));
  if (!mapping.exists()) return null;
  const uid = String(mapping.data().uid ?? "");
  if (!uid) return null;

  const [profileSnap, statsSnap] = await Promise.all([
    getDoc(doc(db(), "profiles", uid)),
    getDoc(doc(db(), "stats", uid)).catch(() => null),
  ]);
  if (!profileSnap.exists()) return null;

  return {
    profile: normalizeProfile(profileSnap.data()),
    stats: normalizeStats(statsSnap?.exists() ? statsSnap.data() : null),
  };
}
