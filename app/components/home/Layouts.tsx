import type { ReactNode } from "react";
import { Reveal, SectionHeading } from "./Reveal";

/* Tiny wireframe primitives */
const Bar = ({ className = "" }: { className?: string }) => (
  <div className={`h-[5px] rounded-full bg-line ${className}`} />
);
const LinkBar = ({ className = "", dark = false }: { className?: string; dark?: boolean }) => (
  <div className={`h-[14px] rounded-full ${dark ? "bg-ink" : "bg-mist"} ${className}`} />
);
const Dot = ({ className = "" }: { className?: string }) => (
  <div className={`rounded-full bg-[#e6e1da] ${className}`} />
);

const WIREFRAMES: Record<string, ReactNode> = {
  Classic: (
    <div className="flex h-full flex-col">
      <div className="h-[30%] rounded-t-[10px] bg-mist" />
      <div className="-mt-5 flex flex-col items-center px-4">
        <Dot className="h-10 w-10 ring-4 ring-white" />
        <Bar className="mt-2.5 w-16 bg-[#dcd6ce]" />
        <Bar className="mt-1.5 w-10" />
      </div>
      <div className="mt-auto space-y-1.5 p-4">
        <LinkBar dark />
        <LinkBar />
        <LinkBar />
      </div>
    </div>
  ),
  Stack: (
    <div className="flex h-full flex-col items-center p-4 pt-6">
      <Dot className="h-9 w-9" />
      <Bar className="mt-2.5 w-14 bg-[#dcd6ce]" />
      <div className="mt-auto w-full space-y-1.5">
        <LinkBar />
        <LinkBar />
        <LinkBar />
        <LinkBar />
      </div>
    </div>
  ),
  Split: (
    <div className="grid h-full grid-cols-[42%_1fr] gap-3 p-4">
      <div className="flex flex-col">
        <Dot className="h-9 w-9" />
        <Bar className="mt-3 w-full bg-[#dcd6ce]" />
        <Bar className="mt-1.5 w-3/4" />
        <Bar className="mt-1.5 w-2/3" />
        <div className="mt-auto flex gap-1">
          <Dot className="h-3 w-3" />
          <Dot className="h-3 w-3" />
          <Dot className="h-3 w-3" />
        </div>
      </div>
      <div className="flex flex-col justify-center space-y-1.5 border-l border-line pl-3">
        <LinkBar dark />
        <LinkBar />
        <LinkBar />
        <LinkBar />
      </div>
    </div>
  ),
  Bento: (
    <div className="grid h-full grid-cols-3 grid-rows-4 gap-1.5 p-3">
      <div className="col-span-2 row-span-2 flex flex-col justify-end rounded-[8px] bg-mist p-2">
        <Dot className="h-5 w-5" />
        <Bar className="mt-1.5 w-2/3 bg-[#dcd6ce]" />
      </div>
      <div className="rounded-[8px] bg-ink" />
      <div className="rounded-[8px] bg-mist" />
      <div className="row-span-2 rounded-[8px] bg-mist" />
      <div className="col-span-2 rounded-[8px] bg-[#ece7e0]" />
      <div className="rounded-[8px] bg-mist" />
      <div className="rounded-[8px] bg-mist" />
    </div>
  ),
  Editorial: (
    <div className="flex h-full flex-col p-4">
      <p className="font-serif text-[30px] leading-[0.9] tracking-[-0.03em] text-ink">
        Mara<br />
        <em className="italic">Okafor</em>
      </p>
      <Bar className="mt-2 w-3/4" />
      <ol className="mt-auto space-y-2 font-mono text-[8px] text-ash">
        {["01", "02", "03"].map((n) => (
          <li key={n} className="flex items-center gap-2 border-t border-line pt-1.5">
            {n}
            <Bar className="flex-1 bg-[#dcd6ce]" />
          </li>
        ))}
      </ol>
    </div>
  ),
  Minimal: (
    <div className="flex h-full flex-col justify-center gap-3 px-5">
      <Bar className="w-12 bg-[#cfc8bf]" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-2">
          <Bar className={i % 2 ? "w-14" : "w-20"} />
          <span className="text-[10px] leading-none text-ash">→</span>
        </div>
      ))}
    </div>
  ),
  Terminal: (
    <div className="flex h-full flex-col rounded-[10px] bg-ink p-3 font-mono text-[8.5px] leading-[1.6] text-white/55">
      <div className="mb-2 flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
      </div>
      <p>
        <span className="text-white/90">$</span> whoami
      </p>
      <p className="text-white/85">mara.okafor</p>
      <p>
        <span className="text-white/90">$</span> ls links/
      </p>
      <p>portfolio/ shop/</p>
      <p>newsletter/</p>
      <p>
        <span className="text-white/90">$</span> <span className="inline-block h-2 w-1.5 translate-y-[1px] bg-white/80" />
      </p>
    </div>
  ),
  Badge: (
    <div className="flex h-full flex-col items-center">
      <div className="h-[18%] w-3 bg-[#dcd6ce]" />
      <div className="-mt-1 flex w-[76%] flex-1 flex-col items-center rounded-[10px] border border-line bg-white p-3 mb-3">
        <div className="h-1.5 w-6 rounded-full bg-line" />
        <div className="mt-3 h-10 w-10 rounded-[8px] bg-[#e6e1da]" />
        <Bar className="mt-2.5 w-14 bg-[#dcd6ce]" />
        <Bar className="mt-1.5 w-9" />
        <div className="mt-auto flex w-full gap-[2px]">
          {[3, 1, 2, 1, 3, 2, 1, 1, 3, 2, 1, 2].map((w, i) => (
            <div key={i} className="h-3 bg-ink/70" style={{ flex: w }} />
          ))}
        </div>
      </div>
    </div>
  ),
};

const LAYOUTS = [
  { name: "Classic", description: "Cover banner, overlapping avatar." },
  { name: "Stack", description: "The centred link-in-bio column." },
  { name: "Split", description: "Identity left, links right." },
  { name: "Bento", description: "A grid of tiles and embeds." },
  { name: "Editorial", description: "Big serif, numbered index." },
  { name: "Minimal", description: "Just words and arrows." },
  { name: "Terminal", description: "A shell session, blinking." },
  { name: "Badge", description: "A lanyard ID card." },
];

export function Layouts() {
  return (
    <section id="layouts" aria-labelledby="layouts-title" className="scroll-mt-8 bg-fog py-24 sm:py-32">
      <div className="mx-auto max-w-page px-5 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="layouts-title"
            tag="Layouts"
            title={
              <>
                Eight shapes for <em className="italic">one you</em>.
              </>
            }
            sub="Start with a structure, not a template. Every layout takes the same links, blocks and theme — switch any time and nothing gets lost."
          />
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {LAYOUTS.map((l, i) => (
            <Reveal as="li" key={l.name} delay={(i % 4) * 0.06} className="group card-mist p-2.5 sm:p-3">
              <div className="aspect-[4/5] overflow-hidden rounded-image bg-white p-1.5 transition-transform duration-500 ease-out group-hover:-translate-y-1">
                <div className="h-full w-full" aria-hidden="true">
                  {WIREFRAMES[l.name]}
                </div>
              </div>
              <div className="px-1.5 pb-1.5 pt-3.5">
                <p className="text-[15px] font-480 text-ink">{l.name}</p>
                <p className="mt-0.5 text-[13.5px] leading-snug text-slate">{l.description}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
