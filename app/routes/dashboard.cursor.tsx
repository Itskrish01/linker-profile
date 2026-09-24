import type { MetaFunction } from "@remix-run/node";
import { MousePointerClick } from "lucide-react";
import { CursorPlayground } from "~/components/cursor-layer";
import { ColorField, PageHeader, Row, Section, Segmented, Slider } from "~/components/dashboard/controls";
import { CLICK_EFFECTS, CURSOR_EFFECTS, CURSOR_POINTERS, EMOJI_PRESETS } from "~/lib/cursor-options";
import { useEditor } from "~/lib/editor";
import type { CursorConfig } from "~/lib/types";
import { cn } from "~/lib/utils";

export const meta: MetaFunction = () => [{ title: "Cursor · Linker" }];

export default function CursorPage() {
  const { profile, updateDesign } = useEditor();
  const c = profile.design.cursor;
  const set = (patch: Partial<CursorConfig>) => updateDesign((d) => ({ ...d, cursor: { ...d.cursor, ...patch } }));

  const effect = CURSOR_EFFECTS.find((e) => e.id === c.effect);
  const pointer = CURSOR_POINTERS.find((p) => p.id === c.pointer);
  const click = CLICK_EFFECTS.find((e) => e.id === c.click);
  const usesColor = effect?.uses.includes("color") || pointer?.uses.includes("color") || click?.uses.includes("color");
  const usesEmojis = effect?.uses.includes("emojis") || click?.uses.includes("emojis");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Cursor" title={<>Leave a <em>trail</em>.</>} description="Give visitors something to play with. Mix a trail, a pointer and a click effect — try them in the playground below." />

      <div className="artifact overflow-hidden">
        <CursorPlayground config={c} className="grid h-56 place-items-center bg-fog">
          <div className="pointer-events-none text-center">
            <MousePointerClick className="mx-auto h-6 w-6 text-slate" />
            <p className="font-display mt-2 text-[28px]">
              Move <em>here</em>. Click, too.
            </p>
            <p className="text-sm text-slate">
              {effect?.name ?? "No trail"} · {pointer?.name ?? "Default pointer"} · {click?.name ?? "No click effect"}
            </p>
          </div>
        </CursorPlayground>
      </div>

      <Section title="Trail" description="What follows the pointer around.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {CURSOR_EFFECTS.map((e) => (
            <Choice key={e.id} selected={c.effect === e.id} onClick={() => set({ effect: e.id })} preview={e.preview} name={e.name} description={e.description} />
          ))}
        </div>
      </Section>

      <Section title="Pointer" description="Replace the arrow itself.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {CURSOR_POINTERS.map((p) => (
            <Choice key={p.id} selected={c.pointer === p.id} onClick={() => set({ pointer: p.id })} preview={p.id === "emoji" ? c.pointerEmoji || p.preview : p.preview} name={p.name} description={p.description} />
          ))}
        </div>
        {c.pointer === "emoji" && (
          <div className="mt-4">
            <Row label="Pointer emoji">
              <input
                value={c.pointerEmoji}
                onChange={(e) => set({ pointerEmoji: Array.from(e.target.value).slice(-1).join("") })}
                className="h-10 w-16 rounded-[12px] bg-white text-center text-xl shadow-hairline outline-none"
                aria-label="Pointer emoji"
              />
            </Row>
          </div>
        )}
      </Section>

      <Section title="Click" description="A little burst every time someone clicks.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {CLICK_EFFECTS.map((e) => (
            <Choice key={e.id} selected={c.click === e.id} onClick={() => set({ click: e.id })} preview={e.preview} name={e.name} description={e.description} />
          ))}
        </div>
      </Section>

      <Section title="Tune it">
        <div className="divide-y divide-line/80">
          {usesColor && (
            <Row label="Colour">
              <ColorField value={c.color} onChange={(color) => set({ color })} />
            </Row>
          )}
          {usesEmojis && (
            <div className="py-3">
              <p className="text-sm font-450">Emoji set</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {EMOJI_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => set({ emojis: p.value })}
                    className={cn("rounded-full bg-white px-3 py-1.5 text-sm shadow-hairline transition hover:shadow-popover", c.emojis === p.value && "ring-2 ring-ink")}
                    title={p.name}
                  >
                    {p.value}
                  </button>
                ))}
              </div>
              <input
                value={c.emojis}
                onChange={(e) => set({ emojis: e.target.value.slice(0, 24) })}
                placeholder="Type your own emoji…"
                className="field mt-3 !h-10"
                aria-label="Custom emoji set"
              />
            </div>
          )}
          {c.effect === "text" && (
            <div className="py-3">
              <label className="label" htmlFor="trail-text">
                Trail text
              </label>
              <input id="trail-text" value={c.text} maxLength={32} onChange={(e) => set({ text: e.target.value })} className="field !h-10" />
            </div>
          )}
          <Row label="Intensity" hint="How many particles spawn.">
            <Slider value={c.intensity} min={1} max={3} onChange={(intensity) => set({ intensity })} />
          </Row>
          <Row label="Where" hint="Whole page, or only while hovering the card.">
            <Segmented value={c.scope} onChange={(scope) => set({ scope })} options={[{ value: "page", label: "Whole page" }, { value: "card", label: "Card only" }]} />
          </Row>
        </div>
      </Section>
    </div>
  );
}

function Choice({ selected, onClick, preview, name, description }: { selected: boolean; onClick: () => void; preview: string; name: string; description: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn("flex items-start gap-3 rounded-small bg-white p-3 text-left transition", selected ? "ring-2 ring-ink" : "shadow-hairline hover:-translate-y-0.5 hover:shadow-popover")}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-mist text-xl">{preview}</span>
      <span className="min-w-0">
        <span className="block text-[13.5px] font-480">{name}</span>
        <span className="line-clamp-2 block text-[11.5px] leading-snug text-slate">{description}</span>
      </span>
    </button>
  );
}
