import { Form } from "@remix-run/react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { SITE_URL } from "~/lib/firebase";
import { Sparkline } from "./Sparkline";

/* ------------------------------------------------------------------ */
/*  1. Mini profile card                                               */
/* ------------------------------------------------------------------ */

const PROFILE_LINKS = ["Portfolio", "Studio newsletter", "Shop — new glazes"];

export function ProfileMock({ className = "" }: { className?: string }) {
  return (
    <div className={`artifact w-[228px] p-5 ${className}`}>
      <div className="flex items-center gap-3">
        <div
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-mist font-serif text-[22px] italic text-ink ring-4 ring-white"
          aria-hidden="true"
        >
          M
        </div>
        <div className="min-w-0">
          <p className="truncate font-serif text-[22px] leading-none tracking-[-0.01em]">Mara Okafor</p>
          <p className="mt-1 truncate text-[12px] text-slate">Ceramicist · Lisbon</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {PROFILE_LINKS.map((l, i) => (
          <li
            key={l}
            className={`flex h-9 items-center justify-between rounded-full px-4 text-[12.5px] font-450 ${
              i === 0 ? "bg-ink text-white" : "bg-mist text-ink"
            }`}
          >
            <span className="truncate">{l}</span>
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 opacity-60" />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-center gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-6 w-6 rounded-full bg-mist" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  2. Profile views stat card                                         */
/* ------------------------------------------------------------------ */

const WEEK = [12, 18, 15, 24, 21, 30, 27, 36, 33, 42, 47, 44, 58];

export function StatMock({ className = "" }: { className?: string }) {
  return (
    <div className={`artifact w-[248px] p-5 ${className}`}>
      <p className="tag text-[13px]">Profile views</p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="font-serif text-[44px] leading-none tracking-[-0.02em]">2.4k</p>
        <p className="mb-1 inline-flex items-center gap-1 text-[12.5px] font-450 text-ink">
          <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
          38% <span className="font-normal text-slate">this week</span>
        </p>
      </div>
      <Sparkline values={WEEK} width={208} height={56} className="mt-4" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  3. Layout switcher + theme swatches                                */
/* ------------------------------------------------------------------ */

const SWITCH_LAYOUTS = ["Classic", "Bento", "Editorial"];
const SWATCHES = [
  { name: "Paper", bg: "#fdfcfa", ring: true },
  { name: "Blush", bg: "#fbe1d1" },
  { name: "Midnight", bg: "#1b1d2b" },
  { name: "Forest", bg: "#1f4d3a" },
  { name: "Aurora", bg: "linear-gradient(135deg,#c4b5fd,#a7f3d0 55%,#fbcfe8)" },
];

export function SwitcherMock({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(1);
  const [swatch, setSwatch] = useState(1);

  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => {
      setActive((a) => (a + 1) % SWITCH_LAYOUTS.length);
      setSwatch((s) => (s + 1) % SWATCHES.length);
    }, 2600);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <div className={`artifact w-[256px] p-3 ${className}`}>
      <LayoutGroup id="hero-switcher">
        <div className="flex rounded-full bg-mist p-1" aria-hidden="true">
          {SWITCH_LAYOUTS.map((l, i) => (
            <span
              key={l}
              className={`relative flex-1 whitespace-nowrap rounded-full py-1.5 text-center text-[12.5px] font-450 transition-colors duration-300 ${
                i === active ? "text-white" : "text-slate"
              }`}
            >
              {i === active ? (
                <motion.span
                  layoutId="hero-switcher-pill"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              ) : null}
              <span className="relative">{l}</span>
            </span>
          ))}
        </div>
      </LayoutGroup>
      <div className="mt-3 flex items-center justify-between px-1.5 pb-0.5">
        <span className="text-[12px] text-slate">
          Theme · <span className="text-ink">{SWATCHES[swatch].name}</span>
        </span>
        <div className="flex -space-x-1" aria-hidden="true">
          {SWATCHES.map((s, i) => (
            <span
              key={s.name}
              className={`h-5 w-5 rounded-full border-2 border-white transition-transform duration-300 ${
                i === swatch ? "z-10 scale-125" : ""
              } ${s.ring ? "shadow-hairline" : ""}`}
              style={{ background: s.bg }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  4. Claim your link — a real form that routes to /signup            */
/* ------------------------------------------------------------------ */

export function ClaimForm({ className = "", id = "claim" }: { className?: string; id?: string }) {
  const [value, setValue] = useState("");
  const inputId = `${id}-username`;

  return (
    <Form
      method="get"
      action="/signup"
      className={`artifact w-[300px] p-4 ${className}`}
      aria-label="Claim your Linker username"
    >
      <label htmlFor={inputId} className="tag block px-1 text-[13px]">
        Claim your link
      </label>
      <div className="mt-2 flex items-center gap-1 rounded-full border border-line bg-white py-1 pl-4 pr-1 transition focus-within:border-ink/40 focus-within:ring-4 focus-within:ring-ink/5">
        <span className="max-w-[150px] truncate text-[13px] text-slate" aria-hidden="true">
          {SITE_URL.replace(/^https?:\/\//, "")}/
        </span>
        <input
          id={inputId}
          name="username"
          value={value}
          onChange={(e) =>
            setValue(e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9._-]/g, ""))
          }
          placeholder="yourname"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={30}
          className="w-full min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-smoke"
        />
        <button
          type="submit"
          aria-label="Claim this username"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-soft active:scale-95"
        >
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </Form>
  );
}
