import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { patchBentoTile } from "~/lib/bento";
import { useEditor } from "~/lib/editor";

/** Upload an image and set it as a tile's background. Tracks busy tiles. */
export function useTileUpload() {
  const { update } = useEditor();
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());

  const upload = useCallback(
    async (id: string, file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("That file isn't an image.");
        return;
      }
      setBusy((b) => new Set(b).add(id));
      try {
        const { uploadImage } = await import("~/lib/profile-service.client");
        const { url, inline } = await uploadImage(file, "cover");
        update((p) => ({ bento: patchBentoTile(p, id, { image: url }) }));
        toast.success(inline ? "Image added (saved in a lighter size)" : "Image added");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setBusy((b) => {
          const n = new Set(b);
          n.delete(id);
          return n;
        });
      }
    },
    [update]
  );

  return { upload, busy };
}
