import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        kumkum: { DEFAULT: "#A3161A", dark: "#7A0F12", light: "#FBE9E7" },
        turmeric: { DEFAULT: "#F2B705", dark: "#B98800", light: "#FFF6D6" },
        ink: "#2A1A14",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Noto Sans Telugu", "sans-serif"],
        telugu: ["Noto Sans Telugu", "system-ui", "sans-serif"],
      },
      minHeight: { touch: "44px" },
      minWidth: { touch: "44px" },
    },
  },
  plugins: [],
};
export default config;
