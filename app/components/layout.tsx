import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Logo } from "~/components/logo";
import { ProfileView } from "~/components/profile-card";
import { demoProfile } from "~/lib/demo";
import { THEMES } from "~/lib/design";

const SHOWCASE = ["studio", "midnight", "candy", "broadsheet", "terminal", "aurora"];

/** Split-screen shell for the login / sign-up pages. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % SHOWCASE.length), 3800);
    return () => clearInterval(t);
  }, []);
  const themeId = SHOWCASE[i];
  const theme = THEMES.find((t) => t.id === themeId);

  return (
    <div className="grid min-h-[100dvh] bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-5 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="font-mono text-caption text-pewter">© {new Date().getFullYear()} Linker Profile</p>
      </div>

      <aside className="relative hidden p-3 lg:block">
        <div className="surface relative flex h-full flex-col overflow-hidden">
          <div className="orb -right-24 top-40 h-[420px] w-[420px] opacity-70" />
          <div className="relative px-10 pt-10">
            <p className="eyebrow">Live preview</p>
            <p className="display mt-3 max-w-md text-subheading">One link. Every version of you.</p>
          </div>

          <div className="relative mx-auto mt-10 w-[372px] flex-1">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={themeId}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-x-0 top-0 h-[600px] overflow-hidden rounded-card bg-white shadow-lift"
              >
                <div className="pointer-events-none h-full">
                  <ProfileView profile={demoProfile(themeId)} views={2481} mode="preview" static />
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="terminal absolute -left-24 bottom-24 z-10 w-64 p-3 shadow-lift">
              <div className="terminal-dots mb-2">
                <span />
                <span />
                <span />
              </div>
              <p>
                <span className="text-fog">$</span> linker-profile theme apply
              </p>
              <p className="text-[#91c17a]">✓ {theme?.name.toLowerCase()} applied</p>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-cream to-transparent" />
        </div>
      </aside>
    </div>
  );
}
