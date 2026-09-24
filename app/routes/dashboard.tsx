import type { MetaFunction } from "@remix-run/node";
import { Outlet, useLocation, useNavigate } from "@remix-run/react";
import type { User } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { FormError } from "~/components/auth-bits";
import { DashboardLayout } from "~/components/dashboard-layout";
import { Logo } from "~/components/logo";
import { UsernameField, type UsernameState } from "~/components/username-field";
import { useAuth } from "~/lib/auth";
import { EditorProvider } from "~/lib/editor";
import { normalizeStats } from "~/lib/profile";
import type { ProfileDoc, StatsDoc } from "~/lib/types";

export const meta: MetaFunction = () => [{ title: "Dashboard · Linker" }, { name: "robots", content: "noindex" }];

export default function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // undefined = loading, null = signed in but no profile yet
  const [profile, setProfile] = useState<ProfileDoc | null | undefined>(undefined);
  const [stats, setStats] = useState<StatsDoc>(normalizeStats(null));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      navigate(`/login?redirectTo=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
    }
  }, [loading, user, navigate, location.pathname, location.search]);

  useEffect(() => {
    if (!user) return;
    let unsubs: (() => void)[] = [];
    let alive = true;
    import("~/lib/profile-service.client").then((svc) => {
      if (!alive) return;
      unsubs = [
        svc.watchProfile(
          user.uid,
          (p) => {
            setProfile(p);
            if (p) svc.ensureStats(user.uid).catch(() => {});
          },
          (e) => setError(e.message)
        ),
        svc.watchStats(user.uid, setStats),
      ];
    });
    return () => {
      alive = false;
      unsubs.forEach((u) => u());
    };
  }, [user]);

  if (error) return <FullScreenMessage title="Couldn't reach Firestore" body={error} />;
  if (loading || !user || profile === undefined) return <DashboardSkeleton />;
  if (profile === null) return <Onboarding user={user} />;

  return (
    <EditorProvider key={user.uid} user={user} initial={profile} stats={stats}>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </EditorProvider>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <Loader2 className="h-5 w-5 animate-spin text-slate" />
      </div>
    </div>
  );
}

function FullScreenMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-paper px-6">
      <div className="max-w-md text-center">
        <h1 className="font-display text-heading-sm">{title}</h1>
        <p className="mt-3 text-sm text-slate">{body}</p>
        <p className="mt-2 text-sm text-slate">Make sure Firestore is enabled and the security rules in this repo are deployed.</p>
      </div>
    </div>
  );
}

/** Shown to signed-in users that haven't claimed a username yet (e.g. first Google login). */
function Onboarding({ user }: { user: User }) {
  const [username, setUsername] = useState(
    (user.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9._-]/g, "")
  );
  const [state, setState] = useState<UsernameState>("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const claim = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const svc = await import("~/lib/profile-service.client");
      await svc.claimUsername(user, username, user.displayName ?? username);
      // watchProfile picks up the new document and swaps in the editor.
    } catch (err) {
      const { friendlyError } = await import("~/lib/auth-actions.client");
      setError(friendlyError(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-paper px-6">
      <form onSubmit={claim} className="w-full max-w-[420px]">
        <Logo />
        <p className="tag mt-12">One last thing</p>
        <h1 className="font-display mt-2 text-[52px] leading-[1.02]">
          Pick <em>your</em> link.
        </h1>
        <p className="mt-3 text-slate">Signed in as {user.email}. Choose the username for your public card.</p>
        <div className="mt-8 flex flex-col gap-4">
          <UsernameField value={username} onChange={setUsername} onStateChange={setState} autoFocus />
          <FormError message={error} />
          <button type="submit" className="pill-filled w-full" disabled={busy || state !== "available"}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Create my card
          </button>
          <a href="/logout" className="text-center text-sm text-slate hover:text-ink">
            Use a different account
          </a>
        </div>
      </form>
    </div>
  );
}
