import { Link } from "@remix-run/react";
import { useAuth } from "~/lib/auth";
import { Wordmark } from "./Wordmark";

const NAV_LINKS = [
  { label: "Layouts", href: "#layouts" },
  { label: "Themes", href: "/themes" },
  { label: "Cursors", href: "#cursors" },
  { label: "Analytics", href: "#analytics" },
];

/** Transparent top bar: wordmark left, anchors centre, auth CTAs right. */
export function Nav() {
  const { user, loading } = useAuth();

  return (
    <header className="relative z-30">
      <nav
        aria-label="Primary"
        className="mx-auto grid h-20 max-w-page grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-8"
      >
        <Wordmark />

        <ul className="hidden items-center justify-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="rounded-full text-[15px] font-450 text-slate transition-colors hover:text-ink"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div
          className={`col-start-3 flex items-center justify-end gap-2 transition-opacity duration-300 ${
            loading ? "opacity-0" : "opacity-100"
          }`}
        >
          {user ? (
            <Link to="/dashboard" className="pill-filled h-10 px-4">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="pill-ghost h-10 px-4">
                Log in
              </Link>
              <Link to="/signup" className="pill-filled hidden h-10 px-4 min-[400px]:inline-flex">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
