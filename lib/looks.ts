// Backgrounds people can choose in Settings. "plain" looks also swap the purple-tinted cards for neutral ones.
export const LOOKS: { name: string; bg: string; plain?: boolean }[] = [
  { name: "Cosmos", bg: "" }, { name: "Dark", bg: "#121212", plain: true }, { name: "Pitch black", bg: "#000", plain: true }, { name: "Slate", bg: "linear-gradient(160deg,#1b2028,#101318)", plain: true }, { name: "Midnight", bg: "#07070c" },
  { name: "Ocean", bg: "linear-gradient(160deg,#061a2e,#0b3440 60%,#07101c)" }, { name: "Forest", bg: "linear-gradient(160deg,#071f17,#12382a 60%,#07130e)" }, { name: "Sunset", bg: "linear-gradient(160deg,#2a0f3d,#4a1d2f 60%,#120a1a)" }, { name: "Rose", bg: "linear-gradient(160deg,#3a0d24,#571437 55%,#170812)" }, { name: "Ember", bg: "linear-gradient(160deg,#2b0d05,#4a1c0a 55%,#140805)" }, { name: "Northern lights", bg: "linear-gradient(150deg,#04211f,#143a4a 40%,#33205c 75%,#0b0911)" },
];
// Anyone who had a look that no longer exists goes back to Cosmos.
export const lookOf = (bg?: string) => LOOKS.find((l) => l.bg === (bg ?? "")) ?? LOOKS[0];
