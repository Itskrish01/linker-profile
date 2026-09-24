import { createRemoteJWKSet, jwtVerify } from "jose";
import { createRouteHandler, createUploadthing, UploadThingError, type FileRouter } from "uploadthing/server";

/*
 * UploadThing file router, served as a Netlify Function at /api/uploadthing.
 * It is the only server-side code in Linker: it keeps UPLOADTHING_TOKEN secret
 * and only signs uploads for users holding a valid Firebase ID token.
 */

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID ?? "linker-profile-e8109";

// Google's public keys for Firebase Auth ID tokens — no service account needed.
const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

async function requireUser(req: Request): Promise<string> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new UploadThingError({ code: "FORBIDDEN", message: "Sign in to upload images." });
  try {
    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
    });
    if (!payload.sub) throw new Error("missing subject");
    return payload.sub;
  } catch {
    throw new UploadThingError({ code: "FORBIDDEN", message: "Your session expired — sign in again." });
  }
}

const f = createUploadthing();

const image = (maxFileSize: "1MB" | "4MB") =>
  f({ image: { maxFileSize, maxFileCount: 1 } }, { awaitServerData: false })
    .middleware(async ({ req }) => ({ userId: await requireUser(req) }))
    .onUploadComplete(({ metadata, file }) => {
      console.log(`upload by ${metadata.userId}: ${file.ufsUrl}`);
    });

export const uploadRouter = {
  avatar: image("1MB"),
  cover: image("4MB"),
  background: image("4MB"),
} satisfies FileRouter;

export type UploadRouter = typeof uploadRouter;

const handler = createRouteHandler({ router: uploadRouter });

export default (req: Request) => handler(req);
