import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { AuthCtas } from "./AuthCtas";
import { TRAILS } from "./CursorSection";
import { ClaimForm } from "./HeroArtifacts";
import { EASE, PAGE } from "./Reveal";

function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Text-first, centered hero: beta pill, display headline, CTA pair, claim field. */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative">
      <div className={`${PAGE} pb-20 pt-16 text-center sm:pb-24 sm:pt-24 lg:pb-28 lg:pt-32`}>
        <Rise>
          <a href="#cursors" className="beta group py-1 pl-1 pr-3 transition-shadow hover:shadow-hair">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sunbeam" aria-hidden="true" />
              New
            </span>
            <span className="text-steel">Cursor studio — {TRAILS.length} trails</span>
            <ArrowRight
              aria-hidden="true"
              strokeWidth={1.5}
              className="h-3.5 w-3.5 text-fog transition-transform group-hover:translate-x-0.5"
            />
          </a>
        </Rise>

        <Rise delay={0.08}>
          <h1
            id="hero-title"
            className="display mx-auto mt-8 max-w-[15ch] text-balance text-[44px] leading-[1.02] sm:text-heading-lg lg:max-w-[16ch] lg:text-display"
          >
            One link for everything you make.
          </h1>
        </Rise>

        <Rise delay={0.16}>
          <p className="mx-auto mt-6 max-w-[36rem] text-balance text-body text-fog sm:text-body-lg">
            A link-in-bio you actually design. Pick a layout, set the type, give your cursor a
            trail — then share one card and watch what gets clicked.
          </p>
        </Rise>

        <Rise delay={0.24}>
          <AuthCtas className="mt-10" />
        </Rise>

        <Rise delay={0.32} className="mx-auto mt-14 w-full max-w-[420px]">
          <p className="eyebrow mb-3">Claim your link</p>
          <ClaimForm id="hero-claim" />
          <p className="mt-3 font-mono text-[11px] leading-4 text-pewter">
            Free forever · no card required · live in two minutes
          </p>
        </Rise>
      </div>
    </section>
  );
}
