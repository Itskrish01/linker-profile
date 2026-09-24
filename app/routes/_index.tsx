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
import { Pricing } from "~/components/home/Pricing";
import { Quote } from "~/components/home/Quote";
import { ThemeIndex } from "~/components/home/ThemeIndex";
import { LAYOUTS, THEMES } from "~/lib/design";
import { SITE_URL } from "~/lib/firebase";

const OG_IMAGE = "https://utfs.io/f/UYkMrjQluS0T2LITcvlPTmSCBnfX80wUWo1DGEc9JvdkLHs5";
const TITLE = "Linker — One link for everything you make";
const DESCRIPTION = `A link-in-bio you actually design: ${LAYOUTS.length} layouts, ${THEMES.length} themes, custom cursor trails, animated backgrounds, embeds and per-link click analytics — free, on one shareable card.`;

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
  { name: "theme-color", content: "#ffffff" },
];

export default function Index() {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-body-sm focus:text-white"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Features />
        <Marquee />
        <Quote />
        <Layouts />
        <CursorSection />
        <Analytics />
        <ThemeIndex />
        <Pricing />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
