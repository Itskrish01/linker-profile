import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { AuthCtas } from "./AuthCtas";
import { CursorBubble } from "./CursorBubble";
import { ClaimForm, ProfileMock, StatMock, SwitcherMock } from "./HeroArtifacts";

/** Floating product fragment: fades in once, then bobs gently. */
function Floater({
  children,
  className,
  delay,
  rotate = 0,
  bob = "0s",
}: {
  children: ReactNode;
  className: string;
  delay: number;
  rotate?: number;
  bob?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24, rotate }}
      animate={{ opacity: 1, y: 0, rotate }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="animate-float-y motion-reduce:animate-none" style={{ animationDelay: bob }}>
        {children}
      </div>
    </motion.div>
  );
}

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-x-clip">
      <div className="relative mx-auto max-w-page px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:pb-28 xl:pb-40 xl:pt-28">
        {/* Floating artifacts — desktop only, overlapping the page margins */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block">
          <Floater className="absolute -left-10 top-4" delay={0.35} rotate={-3} bob="0s">
            <ProfileMock />
          </Floater>
          <Floater className="absolute -right-10 top-0" delay={0.5} rotate={2} bob="-2.5s">
            <StatMock />
          </Floater>
          <Floater className="absolute bottom-14 left-4" delay={0.65} rotate={1.5} bob="-4.5s">
            <SwitcherMock />
          </Floater>
        </div>

        {/* The claim form is interactive, so it lives outside the aria-hidden layer */}
        <div className="absolute -right-6 bottom-6 z-10 hidden xl:block">
          <Floater className="relative" delay={0.8} rotate={-1.5} bob="-1.5s">
            <ClaimForm id="hero-claim" />
          </Floater>
        </div>

        <CursorBubble
          initials="KS"
          tint="green"
          direction="left"
          className="left-[4%] top-[6%] hidden md:block xl:left-[21%] xl:top-[31%]"
          path={[
            [0, 0],
            [18, -12],
            [6, 10],
            [0, 0],
          ]}
          duration={11}
          delay={1.1}
        />
        <CursorBubble
          initials="JL"
          tint="blue"
          direction="right"
          className="right-[6%] top-[30%] hidden md:block xl:right-[19%] xl:top-[54%]"
          path={[
            [0, 0],
            [-16, 10],
            [-4, -12],
            [0, 0],
          ]}
          duration={13}
          delay={1.4}
        />
        <CursorBubble
          initials="AR"
          tint="peach"
          direction="left"
          className="bottom-[18%] left-[33%] hidden xl:block"
          path={[
            [0, 0],
            [10, 8],
            [-8, 4],
            [0, 0],
          ]}
          duration={10}
          delay={1.7}
        />

        {/* Copy */}
        <div className="relative z-10 mx-auto max-w-[860px] text-center">
          <p className="inline-flex animate-in items-center gap-2 rounded-full bg-mist px-3.5 py-1.5 text-[13px] font-450 text-slate duration-700 fade-in">
            <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
            8 layouts · 16 themes · 12 cursor trails
          </p>
          <h1
            id="hero-title"
            className="mt-7 animate-in text-balance font-serif text-[52px] font-normal leading-[0.98] tracking-[-0.025em] duration-700 fade-in slide-in-from-bottom-3 sm:text-heading-lg xl:text-display"
          >
            Everything you make, <em className="italic">on one card</em>.
          </h1>
          <p className="mx-auto mt-6 max-w-[34rem] animate-in text-body text-slate delay-150 duration-700 fill-mode-both fade-in slide-in-from-bottom-2 sm:text-body-lg">
            Linker is a link-in-bio you can actually design — layouts, type, backgrounds, even the
            cursor. Share one link, see what people click.
          </p>
          <AuthCtas className="mt-9 animate-in delay-300 duration-700 fill-mode-both fade-in" />
        </div>

        {/* Mobile / tablet: artifacts stack below the copy */}
        <div className="relative mt-14 flex flex-col items-center gap-5 xl:hidden">
          <ClaimForm id="hero-claim-mobile" className="w-full max-w-[360px]" />
          <div className="flex w-full max-w-[520px] flex-col items-center justify-center gap-5 sm:flex-row sm:items-start">
            <ProfileMock className="-rotate-2" />
            <div className="flex flex-col items-center gap-5 sm:mt-8">
              <StatMock className="rotate-1" />
              <SwitcherMock className="hidden sm:block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
