import type { MetaFunction } from "@remix-run/node";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import { Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader, Section, Segmented } from "~/components/dashboard/controls";
import { BLOCK_TYPES, BlockEditor } from "~/components/link-card";
import { PROVIDER_CATEGORIES, getProvider, providers, type ProviderCategory } from "~/lib/constants";
import { useEditor } from "~/lib/editor";
import { newBlock, newSocial } from "~/lib/profile";
import type { Block, BlockType, SocialLink } from "~/lib/types";
import { cn } from "~/lib/utils";

export const meta: MetaFunction = () => [{ title: "Links · Linker" }];

export default function LinksPage() {
  const { profile, stats, update, updateDesign } = useEditor();
  const [pickerOpen, setPickerOpen] = useState(false);

  const setBlocks = (blocks: Block[]) => update({ blocks });
  const addBlock = (type: BlockType) => update((p) => ({ blocks: [newBlock(type), ...p.blocks] }));
  const patchBlock = (id: string, patch: Partial<Block>) =>
    update((p) => ({ blocks: p.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
  const removeBlock = (id: string) => update((p) => ({ blocks: p.blocks.filter((b) => b.id !== id) }));

  const setSocials = (fn: (s: SocialLink[]) => SocialLink[]) => update((p) => ({ socials: fn(p.socials) }));

  const byId = useMemo(() => new Map(profile.blocks.map((b) => [b.id, b])), [profile.blocks]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Links" title={<>Everything <em>worth</em> a click.</>} description="Add links, headers, embeds and more. Drag to reorder, star to feature, toggle to hide." />

      <Section title="Add a block" description="Pick what to add — it appears at the top of your list.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {BLOCK_TYPES.map(({ type, label, icon: Icon, hint }) => (
            <button
              key={type}
              type="button"
              onClick={() => addBlock(type)}
              title={hint}
              className="group flex flex-col items-start gap-5 rounded-small bg-white p-3 text-left shadow-hairline transition hover:-translate-y-0.5 hover:shadow-popover"
            >
              <Icon className="h-5 w-5 text-ink" />
              <span className="flex w-full items-center justify-between text-[13px] font-450">
                {label} <Plus className="h-3.5 w-3.5 text-slate transition group-hover:rotate-90" />
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Your blocks" description={`${profile.blocks.length} block${profile.blocks.length === 1 ? "" : "s"} · ${profile.blocks.filter((b) => b.enabled).length} visible`}>
        {profile.blocks.length === 0 ? (
          <div className="rounded-small border border-dashed border-line bg-white/60 px-6 py-10 text-center">
            <p className="font-display text-[26px]">
              A blank <em>page</em>.
            </p>
            <p className="mt-1 text-sm text-slate">Add your first link above.</p>
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            values={profile.blocks.map((b) => b.id)}
            onReorder={(ids: string[]) => setBlocks(ids.map((id) => byId.get(id)).filter((b): b is Block => Boolean(b)))}
            className="flex flex-col gap-2"
          >
            {profile.blocks.map((b) => (
              <BlockEditor key={b.id} block={b} clicks={stats.clicks[b.id] ?? 0} onChange={(patch) => patchBlock(b.id, patch)} onRemove={() => removeBlock(b.id)} />
            ))}
          </Reorder.Group>
        )}
      </Section>

      <Section
        title="Social profiles"
        description="Shown as a row of icons, chips or circles."
        aside={
          <button type="button" onClick={() => setPickerOpen(true)} className="pill-filled !h-9 !px-4 text-sm">
            <Plus className="h-4 w-4" /> Add
          </button>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented
            value={profile.design.socials.position}
            onChange={(position) => updateDesign((d) => ({ ...d, socials: { ...d.socials, position } }))}
            options={[
              { value: "top", label: "Top" },
              { value: "bottom", label: "Bottom" },
              { value: "hidden", label: "Hidden" },
            ]}
          />
          <Segmented
            value={profile.design.socials.style}
            onChange={(style) => updateDesign((d) => ({ ...d, socials: { ...d.socials, style } }))}
            options={[
              { value: "icons", label: "Icons" },
              { value: "circles", label: "Circles" },
              { value: "chips", label: "Chips" },
            ]}
          />
        </div>
        {profile.socials.length === 0 ? (
          <p className="text-sm text-slate">No socials yet — add Instagram, GitHub, X and 70+ others.</p>
        ) : (
          <Reorder.Group
            axis="y"
            values={profile.socials.map((s) => s.id)}
            onReorder={(ids: string[]) => setSocials((all) => ids.map((id) => all.find((s) => s.id === id)).filter((s): s is SocialLink => Boolean(s)))}
            className="flex flex-col gap-2"
          >
            {profile.socials.map((s) => {
              const p = getProvider(s.provider);
              return (
                <Reorder.Item key={s.id} value={s.id} className="flex cursor-grab items-center gap-3 rounded-small bg-white p-2 pr-3 shadow-hairline active:cursor-grabbing">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-mist">
                    <p.Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate">{p.label}</p>
                    <input
                      value={s.value}
                      onChange={(e) => setSocials((all) => all.map((x) => (x.id === s.id ? { ...x, value: e.target.value } : x)))}
                      onPointerDown={(e) => e.stopPropagation()}
                      placeholder={p.placeholder ?? (p.url ? "username" : "https://…")}
                      className="w-full bg-transparent text-[14.5px] text-ink outline-none placeholder:text-smoke"
                      aria-label={`${p.label} handle or URL`}
                    />
                  </div>
                  <span className="hidden font-mono text-xs text-ash sm:inline">{stats.clicks[s.id] ?? 0} clicks</span>
                  <button type="button" onClick={() => setSocials((all) => all.filter((x) => x.id !== s.id))} className="grid h-8 w-8 place-items-center rounded-full text-smoke hover:bg-peach/60 hover:text-sienna" aria-label={`Remove ${p.label}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
        )}
      </Section>

      <ProviderPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        existing={profile.socials.map((s) => s.provider)}
        onPick={(provider) => {
          setSocials((all) => [...all, newSocial(provider)]);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}

function ProviderPicker({ open, onClose, onPick, existing }: { open: boolean; onClose: () => void; onPick: (p: string) => void; existing: string[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ProviderCategory | "all">("all");
  const list = providers.filter(
    (p) => (cat === "all" || p.category === cat) && (!q || p.label.toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-end bg-ink/20 backdrop-blur-sm sm:place-items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Add a social profile"
            className="flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-card bg-white shadow-modal sm:rounded-card"
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            exit={{ y: 40 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 pt-6">
              <h2 className="font-display text-[30px]">
                Add a <em>profile</em>
              </h2>
              <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 pt-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-smoke" />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 70+ platforms…" className="field pl-10" />
              </div>
              <div className="no-scrollbar mt-3 flex gap-1 overflow-x-auto pb-1">
                {[{ id: "all" as const, label: "All" }, ...PROVIDER_CATEGORIES].map((c) => (
                  <button key={c.id} type="button" onClick={() => setCat(c.id)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[13px]", cat === c.id ? "bg-ink text-white" : "bg-mist text-slate hover:text-ink")}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 overflow-y-auto p-6 sm:grid-cols-4">
              {list.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => onPick(p.value)}
                  className="relative flex flex-col items-center gap-2 rounded-small bg-fog px-2 py-4 text-center transition hover:bg-mist"
                >
                  <p.Icon className="h-6 w-6" />
                  <span className="text-xs">{p.label}</span>
                  {existing.includes(p.value) && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sienna" title="Already added" />}
                </button>
              ))}
              {list.length === 0 && <p className="col-span-full py-6 text-center text-sm text-slate">Nothing matches — use “Custom link”.</p>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
