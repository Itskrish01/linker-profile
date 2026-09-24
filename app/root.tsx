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
import type { LinksFunction } from "@remix-run/node";
import { Toaster } from "react-hot-toast";

import "./tailwind.css";
import ProgressBar from "./components/Progressbar";
import { AuthProvider } from "./lib/auth";

export const links: LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:ital,opsz,wght@0,14..32,300..700;1,14..32,300..700&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#fdfcfa" />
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
            background: "#17191c",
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

export function ErrorBoundary() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6">
      <div className="max-w-md text-center">
        <p className="tag">{notFound ? "404" : "Something broke"}</p>
        <h1 className="font-display mt-3 text-heading">
          {notFound ? (
            <>
              Nothing <em>lives</em> here.
            </>
          ) : (
            <>
              That was <em>unexpected</em>.
            </>
          )}
        </h1>
        <p className="mt-4 text-slate">
          {notFound
            ? "The page you're after doesn't exist — or it moved to a new link."
            : "An error stopped this page from loading. Try again in a moment."}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="pill-filled">
            Go home
          </Link>
          <Link to="/signup" className="pill-ghost">
            Claim a link
          </Link>
        </div>
      </div>
    </main>
  );
}
