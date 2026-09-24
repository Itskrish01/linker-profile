import type { MetaFunction } from "@remix-run/node";
import { Link, useNavigate, useSearchParams } from "@remix-run/react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FormError, GoogleButton, OrDivider } from "~/components/auth-bits";
import { AuthLayout } from "~/components/layout";
import { useAuth } from "~/lib/auth";

export const meta: MetaFunction = () => [
  { title: "Log in · Linker" },
  { name: "description", content: "Log in to edit your Linker profile card." },
];

export default function Login() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTo = params.get("redirectTo") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"" | "email" | "google" | "reset">("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) navigate(redirectTo, { replace: true });
  }, [user, loading, navigate, redirectTo]);

  const run = async (kind: "email" | "google", fn: () => Promise<unknown>) => {
    setError("");
    setBusy(kind);
    try {
      await fn();
      // AuthProvider picks up the session and the effect above redirects.
    } catch (e) {
      const { friendlyError } = await import("~/lib/auth-actions.client");
      setError(friendlyError(e));
      setBusy("");
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    run("email", async () => {
      const { signInWithEmail } = await import("~/lib/auth-actions.client");
      await signInWithEmail(email, password);
    });
  };

  const onReset = async () => {
    if (!email) {
      setError("Enter your email above first, then hit “Forgot password”.");
      return;
    }
    setBusy("reset");
    const { resetPassword, friendlyError } = await import("~/lib/auth-actions.client");
    try {
      await resetPassword(email);
      toast.success("Reset link sent — check your inbox.");
    } catch (e) {
      setError(friendlyError(e));
    }
    setBusy("");
  };

  return (
    <AuthLayout>
      <p className="tag">Welcome back</p>
      <h1 className="font-display mt-2 text-[52px] leading-[1.02] tracking-[-0.015em]">
        Log <em>in</em>.
      </h1>
      <p className="mt-3 text-slate">Pick up right where you left your card.</p>

      <div className="mt-8">
        <GoogleButton
          busy={busy === "google"}
          onClick={() =>
            run("google", async () => {
              const { signInWithGoogle } = await import("~/lib/auth-actions.client");
              await signInWithGoogle();
            })
          }
        />
      </div>
      <OrDivider />

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input id="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">
              Password
            </label>
            <button type="button" onClick={onReset} className="mb-1.5 text-[13px] text-slate hover:text-ink" disabled={busy === "reset"}>
              {busy === "reset" ? "Sending…" : "Forgot password?"}
            </button>
          </div>
          <div className="relative">
            <input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="field pr-12"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate hover:bg-mist" aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <FormError message={error} />
        <button type="submit" className="pill-filled mt-2 w-full" disabled={!!busy || !email || !password}>
          {busy === "email" && <Loader2 className="h-4 w-4 animate-spin" />}
          Log in
        </button>
      </form>

      <p className="mt-8 text-sm text-slate">
        New here?{" "}
        <Link to="/signup" className="text-ink underline-offset-4 hover:underline">
          Claim your link →
        </Link>
      </p>
    </AuthLayout>
  );
}
