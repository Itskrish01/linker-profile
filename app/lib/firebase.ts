import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";

/**
 * Firebase web configuration. These values identify the project to the
 * client SDK and are safe to ship to the browser — access is enforced by the
 * security rules in `firestore.rules` / `storage.rules`. Each value can be
 * overridden with a `VITE_FIREBASE_*` environment variable.
 */
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? "AIzaSyCTwkrU5_tklX-VehOE3J2KCV8wP7os5rI",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? "linker-profile-e8109.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? "linker-profile-e8109",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? "linker-profile-e8109.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "897392978323",
  appId: env.VITE_FIREBASE_APP_ID ?? "1:897392978323:web:50c93d8658522f1768a066",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID ?? "G-SQ0V14NGWG",
};

export function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/** Point the SDKs at the local Firebase emulators (see README). */
export const USE_EMULATORS = env.VITE_USE_EMULATORS === "true";

/**
 * Public origin used for share links and QR codes. Defaults to wherever the
 * app is being served from; set VITE_SITE_URL to pin a custom domain.
 */
export const SITE_URL: string =
  (env.VITE_SITE_URL as string | undefined) ??
  (typeof window !== "undefined" ? window.location.origin : "https://linker-profile.netlify.app");
