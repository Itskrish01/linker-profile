import type { MetaFunction } from "@remix-run/node";
import { Camera, Loader2, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { PageHeader, Row, Section, TextInput, Toggle } from "~/components/dashboard/controls";
import { useEditor } from "~/lib/editor";
import { initials } from "~/lib/profile";
import type { ProfileDoc } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "Profile · Linker" }];

const STATUS_EMOJI = ["✨", "☕", "🎧", "🚀", "🌱", "🏝️", "💻", "🎨", "📚", "🔥", "🌙", "🤝"];

export default function ProfilePage() {
  const { profile, update, user } = useEditor();
  const [uploading, setUploading] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof ProfileDoc>(key: K) => (value: ProfileDoc[K]) => update({ [key]: value } as Partial<ProfileDoc>);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { uploadImage } = await import("~/lib/profile-service.client");
      const { url, inline } = await uploadImage(user.uid, file, "avatar");
      update({ avatarUrl: url });
      toast.success(inline ? "Photo saved (compressed inline)" : "Photo updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const addTag = () => {
    const t = tagDraft.trim().replace(/^#/, "").slice(0, 24);
    if (!t || profile.tags.includes(t) || profile.tags.length >= 8) return setTagDraft("");
    update({ tags: [...profile.tags, t] });
    setTagDraft("");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Profile" title={<>Who&apos;s <em>behind</em> the card.</>} description="The basics people see first. Every field is optional except your name." />

      <Section title="Photo" description="PNG, JPG or WebP. We compress it for you.">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-full bg-peach font-serif text-[36px] text-sienna shadow-hairline">
              {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(profile.displayName)}
            </div>
            {uploading && (
              <div className="absolute inset-0 grid place-items-center rounded-full bg-white/70">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" className="pill-filled !h-10" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Camera className="h-4 w-4" /> Upload photo
            </button>
            {profile.avatarUrl && (
              <button type="button" className="pill-ghost !h-10" onClick={() => update({ avatarUrl: "" })}>
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            )}
          </div>
        </div>
        <div className="mt-5">
          <TextInput
            label="…or paste an image URL"
            value={profile.avatarUrl.startsWith("data:") ? "" : profile.avatarUrl}
            onChange={set("avatarUrl")}
            placeholder="https://…/me.jpg"
          />
        </div>
      </Section>

      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Display name" value={profile.displayName} onChange={set("displayName")} maxLength={50} placeholder="Ada Moreau" />
          <TextInput label="Pronouns" value={profile.pronouns} onChange={set("pronouns")} maxLength={24} placeholder="she/her" />
          <div className="sm:col-span-2">
            <TextInput label="Bio" value={profile.bio} onChange={set("bio")} multiline rows={3} maxLength={280} placeholder="A sentence or two about you." />
          </div>
        </div>
      </Section>

      <Section title="Status" description="A little “right now” line — what you're up to this week.">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_EMOJI.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => update({ status: { ...profile.status, emoji: e } })}
              className={`grid h-10 w-10 place-items-center rounded-[12px] text-lg transition ${profile.status.emoji === e ? "bg-white ring-2 ring-ink" : "bg-white/60 hover:bg-white"}`}
            >
              {e}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <TextInput label="Status text" value={profile.status.text} onChange={(text) => update({ status: { ...profile.status, text } })} maxLength={60} placeholder="Shipping a new portfolio" />
        </div>
        <div className="mt-4">
          <Row label="Available for work" hint="Shows a pulsing green badge on your card.">
            <Toggle checked={profile.available} onChange={set("available")} />
          </Row>
        </div>
      </Section>

      <Section title="Details" description="Shown as small chips on most layouts.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Location" value={profile.location} onChange={set("location")} maxLength={40} placeholder="Lisbon, Portugal" />
          <TextInput label="Work" value={profile.work} onChange={set("work")} maxLength={50} placeholder="Designer at Studio" />
          <TextInput label="Education" value={profile.education} onChange={set("education")} maxLength={50} placeholder="RISD '19" />
          <TextInput label="Website" value={profile.website} onChange={set("website")} placeholder="https://yoursite.com" type="url" />
          <TextInput label="Public email" value={profile.email} onChange={set("email")} placeholder="hello@you.com" type="email" hint="Visible to anyone viewing your card." />
        </div>
      </Section>

      <Section title="Tags" description="Up to 8 short interests or skills.">
        <div className="flex flex-wrap items-center gap-2">
          {profile.tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-white py-1 pl-3 pr-1 text-sm shadow-hairline">
              #{t}
              <button type="button" onClick={() => update({ tags: profile.tags.filter((x) => x !== t) })} className="grid h-6 w-6 place-items-center rounded-full text-slate hover:bg-mist" aria-label={`Remove ${t}`}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {profile.tags.length < 8 && (
            <input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
              placeholder="Add a tag…"
              className="h-9 w-36 rounded-full bg-white px-3 text-sm shadow-hairline outline-none placeholder:text-smoke"
            />
          )}
        </div>
      </Section>
    </div>
  );
}
