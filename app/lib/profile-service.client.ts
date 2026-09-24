import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { deleteUser, type User } from "firebase/auth";
import { genUploader } from "uploadthing/client";
import imageCompression from "browser-image-compression";
import { auth, db, track } from "./firebase.client";
import type { UploadRouter } from "../../netlify/functions/uploadthing";
import { applyTheme } from "./design";
import { createDefaultProfile, dayKey, normalizeProfile, normalizeStats } from "./profile";
import type { ProfileDoc, StatsDoc } from "./types";
import { normalizeUsername, validateUsername } from "./username";

/*
 * Firestore layout
 *   profiles/{uid}       public profile document (readable by anyone)
 *   usernames/{name}     { uid } — guarantees uniqueness, maps slug → uid
 *   stats/{uid}          { views } — increment-only for visitors
 *   stats/{uid}/clicks/{blockId}, stats/{uid}/days/{yyyy-mm-dd}   { n }
 *   users/{uid}          private account metadata
 */

export function watchProfile(uid: string, cb: (p: ProfileDoc | null) => void, onError?: (e: Error) => void) {
  return onSnapshot(
    doc(db(), "profiles", uid),
    (snap) => cb(snap.exists() ? normalizeProfile(snap.data()) : null),
    (e) => onError?.(e)
  );
}

export function watchStats(uid: string, cb: (s: StatsDoc) => void) {
  const state: StatsDoc = normalizeStats(null);
  const emit = () => cb({ ...state });
  const counters = (snap: { docs: { id: string; data: () => Record<string, unknown> }[] }) =>
    Object.fromEntries(snap.docs.map((d) => [d.id, Number(d.data().n) || 0]));
  const base = doc(db(), "stats", uid);
  const unsubs = [
    onSnapshot(base, (snap) => {
      state.views = normalizeStats(snap.data()).views;
      emit();
    }, emit),
    onSnapshot(collection(base, "clicks"), (snap) => {
      state.clicks = counters(snap);
      emit();
    }, emit),
    onSnapshot(query(collection(base, "days"), where(documentId(), ">=", dayKey(new Date(Date.now() - 90 * 86400000)))), (snap) => {
      state.days = counters(snap);
      emit();
    }, emit),
  ];
  return () => unsubs.forEach((u) => u());
}

export async function saveProfile(uid: string, patch: Partial<ProfileDoc>) {
  // Never allow identity fields to be rewritten through a generic save.
  const { uid: _u, username: _n, createdAt: _c, ...rest } = patch;
  await updateDoc(doc(db(), "profiles", uid), { ...rest, updatedAt: Date.now() });
}

export async function isUsernameAvailable(raw: string): Promise<boolean> {
  const name = normalizeUsername(raw);
  if (validateUsername(name)) return false;
  const snap = await getDoc(doc(db(), "usernames", name));
  return !snap.exists();
}

/** Look up a public profile (and its view count) by username. */
export async function getPublicProfile(raw: string): Promise<{ profile: ProfileDoc; views: number } | null> {
  const name = normalizeUsername(raw);
  if (!name) return null;
  const mapping = await getDoc(doc(db(), "usernames", name));
  const uid = mapping.exists() ? String(mapping.data().uid ?? "") : "";
  if (!uid) return null;
  const [profileSnap, statsSnap] = await Promise.all([
    getDoc(doc(db(), "profiles", uid)),
    getDoc(doc(db(), "stats", uid)).catch(() => null),
  ]);
  if (!profileSnap.exists()) return null;
  return {
    profile: normalizeProfile(profileSnap.data()),
    views: normalizeStats(statsSnap?.exists() ? statsSnap.data() : null).views,
  };
}

export async function getOwnProfile(uid: string): Promise<ProfileDoc | null> {
  const snap = await getDoc(doc(db(), "profiles", uid));
  return snap.exists() ? normalizeProfile(snap.data()) : null;
}

/** Atomically reserve a username and create the profile, stats and user docs. */
export async function claimUsername(user: User, raw: string, displayName: string, themeId?: string) {
  const name = normalizeUsername(raw);
  const err = validateUsername(name);
  if (err) throw new Error(err);

  const firestore = db();
  const nameRef = doc(firestore, "usernames", name);
  const profileRef = doc(firestore, "profiles", user.uid);

  await runTransaction(firestore, async (tx) => {
    const [taken, existing] = await Promise.all([tx.get(nameRef), tx.get(profileRef)]);
    if (taken.exists() && taken.data().uid !== user.uid) {
      throw new Error("That username was just taken — try another.");
    }
    if (existing.exists()) throw new Error("You already have a profile.");
    const profile = createDefaultProfile(user.uid, name, displayName, user.photoURL ?? "");
    if (themeId) profile.design = applyTheme(profile.design, themeId);
    tx.set(nameRef, { uid: user.uid });
    tx.set(profileRef, profile);
    tx.set(doc(firestore, "stats", user.uid), { views: 0 });
    tx.set(doc(firestore, "users", user.uid), {
      email: user.email ?? "",
      username: name,
      createdAt: Date.now(),
    });
  });
  track("sign_up_complete", { username: name });
  return name;
}

