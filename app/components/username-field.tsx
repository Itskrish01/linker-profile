import { Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { SITE_URL } from "~/lib/firebase";
import { normalizeUsername, validateUsername } from "~/lib/username";
import { cn } from "~/lib/utils";

export type UsernameState = "idle" | "checking" | "available" | "taken" | "invalid";

/** Username input with a debounced live availability check against Firestore. */
export function UsernameField({
  value,
  onChange,
  onStateChange,
  current,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onStateChange?: (s: UsernameState) => void;
  /** The user's existing username — treated as available. */
  current?: string;
  autoFocus?: boolean;
}) {
  const [state, setState] = useState<UsernameState>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const name = normalizeUsername(value);
    if (!name) {
      setState("idle");
      setMessage("");
      return;
    }
    const err = validateUsername(name);
    if (err) {
      setState("invalid");
      setMessage(err);
      return;
    }
    if (current && name === current) {
      setState("available");
      setMessage("That's your current link.");
      return;
    }
    setState("checking");
    setMessage("");
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const { isUsernameAvailable } = await import("~/lib/profile-service.client");
        const ok = await isUsernameAvailable(name);
        if (!alive) return;
        setState(ok ? "available" : "taken");
        setMessage(ok ? "It's yours if you want it." : "Already claimed — try a variation.");
      } catch {
        if (alive) {
          setState("idle");
          setMessage("Couldn't check availability right now.");
        }
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [value, current]);

  useEffect(() => onStateChange?.(state), [state, onStateChange]);

  return (
    <div>
      <div
        className={cn(
          "flex h-12 items-center rounded-small border bg-white pl-4 pr-3 transition focus-within:ring-4 focus-within:ring-ink/5",
          state === "taken" || state === "invalid" ? "border-sienna/40" : "border-line focus-within:border-ink/40"
        )}
      >
        <span className="select-none truncate text-[15px] text-slate">{SITE_URL.replace(/^https?:\/\//, "")}/</span>
        <input
          aria-label="Username"
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-smoke"
          placeholder="yourname"
          value={value}
          autoFocus={autoFocus}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s/g, ""))}
        />
        <span className="grid h-6 w-6 place-items-center">
          {state === "checking" && <Loader2 className="h-4 w-4 animate-spin text-slate" />}
          {state === "available" && <Check className="h-4 w-4 text-emerald-600" />}
          {(state === "taken" || state === "invalid") && <X className="h-4 w-4 text-sienna" />}
        </span>
      </div>
      {message && <p className={cn("hint", (state === "taken" || state === "invalid") && "text-sienna")}>{message}</p>}
    </div>
  );
}
