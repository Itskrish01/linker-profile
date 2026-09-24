import type { MetaFunction } from "@remix-run/react";
import { Analytics } from "~/components/home/Analytics";
import { CursorSection } from "~/components/home/CursorSection";
import { Cta } from "~/components/home/Cta";
import { Features } from "~/components/home/Features";
import { Footer } from "~/components/home/Footer";
import { Hero } from "~/components/home/Hero";
import { Layouts } from "~/components/home/Layouts";
import { Marquee } from "~/components/home/Marquee";
import { Nav } from "~/components/home/Nav";
import { Quote } from "~/components/home/Quote";

const SITE_URL = "https://linker-profile.vercel.app";
const OG_IMAGE = "https://utfs.io/f/UYkMrjQluS0T2LITcvlPTmSCBnfX80wUWo1DGEc9JvdkLHs5";
const TITLE = "Linker — Your corner of the internet";
const DESCRIPTION =
  "A link-in-bio you can actually design: 8 layouts, 16 themes, custom cursors, animated backgrounds, embeds and per-link analytics — all on one shareable card.";

export const meta: MetaFunction = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { tagName: "link", rel: "canonical", href: `${SITE_URL}/` },
  { property: "og:type", content: "website" },
  { property: "og:site_name", content: "Linker" },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  { property: "og:url", content: `${SITE_URL}/` },
  { property: "og:image", content: OG_IMAGE },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:title", content: TITLE },
  { name: "twitter:description", content: DESCRIPTION },
  { name: "twitter:url", content: `${SITE_URL}/` },
  { name: "twitter:image", content: OG_IMAGE },
  { name: "theme-color", content: "#fdfcfa" },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Marquee />
        <Layouts />
        <Features />
        <CursorSection />
        <Analytics />
        <Quote />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
