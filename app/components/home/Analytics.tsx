import { PAGE, Reveal, SECTION_Y } from "./Reveal";
import { Sparkline } from "./Sparkline";

const DAILY = [
  38, 42, 40, 51, 47, 45, 58, 62, 55, 60, 71, 66, 64, 78, 74, 70, 83, 88, 81, 79, 92, 97, 90, 104, 99, 96, 112,
  118, 109, 126,
];

const LINKS = [
  { name: "Portfolio", host: "mara.studio", clicks: 1284 },
  { name: "Studio newsletter", host: "buttondown.email", clicks: 942 },
  { name: "Shop — autumn glazes", host: "shop.mara.studio", clicks: 611 },
  { name: "Wheel-throwing reel", host: "youtube.com", clicks: 377 },
  { name: "Kiln playlist", host: "open.spotify.com", clicks: 206 },
];
const TOTAL = LINKS.reduce((n, l) => n + l.clicks, 0);
const VIEWS = DAILY.reduce((n, v) => n + v, 0) * 4;
const fmt = (n: number) => n.toLocaleString("en-US");

export function Analytics() {
  return (
    <section id="analytics" aria-labelledby="analytics-title" className={`scroll-mt-16 ${SECTION_Y}`}>
      <div className={PAGE}>
        <Reveal className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-20">
          <div>
            <p className="eyebrow">Analytics</p>
            <h2 id="analytics-title" className="display mt-4 text-balance text-[36px] leading-[1.04] sm:text-heading">
              Know what gets clicked.
            </h2>
          </div>
          <p className="max-w-md text-body text-fog sm:text-body-lg">
            Daily profile views and a live click count on every link, built in. No pixels to paste,
            no dashboard to learn — just the numbers that matter.
          </p>
        </Reveal>

        <Reveal
          delay={0.08}
          className="surface mt-12 grid overflow-hidden lg:grid-cols-[7fr_5fr]"
        >
          <figure className="flex flex-col p-6 sm:p-10">
            <figcaption className="flex items-center justify-between gap-4">
              <span className="eyebrow">Profile views · 30 days</span>
              <span className="font-mono text-[11px] text-pewter">live</span>
            </figcaption>
            <p className="display mt-6 text-heading leading-none sm:text-heading-lg">{fmt(VIEWS)}</p>
            <p className="mt-3 font-mono text-[12px] text-fog">
              <span className="text-ink">+18.4%</span> vs previous 30 days
            </p>
            <div className="mt-auto pt-10">
              <Sparkline values={DAILY} />
              <div className="mt-3 flex justify-between font-mono text-[11px] text-pewter">
                <span>30 days ago</span>
                <span>Today</span>
              </div>
            </div>
          </figure>

          <div className="border-t border-dove p-6 sm:p-10 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Top links</span>
              <span className="font-mono text-[11px] text-pewter">{fmt(TOTAL)} clicks</span>
            </div>
            <table className="mt-5 w-full text-left">
              <caption className="sr-only">Clicks per link over the last 30 days (example data)</caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Link</th>
                  <th scope="col">Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dove border-y border-dove">
                {LINKS.map((l, i) => (
                  <tr key={l.name}>
                    <td className="w-8 py-3.5 align-top font-mono text-[12px] text-pewter">0{i + 1}</td>
                    <td className="py-3.5 pr-3">
                      <p className="text-body-sm font-medium text-ink">{l.name}</p>
                      <p className="font-mono text-[11px] leading-4 text-pewter">{l.host}</p>
                    </td>
                    <td className="py-3.5 text-right align-top">
                      <p className="font-mono text-[13px] text-ink">{fmt(l.clicks)}</p>
                      <p className="font-mono text-[11px] leading-4 text-pewter">
                        {Math.round((l.clicks / TOTAL) * 100)}%
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
