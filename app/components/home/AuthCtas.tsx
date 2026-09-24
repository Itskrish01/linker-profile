import { Link } from "@remix-run/react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "~/lib/auth";

interface AuthCtasProps {
  /** Label + href for the ghost pill shown next to "Open dashboard" when signed in. */
  secondary?: { label: string; href: string };
  size?: "md" | "lg";
  className?: string;
  signupLabel?: string;
}

/**
 * The filled/ghost pill pair used by the hero and closing CTA.
 * Signed out: "Get started" + "Log in". Signed in: "Open dashboard" + a secondary link.
 */
export function AuthCtas({
  secondary = { label: "Explore layouts", href: "#layouts" },
  size = "lg",
  className = "",
  signupLabel = "Get started — it’s free",
}: AuthCtasProps) {
  const { user, loading } = useAuth();
  const sizing = size === "lg" ? "h-12 px-6 text-[16px]" : "";

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-3 transition-opacity duration-300 ${
        loading ? "opacity-0" : "opacity-100"
      } ${className}`}
      aria-busy={loading || undefined}
    >
      {user ? (
        <>
          <Link to="/dashboard" className={`pill-filled ${sizing}`}>
            Open dashboard
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          {secondary.href.startsWith("#") ? (
            <a href={secondary.href} className={`pill-ghost ${sizing}`}>
              {secondary.label}
            </a>
          ) : (
            <Link to={secondary.href} className={`pill-ghost ${sizing}`}>
              {secondary.label}
            </Link>
          )}
        </>
      ) : (
        <>
          <Link to="/signup" className={`pill-filled ${sizing}`}>
            {signupLabel}
          </Link>
          <Link to="/login" className={`pill-ghost ${sizing}`}>
            Log in
          </Link>
        </>
      )}
    </div>
  );
}
