import { Link } from "@remix-run/react";
import { motion } from "framer-motion";
import { ArrowRight, AtSign, Camera, Check, Link2, MousePointer2, Palette, PenLine, Send, type LucideIcon } from "lucide-react";
import type { ProfileDoc } from "~/lib/types";
import { cn } from "~/lib/utils";

const DEFAULT_BIO = "Designer of small internet things. Collector of good links.";

interface Step {
  id: string;
  title: string;
  hint: string;
  done: boolean;
  icon: LucideIcon;
  to?: string;
  action?: () => void;
  cta: string;
}

export function buildSteps(profile: ProfileDoc, views: number, onShare: () => void): Step[] {
  const realLinks = profile.blocks.filter((b) => b.type === "link" && b.url.trim() && !/(^|\/\/|\.)example\.com/i.test(b.url)).length;
  const d = profile.design;
  return [
    { id: "photo", title: "Add a profile photo", hint: "A face gets more clicks than initials.", done: !!profile.avatarUrl, icon: Camera, to: "/dashboard/profile", cta: "Upload" },
    {
      id: "bio",
      title: "Write your bio",
      hint: "One line on who you are and what you do.",
      done: !!profile.bio.trim() && profile.bio.trim() !== DEFAULT_BIO,
      icon: PenLine,
      to: "/dashboard/profile",
      cta: "Write",
    },
    {
      id: "links",
      title: "Add three links",
      hint: realLinks >= 3 ? "Your best work, front and centre." : `${realLinks} of 3 so far — swap out the examples.`,
      done: realLinks >= 3,
      icon: Link2,
      to: "/dashboard/links",
      cta: "Add",
    },
    { id: "socials", title: "Connect a social", hint: "Instagram, GitHub, X and 70+ more.", done: profile.socials.some((s) => s.value.trim()), icon: AtSign, to: "/dashboard/links", cta: "Connect" },
    {
      id: "design",
      title: "Make it yours",
      hint: "Pick a theme or try a different layout.",
      done: d.themeId !== "studio" || d.layout !== "classic",
      icon: Palette,
      to: "/dashboard/design",
      cta: "Style",
    },
    {
      id: "cursor",
      title: "Try a cursor effect",
      hint: "Sparkles, emoji rain, a tiny pet…",
      done: d.cursor.effect !== "none" || d.cursor.pointer !== "default" || d.cursor.click !== "none",
      icon: MousePointer2,
      to: "/dashboard/cursor",
      cta: "Play",
    },
    { id: "share", title: "Get your first view", hint: "Share your link or QR code anywhere.", done: views > 0, icon: Send, action: onShare, cta: "Share" },
  ];
}

export function SetupChecklist({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done);
  const todo = steps.filter((s) => !s.done);
  const pct = done.length / steps.length;

  if (todo.length === 0) {
    return (
      <section className="surface flex items-center gap-4 p-5" aria-label="Setup checklist">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white">
          <Check className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-medium">All set</p>
          <p className="text-[13px] text-fog">Every setup step is done. Your card is complete — now go share it.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="surface p-5 @md:p-6" aria-labelledby="setup-title">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id="setup-title" className="text-[17px] font-medium text-ink">
            Finish setting up
          </h2>
          <p className="mt-0.5 text-[13.5px] text-fog">
            {done.length} of {steps.length} done · {todo.length === 1 ? "one step to go" : `${todo.length} quick steps to a card that's fully yours`}
          </p>
        </div>
        <ProgressRing value={pct} label={`${done.length}/${steps.length}`} />
      </div>

      {/* segmented progress */}
      <div className="mt-4 flex gap-[3px]" aria-hidden>
        {steps.map((s) => (
          <span key={s.id} className={cn("h-1 flex-1 rounded-full transition-colors", s.done ? "bg-ink" : "bg-dove/70")} />
        ))}
      </div>

      <ul className="mt-5 grid gap-2 @2xl:grid-cols-2">
        {todo.map((s, i) => (
          <motion.li key={s.id} className="min-w-0" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, duration: 0.3 }}>
            <StepRow step={s} />
          </motion.li>
        ))}
      </ul>

      {done.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="eyebrow mr-1">Done</span>
          {done.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] text-steel shadow-hair">
              <Check className="h-3 w-3 text-ink" /> {s.title}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function StepRow({ step }: { step: Step }) {
  const Icon = step.icon;
  const inner = (
    <>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream text-ink transition-colors group-hover:bg-ink group-hover:text-white">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-ink">{step.title}</span>
        <span className="block truncate text-[12.5px] text-fog">{step.hint}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[12px] text-fog transition-colors group-hover:text-ink">
        <span className="hidden @md:inline">{step.cta}</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </>
  );
  const cls = "group flex w-full items-center gap-3 rounded-mock bg-white p-3 pr-4 text-left shadow-hair transition hover:shadow-ring";
  return step.to ? (
    <Link to={step.to} prefetch="intent" className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={step.action} className={cls}>
      {inner}
    </button>
  );
}

function ProgressRing({ value, label }: { value: number; label: string }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-12 w-12 shrink-0" role="img" aria-label={`${Math.round(value * 100)}% complete`}>
      <svg width={48} height={48} viewBox="0 0 48 48" className="-rotate-90">
        <circle cx={24} cy={24} r={r} fill="none" stroke="#d5d9e2" strokeWidth={3} />
        <motion.circle
          cx={24}
          cy={24}
          r={r}
          fill="none"
          stroke="#0a0a0a"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-mono text-[11px] text-ink">{label}</span>
    </div>
  );
}
