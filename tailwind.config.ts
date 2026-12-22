import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: "#07091a",
          surface: "#0e1229",
          card: "#141836",
          border: "#252b54",
          accent: "#7c3aed",
          pink: "#ec4899",
          cyan: "#06b6d4",
          amber: "#f59e0b",
        },
      },
    },
  },
  plugins: [],
};
export default config;
