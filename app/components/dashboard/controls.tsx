import { Check } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { COLOR_SWATCHES } from "~/lib/design";
import { cn } from "~/lib/utils";

export function PageHeader({ eyebrow, title, description, children }: { eyebrow: string; title: ReactNode; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="tag">{eyebrow}</p>
        <h1 className="font-display mt-1 text-[44px] leading-[1.04] tracking-[-0.015em] sm:text-heading">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-[15px] text-slate">{description}</p>}
      </div>
      {children}
    </header>
  );
}

export function Section({ title, description, children, className, aside }: { title: string; description?: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cn("card-mist p-5 sm:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-480 text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[13.5px] text-slate">{description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Row({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6", className)}>
      <div className="min-w-0 sm:max-w-[45%]">
        <p className="text-sm font-450 text-ink">{label}</p>
        {hint && <p className="text-[12.5px] text-slate">{hint}</p>}
      </div>
      <div className="min-w-0 sm:flex sm:justify-end">{children}</div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-[14px] bg-white p-1 shadow-hairline", className)} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-[10px] px-3 py-1.5 text-[13px] font-450 transition",
            value === o.value ? "bg-ink text-white" : "text-slate hover:bg-mist hover:text-ink"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-line")}
    >
      <span className={cn("absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[23px]" : "left-[3px]")} />
    </button>
  );
}

export function Slider({
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "",
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex w-full items-center gap-3 sm:w-64">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-ink [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow"
        style={{ background: `linear-gradient(to right, #17191c ${pct}%, #e4e0da ${pct}%)` }}
      />
      <span className="w-12 text-right font-mono text-xs text-slate">
        {value}
        {unit}
      </span>
    </div>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

export function ColorField({ value, onChange, swatches = true }: { value: string; onChange: (v: string) => void; swatches?: boolean }) {
  const [text, setText] = useState(value);
  const id = useId();
  useEffect(() => setText(value), [value]);
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-hairline">
        <label htmlFor={id} className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full shadow-hairline" style={{ background: value }}>
          <input id={id} type="color" value={HEX.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <input
          aria-label="Hex colour"
          value={text}
          onChange={(e) => {
            const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
            setText(v);
            if (HEX.test(v)) onChange(v.toLowerCase());
          }}
          className="w-[72px] bg-transparent font-mono text-xs uppercase text-ink outline-none"
        />
      </div>
      {swatches && (
        <div className="flex flex-wrap gap-1 sm:justify-end">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Use ${c}`}
              onClick={() => onChange(c)}
              className={cn("h-4 w-4 rounded-full shadow-hairline transition hover:scale-125", value.toLowerCase() === c && "ring-2 ring-ink ring-offset-1")}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OptionCard({
  selected,
  onClick,
  children,
  label,
  description,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children?: ReactNode;
  label: string;
  description?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-small bg-white text-left transition",
        selected ? "ring-2 ring-ink" : "shadow-hairline hover:-translate-y-0.5 hover:shadow-popover",
        className
      )}
    >
      {children}
      <div className="px-3 py-2.5">
        <p className="text-[13px] font-480 text-ink">{label}</p>
        {description && <p className="line-clamp-2 text-[11.5px] leading-snug text-slate">{description}</p>}
      </div>
      {selected && (
        <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-ink text-white">
          <Check className="h-3 w-3" />
        </span>
      )}
    </button>
  );
}

export function TextInput({
  label,
  hint,
  value,
  onChange,
  placeholder,
  maxLength,
  type = "text",
  multiline,
  rows = 3,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  type?: string;
  multiline?: boolean;
  rows?: number;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label">
          {label}
        </label>
        {maxLength && (
          <span className="text-[11px] text-ash">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      {multiline ? (
        <textarea id={id} className="field resize-none" rows={rows} value={value} maxLength={maxLength} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type={type} className="field" value={value} maxLength={maxLength} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
