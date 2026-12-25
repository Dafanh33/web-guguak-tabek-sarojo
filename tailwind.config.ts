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
        emeraldNagari: {
          DEFAULT: "#064E3B",
          light: "#065F46",
          dark: "#04382A",
          soft: "#ECFDF5",
        },
        songket: {
          DEFAULT: "#B45309",
          gold: "#D97706",
          light: "#FEF3C7",
        },
        marawa: {
          DEFAULT: "#7F1D1D",
          light: "#FEF2F2",
        },
        tanahLiek: {
          DEFAULT: "#78350F",
          light: "#92400E",
          soft: "#FEF3E2",
          dark: "#451A03",
        },
        paper: {
          DEFAULT: "#FAF9F6",
          warm: "#F4F1EA",
          ink: "#1C1917",
          muted: "#57534E",
        },
      },
      fontFamily: {
        serif: ["'Playfair Display'", "serif"],
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
      },
      backgroundImage: {
        "songket-border":
          "repeating-linear-gradient(90deg, #064E3B 0px, #064E3B 24px, #D97706 24px, #D97706 36px, #7F1D1D 36px, #7F1D1D 48px, #1C1917 48px, #1C1917 60px)",
      },
    },
  },
  plugins: [],
};

export default config;
