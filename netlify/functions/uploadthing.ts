import { createRouteHandler, createUploadthing, UploadThingError, type FileRouter } from "uploadthing/server";
import { requireFirebaseUser } from "../lib/firebase-auth.ts";

/*
 * UploadThing file router, served as a Netlify Function at /api/uploadthing.
 * It keeps UPLOADTHING_TOKEN secret and only signs uploads for users holding
 * a valid Firebase ID token.
 */

async function requireUser(req: Request): Promise<string> {
  try {
    return await requireFirebaseUser(req);
  } catch (e) {
    throw new UploadThingError({ code: "FORBIDDEN", message: e instanceof Error ? e.message : "Sign in to upload images." });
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
