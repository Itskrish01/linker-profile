import { useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Reveal, SectionHeading } from "./Reveal";
import { TrailSurface, type TrailMode } from "./TrailSurface";

const EFFECTS = [
  "Sparkle",
  "Rainbow",
  "Bubbles",
  "Fire",
  "Snow",
  "Ghost",
  "Ring",
  "Spotlight",
  "Emoji",
  "Text",
  "Glyphs",
  "Pet",
];

const MODES: { id: TrailMode; label: string }[] = [
  { id: "sparkle", label: "Sparkle" },
  { id: "rainbow", label: "Rainbow" },
  { id: "bubbles", label: "Bubbles" },
];

export function CursorSection() {
  const [mode, setMode] = useState<TrailMode>("sparkle");
  const reduce = useReducedMotion();

  return (
    <section id="cursors" aria-labelledby="cursors-title" className="scroll-mt-8 bg-fog py-24 sm:py-32">
      <div className="mx-auto grid max-w-page items-center gap-14 px-5 sm:px-8 lg:grid-cols-[5fr_6fr] lg:gap-20">
        <div>
          <SectionHeading
            id="cursors-title"
            tag="Cursors"
            title={
              <>
                Leave a little <em className="italic">trail</em> behind.
              </>
            }
            sub="Your visitors’ pointer becomes part of the page. Pick a trail, swap the pointer for a dot, ring or emoji, and add a small burst on click — scoped to the card or the whole screen."
          />
          <Reveal delay={0.1}>
            <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3" aria-label="Cursor trail effects">
              {EFFECTS.map((e) => (
                <li key={e} className="flex items-center gap-2.5 text-[15px] text-ink">
                  <span className="h-1 w-1 rounded-full bg-ink" aria-hidden="true" />
                  {e}
                </li>
              ))}
            </ul>
            <p className="mt-8 border-t border-line pt-6 text-[15px] text-slate">
              Plus custom pointers — dot, ring, crosshair, ink, emoji — and four click effects: ripple, confetti, burst and emoji.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={28}>
          <div className="artifact overflow-hidden p-2">
            <div className="flex items-center justify-between gap-3 px-3 py-2.5">
              <p className="tag text-[13px]">Preview · move your cursor</p>
              <div className="flex rounded-full bg-mist p-0.5" role="radiogroup" aria-label="Trail effect">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={mode === m.id}
                    onClick={() => setMode(m.id)}
                    className={`h-7 rounded-full px-3 text-[12.5px] font-450 transition-colors ${
                      mode === m.id ? "bg-ink text-white" : "text-slate hover:text-ink"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <TrailSurface
              mode={mode}
              className="h-[380px] cursor-crosshair overflow-hidden rounded-[14px] bg-paper sm:h-[440px]"
            >
              {/* A quiet profile sitting under the trail */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: "radial-gradient(#e8e3dc 1px, transparent 1.2px)",
                  backgroundSize: "18px 18px",
                }}
                aria-hidden="true"
              />
              <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
                <div className="grid h-16 w-16 place-items-center rounded-full bg-mist font-serif text-[28px] italic ring-4 ring-white">
                  J
                </div>
                <p className="mt-4 font-serif text-[34px] leading-none tracking-[-0.02em]">Jun Lee</p>
                <p className="mt-2 text-[14px] text-slate">Illustrator, mostly birds.</p>
                <div className="mt-6 w-full max-w-[260px] space-y-2">
                  {["Sketchbook", "Prints & stickers"].map((l, i) => (
                    <span
                      key={l}
                      className={`flex h-10 items-center justify-between rounded-full px-4 text-[13.5px] font-450 ${
                        i === 0 ? "bg-ink text-white" : "bg-white text-ink shadow-hairline"
                      }`}
                    >
                      {l}
                      <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
                    </span>
                  ))}
                </div>
                {reduce ? (
                  <p className="mt-6 text-[13px] text-slate">
                    Trails are paused because your system prefers reduced motion.
                  </p>
                ) : null}
              </div>
            </TrailSurface>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
