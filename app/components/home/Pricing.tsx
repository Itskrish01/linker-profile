import { Link } from "@remix-run/react";
import { ArrowUpRight, Check, Coffee, Github } from "lucide-react";
import { LAYOUTS, THEMES } from "~/lib/design";
import { useAuth } from "~/lib/auth";
import { TRAILS } from "./CursorSection";
import { PLATFORM_COUNT } from "./Marquee";
import { PAGE, Reveal, SECTION_Y } from "./Reveal";

const INCLUDED = [
  `All ${LAYOUTS.length} layouts and ${THEMES.length} theme presets`,
  `${TRAILS.length} cursor trails, custom pointers and click effects`,
  "Gradient, mesh, aurora, pattern and image backgrounds",
  "Links, headers, text, YouTube, Spotify and image blocks",
  `${PLATFORM_COUNT} social platforms`,
  "Per-link click analytics and daily views",
  "QR code sharing and a live-preview editor",
];

export function Pricing() {
  const { user } = useAuth();

  return (
    <section id="pricing" aria-labelledby="pricing-title" className={`scroll-mt-16 ${SECTION_Y} pt-0 sm:pt-0 lg:pt-0`}>
      <div className={PAGE}>
        <Reveal className="max-w-xl">
          <p className="eyebrow">Pricing</p>
          <h2 id="pricing-title" className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading">
            Everything, for nothing.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <Reveal as="article" className="surface flex flex-col p-6 sm:p-10">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-heading-sm font-medium text-ink">Free</h3>
              <p className="font-mono text-[13px] text-ink">
                $0 <span className="text-pewter">/ forever</span>
              </p>
            </div>
            <p className="mt-2 text-body-sm text-fog">Every feature. No tiers, no trial, no card.</p>
            <ul className="mt-8 space-y-3 border-t border-dove pt-8">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-start gap-2 text-body-sm text-ink">
                  <Check aria-hidden="true" strokeWidth={1.5} className="mt-0.5 h-4 w-4 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-10">
              <Link to={user ? "/dashboard" : "/signup"} className="btn-primary w-full sm:w-auto">
                {user ? "Open dashboard" : "Create your page"}
              </Link>
            </div>
          </Reveal>

          <Reveal as="article" delay={0.08} className="surface flex flex-col p-6 sm:p-10">
            <h3 className="text-heading-sm font-medium text-ink">Why it’s free</h3>
            <p className="mt-2 text-body-sm text-fog">Built in the open, on GitHub.</p>
            <div className="mt-8 space-y-4 border-t border-dove pt-8 text-body text-steel">
              <p>
                Linker Profile is a side project, and the whole thing — editor, renderer, cursor engine — is
                public on GitHub. Read how it works, open an issue, or send a fix.
              </p>
              <p>
                There are no ads and no upsells. If it earns a place in your bio, a coffee keeps the
                servers warm and the next layout coming.
              </p>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-10">
              <a
                href="https://github.com/Itskrish01/linker-profile"
                target="_blank"
                rel="noreferrer"
                className="btn-ghost shadow-hair hover:bg-white"
              >
                <Github aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                Star on GitHub
                <ArrowUpRight aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 text-fog" />
              </a>
              <a
                href="https://buymeacoffee.com/itskrish01"
                target="_blank"
                rel="noreferrer"
                className="btn-ghost shadow-hair hover:bg-white"
              >
                <Coffee aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                Buy me a coffee
                <ArrowUpRight aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 text-fog" />
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
