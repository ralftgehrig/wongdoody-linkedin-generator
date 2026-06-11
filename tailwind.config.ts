import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        barlow: ["var(--font-barlow)", "sans-serif"],
      },
      colors: {
        navy: "#060d24",
        teal: "#4FC3E8",
        green: "#7EFFD4",
        surface: "#111111",
        border: "#1f1f1f",
      },
    },
  },
  plugins: [],
};
export default config;
