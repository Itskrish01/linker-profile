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
        darkSecondary: "#18191A",
        darkPrimary: "#09090B",
        lightPrimary: "#FFFEFE",
        lightSecondary: "#F3F2F3",
        light: "#E7E4E5",
        background: "#09090B",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}) satisfies Config;
