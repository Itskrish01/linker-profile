import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth, track } from "./firebase.client";

export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth(), email.trim(), password);
  if (displayName) await updateProfile(cred.user, { displayName });
  track("sign_up", { method: "password" });
  return cred.user;
}

export async function signInWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth(), email.trim(), password);
  track("login", { method: "password" });
  return cred.user;
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth(), provider);
  track("login", { method: "google" });
  return cred.user;
}

export function resetPassword(email: string) {
  return sendPasswordResetEmail(auth(), email.trim());
}

export function signOutUser() {
  return signOut(auth());
}

const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "That email and password don't match.",
  "auth/wrong-password": "That email and password don't match.",
  "auth/user-not-found": "No account with that email yet.",
  "auth/email-already-in-use": "An account with that email already exists — try logging in.",
  "auth/weak-password": "Use at least 6 characters for your password.",
  "auth/invalid-email": "That doesn't look like a valid email.",
  "auth/too-many-requests": "Too many attempts. Take a breather and try again shortly.",
  "auth/popup-closed-by-user": "The sign-in window was closed.",
  "auth/cancelled-popup-request": "The sign-in window was closed.",
  "auth/popup-blocked": "Your browser blocked the sign-in popup.",
  "auth/network-request-failed": "Network error — check your connection.",
  "auth/operation-not-allowed": "This sign-in method isn't enabled for the project yet.",
  "auth/unauthorized-domain": "This domain isn't authorised for sign-in in the Firebase console.",
  "auth/requires-recent-login": "Please log in again to confirm it's you.",
  "permission-denied": "You don't have permission to do that.",
};

export function friendlyError(e: unknown): string {
  if (e instanceof FirebaseError) return MESSAGES[e.code] ?? e.message.replace(/^Firebase: /, "");
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}
