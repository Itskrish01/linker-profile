import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, QrCode, Share2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCursorEffect } from "~/components/cursor-layer";
import { backgroundStyle, designVars } from "~/lib/design";
import { SITE_URL } from "~/lib/firebase";
import { googleFontsHref } from "~/lib/fonts";
import type { Block, LayoutId, ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";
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
import type { RenderCtx } from "./profile/parts";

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
  const fontsHref = googleFontsHref([design.text.headingFont, design.text.bodyFont]);
  // Re-run entrance animations when the layout or animation style changes in the editor.
  const animKey = `${design.layout}:${design.motion.entrance}`;

  return (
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
          preview ? "px-4 py-8" : "px-4 py-10 sm:py-16 md:py-24"
        )}
        style={{ maxWidth: "var(--lp-width)" }}
      >
        <div ref={cardRef} className="relative">
          <motion.div key={animKey} initial={false}>
            <Layout ctx={ctx} />
          </motion.div>
        </div>
        <ProfileFooter profile={profile} preview={preview} />
      </main>
    </div>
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

function ProfileFooter({ profile, preview }: { profile: ProfileDoc; preview: boolean }) {
  const { extras } = profile.design;
  const [shareOpen, setShareOpen] = useState(false);
  if (!extras.showShare && !extras.showBadge) return null;
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      {extras.showShare && (
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-450 transition hover:opacity-80"
          style={{ background: "color-mix(in srgb, var(--lp-card-solid) 70%, transparent)", color: "var(--lp-text)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--lp-text) 12%, transparent)", backdropFilter: "blur(8px)" }}
        >
          <Share2 className="h-3.5 w-3.5" /> Share
        </button>
      )}
      {extras.showBadge && (
        <a
          href={preview ? undefined : "/"}
          className="text-xs opacity-60 transition hover:opacity-100"
          style={{ color: "var(--lp-text)" }}
        >
          Made with <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: 15, fontStyle: "italic" }}>Linker</span>
        </a>
      )}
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
      QR.toDataURL(url, { margin: 1, width: 480, color: { dark: "#17191c", light: "#ffffff" } }).then(setQr)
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
          className="fixed inset-0 z-[10000] grid place-items-center bg-black/30 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Share profile"
            className="relative w-full max-w-sm rounded-[24px] bg-white p-6 text-left font-sans text-ink shadow-modal"
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 24, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-1.5 text-slate hover:bg-mist" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
            <p className="tag">Share</p>
            <h3 className="font-display mt-1 text-[30px] leading-tight">
              Pass <em>it</em> on.
            </h3>
            <div className="mt-5 grid place-items-center rounded-small bg-mist p-5">
              {qr ? (
                <img src={qr} alt={`QR code for ${url}`} className="h-44 w-44 rounded-image" />
              ) : (
                <div className="grid h-44 w-44 place-items-center text-slate">
                  <QrCode className="h-8 w-8 animate-pulse" />
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-4 pr-1">
              <span className="flex-1 truncate text-sm text-slate">{url.replace(/^https?:\/\//, "")}</span>
              <button type="button" onClick={copy} className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white" aria-label="Copy link">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={nativeShare} className="pill-filled flex-1 !h-10">
                Share link
              </button>
              {qr && (
                <a href={qr} download={`${profile.username}-linker-qr.png`} className="pill-ghost flex-1 !h-10">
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
