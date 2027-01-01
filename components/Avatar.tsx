import { haloStyle } from "@/lib/premium";
// People without a photo get a plain colour of their own, always the same one.
const INK = ["#7a2bff,#3b0e86", "#c026d3,#5b0f7a", "#4f46e5,#1e1b6e", "#e0458f,#6b1050", "#2f6bff,#1a2470", "#9333ea,#2a0a66", "#b05cff,#4a1a8f"];
export default function Avatar({ src, name, className = "h-10 w-10", halo = "" }: { src?: string; name: string; className?: string; halo?: string }) {
  const face = src ? <img src={src} alt={name} className={`${className} shrink-0 rounded-full object-cover`} />
    : <span className={`${className} grid shrink-0 place-items-center rounded-full font-bold text-white`} style={{ background: `linear-gradient(145deg,${INK[Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0) % INK.length]})` }}>{name[0]}</span>;
  return halo ? <span className="fr fr-spin fr-mini shrink-0" style={haloStyle(halo)}>{face}</span> : face;
}
