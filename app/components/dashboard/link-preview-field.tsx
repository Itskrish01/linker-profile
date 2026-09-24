import { ImagePlus, Loader2, RefreshCw, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Block } from "~/lib/types";
import { cn } from "~/lib/utils";

/**
 * Preview image for a link block. Fetches the target page's og:image
 * automatically when the URL changes (only if no image is set), and lets the
 * owner refresh, replace (upload / paste) or remove it.
 */
export function LinkPreviewField({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const [broken, setBroken] = useState(false);
  const [uploading, setUploading] = useState(false);
  const lastUrl = useRef(block.url);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchPreview = async (fillTitle: boolean) => {
    if (!block.url.trim()) return;
    setState("loading");
    setMessage("");
    try {
      const { fetchLinkPreview } = await import("~/lib/profile-service.client");
      const p = await fetchLinkPreview(block.url.trim());
      const patch: Partial<Block> = {};
      if (p.image) patch.image = p.image;
      if (fillTitle && !block.title.trim() && p.title) patch.title = p.title;
      if (Object.keys(patch).length) onChange(patch);
      setBroken(false);
      setState("idle");
      if (!p.image) setMessage("That page doesn't publish a preview image — upload one instead.");
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "Couldn't read that page.");
    }
  };

  // Auto-fetch when the URL changes and there's no image yet.
  useEffect(() => {
    if (block.url === lastUrl.current) return;
    lastUrl.current = block.url;
    if (block.image || !/^(https?:\/\/)?[^\s/]+\.[^\s]{2,}/i.test(block.url.trim())) return;
    const t = setTimeout(() => fetchPreview(true), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.url]);

  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const { uploadImage } = await import("~/lib/profile-service.client");
      const { url } = await uploadImage(file, "cover");
      onChange({ image: url });
      setBroken(false);
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const busy = state === "loading" || uploading;

  return (
    <div>
      <p className="label">Preview image</p>
      <div className="flex gap-3">
        <div className="relative grid aspect-[1.91/1] w-40 shrink-0 place-items-center overflow-hidden rounded-small bg-cream shadow-hair">
          {block.image && !broken ? (
            <img src={block.image} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <ImagePlus className="h-5 w-5 text-pewter" />
          )}
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => fetchPreview(false)} disabled={busy || !block.url} className="btn-outline btn-sm">
              {block.image ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {block.image ? "Refresh" : "Fetch from link"}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="btn-outline btn-sm">
              <ImagePlus className="h-3.5 w-3.5" /> Upload
            </button>
            {block.image && (
              <button type="button" onClick={() => onChange({ image: "" })} className="btn-ghost btn-sm text-fog">
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            )}
          </div>
          <input
            value={block.image.startsWith("data:") ? "(uploaded image)" : block.image}
            onChange={(e) => {
              setBroken(false);
              onChange({ image: e.target.value.trim() });
            }}
            placeholder="…or paste an image URL"
            aria-label="Preview image URL"
            className="field !h-9 text-[13px]"
          />
          {message && <p className={cn("text-caption", state === "error" ? "text-[#b3261e]" : "text-fog")}>{message}</p>}
          {broken && <p className="text-caption text-[#b3261e]">That image couldn't be loaded.</p>}
        </div>
      </div>
    </div>
  );
}
