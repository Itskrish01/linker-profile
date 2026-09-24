import { useSocialWidget } from "./use-social-widget";

/*
 * The latest videos from a YouTube channel as a row of 16:9 thumbnails.
 * Renders nothing if the feed can't be loaded, so the caller can fall back
 * to a plain YouTube tile. Thumbnails are buttons (not links) because the
 * whole bento tile is usually a link already and anchors can't nest.
 */

interface YouTubeVideo {
  id: string;
  title: string;
  published: string;
  thumbnail: string;
}

interface YouTubeData {
  channelId: string;
  title: string;
  url: string;
  videos: YouTubeVideo[];
}

function isYouTubeData(d: unknown): d is YouTubeData {
  const v = d as YouTubeData;
  return !!v && typeof v === "object" && Array.isArray(v.videos);
}

const CSS = `
@keyframes lpw-yt-shimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}
.lpw-yt-shimmer{background:linear-gradient(100deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.1) 50%,rgba(0,0,0,.05) 70%);background-size:200% 100%;animation:lpw-yt-shimmer 1.4s linear infinite}
.lpw-yt-thumb img{transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.lpw-yt-thumb:hover img{transform:scale(1.04)}
.lpw-yt-thumb .lpw-yt-play{transition:transform .2s ease}
.lpw-yt-thumb:hover .lpw-yt-play{transform:scale(1.08)}
@media (prefers-reduced-motion: reduce){.lpw-yt-shimmer{animation:none}.lpw-yt-thumb img,.lpw-yt-thumb .lpw-yt-play{transition:none}}
`;

const VIDEO_ID = /^[\w-]{11}$/;

function cx(...c: (string | false | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function YouTubeLatest({
  handle,
  count = 2,
  className,
  onVideoClick,
}: {
  handle: string;
  count?: number;
  className?: string;
  onVideoClick?: (id: string) => void;
}) {
  const h = handle.trim();
  const state = useSocialWidget<YouTubeData>(h ? `kind=youtube&handle=${encodeURIComponent(h)}` : null, isYouTubeData);
  const n = Math.max(1, Math.min(6, Math.round(count)));

  if (state.status === "error") return null;
  const videos = state.status === "ready" ? state.data.videos.filter((v) => VIDEO_ID.test(v.id)).slice(0, n) : [];
  if (state.status === "ready" && !videos.length) return null;

  const grid = {
    display: "grid",
    gridTemplateColumns: `repeat(${state.status === "ready" ? videos.length : n}, minmax(0, 1fr))`,
    gap: 8,
  } as const;

  if (state.status === "loading") {
    return (
      <div className={cx("w-full", className)} style={grid} aria-busy="true" data-state="loading">
        <style>{CSS}</style>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="lpw-yt-shimmer aspect-video w-full" style={{ borderRadius: 12 }} />
        ))}
      </div>
    );
  }

  return (
    <div className={cx("w-full", className)} style={grid} data-state="ready">
      <style>{CSS}</style>
      {videos.map((v) => (
        <button
          key={v.id}
          type="button"
          title={v.title}
          aria-label={v.title ? `Watch “${v.title}” on YouTube` : "Watch on YouTube"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onVideoClick?.(v.id);
            window.open(`https://www.youtube.com/watch?v=${v.id}`, "_blank", "noopener,noreferrer");
          }}
          className="lpw-yt-thumb relative block aspect-video w-full cursor-pointer overflow-hidden bg-black/5 p-0 outline-none focus-visible:ring-2 focus-visible:ring-black/40"
          style={{ borderRadius: 12, border: 0 }}
        >
          <img
            src={v.thumbnail || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
          {/* hairline so white-ish thumbnails still read as a shape on a white tile */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ borderRadius: 12, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08)" }}
          />
          <span
            aria-hidden
            className="lpw-yt-play pointer-events-none absolute left-1/2 top-1/2 -ml-[14px] -mt-[14px] flex h-7 w-7 items-center justify-center rounded-full"
            style={{
              background: "rgba(0,0,0,.55)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              boxShadow: "0 0 0 1px rgba(255,255,255,.18)",
            }}
          >
            <svg width="10" height="11" viewBox="0 0 10 11" fill="#fff" style={{ marginLeft: 2 }}>
              <path d="M1 1.2v8.6c0 .6.66.97 1.17.65l6.9-4.3a.77.77 0 0 0 0-1.3L2.17.55C1.66.23 1 .6 1 1.2Z" />
            </svg>
          </span>
        </button>
      ))}
    </div>
  );
}
