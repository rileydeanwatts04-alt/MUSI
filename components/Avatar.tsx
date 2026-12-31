import { haloStyle } from "@/lib/premium";
export default function Avatar({ src, name, className = "h-10 w-10", halo = "" }: { src?: string; name: string; className?: string; halo?: string }) {
  const face = src ? <img src={src} alt={name} className={`${className} shrink-0 rounded-full object-cover ring-2 ring-purple/60`} />
    : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple to-teal font-bold text-black`}>{name[0]}</span>;
  return halo ? <span className="fr fr-spin fr-mini shrink-0" style={haloStyle(halo)}>{face}</span> : face;
}
