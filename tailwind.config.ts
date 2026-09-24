import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import containerQueries from "@tailwindcss/container-queries";

/**
 * "Warm paper" design system — an editorial, near-monochrome palette with a
 * single blush-peach accent. Serif display type stays at weight 400.
 */
export default {
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#17191c", soft: "#2a2c31" },
        paper: "#fdfcfa",
        mist: "#f3f1ee",
        fog: "#f9f8f6",
        line: "#ebe7e1",
        slate: "#777b86",
        ash: "#979799",
        smoke: "#a3a6af",
        peach: { DEFAULT: "#fbe1d1", deep: "#f6cdb4" },
        sienna: "#5d2a1a",
      },
      fontFamily: {
        serif: ["'Instrument Serif'", "ui-serif", "Georgia", "serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      fontSize: {
        caption: ["15px", { lineHeight: "1.5" }],
        body: ["17px", { lineHeight: "1.4" }],
        "body-lg": ["20px", { lineHeight: "1.4" }],
        subheading: ["22px", { lineHeight: "1.45" }],
        "heading-sm": ["26px", { lineHeight: "1.18", letterSpacing: "-0.009em" }],
        heading: ["44px", { lineHeight: "1.08", letterSpacing: "-0.015em" }],
        "heading-lg": ["64px", { lineHeight: "1.02", letterSpacing: "-0.015em" }],
        display: ["92px", { lineHeight: "0.98", letterSpacing: "-0.025em" }],
      },
      fontWeight: {
        430: "430",
        450: "450",
        480: "480",
      },
      borderRadius: {
        card: "24px",
        elevated: "20px",
        small: "16px",
        image: "12px",
      },
      boxShadow: {
        hairline: "0 0 0 1px rgba(23,25,28,0.06)",
        popover: "0 0 0 1px rgba(0,0,0,0.05), 0 4px 24px 0 rgba(0,0,0,0.08)",
        modal: "0 0 0 1px rgba(0,0,0,0.05), 0 8px 40px 0 rgba(0,0,0,0.10)",
        float:
          "0 0 0 1px rgba(4,23,43,0.05), 0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.10)",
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
      },
      animation: {
        "float-y": "float-y 7s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
      },
    },
  },
  plugins: [animate, containerQueries],
} satisfies Config;
