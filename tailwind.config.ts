import type { Config } from "tailwindcss";
export default { content: ["./app/**/*.tsx", "./components/**/*.tsx"], theme: { extend: { borderRadius: { lg: "12px", xl: "14px", "2xl": "18px", "3xl": "24px" }, colors: {
  bg: "#07050c", panel: "#130c20", line: "#2a1d45", slate: { 100: "#f7f4ff", 200: "#ebe5f8", 300: "#cdc3e3", 400: "#a99cc7", 500: "#9285b3", 600: "#64558a", 700: "#3a2a5c", 800: "#22163a", 900: "#130c20" }, purple: "rgb(var(--accent) / <alpha-value>)", teal: "#cdc3e3" } } } } satisfies Config;
