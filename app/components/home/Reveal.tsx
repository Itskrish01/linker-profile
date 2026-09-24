import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/** Centered page column shared by every landing section (1200px, 16px mobile gutter). */
export const PAGE = "mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8";

/** Vertical rhythm between landing sections (80px mobile → 144px desktop). */
export const SECTION_Y = "py-20 sm:py-28 lg:py-36";

export const EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Distance (px) the element rises from. */
  y?: number;
  as?: "div" | "li" | "section" | "figure" | "article";
}

/** Quiet fade + rise the first time the element scrolls into view. */
export function Reveal({ children, className, delay = 0, y = 16, as = "div" }: RevealProps) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </Comp>
  );
}

/** Section heading block: mono eyebrow, weight-400 display title, fog subhead. */
export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = "left",
  id,
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  sub?: ReactNode;
  align?: "left" | "center";
  id?: string;
  className?: string;
}) {
  const center = align === "center";
  return (
    <Reveal className={`${center ? "mx-auto max-w-2xl text-center" : "max-w-xl"} ${className}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2
        id={id}
        className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading"
      >
        {title}
      </h2>
      {sub ? (
        <p className={`mt-5 text-body text-fog sm:text-body-lg ${center ? "mx-auto max-w-xl" : ""}`}>
          {sub}
        </p>
      ) : null}
    </Reveal>
  );
}
