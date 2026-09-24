import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Distance (px) the element rises from. */
  y?: number;
  as?: "div" | "li" | "section" | "figure";
}

/** Quiet fade + rise when the element first scrolls into view. */
export function Reveal({ children, className, delay = 0, y = 18, as = "div" }: RevealProps) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

/** Shared section heading block: tag, serif title, slate subhead. */
export function SectionHeading({
  tag,
  title,
  sub,
  align = "left",
  id,
}: {
  tag: string;
  title: ReactNode;
  sub?: ReactNode;
  align?: "left" | "center";
  id?: string;
}) {
  const center = align === "center";
  return (
    <Reveal className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="tag">{tag}</p>
      <h2
        id={id}
        className="mt-3 text-balance font-serif text-[40px] font-normal leading-[1.04] tracking-[-0.02em] sm:text-heading lg:text-heading-lg"
      >
        {title}
      </h2>
      {sub ? (
        <p className={`mt-5 text-body text-slate sm:text-body-lg ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>
          {sub}
        </p>
      ) : null}
    </Reveal>
  );
}
