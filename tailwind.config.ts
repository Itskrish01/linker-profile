import type { Config } from "tailwindcss";
import { withUt } from "uploadthing/tw";

export default withUt({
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
}) satisfies Config;
