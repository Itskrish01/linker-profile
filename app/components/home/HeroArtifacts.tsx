import { Form } from "@remix-run/react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Instagram, Mail, Music2, Youtube } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SITE_URL } from "~/lib/firebase";

function siteHost() {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return SITE_URL.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
}

/* ------------------------------------------------------------------ */
/*  Claim-your-link field                                              */
/* ------------------------------------------------------------------ */

/**
 * `{host}/` prefix + username input + round black submit. GET-navigates to
 * /signup?username=… with the value already sanitised to [a-z0-9._-].
 */
export function ClaimForm({ id, className = "" }: { id: string; className?: string }) {
  const [value, setValue] = useState("");
  const host = siteHost();

  return (
    <Form method="get" action="/signup" className={className} aria-label="Claim your Linker URL">
      <label htmlFor={id} className="sr-only">
        Choose your username
      </label>
      <div className="flex h-14 items-center gap-1 rounded-input bg-white pl-4 pr-2 shadow-hair transition focus-within:shadow-ring">
        <span className="shrink-0 font-mono text-[13px] text-pewter" aria-hidden="true">
          {host}/
        </span>
        <input
          id={id}
          name="username"
          value={value}
          onChange={(e) => setValue(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
          placeholder="yourname"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={30}
          className="h-full min-w-0 flex-1 bg-transparent font-mono text-[13px] text-ink outline-none placeholder:text-pewter/70 focus-visible:outline-none"
        />
        <button
          type="submit"
          aria-label="Claim this username"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-charcoal active:scale-95"
        >
          <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
        </button>
      </div>
    </Form>
  );
}

/* ------------------------------------------------------------------ */
/*  Profile card mock (sits flush inside a cream product card)         */
/* ------------------------------------------------------------------ */

const PROFILE_LINKS = ["Portfolio", "Studio newsletter", "Shop — autumn glazes"];
const SOCIALS = [
  { Icon: Instagram, label: "Instagram" },
  { Icon: Youtube, label: "YouTube" },
  { Icon: Music2, label: "Spotify" },
  { Icon: Mail, label: "Email" },
];

export function ProfileMock({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto w-full max-w-[300px] text-center ${className}`} aria-hidden="true">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sand text-[20px] font-medium tracking-[-0.02em] text-ink">
        MO
      </div>
      <p className="mt-4 text-[20px] font-medium leading-tight tracking-[-0.02em] text-ink">Mara Okafor</p>
      <p className="mx-auto mt-1.5 max-w-[240px] text-[13px] leading-[19px] text-fog">
        Ceramicist in Lisbon. Small-batch stoneware and very slow glazes.
      </p>
      <ul className="mt-6 space-y-2">
        {PROFILE_LINKS.map((l) => (
          <li
            key={l}
            className="flex h-10 items-center justify-between rounded-full bg-ink pl-5 pr-4 text-[13px] font-medium text-white"
          >
            <span className="truncate">{l}</span>
            <ArrowUpRight strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0 opacity-60" />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-center gap-4 text-fog">
        {SOCIALS.map(({ Icon, label }) => (
          <Icon key={label} strokeWidth={1.5} className="h-[18px] w-[18px]" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Design-config terminal                                             */
/* ------------------------------------------------------------------ */

const K = ({ children }: { children: ReactNode }) => <span className="text-[#79b8ff]">{children}</span>;
const S = ({ children }: { children: ReactNode }) => <span className="text-[#91c17a]">{children}</span>;
const C = ({ children }: { children: ReactNode }) => <span className="text-[#858585]">{children}</span>;
const P = ({ children }: { children: ReactNode }) => <span className="text-[#6b6b6b]">{children}</span>;

const CONFIG_LINES: ReactNode[] = [
  <>
    <span className="text-[#858585]">$</span> linker theme apply <S>midnight</S>
  </>,
  <>
    <span className="text-sprout">✓</span> layout: bento
  </>,
  <>
    <span className="text-sprout">✓</span> cursor: sparkle · click: ripple
  </>,
  <>&nbsp;</>,
  <C>{"// design.json — every profile is a small config"}</C>,
  <P>{"{"}</P>,
  <>
    {"  "}
    <K>"layout"</K>
    <P>: </P>
    <S>"bento"</S>
    <P>,</P>
  </>,
  <>
    {"  "}
    <K>"font"</K>
    <P>: </P>
    <S>"Inter"</S>
    <P>,</P>
  </>,
  <>
    {"  "}
    <K>"background"</K>
    <P>: {"{ "}</P>
    <K>"type"</K>
    <P>: </P>
    <S>"aurora"</S>
    <P>{" },"}</P>
  </>,
  <>
    {"  "}
    <K>"buttons"</K>
    <P>: {"{ "}</P>
    <K>"style"</K>
    <P>: </P>
    <S>"pill"</S>
    <P>, </P>
    <K>"hover"</K>
    <P>: </P>
    <S>"lift"</S>
    <P>{" },"}</P>
  </>,
  <>
    {"  "}
    <K>"cursor"</K>
    <P>: {"{ "}</P>
    <K>"trail"</K>
    <P>: </P>
    <S>"sparkle"</S>
    <P>{" }"}</P>
  </>,
  <P>{"}"}</P>,
];

export function ConfigTerminal({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`terminal overflow-hidden ${className}`} aria-hidden="true">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="terminal-dots">
          <span />
          <span />
          <span />
        </div>
        <span className="text-[12px] text-[#6b6b6b]">~/linker — design.json</span>
      </div>
      <motion.pre
        className="overflow-x-auto whitespace-pre px-4 pb-5 pt-1 font-mono text-[12px] leading-[1.75] sm:text-[13px]"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -80px 0px" }}
        variants={{ show: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: 0.2 } } }}
      >
        {CONFIG_LINES.map((line, i) => (
          <motion.span
            key={i}
            className="block"
            variants={{
              hidden: reduce ? { opacity: 1 } : { opacity: 0, x: -4 },
              show: { opacity: 1, x: 0, transition: { duration: 0.35 } },
            }}
          >
            {line}
          </motion.span>
        ))}
        <span className="inline-block h-[14px] w-[7px] translate-y-[2px] animate-blink bg-[#e6e6e6] motion-reduce:animate-none" />
      </motion.pre>
    </div>
  );
}
