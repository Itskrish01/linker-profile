import { LAYOUTS, THEMES } from "~/lib/design";
import { FONTS } from "~/lib/fonts";
import { PAGE, Reveal } from "./Reveal";

/**
 * The page's thesis, set as one large paragraph: the claim in ink, the
 * supporting detail in fog. Type does all the work here.
 */
export function Quote() {
  return (
    <section aria-label="What Linker Profile is" className="pt-24 sm:pt-32 lg:pt-36">
      <div className={PAGE}>
        <Reveal>
          <p className="display max-w-[940px] text-balance text-[26px] leading-[1.2] text-ink sm:text-subheading lg:text-[40px] lg:leading-[1.12]">
            A link page should look like the person who made it.{" "}
            <span className="text-fog">
              Linker Profile gives you {LAYOUTS.length} layouts, {THEMES.length} themes and {FONTS.length} fonts to
              start from — and every knob underneath, down to the way the cursor moves.
            </span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
