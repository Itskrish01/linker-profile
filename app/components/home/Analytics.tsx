import { TrendingUp } from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { Sparkline } from "./Sparkline";

const DAILY = [
  38, 42, 40, 51, 47, 45, 58, 62, 55, 60, 71, 66, 64, 78, 74, 70, 83, 88, 81, 79, 92, 97, 90, 104, 99, 96, 112,
  118, 109, 126,
];

const LINKS = [
  { name: "Portfolio", host: "mara.studio", clicks: 1284 },
  { name: "Studio newsletter", host: "buttondown.email", clicks: 942 },
  { name: "Shop — new glazes", host: "shop.mara.studio", clicks: 611 },
  { name: "Wheel-throwing reel", host: "youtube.com", clicks: 377 },
  { name: "Kiln playlist", host: "open.spotify.com", clicks: 206 },
];
const MAX = LINKS[0].clicks;
const TOTAL = LINKS.reduce((n, l) => n + l.clicks, 0);

const STATS = [
  { label: "Views, 30 days", value: "2,418" },
  { label: "Link clicks", value: "3,420" },
  { label: "Click rate", value: "61%" },
];

export function Analytics() {
  return (
    <section id="analytics" aria-labelledby="analytics-title" className="scroll-mt-8 py-24 sm:py-32">
      <div className="mx-auto grid max-w-page gap-14 px-5 sm:px-8 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-20">
        <div>
          <SectionHeading
            id="analytics-title"
            tag="Analytics"
            title={
              <>
                Know which links <em className="italic">actually land</em>.
              </>
            }
            sub="Daily profile views and a click count on every link, built in. No pixels to paste, no dashboard to learn."
          />
          <Reveal delay={0.1}>
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-8">
              {STATS.map((s) => (
                <div key={s.label}>
                  <dt className="tag text-[13px]">{s.label}</dt>
                  <dd className="mt-1 font-serif text-[34px] leading-none tracking-[-0.02em] sm:text-[40px]">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <div className="relative">
          {/* Daily views */}
          <Reveal y={28} className="artifact p-6 sm:p-7 lg:mr-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="tag text-[13px]">Daily views</p>
                <p className="mt-1 flex items-baseline gap-3">
                  <span className="font-serif text-[44px] leading-none tracking-[-0.02em]">126</span>
                  <span className="inline-flex items-center gap-1 text-[13px] font-450">
                    <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
                    3.3× <span className="font-normal text-slate">vs. a month ago</span>
                  </span>
                </p>
              </div>
              <div className="flex rounded-full bg-mist p-0.5 text-[12px] font-450" aria-hidden="true">
                <span className="rounded-full px-2.5 py-1 text-slate">7d</span>
                <span className="rounded-full bg-white px-2.5 py-1 text-ink shadow-hairline">30d</span>
                <span className="rounded-full px-2.5 py-1 text-slate">90d</span>
              </div>
            </div>
            <Sparkline values={DAILY} width={560} height={150} className="mt-6" strokeWidth={2.25} />
            <div className="mt-2 flex justify-between text-[11.5px] text-ash" aria-hidden="true">
              <span>Aug 26</span>
              <span>Sep 24</span>
            </div>
          </Reveal>

          {/* Top links table */}
          <Reveal delay={0.15} y={32} className="artifact relative mt-4 p-2 sm:p-3 lg:-mt-8 lg:ml-14">
            <table className="w-full text-left text-[14px]">
              <caption className="px-3 pb-2 pt-2 text-left">
                <span className="tag text-[13px]">Top links · last 30 days</span>
              </caption>
              <thead>
                <tr className="text-[12px] text-ash">
                  <th scope="col" className="px-3 py-2 font-normal">
                    Link
                  </th>
                  <th scope="col" className="hidden px-3 py-2 font-normal sm:table-cell">
                    Share
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-normal">
                    Clicks
                  </th>
                </tr>
              </thead>
              <tbody>
                {LINKS.map((l) => (
                  <tr key={l.name} className="border-t border-line">
                    <td className="px-3 py-3">
                      <p className="font-450 text-ink">{l.name}</p>
                      <p className="text-[12.5px] text-slate">{l.host}</p>
                    </td>
                    <td className="hidden w-[38%] px-3 py-3 sm:table-cell">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
                          <div className="h-full rounded-full bg-ink" style={{ width: `${(l.clicks / MAX) * 100}%` }} />
                        </div>
                        <span className="w-9 text-right text-[12.5px] tabular-nums text-slate">
                          {Math.round((l.clicks / TOTAL) * 100)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-ink">{l.clicks.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
