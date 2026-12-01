import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f4f3f9",
          100: "#e7e4f2",
          200: "#cfc9e4",
          300: "#a9a0cc",
          400: "#7f72ae",
          500: "#5f5193",
          600: "#4a3d78",
          700: "#3a305f",
          800: "#272143",
          900: "#1a162f",
          950: "#100d1f",
        },
        saffron: {
          50: "#fdf8ec",
          100: "#faecc9",
          200: "#f4d68e",
          300: "#eebd55",
          400: "#e6a531",
          500: "#d38a1c",
          600: "#b06a15",
          700: "#8d4f16",
          800: "#743f18",
          900: "#613518",
        },
        ivory: "#fbf8f3",
        coral: { 500: "#e0654f", 600: "#c94f3a" },
        mint: { 500: "#2f9e7a", 600: "#24805f" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-bangla)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(26,22,47,.04), 0 4px 16px -6px rgba(26,22,47,.08)",
        lift: "0 24px 60px -20px rgba(26,22,47,.35)",
      },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
      },
      animation: {
        marquee: "marquee 40s linear infinite",
        floaty: "floaty 6s ease-in-out infinite",
        shimmer: "shimmer 6s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
