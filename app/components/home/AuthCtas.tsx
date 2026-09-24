import { Link } from "@remix-run/react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "~/lib/auth";

interface AuthCtasProps {
  /** The ghost pill beside the primary. Defaults to the theme gallery. */
  secondary?: { label: string; href: string };
  className?: string;
  signupLabel?: string;
}

/**
 * The one black primary + ghost pair used by the hero and closing CTA.
 * Signed out: "Get started" → /signup. Signed in: "Open dashboard" → /dashboard.
 * Faded out until Firebase restores the session so the label never flips.
 */
export function AuthCtas({
  secondary = { label: "Browse themes", href: "/themes" },
  className = "",
  signupLabel = "Get started — it’s free",
}: AuthCtasProps) {
  const { user, loading } = useAuth();

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-2 transition-opacity duration-300 ${
        loading ? "opacity-0" : "opacity-100"
      } ${className}`}
      aria-busy={loading || undefined}
    >
      <Link to={user ? "/dashboard" : "/signup"} className="btn-primary group">
        {user ? "Open dashboard" : signupLabel}
        <ArrowRight
          aria-hidden="true"
          strokeWidth={1.5}
          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </Link>
      {secondary.href.startsWith("#") ? (
        <a href={secondary.href} className="btn-ghost">
          {secondary.label}
        </a>
      ) : (
        <Link to={secondary.href} className="btn-ghost">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}
