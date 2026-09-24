import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import containerQueries from "@tailwindcss/container-queries";

/**
 * "Warm cream laboratory" — a near-monochrome editorial system. White page,
 * cream surfaces, near-black ink, one black pill CTA, hairline rings instead
 * of shadows, and Geist Mono for anything technical.
 */
export default {
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0a",
        charcoal: "#151515",
        steel: "#545454",
        slate: "#3b3b3b",
        fog: "#858585",
        pewter: "#9d9d9d",
        dove: "#d5d9e2",
        cream: "#f9f8f6",
        sand: "#f2ede5",
        paper: "#ffffff",
        ember: "#ff5f57",
        sunbeam: "#ffbd2e",
        sprout: "#28c840",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'Geist Mono'", "'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        micro: ["11px", { lineHeight: "16px" }],
        caption: ["12px", { lineHeight: "20px", letterSpacing: "-0.01em" }],
        "body-sm": ["14px", { lineHeight: "20px" }],
        body: ["16px", { lineHeight: "24px" }],
        "body-lg": ["18px", { lineHeight: "28px" }],
        "heading-sm": ["24px", { lineHeight: "32px", letterSpacing: "-0.025em" }],
        subheading: ["30px", { lineHeight: "36px", letterSpacing: "-0.025em" }],
        heading: ["48px", { lineHeight: "48px", letterSpacing: "-0.025em" }],
        "heading-lg": ["60px", { lineHeight: "60px", letterSpacing: "-0.025em" }],
        display: ["72px", { lineHeight: "72px", letterSpacing: "-0.025em" }],
      },
      borderRadius: {
        card: "16px",
        mock: "12px",
        small: "8px",
        input: "6px",
      },
      boxShadow: {
        ring: "0 0 0 1px rgba(10,10,10,0.15)",
        hair: "0 0 0 1px #d5d9e2",
        lift: "0 0 0 1px rgba(0,0,0,0.06), 0 18px 40px -24px rgba(15,23,42,0.18)",
        header: "0 20px 25px -5px rgba(0,0,0,0.06), 0 8px 10px -6px rgba(0,0,0,0.06)",
      },
      maxWidth: { page: "1200px" },
      keyframes: {
        "float-y": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        blink: { "50%": { opacity: "0" } },
      },
      animation: {
        "float-y": "float-y 7s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
        blink: "blink 1s steps(1) infinite",
      },
    },
  },
  plugins: [animate, containerQueries],
} satisfies Config;
