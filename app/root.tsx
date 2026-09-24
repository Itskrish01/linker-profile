import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteError,
} from "@remix-run/react";
import type { LinksFunction, MetaFunction } from "@remix-run/node";
import { Toaster } from "react-hot-toast";

import "./tailwind.css";
import ProgressBar from "./components/Progressbar";
import { AuthProvider } from "./lib/auth";
import { LogoMark } from "./components/logo";

export const links: LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300..700;1,14..32,300..700&family=Geist+Mono:wght@400;500;700&display=swap",
  },
];

/**
 * Site-wide defaults, baked into the static index.html. On Netlify the
 * edge function (netlify/edge-functions/meta.ts) replaces these per page with
 * absolute URLs and per-profile share images.
 */
export const meta: MetaFunction = () => [
  { title: "Linker Profile — One link for everything you make." },
  {
    name: "description",
    content:
      "A link-in-bio you can actually design — 8 layouts, 17 themes, custom cursors and live click analytics.",
  },
  { property: "og:type", content: "website" },
  { property: "og:site_name", content: "Linker Profile" },
  { property: "og:title", content: "Linker Profile — One link for everything you make." },
  { property: "og:image", content: "/og.png" },
  { name: "twitter:card", content: "summary_large_image" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ProgressBar />
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: "#0a0a0a",
            color: "#fff",
            borderRadius: "9999px",
            fontSize: "14px",
            padding: "10px 18px",
          },
        }}
      />
      <Outlet />
    </AuthProvider>
  );
}

/** Rendered into the static index.html while the app boots in the browser. */
export function HydrateFallback() {
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-paper">
      <LogoMark className="h-8 w-8 animate-pulse" />
    </main>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-paper px-6">
      <div className="max-w-md text-center">
        <LogoMark className="mx-auto h-8 w-8" />
        <p className="eyebrow mt-8">{notFound ? "404" : "error"}</p>
        <h1 className="display mt-3 text-[40px] leading-[1.05] sm:text-heading">
          {notFound ? "Nothing lives here." : "That was unexpected."}
        </h1>
        <p className="mt-4 text-body text-fog">
          {notFound
            ? "The page you're after doesn't exist, or it moved."
            : "An error stopped this page from loading. Try again in a moment."}
        </p>
        <div className="mt-8 flex justify-center gap-2">
          <Link to="/" className="btn-primary">
            Go home
          </Link>
          <Link to="/signup" className="btn-ghost">
            Claim a link
          </Link>
        </div>
      </div>
    </main>
  );
}
