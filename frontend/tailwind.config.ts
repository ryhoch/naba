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
        background:        "#0a0a0a",
        "bg-deep":         "#111318",
        "bg-card":         "#16191f",
        "bg-hover":        "#1c2029",
        primary:           "#1B4FA8",
        "primary-dark":    "#163D85",
        secondary:         "#C8102E",
        "secondary-dark":  "#A00D25",
        cream:             "#F0F0F0",
        gold:              "#C9A84C",
        silver:            "#9DA8B7",
        bronze:            "#CD7F32",
        text:              "#F0F0F0",
        muted:             "#7a8599",
        border:            "#22263000",
        success:           "#22C55E",
        error:             "#EF4444",
        "naba-blue":       "#1B4FA8",
        "naba-red":        "#C8102E",
        card:              "#16191f",
        "card-hover":      "#1c2029",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "sans-serif"],
        body:    ["var(--font-body)", "sans-serif"],
        stat:    ["var(--font-heading)", "sans-serif"],
      },
      animation: {
        "glow-pulse":  "glowPulse 2s ease-in-out infinite",
        "odds-fill":   "oddsFill 0.8s ease-out forwards",
        "count-down":  "countDown 1s linear infinite",
      },
      keyframes: {
        glowPulse: {
          "0%, 100%": { boxShadow: "0 0 8px rgba(27,79,168,0.3)" },
          "50%":      { boxShadow: "0 0 20px rgba(27,79,168,0.6)" },
        },
        oddsFill: {
          "0%":   { width: "0%" },
          "100%": { width: "var(--odds-width)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
