import { AuthCtas } from "./AuthCtas";
import { PAGE, Reveal } from "./Reveal";

/** Closing call to action: one display line, one primary, one ghost. */
export function Cta() {
  return (
    <section aria-labelledby="cta-title" className="border-t border-dove">
      <div className={`${PAGE} py-24 text-center sm:py-32 lg:py-40`}>
        <Reveal>
          <h2
            id="cta-title"
            className="display mx-auto max-w-[14ch] text-balance text-[44px] leading-[1.02] sm:text-heading-lg lg:text-display"
          >
            Make the link worth clicking.
          </h2>
          <p className="mx-auto mt-6 max-w-md text-body text-fog sm:text-body-lg">
            Claim a username, pick a layout, and share it before your coffee cools.
          </p>
          <AuthCtas className="mt-10" signupLabel="Get started" />
        </Reveal>
      </div>
    </section>
  );
}
