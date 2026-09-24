import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, LayoutGrid, Maximize2, MousePointerClick, Move, Sparkles } from "lucide-react";
import { FaGithub, FaInstagram } from "react-icons/fa";

/** Shown on /dashboard/bento when the card isn't using the Bento layout. */
export function BentoIntro({ onSwitch, onTheme }: { onSwitch: () => void; onTheme: () => void }) {
  const features = [
    { icon: <MousePointerClick className="h-4 w-4" />, title: "Edit in place", body: "Click your name, bio or any tile to change it." },
    { icon: <Maximize2 className="h-4 w-4" />, title: "Five tile sizes", body: "Square, wide, tall, large and a slim bar." },
    { icon: <Move className="h-4 w-4" />, title: "Paste & arrange", body: "Paste a link — it becomes a tile. Drag to sort." },
  ];
  return (
    <div className="surface-lift overflow-hidden">
      <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col justify-between gap-8 p-6 sm:p-8">
          <div>
            <span className="beta">
              <LayoutGrid className="h-3.5 w-3.5" /> Bento layout
            </span>
            <h2 className="display mt-4 text-[34px] leading-[1.05] sm:text-[40px]">Your page, as a grid of tiles.</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-fog">
              You on the left, everything you make on the right — links with previews, socials with live widgets, notes, photos and maps. It
              only applies to the Bento layout; switch back any time and nothing is lost.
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
  const tile = "relative overflow-hidden rounded-[14px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04)]";
  const anim = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12, scale: 0.97 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { delay: 0.08 + i * 0.06, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
        };
  return (
    <div className="relative flex gap-5 bg-[#fafafa] p-5 sm:p-7" aria-hidden>
      <div className="w-[34%] shrink-0 pt-1">
        <div className="h-14 w-14 rounded-full bg-gradient-to-br from-[#ffc9b5] to-[#fbe3d6] shadow-[0_0_0_1px_rgba(0,0,0,0.06)] sm:h-[72px] sm:w-[72px]" />
        <p className="mt-4 text-[19px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[22px]">Ada Moreau</p>
        <p className="mt-2 text-[11.5px] leading-snug text-fog sm:text-[12.5px]">Type designer in Lisbon. Drawing a new serif, one letter a day.</p>
      </div>
      <div className="grid flex-1 grid-cols-4 gap-2 [grid-auto-rows:22px] sm:gap-2.5 sm:[grid-auto-rows:27px]">
        <motion.div {...anim(0)} className={`${tile} col-span-2 row-span-2 p-2.5`} style={{ background: "color-mix(in srgb, #0d1117 5%, #fff)" }}>
          <span className="grid h-5 w-5 place-items-center rounded-[6px] bg-[#0d1117] text-white">
            <FaGithub className="h-3 w-3" />
          </span>
          <div className="mt-1.5 grid grid-cols-[repeat(14,1fr)] gap-[2px]">
            {Array.from({ length: 28 }, (_, i) => (
              <span key={i} className="aspect-square rounded-[2px] bg-[#2da44e]" style={{ opacity: [0.15, 0.4, 0.7, 1, 0.3, 0.55][(i * 7) % 6] }} />
            ))}
          </div>
        </motion.div>
        <motion.div {...anim(1)} className={`${tile} row-span-2 p-2.5`} style={{ background: "color-mix(in srgb, #e1306c 9%, #fff)" }}>
          <span className="grid h-5 w-5 place-items-center rounded-[6px] text-white" style={{ background: "radial-gradient(120% 120% at 20% 110%, #ffd776 0%, #f77737 22%, #e1306c 48%, #c13584 70%, #833ab4 100%)" }}>
            <FaInstagram className="h-3 w-3" />
          </span>
          <span className="absolute bottom-2 left-2.5 rounded-full bg-[#e1306c] px-1.5 py-[1px] text-[8px] font-semibold text-white">Follow</span>
        </motion.div>
        <motion.div {...anim(2)} className={`${tile} row-span-2 bg-[#fff4c2] p-2.5`}>
          <p className="text-[10px] font-medium leading-tight text-ink">☕ Drawing a new serif</p>
        </motion.div>
        <motion.div {...anim(3)} className={`${tile} col-span-2 row-span-4`}>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#27336b_0%,#e86b4a_48%,#fbc58a_72%,#fde9c9_100%)]" />
          <div className="absolute left-[58%] top-[40%] h-8 w-8 rounded-full bg-[#fff4d6]" />
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
            <path d="M0 22 Q 15 10 30 20 T 60 16 T 100 20 V40 H0Z" fill="#6d3a52" />
            <path d="M0 30 Q 20 20 40 28 T 80 25 T 100 28 V40 H0Z" fill="#1d1426" />
          </svg>
          <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-ink">Lisbon, golden hour</span>
        </motion.div>
        <motion.div {...anim(4)} className={`${tile} col-span-2 row-span-2 bg-[#eef0ec]`}>
          <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d="M-5 30 C 30 20, 60 40, 105 25" stroke="#fff" strokeWidth="3" fill="none" />
            <path d="M40 -5 C 45 20, 35 35, 45 55" stroke="#fff" strokeWidth="2" fill="none" />
            <path d="M-5 12 C 25 18, 55 5, 105 14 L105 20 C 60 12, 30 26, -5 20Z" fill="#d6e6f2" />
          </svg>
          <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2f7bf6] ring-2 ring-white" />
        </motion.div>
        <motion.div {...anim(5)} className={`${tile} col-span-2 flex items-center gap-1.5 px-2.5`}>
          <span className="h-3.5 w-3.5 rounded-[4px] bg-[#f3ece2] shadow-[0_0_0_1px_rgba(0,0,0,0.06)]" />
          <span className="text-[9.5px] font-semibold text-ink">Moreau Serif</span>
          <span className="text-[8.5px] text-fog">example.com</span>
        </motion.div>
      </div>
    </div>
  );
}
