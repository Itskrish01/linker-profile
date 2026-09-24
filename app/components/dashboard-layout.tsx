import { NavLink, useLocation } from "@remix-run/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  CloudOff,
  Eye,
  LayoutGrid,
  Link2,
  Loader2,
  LogOut,
  MousePointer2,
  Palette,
  Settings,
  Share2,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { LivePreview } from "~/components/dashboard/preview";
import { Logo } from "~/components/logo";
import { ShareSheet } from "~/components/profile-card";
import { useEditor, type SaveState } from "~/lib/editor";
import { initials } from "~/lib/profile";
import { cn } from "~/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: BarChart3, end: true },
  { to: "/dashboard/links", label: "Links", icon: Link2 },
  { to: "/dashboard/profile", label: "Profile", icon: UserRound },
  { to: "/dashboard/design", label: "Design", icon: Palette },
  { to: "/dashboard/bento", label: "Bento", icon: LayoutGrid, bento: true },
  { to: "/dashboard/cursor", label: "Cursor", icon: MousePointer2 },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

function SaveIndicator({ state }: { state: SaveState }) {
  const map = {
    saved: { icon: <Check className="h-3.5 w-3.5" />, text: "Saved" },
    pending: { icon: <span className="h-1.5 w-1.5 rounded-full bg-ash" />, text: "Editing" },
    saving: { icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />, text: "Saving" },
    error: { icon: <CloudOff className="h-3.5 w-3.5" />, text: "Not saved" },
  }[state];
  return (
    <span className={cn("hidden items-center gap-1.5 text-xs sm:inline-flex", state === "error" ? "text-ink" : "text-fog")} aria-live="polite">
      {map.icon}
      {map.text}
    </span>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, saveState } = useEditor();
  const [shareOpen, setShareOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  // The Bento editor edits the real page in place, so it needs no side preview.
  const showPreview = location.pathname !== "/dashboard/settings" && !(location.pathname === "/dashboard/bento" && profile.design.layout === "bento");
  const nav = NAV.filter((n) => !("bento" in n) || profile.design.layout === "bento");

  return (
    <div className="min-h-[100dvh] bg-paper">
      <header className="sticky top-0 z-40 border-b border-dove/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <Logo to="/dashboard" />
          <nav className="no-scrollbar ml-2 hidden flex-1 items-center gap-1 overflow-x-auto md:flex" aria-label="Dashboard">
            {nav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                prefetch="intent"
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[14px] font-medium transition",
                    isActive ? "bg-ink text-white" : "text-fog hover:bg-cream hover:text-ink"
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SaveIndicator state={saveState} />
            <button type="button" onClick={() => setShareOpen(true)} className="btn-outline !h-9 !px-3.5 text-sm" aria-label="Share">
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">Share</span>
            </button>
            <a href={`/${profile.username}`} target="_blank" rel="noreferrer" className="btn-primary !h-9 !px-4 text-sm">
              <span className="hidden sm:inline">View card</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-sand text-[13px] font-medium text-ink"
                aria-label="Account menu"
                aria-expanded={menuOpen}
              >
                {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(profile.displayName)}
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <>
                    <button type="button" className="fixed inset-0 z-40 cursor-default" aria-hidden tabIndex={-1} onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 top-11 z-50 w-56 rounded-small bg-white p-1.5 shadow-lift"
                    >
                      <div className="px-3 py-2">
                        <p className="truncate text-sm font-medium">{profile.displayName}</p>
                        <p className="truncate text-xs text-fog">/{profile.username}</p>
                      </div>
                      <NavLink to="/dashboard/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-small px-3 py-2 text-sm hover:bg-cream">
                        <Settings className="h-4 w-4" /> Settings
                      </NavLink>
                      <NavLink to="/logout" className="flex items-center gap-2 rounded-small px-3 py-2 text-sm text-ink hover:bg-sand">
                        <LogOut className="h-4 w-4" /> Log out
                      </NavLink>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
        {/* Mobile nav */}
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-3 md:hidden" aria-label="Dashboard sections">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium",
                  isActive ? "bg-ink text-white" : "bg-cream text-fog"
                )
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className={cn("mx-auto max-w-[1440px] px-4 pb-24 pt-8 sm:px-6", showPreview && "lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_460px]")}>
        <main className="min-w-0">{children}</main>
        {showPreview && (
          <aside className="hidden lg:block">
            <div className="sticky top-24 h-[calc(100dvh-7.5rem)]">
              <LivePreview className="h-full" />
            </div>
          </aside>
        )}
      </div>

      {showPreview && (
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="btn-primary fixed bottom-5 left-1/2 z-40 -translate-x-1/2 shadow-lift lg:hidden"
        >
          <Eye className="h-4 w-4" /> Preview
        </button>
      )}
      <AnimatePresence>
        {previewOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-paper p-4 lg:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
          >
            <button type="button" onClick={() => setPreviewOpen(false)} className="mb-2 ml-auto grid h-9 w-9 place-items-center rounded-full bg-cream" aria-label="Close preview">
              <X className="h-4 w-4" />
            </button>
            <LivePreview className="flex-1" />
          </motion.div>
        )}
      </AnimatePresence>

      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} profile={profile} />
    </div>
  );
}
