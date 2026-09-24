const THEMES = [
  "Paper",
  "Blush",
  "Broadsheet",
  "Midnight",
  "Aurora",
  "Brutal",
  "Terminal",
  "Sunset",
  "Forest",
  "Candy",
  "Noir",
  "Tide",
  "Lavender",
  "Bento",
  "Lanyard",
  "Arcade",
];

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {THEMES.map((t, i) => (
        <li key={t} className="flex items-center">
          <span
            className={`px-6 font-serif text-[30px] leading-none tracking-[-0.01em] text-ash sm:text-[36px] ${
              i % 3 === 1 ? "italic" : ""
            }`}
          >
            {t}
          </span>
          <span className="h-1 w-1 rounded-full bg-line" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}

/** Slow ticker of the sixteen theme presets. */
export function Marquee() {
  return (
    <section aria-label="Theme presets" className="border-y border-line py-10 sm:py-12">
      <p className="tag mb-6 text-center">Sixteen themes, one tap apart</p>
      <div
        className="group relative overflow-hidden"
        style={{
          maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
        }}
      >
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
