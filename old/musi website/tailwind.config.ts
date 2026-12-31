import type { Config } from "tailwindcss";
export default { content: ["./app/**/*.tsx", "./components/**/*.tsx"], theme: { extend: { colors: {
  bg: "#0b0c12", panel: "#13141d", line: "#242636", purple: "rgb(var(--accent) / <alpha-value>)", teal: "#2DD4BF" } } } } satisfies Config;
