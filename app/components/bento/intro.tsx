import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ImagePlus, LayoutGrid, Maximize2, Move, Sparkles } from "lucide-react";
import { FaGithub, FaInstagram } from "react-icons/fa";

/** Shown on /dashboard/bento when the card isn't using the Bento layout. */
export function BentoIntro({ onSwitch, onTheme }: { onSwitch: () => void; onTheme: () => void }) {
  const features = [
    { icon: <Maximize2 className="h-4 w-4" />, title: "Six tile sizes", body: "Small squares to full-width heroes." },
    { icon: <ImagePlus className="h-4 w-4" />, title: "Photos on any tile", body: "Upload, paste or drop an image." },
    { icon: <Move className="h-4 w-4" />, title: "Drag to arrange", body: "The grid packs itself as you go." },
  ];
  return (
    <div className="surface-lift overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="flex flex-col justify-between gap-8 p-6 sm:p-8">
          <div>
            <span className="beta">
              <LayoutGrid className="h-3.5 w-3.5" /> Bento layout
            </span>
            <h2 className="display mt-4 text-[34px] leading-[1.05] sm:text-[40px]">Your card, as a grid of tiles.</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-fog">
              Bento turns your profile, links and socials into tiles you can resize, recolour and fill with photos. It only applies to the Bento
              layout — switch back any time and nothing is lost.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3">
            {features.map((f) => (
              <li key={f.title} className="flex gap-3 xl:flex-col xl:gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-ink">{f.icon}</span>
                <div>
                  <p className="text-[13px] font-medium text-ink">{f.title}</p>
                  <p className="text-[12.5px] leading-snug text-fog">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onSwitch} className="btn-primary">
              Switch to Bento <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={onTheme} className="btn-outline">
              <Sparkles className="h-4 w-4" /> Use the Bento theme
            </button>
          </div>
        </div>
        <MockGrid />
      </div>
    </div>
  );
}

function MockGrid() {
  const reduce = useReducedMotion();
  const tile = "relative overflow-hidden rounded-[18px]";
  const anim = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14, scale: 0.96 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { delay: 0.08 + i * 0.07, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] as const },
        };
  return (
    <div className="relative bg-sand p-5 sm:p-7" aria-hidden>
      <div className="grid grid-cols-4 gap-2.5 [grid-auto-rows:64px] sm:[grid-auto-rows:78px]">
        <motion.div {...anim(0)} className={`${tile} col-span-2 row-span-2 bg-white p-4 shadow-hair`}>
          <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[#ffc9b5] to-[#fbe3d6] ring-4 ring-white" />
          <div className="absolute bottom-4 left-4 right-4">
            <p className="text-[17px] font-medium leading-none tracking-tight text-ink sm:text-[20px]">Ada Moreau</p>
            <p className="mt-1.5 font-mono text-[10.5px] text-fog">@ada · type designer</p>
          </div>
        </motion.div>
        <motion.div {...anim(1)} className={`${tile} col-span-2 bg-ink p-3.5 text-white`}>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/55">Now</p>
          <p className="mt-1 line-clamp-2 pr-4 text-[13px] leading-tight sm:text-[15px]">☕ Drawing a new serif</p>
          <span className="absolute bottom-3 right-3 h-2 w-2 rounded-full bg-[#10b981] shadow-[0_0_0_4px_rgba(16,185,129,.25)]" />
        </motion.div>
        <motion.div {...anim(2)} className={`${tile} grid place-items-center text-white`} style={{ background: "radial-gradient(120% 120% at 20% 110%, #ffd776 0%, #f77737 22%, #e1306c 48%, #c13584 70%, #833ab4 100%)" }}>
          <FaInstagram className="h-7 w-7" />
        </motion.div>
        <motion.div {...anim(3)} className={`${tile} grid place-items-center bg-[#0d1117] text-white`}>
          <FaGithub className="h-7 w-7" />
        </motion.div>
        <motion.div {...anim(4)} className={`${tile} col-span-3 row-span-2`}>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#27336b_0%,#e86b4a_48%,#fbc58a_72%,#fde9c9_100%)]" />
          <div className="absolute left-[58%] top-[46%] h-10 w-10 rounded-full bg-[#fff4d6]" />
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
            <path d="M0 22 Q 15 10 30 20 T 60 16 T 100 20 V40 H0Z" fill="#6d3a52" />
            <path d="M0 30 Q 20 20 40 28 T 80 25 T 100 28 V40 H0Z" fill="#1d1426" />
          </svg>
          <span className="absolute bottom-3 left-3 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">Lisbon, golden hour</span>
        </motion.div>
        <motion.div {...anim(5)} className={`${tile} row-span-2 bg-white p-3 shadow-hair`}>
          <div className="h-[46%] rounded-[10px] bg-[#f3ece2]">
            <p className="pl-2 pt-1 font-serif text-[28px] italic leading-none text-[#1b1612]">Aa</p>
          </div>
          <p className="mt-2 text-[12px] font-semibold leading-tight text-ink">Moreau Serif</p>
          <p className="truncate font-mono text-[9.5px] text-fog">example.com</p>
        </motion.div>
      </div>
      <motion.div
        className="pointer-events-none absolute right-6 top-5 hidden items-center gap-1 rounded-full bg-ink px-2 py-1.5 text-white shadow-lift sm:flex"
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-2.5 rounded-[3px] ${i === 2 ? "w-5 bg-white" : "w-2.5 bg-white/35"}`} />
        ))}
      </motion.div>
    </div>
  );
}
