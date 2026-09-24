import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ProfileView } from "~/components/profile-card";
import { useEditor } from "~/lib/editor";
import { cn } from "~/lib/utils";

type Device = "mobile" | "desktop";
const WIDTH: Record<Device, number> = { mobile: 390, desktop: 1180 };

/** Live, scaled preview of the profile being edited. */
export function LivePreview({ className, height }: { className?: string; height?: string }) {
  const { profile, stats } = useEditor();
  const [device, setDevice] = useState<Device>("mobile");
  const outer = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 390, h: 700 });

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = WIDTH[device];
  // The panel can be hidden (0px wide) on small screens — avoid a 0 scale / NaN height.
  const scale = box.w > 0 ? Math.min(1, box.w / width) : 1;

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="mb-3 flex items-center justify-between">
        <p className="eyebrow">Live preview</p>
        <div className="flex rounded-full bg-cream p-1" role="tablist" aria-label="Preview device">
          {(["mobile", "desktop"] as Device[]).map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={device === d}
              onClick={() => setDevice(d)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition",
                device === d ? "bg-white text-ink shadow-hair" : "text-fog hover:text-ink"
              )}
            >
              {d === "mobile" ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
              {d === "mobile" ? "Phone" : "Desktop"}
            </button>
          ))}
        </div>
      </div>
      <div ref={outer} className="relative flex-1" style={{ height }}>
        <div
          className={cn(
            "surface-lift absolute left-1/2 top-0 origin-top overflow-hidden",
            device === "mobile" ? "rounded-[34px] ring-[6px] ring-ink/90" : "rounded-card"
          )}
          style={{
            width,
            height: box.h / scale,
            transform: `translateX(-50%) scale(${scale})`,
          }}
        >
          <div className="no-scrollbar h-full overflow-y-auto overscroll-contain">
            <ProfileView profile={profile} views={stats.views} mode="preview" />
          </div>
        </div>
      </div>
    </div>
  );
}
