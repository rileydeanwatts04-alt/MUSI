import type { Config } from "tailwindcss";
export default { content: ["./app/**/*.tsx", "./components/**/*.tsx"], theme: { extend: { colors: {
  bg: "#0b0911", panel: "#16121f", line: "#2a2438", purple: "rgb(var(--accent) / <alpha-value>)", teal: "#2DD4BF" } } } } satisfies Config;
