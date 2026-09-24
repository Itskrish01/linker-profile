import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import type { ImageKind } from "~/lib/profile-service.client";

/**
 * Upload images for the Bento editor while tracking which tiles are busy.
 * `upload(key, file, kind, onUrl)` compresses + uploads (UploadThing, with an
 * inline fallback) and hands the URL to `onUrl`.
 */
export function useTileUpload() {
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());

  const upload = useCallback(async (key: string, file: File, kind: ImageKind, onUrl: (url: string) => void) => {
    if (!file.type.startsWith("image/")) {
      toast.error("That file isn't an image.");
      return false;
    }
    setBusy((b) => new Set(b).add(key));
    try {
      const { uploadImage } = await import("~/lib/profile-service.client");
      const { url, inline } = await uploadImage(file, kind);
      onUrl(url);
      if (inline) toast.success("Image added (saved in a lighter size)");
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
      return false;
    } finally {
      setBusy((b) => {
        const n = new Set(b);
        n.delete(key);
        return n;
      });
    }
  }, []);

  return { upload, busy };
}
