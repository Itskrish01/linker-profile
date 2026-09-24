import { AuthCtas } from "./AuthCtas";
import { CursorBubble } from "./CursorBubble";
import { Reveal } from "./Reveal";

export function Cta() {
  return (
    <section aria-labelledby="cta-title" className="relative overflow-x-clip bg-fog py-28 sm:py-36">
      <CursorBubble
        initials="MO"
        tint="peach"
        direction="left"
        className="left-[8%] top-[22%] hidden md:block lg:left-[14%]"
        path={[
          [0, 0],
          [14, 10],
          [-4, -8],
          [0, 0],
        ]}
        duration={12}
      />
      <CursorBubble
        initials="JL"
        tint="blue"
        direction="right"
        className="bottom-[20%] right-[8%] hidden md:block lg:right-[15%]"
        path={[
          [0, 0],
          [-12, -8],
          [6, 6],
          [0, 0],
        ]}
        duration={10}
        delay={0.6}
      />
      <Reveal className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
        <h2
          id="cta-title"
          className="text-balance font-serif text-[48px] font-normal leading-[1] tracking-[-0.025em] sm:text-heading-lg lg:text-display"
        >
          Make it <em className="italic">unmistakably</em> yours.
        </h2>
        <p className="mx-auto mt-6 max-w-md text-body text-slate sm:text-body-lg">
          Claim a username, pick a layout, and share your card in under five minutes. Free, and yours to keep.
        </p>
        <AuthCtas className="mt-9" signupLabel="Claim your link" secondary={{ label: "Browse layouts", href: "#layouts" }} />
      </Reveal>
    </section>
  );
}
