import type { IconType } from "react-icons";
import { providers } from "~/lib/constants";
import { PAGE } from "./Reveal";

/** One entry per distinct icon (drops aliases like Twitter → X). */
const PLATFORMS: { label: string; Icon: IconType }[] = (() => {
  const seen = new Set<IconType>();
  return providers.filter((p) => (seen.has(p.Icon) ? false : (seen.add(p.Icon), true)));
})();

/** "70+" style count, rounded down to the nearest ten. */
export const PLATFORM_COUNT = `${Math.max(10, Math.floor(providers.length / 10) * 10)}+`;

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {PLATFORMS.map(({ label, Icon }) => (
        <li key={label} className="flex shrink-0 items-center gap-2 text-fog">
          <Icon aria-hidden="true" className="h-4 w-4" />
          <span className="font-mono text-[13px]">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Quiet mono ticker of supported platforms, edges faded into the page. */
export function Marquee() {
  return (
    <section aria-label={`${PLATFORM_COUNT} supported platforms`} className="overflow-x-clip pt-20 sm:pt-28">
      <p className={`${PAGE} eyebrow text-center`}>Links to {PLATFORM_COUNT} platforms</p>
      <div
        className="group mt-8 flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]"
      >
        <div className="flex animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none" style={{ animationDuration: "140s" }}>
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
