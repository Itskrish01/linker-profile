import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";
import {
  getAnalytics,
  isSupported,
  logEvent,
  type Analytics,
} from "firebase/analytics";
import { getFirebaseApp, USE_EMULATORS } from "./firebase";

/*
 * Browser-only Firebase services. The `.client` suffix keeps this module out
 * of the server bundle, so everything here must only be touched from effects
 * or event handlers.
 */

let _auth: Auth | null = null;
let _db: Firestore | null = null;
let _storage: FirebaseStorage | null = null;
let _analytics: Promise<Analytics | null> | null = null;

export function auth(): Auth {
  if (!_auth) {
    _auth = getAuth(getFirebaseApp());
    if (USE_EMULATORS) connectAuthEmulator(_auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return _auth;
}

export function db(): Firestore {
  if (!_db) {
    _db = getFirestore(getFirebaseApp());
    if (USE_EMULATORS) connectFirestoreEmulator(_db, "127.0.0.1", 8080);
  }
  return _db;
}

export function storage(): FirebaseStorage {
  if (!_storage) {
    _storage = getStorage(getFirebaseApp());
    if (USE_EMULATORS) connectStorageEmulator(_storage, "127.0.0.1", 9199);
  }
  return _storage;
}

export function analytics(): Promise<Analytics | null> {
  if (!_analytics) {
    _analytics = (USE_EMULATORS ? Promise.resolve(false) : isSupported())
      .then((ok) => (ok ? getAnalytics(getFirebaseApp()) : null))
      .catch(() => null);
  }
  return _analytics;
}

export function track(event: string, params?: Record<string, unknown>) {
  analytics().then((a) => {
    if (a) logEvent(a, event, params);
  });
}
