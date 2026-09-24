import { ConfigTerminal, ProfileMock } from "./HeroArtifacts";
import { PAGE, Reveal } from "./Reveal";

/**
 * Two cream product cards, side by side: the profile studio (a flush white
 * profile mock) and the design config (a terminal with a coral orb behind it).
 */
export function Features() {
  return (
    <section aria-label="Product" className="overflow-x-clip">
      <div className={`${PAGE} grid gap-4 lg:grid-cols-2`}>
        <Reveal as="article" className="surface flex flex-col overflow-hidden">
          <div className="p-6 sm:p-10">
            <h2 className="text-heading-sm font-medium text-ink">Profile studio</h2>
            <p className="mt-2 max-w-md text-body text-fog">
              Links, headers, text, YouTube, Spotify and image blocks — arranged in a live
              preview that saves as you type.
            </p>
          </div>
          <div className="mt-auto px-6 sm:px-10">
            <div className="rounded-t-mock bg-white px-6 pb-10 pt-10 shadow-hair sm:pt-12">
              <ProfileMock />
            </div>
          </div>
        </Reveal>

        <Reveal as="article" delay={0.08} className="surface flex flex-col overflow-hidden">
          <div className="p-6 sm:p-10">
            <h2 className="text-heading-sm font-medium text-ink">Design as data</h2>
            <p className="mt-2 max-w-md text-body text-fog">
              Every profile is a small, portable design config. Themes rewrite it in one tap;
              every setting stays yours to tweak.
            </p>
          </div>
          <div className="relative mt-auto px-6 sm:px-10">
            <div className="orb -right-10 top-4 h-72 w-72 opacity-70" aria-hidden="true" />
            <div className="orb -left-16 bottom-0 h-56 w-56 opacity-40" aria-hidden="true" />
            <ConfigTerminal className="relative rounded-b-none" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
