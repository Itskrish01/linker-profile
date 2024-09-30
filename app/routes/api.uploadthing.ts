import {
  createRouteHandler,
  createUploadthing,
  type FileRouter,
} from "uploadthing/remix";
import { UploadThingError } from "uploadthing/server";
import { getSession } from "~/utils/auth.server";

const f = createUploadthing();

const uploadRouter = {
  imageUploader: f({
    image: {
      maxFileSize: "1MB",
      maxFileCount: 1,
      additionalProperties: { aspectRatio: 1080 / 1920 },
    },
  })
    .middleware(async ({ req }) => {
      const session = await getSession(req);

      if (!session) {
        throw new UploadThingError("You need to be logged in to upload files");
      }
      return { userId: session.get("userId") };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Upload complete for userId:", metadata.userId);

      console.log("file url", file.url);

      return { uploadedBy: metadata.userId };
    }),
} satisfies FileRouter;

export const { action, loader } = createRouteHandler({
  router: uploadRouter,

  // Apply an (optional) custom config:
  // config: { ... },
});

export type UploadRouter = typeof uploadRouter;
