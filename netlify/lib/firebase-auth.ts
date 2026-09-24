import { createRemoteJWKSet, jwtVerify } from "jose";
import { FIREBASE_PROJECT_ID } from "./env.ts";

// Google's public keys for Firebase Auth ID tokens — no service account needed.
const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export class AuthError extends Error {}

/** Verify the `Authorization: Bearer <Firebase ID token>` header and return the user's uid. */
export async function requireFirebaseUser(req: Request): Promise<string> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new AuthError("Sign in first.");
  try {
    const projectId = FIREBASE_PROJECT_ID();
    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    if (!payload.sub) throw new Error("missing subject");
    return payload.sub;
  } catch {
    throw new AuthError("Your session expired — sign in again.");
  }
}
