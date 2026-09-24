import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Check, Copy, Eye, QrCode, Share2, X } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useCursorEffect } from "~/components/cursor-layer";
import { backgroundStyle, designVars } from "~/lib/design";
import { SITE_URL } from "~/lib/firebase";
import { googleFontsHref } from "~/lib/fonts";
import type { Block, LayoutId, ProfileDoc } from "~/lib/types";
import { cn, formattedNumber } from "~/lib/utils";
import {
  BadgeLayout,
  BentoLayout,
  ClassicLayout,
  EditorialLayout,
  MinimalLayout,
  SplitLayout,
  StackLayout,
  TerminalLayout,
  type LayoutProps,
} from "./profile/layouts";
import { fullNumber, INLINE_VIEWS_LAYOUTS, viewsLabel, type RenderCtx } from "./profile/parts";

const LAYOUT_COMPONENTS: Record<LayoutId, (p: LayoutProps) => JSX.Element> = {
  classic: ClassicLayout,
  stack: StackLayout,
  split: SplitLayout,
  bento: BentoLayout,
  editorial: EditorialLayout,
  minimal: MinimalLayout,
  terminal: TerminalLayout,
  badge: BadgeLayout,
};

export interface ProfileViewProps {
  profile: ProfileDoc;
  views?: number;
  /** "page" renders full-viewport; "preview" fits inside a parent frame. */
  mode?: "page" | "preview";
  onBlockClick?: (block: Block) => void;
  /** Disable cursor effects (used for static thumbnails). */
  static?: boolean;
  className?: string;
}

export function ProfileView({ profile, views = 0, mode = "page", onBlockClick, static: isStatic, className }: ProfileViewProps) {
  const design = profile.design;
  const preview = mode === "preview";
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const cardScoped = design.cursor.scope === "card";
  useCursorEffect(cardScoped ? cardRef : rootRef, isStatic ? null : design.cursor, preview || cardScoped);

  const ctx: RenderCtx = useMemo(
    () => ({ profile, design, views, preview, onBlockClick: onBlockClick ?? (() => {}) }),
    [profile, design, views, preview, onBlockClick]
  );

  const Layout = LAYOUT_COMPONENTS[design.layout] ?? ClassicLayout;
  const bento = design.layout === "bento";
  const fontsHref = googleFontsHref([design.text.headingFont, design.text.bodyFont]);
  // Re-run entrance animations when the layout or animation style changes in the editor.
  const animKey = `${design.layout}:${design.motion.entrance}`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        className={cn("lp-root flex flex-col", preview ? "min-h-full" : "min-h-[100dvh]", className)}
        style={designVars(design)}
      >
        {fontsHref && <link rel="stylesheet" href={fontsHref} />}
        <Backdrop profile={profile} fixed={!preview} />

        <main
          className={cn(
            "relative mx-auto flex w-full flex-1 flex-col",
            bento
              ? preview
                ? "px-5 py-8 sm:px-8 sm:py-12"
                : "px-5 py-8 sm:px-10 sm:py-14 lg:px-16 lg:py-20"
              : preview
                ? "px-4 py-8"
                : "px-4 py-10 sm:py-16 md:py-24"
          )}
          // The Bento page is a two-column composition (profile + tile grid) and needs a wide canvas.
          style={{ maxWidth: bento ? "1400px" : "var(--lp-width)" }}
        >
          <div ref={cardRef} className="relative">
            <motion.div key={animKey} initial={false}>
              <Layout ctx={ctx} />
            </motion.div>
          </div>
          <ProfileFooter profile={profile} preview={preview} views={views} />
        </main>
      </div>
    </MotionConfig>
  );
}

