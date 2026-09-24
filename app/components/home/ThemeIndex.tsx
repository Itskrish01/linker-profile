import { Link } from "@remix-run/react";
import { ArrowRight } from "lucide-react";
import { THEMES, type ThemePreset } from "~/lib/design";
import { PAGE, Reveal, SECTION_Y } from "./Reveal";

const FEATURED = ["midnight", "peach", "brutal", "terminal", "forest", "aurora", "broadsheet", "arcade"];

/** Eight presets for the index, preferring a varied hand-picked set. */
const PICKS: { theme: ThemePreset; n: number }[] = (() => {
  const chosen = FEATURED.map((id) => THEMES.find((t) => t.id === id)).filter(Boolean) as ThemePreset[];
  for (const t of THEMES) {
    if (chosen.length >= 8) break;
    if (!chosen.includes(t)) chosen.push(t);
  }
  return chosen
    .slice(0, 8)
    .map((theme) => ({ theme, n: THEMES.indexOf(theme) + 1 }))
    .sort((a, b) => a.n - b.n);
})();

/** A miniature profile painted from the theme's three swatch colours. */
function Swatch({ swatch }: { swatch: ThemePreset["swatch"] }) {
  const [bg, card, ink] = swatch;
  return (
    <div
      className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-small shadow-hair"
      style={{ background: bg }}
    >
      <div
        className="w-[46%] rounded-[6px] px-[7%] py-[8%] transition-transform duration-500 ease-out group-hover:-translate-y-1"
        style={{ background: card, boxShadow: `0 0 0 1px ${ink}14` }}
      >
        <div className="mx-auto aspect-square w-[26%] rounded-full" style={{ background: ink }} />
        <div className="mx-auto mt-[10%] h-[5px] w-[62%] rounded-full" style={{ background: ink, opacity: 0.8 }} />
        <div className="mx-auto mt-[6%] h-[4px] w-[42%] rounded-full" style={{ background: ink, opacity: 0.3 }} />
        <div className="mt-[14%] space-y-[6%]">
          <div className="h-[11px] rounded-full" style={{ background: ink }} />
          <div className="h-[11px] rounded-full" style={{ boxShadow: `inset 0 0 0 1px ${ink}` }} />
        </div>
      </div>
    </div>
  );
}

/** A four-column index of presets, like a news grid: image, meta, title. */
export function ThemeIndex() {
  return (
    <section aria-labelledby="themes-title" className={SECTION_Y}>
      <div className={PAGE}>
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Themes</p>
            <h2 id="themes-title" className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading">
              Start from a theme.
            </h2>
          </div>
          <Link to="/themes" className="btn-ghost -ml-5 self-start sm:ml-0 sm:self-auto">
            Explore all {THEMES.length} themes
            <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          </Link>
        </Reveal>

        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-14">
          {PICKS.map(({ theme, n }, i) => (
            <Reveal as="li" key={theme.id} delay={(i % 4) * 0.05}>
              <Link to="/themes" className="group block rounded-small" aria-label={`${theme.name} theme — ${theme.description}`}>
                <Swatch swatch={theme.swatch} />
                <p className="mt-4 text-[11px] leading-4 text-pewter">
                  Theme · {String(n).padStart(2, "0")}
                </p>
                <p className="mt-1 text-body font-medium text-ink underline-offset-4 group-hover:underline">
                  {theme.name}
                </p>
                <p className="mt-1 hidden text-body-sm text-fog sm:block">{theme.description}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
