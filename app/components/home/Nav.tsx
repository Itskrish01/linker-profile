import { Link } from "@remix-run/react";
import { useEffect, useState } from "react";
import { useAuth } from "~/lib/auth";
import { PAGE } from "./Reveal";
import { Wordmark } from "./Wordmark";

const NAV_LINKS = [
  { label: "Layouts", href: "#layouts" },
  { label: "Themes", href: "/themes" },
  { label: "Cursors", href: "#cursors" },
  { label: "Analytics", href: "#analytics" },
];

/**
 * Sticky 64px header. Transparent at the top of the page; once scrolled it
 * frosts to white/80 with a hairline bottom edge.
 */
export function Nav() {
  const { user, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled ? "border-dove bg-white/80 shadow-header backdrop-blur-[12px]" : "border-transparent bg-white/0"
      }`}
    >
      <nav aria-label="Primary" className={`${PAGE} flex h-16 items-center gap-8`}>
        <Wordmark />

        <ul className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              {l.href.startsWith("#") ? (
                <a href={l.href} className="text-body-sm font-medium text-fog transition-colors hover:text-ink">
                  {l.label}
                </a>
              ) : (
                <Link to={l.href} className="text-body-sm font-medium text-fog transition-colors hover:text-ink">
                  {l.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <div
          className={`ml-auto flex items-center gap-2 transition-opacity duration-300 ${
            loading ? "opacity-0" : "opacity-100"
          }`}
        >
          {user ? (
            <Link to="/dashboard" className="btn-primary btn-sm h-8 px-3.5 text-[13px]">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-outline btn-sm h-8 px-3.5 text-[13px]">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary btn-sm h-8 px-3.5 text-[13px]">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
