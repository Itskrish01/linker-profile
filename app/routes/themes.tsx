import type { MetaFunction } from "@remix-run/node";
import { Link } from "@remix-run/react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { ProfileView } from "~/components/profile-card";
import { Logo } from "~/components/logo";
import { useAuth } from "~/lib/auth";
import { demoProfile } from "~/lib/demo";
import { LAYOUTS, THEMES } from "~/lib/design";
import type { LayoutId } from "~/lib/types";
import { cn } from "~/lib/utils";

export const meta: MetaFunction = () => [
  { title: "Themes · Linker" },
  { name: "description", content: "Sixteen hand-tuned themes and eight layouts for your Linker card. Pick one and make it yours." },
];

export default function ThemesGallery() {
  const { user } = useAuth();
  const [layout, setLayout] = useState<LayoutId | "theme">("theme");

  const cards = useMemo(
    () =>
      THEMES.map((t) => {
        const p = demoProfile(t.id);
        if (layout !== "theme") p.design = { ...p.design, layout };
        return { theme: t, profile: p };
      }),
    [layout]
  );

  const hrefFor = (id: string) => (user ? `/dashboard/design?apply=${id}` : `/signup?theme=${id}`);

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-page items-center justify-between px-6 py-6">
        <Logo />
        <Link to={user ? "/dashboard" : "/signup"} className="pill-filled !h-10">
          {user ? "Open dashboard" : "Get started"}
        </Link>
      </header>

      <section className="mx-auto max-w-page px-6 pb-10 pt-10 text-center sm:pt-16">
        <p className="tag">Theme gallery</p>
        <h1 className="font-display mx-auto mt-3 max-w-3xl text-[52px] leading-[1] tracking-[-0.02em] sm:text-heading-lg">
          Sixteen moods, <em>eight</em> shapes.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-body text-slate">
          Every card below is the same profile. Pick a theme to start from — then change every colour, font, cursor and corner.
        </p>
        <div className="no-scrollbar mx-auto mt-8 flex max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1 sm:inline-flex">
          {[{ id: "theme" as const, name: "Theme default" }, ...LAYOUTS].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLayout(l.id)}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm transition", layout === l.id ? "bg-white text-ink shadow-hairline" : "text-slate hover:text-ink")}
            >
              {l.name}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-page gap-6 px-6 pb-28 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ theme, profile }, i) => (
          <motion.article
            key={theme.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: (i % 3) * 0.06 }}
            className="group"
          >
            <div className="artifact relative h-[520px] overflow-hidden">
              <div className="pointer-events-none absolute left-1/2 top-0 h-[612px] w-[390px] origin-top -translate-x-1/2 scale-[0.85]">
                <ProfileView profile={profile} views={2481} mode="preview" static />
              </div>
              <div className="absolute inset-x-0 bottom-0 flex translate-y-2 justify-center bg-gradient-to-t from-white/90 to-transparent pb-5 pt-16 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:opacity-100">
                <Link to={hrefFor(theme.id)} className="pill-filled !h-10">
                  Use {theme.name}
                </Link>
              </div>
            </div>
            <div className="mt-3 flex items-start justify-between gap-3 px-1">
              <div>
                <h2 className="text-[17px] font-480">{theme.name}</h2>
                <p className="text-sm text-slate">{theme.description}</p>
              </div>
              <div className="flex shrink-0 -space-x-1.5 pt-1">
                {theme.swatch.map((c, i) => (
                  <span key={i} className="h-5 w-5 rounded-full ring-2 ring-paper" style={{ background: c }} />
                ))}
              </div>
            </div>
          </motion.article>
        ))}
      </section>
    </div>
  );
}
