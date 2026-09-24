import type { MetaFunction } from "@remix-run/node";
import { useNavigate } from "@remix-run/react";
import { Download, Loader2, LogOut } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { PageHeader, Section, TextInput } from "~/components/dashboard/controls";
import { UsernameField, type UsernameState } from "~/components/username-field";
import { useEditor } from "~/lib/editor";
import { SITE_URL } from "~/lib/firebase";
import { normalizeUsername } from "~/lib/username";

export const meta: MetaFunction = () => [{ title: "Settings · Linker Profile" }];

export default function SettingsPage() {
  const { profile, update, user, replace, flush } = useEditor();
  const navigate = useNavigate();
  const [username, setUsername] = useState(profile.username);
  const [nameState, setNameState] = useState<UsernameState>("idle");
  const [savingName, setSavingName] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const changed = normalizeUsername(username) !== profile.username;

  const saveUsername = async () => {
    setSavingName(true);
    try {
      await flush();
      const { changeUsername } = await import("~/lib/profile-service.client");
      const next = await changeUsername(user.uid, profile.username, username);
      replace({ ...profile, username: next });
      toast.success(`Your card now lives at /${next}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't change username");
    } finally {
      setSavingName(false);
    }
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `linker-profile-${profile.username}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const deleteAll = async () => {
    setDeleting(true);
    try {
      const { deleteAccount } = await import("~/lib/profile-service.client");
      await deleteAccount(user, profile.username);
      toast.success("Account deleted. Take care!");
      navigate("/", { replace: true });
    } catch (e) {
      const { friendlyError } = await import("~/lib/auth-actions.client");
      toast.error(friendlyError(e));
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader eyebrow="Settings" title={<>The fine print.</>} description="Your link, search appearance and account." />

      <Section title="Your link" description="Changing it frees up the old one for anybody to claim.">
        <UsernameField value={username} onChange={setUsername} onStateChange={setNameState} current={profile.username} />
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="truncate text-sm text-fog">
            {SITE_URL.replace(/^https?:\/\//, "")}/{normalizeUsername(username) || "…"}
          </p>
          <button type="button" className="btn-primary !h-10" disabled={!changed || nameState !== "available" || savingName} onClick={saveUsername}>
            {savingName && <Loader2 className="h-4 w-4 animate-spin" />} Save link
          </button>
        </div>
      </Section>

      <Section title="Search & sharing" description="How your card appears in Google results and link previews.">
        <div className="flex flex-col gap-4">
          <TextInput label="Page title" value={profile.seo.title} onChange={(title) => update({ seo: { ...profile.seo, title } })} maxLength={70} placeholder={`${profile.displayName} (@${profile.username}) · Linker Profile`} />
          <TextInput label="Description" value={profile.seo.description} onChange={(description) => update({ seo: { ...profile.seo, description } })} maxLength={160} multiline rows={2} placeholder={profile.bio || "A short summary for search engines."} />
          <div className="surface-lift p-4">
            <p className="truncate text-xs text-fog">{SITE_URL.replace(/^https?:\/\//, "")} › {profile.username}</p>
            <p className="mt-1 truncate text-[17px] text-[#1a0dab]">{profile.seo.title || `${profile.displayName} (@${profile.username}) · Linker Profile`}</p>
            <p className="line-clamp-2 text-sm text-fog">{profile.seo.description || profile.bio || `All of ${profile.displayName}'s links, in one place.`}</p>
          </div>
        </div>
      </Section>

      <Section title="Account">
        <div className="flex flex-col gap-3 text-sm">
          <p>
            Signed in as <span className="font-medium">{user.email}</span>
            {user.providerData[0]?.providerId === "google.com" && <span className="text-fog"> via Google</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportData} className="btn-ghost !h-10">
              <Download className="h-4 w-4" /> Export my data
            </button>
            <a href="/logout" className="btn-outline !h-10 !bg-white shadow-hair">
              <LogOut className="h-4 w-4" /> Log out
            </a>
          </div>
        </div>
      </Section>

      <section className="rounded-card border border-dove p-5 sm:p-6">
        <h2 className="text-[17px] font-medium text-ink">Delete account</h2>
        <p className="mt-1 text-sm text-fog">
          Permanently removes your card, stats and username. Type <span className="font-mono text-ink">{profile.username}</span> to confirm.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="field sm:max-w-xs" placeholder={profile.username} aria-label="Confirm username" />
          <button type="button" onClick={deleteAll} disabled={confirm !== profile.username || deleting} className="btn !h-12 bg-ink text-white hover:opacity-90">
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />} Delete forever
          </button>
        </div>
      </section>
    </div>
  );
}