function Backdrop({ profile, fixed }: { profile: ProfileDoc; fixed: boolean }) {
  const d = profile.design;
  const b = d.background;
  return (
    <div className={cn("pointer-events-none inset-0 -z-10 overflow-hidden", fixed ? "fixed" : "absolute")} style={backgroundStyle(d)} aria-hidden>
      {b.type === "aurora" && (
        <>
          <div className="lp-aurora-blob" style={{ background: b.from }} />
          <div className="lp-aurora-blob" style={{ background: b.via }} />
          <div className="lp-aurora-blob" style={{ background: b.to }} />
        </>
      )}
      {b.type === "image" && b.imageUrl && (
        <div
          className="absolute inset-[-40px]"
          style={{
            backgroundImage: `url("${b.imageUrl}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: b.blur ? `blur(${b.blur}px)` : undefined,
          }}
        />
      )}
      {b.dim > 0 && <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${b.dim / 100})` }} />}
    </div>
  );
}

/** The Linker Profile mark, drawn in the theme's colours. */
function ThemedMark() {
  return (
    <svg viewBox="0 0 24 24" className="lp-mark" aria-hidden>
      <circle cx="12" cy="12" r="12" fill="currentColor" opacity="0.14" />
      <path d="M8.2 13.9 13.9 8.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M10.6 7.4 11.5 6.5a3 3 0 0 1 4.2 4.2l-.9.9M13.4 16.6l-.9.9a3 3 0 0 1-4.2-4.2l.9-.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/**
 * One refined meta bar under the card: views · Share · Made with Linker Profile.
 * Layouts that show views inside the card (see INLINE_VIEWS_LAYOUTS) drop the
 * views segment here so the number never appears twice.
 */
function ProfileFooter({ profile, preview, views }: { profile: ProfileDoc; preview: boolean; views: number }) {
  const { extras, layout } = profile.design;
  const [shareOpen, setShareOpen] = useState(false);
  // Bento shows views in its own (optional) tile; otherwise the bar carries them.
  const inlineViews = INLINE_VIEWS_LAYOUTS.includes(layout) || (layout === "bento" && profile.bento.showViews);
  const showViews = extras.showViews && !inlineViews;
  const segments: JSX.Element[] = [];

  if (showViews) {
    segments.push(
      <span key="views" className="lp-metabar-item" title={`${fullNumber(views)} profile ${viewsLabel(views)}`}>
        <Eye className="h-3.5 w-3.5" />
        <span>
          <strong>{formattedNumber(views)}</strong> <span className="opacity-70">{viewsLabel(views)}</span>
        </span>
      </span>
    );
  }
  if (extras.showShare) {
    segments.push(
      <button key="share" type="button" onClick={() => setShareOpen(true)} className="lp-metabar-item font-medium" aria-haspopup="dialog">
        <Share2 className="h-3.5 w-3.5" />
        Share
      </button>
    );
  }
  if (extras.showBadge) {
    segments.push(
      <a
        key="badge"
        href={preview ? undefined : "/"}
        className={cn("lp-metabar-item lp-metabar-muted", segments.length > 0 && "lp-metabar-madewith")}
        title="Made with Linker Profile"
      >
        <ThemedMark />
        <span>
          {segments.length > 0 ? "" : "Made with "}
          <span className="font-semibold tracking-[-0.02em]">Linker Profile</span>
        </span>
      </a>
    );
  }
  if (!segments.length) return null;

  return (
    <div className="mt-8 flex justify-center">
      <nav className="lp-metabar" aria-label="Profile actions">
        {segments.map((seg, i) => (
          <Fragment key={seg.key}>
            {i > 0 && <span className="lp-metabar-sep" aria-hidden />}
            {seg}
          </Fragment>
        ))}
      </nav>
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} profile={profile} />
    </div>
  );
}

export function ShareSheet({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: ProfileDoc }) {
  const url = `${SITE_URL}/${profile.username}`;
  const [qr, setQr] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || qr) return;
    import("qrcode").then((QR) =>
      QR.toDataURL(url, { margin: 1, width: 480, color: { dark: "#0a0a0a", light: "#ffffff" } }).then(setQr)
    );
  }, [open, qr, url]);

  const copy = () => {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  const nativeShare = () => {
    if (navigator.share) navigator.share({ title: profile.displayName, url }).catch(() => {});
    else copy();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[10000] grid place-items-center bg-ink/20 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Share profile"
            className="relative w-full max-w-sm rounded-card bg-white p-6 text-left font-sans text-ink shadow-lift"
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 24, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-1.5 text-fog hover:bg-cream hover:text-ink" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
            <p className="eyebrow">Share</p>
            <h3 className="display mt-2 text-heading-sm">Pass it on.</h3>
            <div className="mt-5 grid place-items-center rounded-card bg-cream p-5">
              {qr ? (
                <img src={qr} alt={`QR code for ${url}`} className="h-44 w-44 rounded-small" />
              ) : (
                <div className="grid h-44 w-44 place-items-center text-fog">
                  <QrCode className="h-8 w-8 animate-pulse" />
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1 shadow-hair">
              <span className="flex-1 truncate font-mono text-[13px] text-fog">{url.replace(/^https?:\/\//, "")}</span>
              <button type="button" onClick={copy} className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white" aria-label="Copy link">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={nativeShare} className="btn-primary flex-1">
                Share link
              </button>
              {qr && (
                <a href={qr} download={`${profile.username}-linker-profile-qr.png`} className="btn-outline flex-1">
                  Save QR
                </a>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
