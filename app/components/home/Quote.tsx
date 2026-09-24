import { Reveal } from "./Reveal";

/** The page's single peach accent: an editorial pull-quote on paper. */
export function Quote() {
  return (
    <section aria-label="Why Linker" className="pb-24 sm:pb-32">
      <div className="mx-auto max-w-page px-5 sm:px-8">
        <Reveal className="rounded-card bg-peach p-8 text-sienna sm:p-10 lg:px-16 lg:py-14">
          <figure className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16">
            <blockquote className="text-balance font-serif text-[30px] font-normal leading-[1.1] tracking-[-0.015em] sm:text-[40px] lg:text-heading">
              “A link page shouldn’t look like everyone else’s. It should look like the person who made it —
              down to <em className="italic">the way the cursor moves</em>.”
            </blockquote>
            <figcaption className="flex items-center gap-3 lg:flex-col lg:items-end lg:text-right">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-peach-deep font-serif text-[20px] italic">
                L
              </span>
              <span className="text-[15px] leading-snug">
                <span className="block font-480">The idea behind Linker</span>
                <span className="block text-sienna/70">Open source on GitHub</span>
              </span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
