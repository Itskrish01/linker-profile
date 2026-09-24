import { Loader2 } from "lucide-react";
import { FcGoogle } from "react-icons/fc";

export function GoogleButton({ onClick, busy, label = "Continue with Google" }: { onClick: () => void; busy?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className="pill w-full border border-line bg-white text-ink hover:bg-fog">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FcGoogle className="h-[18px] w-[18px]" />}
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ash">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-small bg-peach px-4 py-3 text-sm text-sienna">
      {message}
    </p>
  );
}
