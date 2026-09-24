import { useReducedMotion } from "framer-motion";
import { useState } from "react";
import { CLICK_EFFECTS, CURSOR_EFFECTS, CURSOR_POINTERS } from "~/lib/cursor-options";
import { PointerGlyph } from "./CursorBubble";
import { PAGE, Reveal, SECTION_Y } from "./Reveal";
import { TrailSurface, type TrailMode } from "./TrailSurface";

export const TRAILS = CURSOR_EFFECTS.filter((e) => e.id !== "none");
const POINTERS = CURSOR_POINTERS.filter((p) => p.id !== "default");
const CLICKS = CLICK_EFFECTS.filter((c) => c.id !== "none");

const MODES: { id: TrailMode; label: string }[] = [
  { id: "sparkle", label: "Sparkle" },
  { id: "rainbow", label: "Rainbow" },
  { id: "ghost", label: "Ghost" },
  { id: "bubbles", label: "Bubbles" },
];

/** The card the trail paints over — a small slice of a real profile. */
function StageCard() {
  return (
    <div className="w-[220px] rounded-mock bg-white p-5 text-center shadow-hair" aria-hidden="true">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-sand text-[13px] font-medium">
        MO
      </div>
      <p className="mt-3 text-[15px] font-medium tracking-[-0.02em]">Mara Okafor</p>
      <div className="mt-4 space-y-1.5">
        <div className="h-8 rounded-full bg-ink" />
        <div className="h-8 rounded-full shadow-hair" />
      </div>
    </div>
  );
}

export function CursorSection() {
  const [mode, setMode] = useState<TrailMode>("sparkle");
  const reduce = useReducedMotion();

  return (
    <section id="cursors" aria-labelledby="cursors-title" className={`scroll-mt-16 ${SECTION_Y}`}>
      <div className={`${PAGE} grid items-center gap-14 lg:grid-cols-[5fr_7fr] lg:gap-20`}>
        <Reveal className="lg:order-2">
          <TrailSurface
            mode={mode}
            className="surface grid h-[380px] cursor-crosshair place-items-center overflow-hidden sm:h-[460px]"
          >
            <StageCard />
            <p className="absolute left-5 top-4 font-mono text-[11px] text-pewter">
              cursor.trail = &quot;{mode}&quot;
            </p>
            <p className="absolute bottom-4 right-5 font-mono text-[11px] text-pewter">
              {reduce ? "Trails pause with reduced motion" : "Move your pointer here"}
            </p>
          </TrailSurface>

          <div role="radiogroup" aria-label="Trail effect" className="mt-5 flex flex-wrap justify-center gap-1 sm:justify-start">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`tab-pill ${mode === m.id ? "tab-pill-active" : ""}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:order-1">
          <p className="eyebrow">Cursor studio</p>
          <h2 id="cursors-title" className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading">
            Give your cursor something to say.
          </h2>
          <p className="mt-5 max-w-md text-body text-fog sm:text-body-lg">
            Visitors feel your page before they read it. Pick a trail, swap the pointer, add a
            little something on click — {TRAILS.length} trails, {POINTERS.length} pointers and{" "}
            {CLICKS.length} click effects to mix.
          </p>

          <ol className="mt-10 grid max-w-md grid-cols-2 gap-x-8 border-t border-dove pt-6 font-mono text-[13px] leading-[26px]">
            {TRAILS.map((t, i) => (
              <li key={t.id} className="flex gap-3 text-steel">
                <span className="w-5 text-pewter">{String(i + 1).padStart(2, "0")}</span>
                {t.name}
              </li>
            ))}
          </ol>

          <div className="mt-6 flex max-w-md flex-wrap items-center gap-x-5 gap-y-3 border-t border-dove pt-6">
            <span className="eyebrow mr-1">Pointers</span>
            {POINTERS.map((p) => (
              <span key={p.id} className="flex items-center gap-1.5 text-fog" title={p.description}>
                <PointerGlyph id={p.id} className="h-4 w-4 text-ink" />
                <span className="font-mono text-[12px]">{p.name}</span>
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
