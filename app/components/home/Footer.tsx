import { Link } from "@remix-run/react";
import { Wordmark } from "./Wordmark";

type FooterLink = { label: string; href: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Layouts", href: "/#layouts" },
      { label: "Themes", href: "/themes" },
      { label: "Cursors", href: "/#cursors" },
      { label: "Analytics", href: "/#analytics" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Sign up", href: "/signup" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "More",
    links: [
      { label: "GitHub", href: "https://github.com/Itskrish01/linker-profile", external: true },
      { label: "Buy me a coffee", href: "https://buymeacoffee.com/itskrish01", external: true },
    ],
  },
];

const linkClass = "rounded-full text-[15px] text-slate transition-colors hover:text-ink";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-page px-5 pb-10 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_2fr]">
          <div>
            <Wordmark size="sm" />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-slate">
              A link-in-bio you can actually design. Your corner of the internet, on one card.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="tag">{col.title}</p>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.external ? (
                        <a href={l.href} target="_blank" rel="noreferrer" className={linkClass}>
                          {l.label}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : l.href.startsWith("/#") ? (
                        <a href={l.href} className={linkClass}>
                          {l.label}
                        </a>
                      ) : (
                        <Link to={l.href} className={linkClass}>
                          {l.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-2 border-t border-line pt-6 text-[13.5px] text-ash sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Linker. All rights reserved.</p>
          <p>Built with Remix &amp; Firebase.</p>
        </div>
      </div>
    </footer>
  );
}
