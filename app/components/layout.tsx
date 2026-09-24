import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ProfileView } from "~/components/profile-card";
import { Logo } from "~/components/logo";
import { demoProfile } from "~/lib/demo";

const SHOWCASE = ["paper", "midnight", "candy", "broadsheet", "terminal", "aurora"];

/** Split-screen shell for the login / sign-up pages. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % SHOWCASE.length), 3800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="grid min-h-[100dvh] bg-paper lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-xs text-ash">© {new Date().getFullYear()} Linker. Made on warm paper.</p>
      </div>

      <aside className="relative hidden overflow-hidden p-4 lg:block">
        <div className="card-mist relative flex h-full flex-col overflow-hidden">
          <div className="px-10 pt-10">
            <p className="tag">Live preview</p>
            <p className="font-display mt-2 max-w-md text-[40px] leading-[1.05]">
              One link. <em>Every</em> version of you.
            </p>
          </div>
          <div className="relative mx-auto mt-8 w-[380px] flex-1">
            <motion.div
              key={SHOWCASE[i]}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="artifact absolute inset-x-0 top-0 h-[640px] overflow-hidden"
            >
              <div className="pointer-events-none h-full">
                <ProfileView profile={demoProfile(SHOWCASE[i])} views={2481} mode="preview" static />
              </div>
            </motion.div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-mist to-transparent" />
        </div>
      </aside>
    </div>
  );
}
