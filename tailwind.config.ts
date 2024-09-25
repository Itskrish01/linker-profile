import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        dark: "#333333",
        grey: "#737373",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
