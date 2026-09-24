import { Link } from "@remix-run/react";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal, SectionHeading } from "./Reveal";

interface Feature {
  tag: string;
  title: string;
  body: string;
  cta: { label: string; href: string };
  visual: ReactNode;
}

/* Small, quiet visuals that sit at the top of each card */
const Chip = ({ children, active = false }: { children: ReactNode; active?: boolean }) => (
  <span
    className={`inline-flex h-7 items-center rounded-full px-3 text-[12px] font-450 ${
      active ? "bg-ink text-white" : "bg-white text-slate"
    }`}
  >
    {children}
  </span>
);

const FEATURES: Feature[] = [
  {
    tag: "Cursors",
    title: "Twelve cursor trails",
    body: "Sparkles, rainbows, bubbles, snow, a tiny pet that follows along. Pair any trail with a custom pointer and a click effect.",
    cta: { label: "Try one", href: "#cursors" },
    visual: (
      <div className="flex flex-wrap gap-1.5">
        <Chip active>Sparkle</Chip>
        <Chip>Rainbow</Chip>
        <Chip>Bubbles</Chip>
        <Chip>Pet</Chip>
      </div>
    ),
  },
  {
    tag: "Themes",
    title: "Sixteen theme presets",
    body: "From quiet Paper to loud Arcade. Apply one in a tap, then pull every colour, radius and shadow in your own direction.",
    cta: { label: "Browse themes", href: "/themes" },
    visual: (
      <div className="flex -space-x-2">
        {["#fdfcfa", "#fbe1d1", "#17191c", "#1f4d3a", "#c4b5fd", "#ff7e5f", "#0ea5e9"].map((c) => (
          <span key={c} className="h-8 w-8 rounded-full border-[3px] border-mist" style={{ background: c }} />
        ))}
      </div>
    ),
  },
  {
    tag: "Backgrounds",
    title: "Backgrounds that move",
    body: "Solid, gradient, image, or alive — slow aurora blobs, mesh gradients and fine patterns like dots, grid and noise.",
    cta: { label: "See backgrounds", href: "/signup" },
    visual: (
      <div className="flex gap-1.5">
        <span className="h-8 w-12 rounded-[8px] bg-white" />
        <span
          className="h-8 w-12 rounded-[8px]"
          style={{ background: "radial-gradient(circle at 30% 30%, #e7ddd3, #f7f4f0 70%)" }}
        />
        <span
          className="h-8 w-12 rounded-[8px] bg-white"
          style={{ backgroundImage: "radial-gradient(#cfc8bf 1px, transparent 1.2px)", backgroundSize: "7px 7px" }}
        />
        <span
          className="h-8 w-12 rounded-[8px] bg-white"
          style={{
            backgroundImage:
              "linear-gradient(#e6e1da 1px, transparent 1px), linear-gradient(90deg, #e6e1da 1px, transparent 1px)",
            backgroundSize: "8px 8px",
          }}
        />
      </div>
    ),
  },
  {
    tag: "Typography",
    title: "Twenty typefaces",
    body: "Serifs, grotesks, monos and a handful of display and script faces — set headings and body separately, tune the scale.",
    cta: { label: "Pick a pairing", href: "/signup" },
    visual: (
      <p className="flex items-baseline gap-3 leading-none text-ink">
        <span className="font-serif text-[34px]">Aa</span>
        <span className="font-serif text-[34px] italic">Aa</span>
        <span className="font-sans text-[28px] font-480">Aa</span>
        <span className="font-mono text-[24px]">Aa</span>
      </p>
    ),
  },
  {
    tag: "Analytics",
    title: "Clicks, per link",
    body: "Daily profile views and a click count on every link, so you know what’s working without installing anything.",
    cta: { label: "How it works", href: "#analytics" },
    visual: (
      <div className="flex h-8 items-end gap-1" aria-hidden="true">
        {[30, 45, 38, 60, 52, 74, 68, 90, 82, 100].map((h, i) => (
          <span key={i} className={`w-3 rounded-[3px] ${i === 9 ? "bg-ink" : "bg-[#dcd6ce]"}`} style={{ height: `${h}%` }} />
        ))}
      </div>
    ),
  },
  {
    tag: "Blocks",
    title: "More than links",
    body: "Headers, text, images, YouTube and Spotify embeds, plus 70+ social icons — arranged in whatever order you like.",
    cta: { label: "Start building", href: "/signup" },
    visual: (
      <div className="flex flex-wrap gap-1.5">
        <Chip>Header</Chip>
        <Chip>Text</Chip>
        <Chip>YouTube</Chip>
        <Chip>Spotify</Chip>
        <Chip>Image</Chip>
      </div>
    ),
  },
];

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  const inner = (
    <>
      {children}
      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
    </>
  );
  return href.startsWith("#") ? (
    <a href={href} className="link-arrow rounded-full text-[15px] font-450">
      {inner}
    </a>
  ) : (
    <Link to={href} className="link-arrow rounded-full text-[15px] font-450">
      {inner}
    </Link>
  );
}

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-8 py-24 sm:py-32">
      <div className="mx-auto max-w-page px-5 sm:px-8">
        <SectionHeading
          id="features-title"
          tag="Features"
          title={
            <>
              Every detail, <em className="italic">adjustable</em>.
            </>
          }
          sub="The things other link pages hard-code are the things Linker hands to you. A live preview updates as you go."
        />

        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal as="li" key={f.title} delay={(i % 3) * 0.07} className="card-mist flex flex-col p-7 sm:p-8">
              <div className="flex h-10 items-center" aria-hidden="true">
                {f.visual}
              </div>
              <p className="tag mt-8">{f.tag}</p>
              <h3 className="mt-1.5 text-[20px] font-medium leading-snug tracking-[-0.01em] text-ink">{f.title}</h3>
              <p className="mt-2.5 flex-1 text-[15.5px] leading-relaxed text-slate">{f.body}</p>
              <div className="mt-6">
                <CardLink href={f.cta.href}>{f.cta.label}</CardLink>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
