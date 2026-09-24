import { Link } from "@remix-run/react";
import { ArrowUpRight, MousePointer2 } from "lucide-react";
import type { ReactNode } from "react";
import { CURSOR_EFFECTS } from "~/lib/cursor-options";
import { LAYOUTS, THEMES } from "~/lib/design";
import type { ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";
import { themeName } from "./share-panel";

export function Shortcuts({ profile }: { profile: ProfileDoc }) {
  const links = profile.blocks.filter((b) => b.type === "link");
  const layout = LAYOUTS.find((l) => l.id === profile.design.layout)?.name ?? "Custom";
  const cursor = CURSOR_EFFECTS.find((c) => c.id === profile.design.cursor.effect);

  return (
    <section aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title" className="eyebrow mb-3">
        Jump back in
      </h2>
      <div className="grid gap-3 @lg:grid-cols-3">
        <Card to="/dashboard/design" title="Themes & layouts" meta={`${themeName(profile)} · ${layout}`} preview={<ThemeFan current={profile.design.themeId} />} />
        <Card
          to="/dashboard/cursor"
          title="Cursor studio"
          meta={cursor && cursor.id !== "none" ? cursor.name : "No effect yet"}
          preview={<CursorTrail emojis={profile.design.cursor.effect === "emoji" ? profile.design.cursor.emojis : "✨🌸💫"} />}
        />
        <Card
          to="/dashboard/links"
          title="Links & socials"
          meta={`${links.length} link${links.length === 1 ? "" : "s"} · ${profile.socials.length} social${profile.socials.length === 1 ? "" : "s"}`}
          preview={<LinkStack titles={links.slice(0, 3).map((l) => ({ id: l.id, text: l.title || l.url || "Untitled", emoji: l.emoji }))} />}
        />
      </div>
    </section>
  );
}

function Card({ to, title, meta, preview }: { to: string; title: string; meta: string; preview: ReactNode }) {
  return (
    <Link
      to={to}
      prefetch="intent"
      className="group flex flex-col rounded-card bg-white p-1.5 shadow-hair transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="relative h-[104px] overflow-hidden rounded-mock bg-cream">{preview}</div>
      <div className="flex items-center gap-3 px-3 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium text-ink">{title}</p>
          <p className="truncate font-mono text-[11.5px] text-fog">{meta}</p>
        </div>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-fog shadow-hair transition group-hover:bg-ink group-hover:text-white group-hover:shadow-none">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

/** Five theme cards fanned out like swatch chips; they spread on hover. */
function ThemeFan({ current }: { current: string }) {
  const picks = THEMES.slice(0, 5);
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {picks.map((t, i) => {
        const mid = (picks.length - 1) / 2;
        const off = i - mid;
        const active = t.id === current;
        return (
          <div
            key={t.id}
            className={cn(
              "absolute h-[70px] w-[52px] rounded-[9px] p-[5px] shadow-[0_0_0_1px_rgba(10,10,10,0.08),0_6px_14px_-8px_rgba(10,10,10,0.35)] transition-transform duration-300 ease-out",
              "[transform:translateX(calc(var(--o)*22px))_rotate(calc(var(--o)*7deg))] group-hover:[transform:translateX(calc(var(--o)*34px))_rotate(calc(var(--o)*4deg))_translateY(-2px)]"
            )}
            style={{ background: t.swatch[0], zIndex: active ? 10 : 5 - Math.abs(off), ["--o" as string]: off }}
            title={t.name}
          >
            <div className="flex h-full flex-col gap-[3px] rounded-[5px] p-[4px]" style={{ background: t.swatch[1] }}>
              <span className="mx-auto h-[9px] w-[9px] rounded-full" style={{ background: t.swatch[2], opacity: 0.85 }} />
              <span className="h-[5px] rounded-full" style={{ background: t.swatch[2] }} />
              <span className="h-[5px] rounded-full" style={{ background: t.swatch[2], opacity: 0.55 }} />
              <span className="h-[5px] rounded-full" style={{ background: t.swatch[2], opacity: 0.3 }} />
            </div>
            {active && <span className="absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-ink ring-2 ring-cream" />}
          </div>
        );
      })}
    </div>
  );
}

/** A pointer leaving a little trail of the user's cursor emojis. */
function CursorTrail({ emojis }: { emojis: string }) {
  const glyphs = Array.from(emojis.replace(/\s/g, "")).filter((g) => !/[‍️]/.test(g));
  const pool = glyphs.length ? glyphs : ["✨"];
  const path = [
    [18, 70],
    [30, 52],
    [44, 64],
    [56, 44],
    [66, 56],
  ];
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(#d5d9e2_1px,transparent_1.2px)] [background-size:14px_14px] opacity-70" />
      {path.map(([x, y], i) => (
        <span
          key={i}
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 group-hover:translate-y-[-60%]"
          style={{ left: `${x}%`, top: `${y}%`, fontSize: 11 + i * 3, opacity: 0.35 + i * 0.15, transitionDelay: `${(path.length - i) * 30}ms` }}
          aria-hidden
        >
          {pool[i % pool.length]}
        </span>
      ))}
      <MousePointer2
        className="absolute h-6 w-6 fill-ink text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
        style={{ left: "74%", top: "26%" }}
        strokeWidth={1.5}
        aria-hidden
      />
    </div>
  );
}

/** A tiny, abstract version of the card's link buttons. */
function LinkStack({ titles }: { titles: { id: string; text: string; emoji: string }[] }) {
  const rows = titles.length ? titles : [{ id: "a", text: "Your first link", emoji: "" }];
  return (
    <div className="absolute inset-x-6 top-1/2 flex -translate-y-1/2 flex-col gap-1.5">
      {rows.map((r, i) => (
        <div
          key={r.id}
          className={cn(
            "flex h-[22px] items-center gap-1.5 rounded-full px-2.5 text-[10.5px] font-medium transition-transform duration-300 group-hover:translate-x-1",
            i === 0 ? "bg-ink text-white" : "bg-white text-ink shadow-hair"
          )}
          style={{ transitionDelay: `${i * 40}ms` }}
        >
          {r.emoji && <span aria-hidden>{r.emoji}</span>}
          <span className="truncate">{r.text}</span>
        </div>
      ))}
    </div>
  );
}
