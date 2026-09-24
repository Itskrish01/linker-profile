import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Play } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { LAYOUTS, THEMES } from "~/lib/design";
import { PLATFORM_COUNT } from "./Marquee";
import { EASE, PAGE, Reveal, SECTION_Y } from "./Reveal";

/* ------------------------------------------------------------------ */
/*  Miniature layout mocks — plain divs in the page's own palette       */
/* ------------------------------------------------------------------ */

const LINKS = ["Portfolio", "Studio newsletter", "Shop — autumn glazes"];

function Avatar({ size = 56, className = "" }: { size?: number; className?: string }) {
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full bg-ink font-medium text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.3 }}
    >
      MO
    </div>
  );
}

function ClassicMock() {
  return (
    <div className="w-full max-w-[300px] overflow-hidden rounded-mock bg-white shadow-hair">
      <div className="h-20 bg-gradient-to-br from-sand via-[#f6f1ea] to-cream" />
      <div className="-mt-8 px-6 pb-6 text-center">
        <Avatar size={64} className="mx-auto ring-4 ring-white" />
        <p className="mt-3 text-[17px] font-medium tracking-[-0.02em]">Mara Okafor</p>
        <p className="mt-0.5 text-[12px] text-fog">Ceramicist · Lisbon</p>
        <ul className="mt-5 space-y-2">
          {LINKS.map((l) => (
            <li key={l} className="flex h-9 items-center justify-center rounded-full text-[12.5px] shadow-hair">
              {l}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BentoMock() {
  return (
    <div className="grid w-full max-w-[380px] grid-cols-4 grid-rows-[88px_88px_64px] gap-2">
      <div className="col-span-2 row-span-2 flex flex-col justify-between rounded-mock bg-white p-4 shadow-hair">
        <Avatar size={44} />
        <div>
          <p className="text-[15px] font-medium tracking-[-0.02em]">Mara Okafor</p>
          <p className="text-[11.5px] leading-4 text-fog">Stoneware, slow glazes, Lisbon.</p>
        </div>
      </div>
      <div className="col-span-2 flex items-end justify-between rounded-mock bg-charcoal p-3.5 text-white">
        <span className="text-[11.5px] text-[#bdbdbd]">Latest video</span>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10">
          <Play strokeWidth={1.5} className="h-3.5 w-3.5 fill-white" />
        </span>
      </div>
      <div className="flex items-end gap-[3px] rounded-mock bg-sand p-3.5">
        {[10, 18, 13, 22, 15].map((h, i) => (
          <span key={i} className="w-1 rounded-full bg-ink/70" style={{ height: h }} />
        ))}
      </div>
      <div className="grid place-items-center rounded-mock bg-white shadow-hair">
        <ArrowUpRight strokeWidth={1.5} className="h-4 w-4 text-fog" />
      </div>
      <div className="col-span-2 flex items-center justify-between rounded-mock bg-white px-4 text-[12.5px] shadow-hair">
        Studio newsletter <ArrowUpRight strokeWidth={1.5} className="h-3.5 w-3.5 text-fog" />
      </div>
      <div className="col-span-2 flex items-center justify-between rounded-mock bg-white px-4 text-[12.5px] shadow-hair">
        Shop <span className="font-mono text-[11px] text-pewter">new</span>
      </div>
    </div>
  );
}

function EditorialMock() {
  return (
    <div className="w-full max-w-[340px] rounded-mock bg-white p-6 shadow-hair">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-pewter">Index — 2026</p>
      <p className="display mt-3 text-[40px] leading-[0.95]">Mara Okafor</p>
      <p className="mt-2 text-[12.5px] text-fog">Ceramicist. Makes bowls, mostly.</p>
      <ol className="mt-5 divide-y divide-dove border-y border-dove">
        {["Portfolio", "Newsletter", "Shop", "Instagram"].map((l, i) => (
          <li key={l} className="flex items-center gap-4 py-2.5 text-[13.5px]">
            <span className="font-mono text-[11px] text-pewter">0{i + 1}</span>
            <span className="flex-1">{l}</span>
            <ArrowUpRight strokeWidth={1.5} className="h-3.5 w-3.5 text-fog" />
          </li>
        ))}
      </ol>
    </div>
  );
}

function TerminalMock() {
  return (
    <div className="terminal w-full max-w-[380px] overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="terminal-dots">
          <span />
          <span />
          <span />
        </div>
        <span className="text-[11.5px] text-[#6b6b6b]">mara@linker-profile ~</span>
      </div>
      <div className="px-4 pb-5 text-[12.5px]">
        <p>
          <span className="text-[#858585]">$</span> whoami
        </p>
        <p className="text-[#bdbdbd]">mara okafor — ceramicist, lisbon</p>
        <p className="mt-2">
          <span className="text-[#858585]">$</span> ls ./links
        </p>
        <p className="text-[#79b8ff]">portfolio newsletter shop instagram</p>
        <p className="mt-2">
          <span className="text-[#858585]">$</span> open shop
        </p>
        <p className="text-[#91c17a]">→ opening shop …</p>
        <p className="mt-2">
          <span className="text-[#858585]">$</span>{" "}
          <span className="inline-block h-[13px] w-[7px] translate-y-[2px] animate-blink bg-[#e6e6e6] motion-reduce:animate-none" />
        </p>
      </div>
    </div>
  );
}

const TABS = [
  { id: "classic", Mock: ClassicMock },
  { id: "bento", Mock: BentoMock },
  { id: "editorial", Mock: EditorialMock },
  { id: "terminal", Mock: TerminalMock },
] as const;

type TabId = (typeof TABS)[number]["id"];

const nameOf = (id: string) => LAYOUTS.find((l) => l.id === id)?.name ?? id;
const descOf = (id: string) => LAYOUTS.find((l) => l.id === id)?.description ?? "";

/* ------------------------------------------------------------------ */
/*  Section                                                            */
/* ------------------------------------------------------------------ */

export function Layouts() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<TabId>("classic");
  const [touched, setTouched] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { margin: "-20% 0px -20% 0px" });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Gently cycle through layouts while on screen, until the visitor picks one.
  useEffect(() => {
    if (reduce || touched || !inView) return;
    const t = window.setInterval(() => {
      setActive((cur) => TABS[(TABS.findIndex((x) => x.id === cur) + 1) % TABS.length].id);
    }, 3600);
    return () => window.clearInterval(t);
  }, [reduce, touched, inView]);

  const select = (id: TabId) => {
    setTouched(true);
    setActive(id);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.id === active);
    const next = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    select(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  const { Mock } = TABS.find((t) => t.id === active)!;
  const others = LAYOUTS.filter((l) => !TABS.some((t) => t.id === l.id)).map((l) => l.name);

  const stats = [
    { value: String(LAYOUTS.length), label: "Layouts" },
    { value: String(THEMES.length), label: "Theme presets" },
    { value: PLATFORM_COUNT, label: "Platforms" },
  ];

  return (
    <section id="layouts" aria-labelledby="layouts-title" className={`scroll-mt-16 ${SECTION_Y}`}>
      <div className={`${PAGE} grid items-center gap-14 lg:grid-cols-[5fr_7fr] lg:gap-20`}>
        <Reveal>
          <p className="eyebrow">Layouts</p>
          <h2 id="layouts-title" className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading">
            One card. Eight layouts.
          </h2>
          <p className="mt-5 max-w-md text-body text-fog sm:text-body-lg">
            Your content stays put; the arrangement changes around it. Swap between a banner
            card, a bento grid, an editorial index or a working shell — in one click, without
            touching a single link.
          </p>
          <dl className="mt-10 grid max-w-sm grid-cols-3 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-[11px] leading-4 text-pewter">{s.label}</dt>
                <dd className="text-body-lg font-medium text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <Reveal delay={0.08}>
          <div
            ref={panelRef}
            id="layout-panel"
            role="tabpanel"
            aria-label={`${nameOf(active)} layout preview`}
            className="surface relative grid h-[420px] place-items-center overflow-hidden px-4 sm:h-[460px] sm:px-8"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                className="flex w-full justify-center"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.35, ease: EASE }}
                aria-hidden="true"
              >
                <Mock />
              </motion.div>
            </AnimatePresence>
            <p className="absolute bottom-4 left-5 hidden font-mono text-[11px] text-pewter sm:block" aria-live="polite">
              {nameOf(active)} — {descOf(active)}
            </p>
          </div>

          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <div
              role="tablist"
              aria-label="Preview a layout"
              onKeyDown={onKey}
              className="flex flex-wrap justify-center gap-1"
            >
              {TABS.map((t, i) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active === t.id}
                  aria-controls="layout-panel"
                  tabIndex={active === t.id ? 0 : -1}
                  onClick={() => select(t.id)}
                  className={`tab-pill ${active === t.id ? "tab-pill-active" : ""}`}
                >
                  {nameOf(t.id)}
                </button>
              ))}
            </div>
            <p className="font-mono text-[11px] text-pewter">+ {others.join(", ")}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
