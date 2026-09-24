import type { MetaFunction } from "@remix-run/node";
import { Link, useNavigate, useSearchParams } from "@remix-run/react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FormError, GoogleButton, OrDivider } from "~/components/auth-bits";
import { AuthLayout } from "~/components/layout";
import { UsernameField, type UsernameState } from "~/components/username-field";
import { useAuth } from "~/lib/auth";
import { normalizeUsername } from "~/lib/username";

export const meta: MetaFunction = () => [
  { title: "Claim your link · Linker" },
  { name: "description", content: "Create a Linker profile card in under a minute." },
];

export default function Signup() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState(normalizeUsername(params.get("username") ?? ""));
  const [nameState, setNameState] = useState<UsernameState>("idle");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"" | "email" | "google">("");
  const [error, setError] = useState("");
  // Set while we're creating the account so the "already signed in" redirect
  // doesn't race the username claim.
  const creating = useRef(false);

  useEffect(() => {
    if (!loading && user && !creating.current) navigate("/dashboard", { replace: true });
  }, [user, loading, navigate]);

  const finish = async (create: () => Promise<import("firebase/auth").User>) => {
    setError("");
    creating.current = true;
    try {
      const u = await create();
      const svc = await import("~/lib/profile-service.client");
      const existing = await svc.getOwnProfile(u.uid);
      if (!existing) await svc.claimUsername(u, username, displayName || u.displayName || username, params.get("theme") ?? undefined);
      navigate("/dashboard?welcome=1", { replace: true });
    } catch (e) {
      creating.current = false;
      const { friendlyError } = await import("~/lib/auth-actions.client");
      setError(friendlyError(e));
      setBusy("");
    }
  };

  const onEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("email");
    finish(async () => {
      const { signUpWithEmail } = await import("~/lib/auth-actions.client");
      return signUpWithEmail(email, password, displayName);
    });
  };

  const onGoogle = () => {
    setBusy("google");
    finish(async () => {
      const { signInWithGoogle } = await import("~/lib/auth-actions.client");
      return signInWithGoogle();
    });
  };

  return (
    <AuthLayout>
      <AnimatePresence mode="wait" initial={false}>
        {step === 1 ? (
          <motion.div key="s1" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
            <p className="tag">Step 1 of 2</p>
            <h1 className="font-display mt-2 text-[52px] leading-[1.02] tracking-[-0.015em]">
              Claim <em>your</em> link.
            </h1>
            <p className="mt-3 text-slate">This is the address you&apos;ll share everywhere. You can change it later.</p>
            <form
              className="mt-8 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (nameState === "available") setStep(2);
              }}
            >
              <UsernameField value={username} onChange={setUsername} onStateChange={setNameState} autoFocus />
              <button type="submit" className="pill-filled w-full" disabled={nameState !== "available"}>
                Continue
              </button>
            </form>
            <p className="mt-8 text-sm text-slate">
              Already have a card?{" "}
              <Link to="/login" className="text-ink underline-offset-4 hover:underline">
                Log in →
              </Link>
            </p>
          </motion.div>
        ) : (
          <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
            <button type="button" onClick={() => setStep(1)} className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink">
              <ArrowLeft className="h-4 w-4" /> {username}
            </button>
            <p className="tag">Step 2 of 2</p>
            <h1 className="font-display mt-2 text-[52px] leading-[1.02] tracking-[-0.015em]">
              Almost <em>there</em>.
            </h1>
            <p className="mt-3 text-slate">
              Create an account to lock in <span className="text-ink">/{username}</span>.
            </p>

            <div className="mt-8">
              <GoogleButton busy={busy === "google"} onClick={onGoogle} label="Sign up with Google" />
            </div>
            <OrDivider />

            <form onSubmit={onEmail} className="flex flex-col gap-4">
              <div>
                <label htmlFor="displayName" className="label">
                  Display name
                </label>
                <input id="displayName" className="field" placeholder="Ada Moreau" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input id="email" type="email" className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </div>
              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <input id="password" type="password" className="field" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={6} />
              </div>
              <FormError message={error} />
              <button type="submit" className="pill-filled mt-2 w-full" disabled={!!busy || !email || password.length < 6}>
                {busy === "email" && <Loader2 className="h-4 w-4 animate-spin" />}
                Create my card
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
