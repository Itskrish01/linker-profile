import { Link } from "@remix-run/react";
import { PAGE } from "./Reveal";
import { Wordmark } from "./Wordmark";

type FooterLink = { label: string; href: string; external?: boolean };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Layouts", href: "#layouts" },
      { label: "Themes", href: "/themes" },
      { label: "Cursors", href: "#cursors" },
      { label: "Analytics", href: "#analytics" },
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

const linkCls = "text-body-sm text-fog transition-colors hover:text-ink";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-dove">
      <div className={`${PAGE} grid gap-12 py-16 sm:grid-cols-[1.4fr_repeat(3,1fr)] sm:py-20`}>
        <div>
          <Wordmark />
          <p className="mt-4 max-w-[16rem] text-body-sm text-fog">
            A link-in-bio you actually design. Free, and built in the open.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6 sm:contents">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="eyebrow">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className={linkCls}>
                        {l.label}
                      </a>
                    ) : l.href.startsWith("#") ? (
                      <a href={l.href} className={linkCls}>
                        {l.label}
                      </a>
                    ) : (
                      <Link to={l.href} className={linkCls}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className={`${PAGE} flex flex-col gap-2 border-t border-dove py-6 font-mono text-[12px] text-pewter sm:flex-row sm:justify-between`}>
        <p>© {year} Linker Profile</p>
        <p>Made with care — and a very particular cursor.</p>
      </div>
    </footer>
  );
}