export async function changeUsername(uid: string, current: string, raw: string) {
  const next = normalizeUsername(raw);
  const err = validateUsername(next);
  if (err) throw new Error(err);
  if (next === current) return next;

  const firestore = db();
  await runTransaction(firestore, async (tx) => {
    const nextRef = doc(firestore, "usernames", next);
    const taken = await tx.get(nextRef);
    if (taken.exists()) throw new Error("That username is taken.");
    tx.set(nextRef, { uid });
    tx.delete(doc(firestore, "usernames", current));
    tx.update(doc(firestore, "profiles", uid), { username: next, updatedAt: Date.now() });
    tx.set(doc(firestore, "users", uid), { username: next }, { merge: true });
  });
  return next;
}

export async function deleteAccount(user: User, username: string) {
  const firestore = db();
  const statsRef = doc(firestore, "stats", user.uid);
  const counters = await Promise.all(["clicks", "days"].map((c) => getDocs(collection(statsRef, c))));
  const batch = writeBatch(firestore);
  counters.forEach((snap) => snap.docs.slice(0, 240).forEach((d) => batch.delete(d.ref)));
  batch.delete(doc(firestore, "profiles", user.uid));
  batch.delete(doc(firestore, "usernames", username));
  batch.delete(doc(firestore, "stats", user.uid));
  batch.delete(doc(firestore, "users", user.uid));
  await batch.commit();
  await deleteUser(user);
}

/** Make sure the stats doc exists (older accounts / partial sign-ups). */
export async function ensureStats(uid: string) {
  const ref = doc(db(), "stats", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) await setDoc(ref, { views: 0 });
}

/* ------------------------------------------------------------------ */
/*  Visitor analytics                                                  */
/* ------------------------------------------------------------------ */

export async function recordView(uid: string) {
  const key = `lp:viewed:${uid}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* storage unavailable — count anyway */
  }
  try {
    const firestore = db();
    const statsRef = doc(firestore, "stats", uid);
    const batch = writeBatch(firestore);
    batch.update(statsRef, { views: increment(1) });
    batch.set(doc(statsRef, "days", dayKey()), { n: increment(1) }, { merge: true });
    await batch.commit();
  } catch {
    /* views are best-effort */
  }
}

export async function recordClick(uid: string, blockId: string, label: string) {
  track("profile_link_click", { profile: uid, label });
  try {
    await setDoc(doc(db(), "stats", uid, "clicks", blockId), { n: increment(1) }, { merge: true });
  } catch {
    /* best-effort */
  }
}

/* ------------------------------------------------------------------ */
/*  Images                                                             */
/* ------------------------------------------------------------------ */

export type ImageKind = "avatar" | "cover" | "background";

const IMAGE_LIMITS: Record<ImageKind, number> = { avatar: 640, cover: 1400, background: 1920 };

// Served by netlify/functions/uploadthing.ts (see netlify.toml).
const { uploadFiles } = genUploader<UploadRouter>({ url: "/api/uploadthing", package: "linker-profile" });

/**
 * Compress an image in the browser and upload it to UploadThing through our
 * Netlify Function (which checks the Firebase login). If uploads aren't
 * available — e.g. plain `npm run dev` without Netlify — fall back to a small
 * inline data URL so the feature keeps working.
 */
export async function uploadImage(file: File, kind: ImageKind): Promise<{ url: string; inline: boolean }> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const compressed = await imageCompression(file, {
    maxSizeMB: kind === "avatar" ? 0.35 : 0.9,
    maxWidthOrHeight: IMAGE_LIMITS[kind],
    useWebWorker: true,
    fileType: "image/webp",
  });
  const upload = new File([compressed], `${kind}-${Date.now()}.webp`, { type: "image/webp" });

  try {
    const user = auth().currentUser;
    if (!user) throw new Error("Sign in to upload images.");
    const token = await user.getIdToken();
    const [res] = await uploadFiles(kind, {
      files: [upload],
      headers: { Authorization: `Bearer ${token}` },
    });
    const url = res?.ufsUrl ?? res?.url;
    if (!url) throw new Error("Upload returned no URL");
    return { url, inline: false };
  } catch (e) {
    console.warn("UploadThing upload failed, using inline image", e);
    const tiny = await imageCompression(file, {
      maxSizeMB: 0.08,
      maxWidthOrHeight: kind === "avatar" ? 320 : 900,
      useWebWorker: true,
      fileType: "image/webp",
    });
    return { url: await imageCompression.getDataUrlFromFile(tiny), inline: true };
  }
}

/* ------------------------------------------------------------------ */
/*  Link previews                                                      */
/* ------------------------------------------------------------------ */

export interface LinkPreview {
  url: string;
  title: string;
  description: string;
  image: string;
  icon: string;
  siteName: string;
}

/**
 * Read a link's Open Graph metadata through netlify/functions/link-preview.ts.
 * Throws with a readable message when the page can't be previewed.
 */
export async function fetchLinkPreview(url: string): Promise<LinkPreview> {
  const user = auth().currentUser;
  if (!user) throw new Error("Sign in first.");
  const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`, {
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
  });
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error("Link previews aren't available here (run with Netlify).");
  const body = (await res.json()) as LinkPreview & { error?: string };
  if (!res.ok || body.error) throw new Error(body.error ?? "Couldn't read that page.");
  return body;
}
